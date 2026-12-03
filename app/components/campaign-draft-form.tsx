"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Copy, Save } from "lucide-react";
import { formatYen } from "../lib/campaign-data";
import { defaultProgressRules, getCampaignProgressRules, parseProgressRules, progressCategories, progressCategoryId, progressCategoryLabel, ProgressRules } from "../lib/campaign-progress-rules";

const storageKey = "cw_campaign_draft";
const field = "w-full rounded-md border border-slate-300 p-2 text-sm";
const button = "inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-3 text-sm font-bold";
const prompts = {
  products: `私が末尾に入力する商品メモを、以下の構造のJSONだけに変換してください。コードフェンスや説明は不要です。
{"categories":[{"name":"トイレ","products":[{"name":"サティス","models":[{"code":"DV-825","listPriceExTax":328000}]}]}],"reviewNotes":[]}
上の値は形式の例です。メモだけを情報源にし、品番の記号は保持してください。同じカテゴリ・商品名はまとめ、初出順に並べてください。税別定価は円の整数にしてください。32万8千円は328000です。税込と書いていない定価は税別と扱います。価格が不明、税込のみ、または同じ品番で価格が矛盾する場合は null にして理由を reviewNotes に書いてください。カテゴリ・商品名・品番が不明なら推測せず reviewNotes に書いてください。

商品メモ
`,
  overview: `添付したキャンペーン案内PDFの要点を以下の構造のJSONだけで返してください。コードフェンスや説明は不要です。
{"sections":[{"title":"開催期間","items":[]},{"title":"対象商品","items":[]},{"title":"報酬・ランキング条件","items":[]},{"title":"申請・締切","items":[]},{"title":"注意事項","items":[]}],"reviewNotes":[]}
各項目は短い日本語にしてください。日付・金額・対象・除外条件・税別と税込・定価と実売額の区別は資料どおりにしてください。不明点や矛盾はページ番号とともに reviewNotes に入れ、推測しないでください。`
};

type Product = { category: string; name: string; code: string; price: number | null };
type RemoteDraft = { id: string; name: string; season: string; start_date: string; end_date: string; catalog: Product[]; overview: unknown[]; rules?: unknown };
type CatalogSource = { id: string; name: string; start_date: string; end_date: string; catalog: Product[]; rules: ProgressRules };
function overviewText(sections: unknown[]) {
  return sections.length ? JSON.stringify({ sections, reviewNotes: [] }, null, 2) : "";
}
type Draft = { name: string; season: string; start: string; end: string; products: string; overview: string; pdf: string; catalog: Product[] };
const blank: Draft = { name: "", season: "冬", start: "", end: "", products: "", overview: "", pdf: "", catalog: [] };
type Preview = { rows: string[]; notes: string[]; catalog?: Product[] };

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("JSONの形式を確認してください。");
  return value as Record<string, unknown>;
}

function items(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("JSONの一覧項目を確認してください。");
  return value;
}

function label(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("空欄の名称・品番・説明があります。");
  return value.trim();
}

function parsePreview(kind: keyof typeof prompts, source: string): Preview {
  const data = object(JSON.parse(source));
  const notes = items(data.reviewNotes).map(label);
  if (kind === "overview") {
    return { notes, rows: items(data.sections).flatMap((value) => {
      const section = object(value);
      return items(section.items).map((entry) => `${label(section.title)}｜${label(entry)}`);
    }) };
  }
  const codes = new Set<string>();
  const catalog = items(data.categories).flatMap((value) => {
    const category = object(value);
    return items(category.products).flatMap((entry) => {
      const product = object(entry);
      return items(product.models).map((entry) => {
        const model = object(entry);
        const code = label(model.code);
        if (codes.has(code)) throw new Error(`品番 ${code} が重複しています。`);
        codes.add(code);
        const price = model.listPriceExTax;
        if (price === null) notes.push(`${code} の税別定価を確認してください。`);
        else if (typeof price !== "number" || !Number.isSafeInteger(price) || price < 0) {
          throw new Error(`${code} の税別定価は0以上の整数で指定してください。`);
        }
        return { category: label(category.name), name: label(product.name), code, price };
      });
    });
  });
  return { rows: catalog.map(productLabel), notes, catalog };
}

function productLabel(product: Product) {
  return `${product.category} / ${product.name} / ${product.code} / ${product.price === null ? "定価未確定" : formatYen(product.price)}`;
}

export function CampaignDraftForm({ onBack, onPublished, campaignId, deleteName }: {
  onBack: () => void;
  onPublished: (message: string) => void;
  campaignId?: string;
  deleteName?: string;
}) {
  const [draft, setDraft] = useState<Draft>(blank);
  const [message, setMessage] = useState("");
  const [previews, setPreviews] = useState<Partial<Record<keyof typeof prompts, Preview>>>({});
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [promptStatus, setPromptStatus] = useState<Partial<Record<keyof typeof prompts, string>>>({});
  const [openPrompts, setOpenPrompts] = useState<Partial<Record<keyof typeof prompts, boolean>>>({});
  const [remoteId, setRemoteId] = useState<string>();
  const [remoteDrafts, setRemoteDrafts] = useState<RemoteDraft[] | null>(null);
  const [sources, setSources] = useState<CatalogSource[]>([]);
  const [sourceId, setSourceId] = useState("");
  const source = sources.find((item) => item.id === sourceId);
  const [syncing, setSyncing] = useState(false);
  const [editLoaded, setEditLoaded] = useState(false);
  const [actionToken, setActionToken] = useState("");
  const [rules, setRules] = useState<ProgressRules>(defaultProgressRules);
  const [rulesSource, setRulesSource] = useState("");
  const [categoryToAdd, setCategoryToAdd] = useState("");
  const categoryOptions = [...new Set([
    ...progressCategories.map(({ id }) => id),
    ...draft.catalog.map(({ category }) => progressCategoryId(category)),
    ...rules.categories,
    ...Object.keys(rules.categoryRewards)
  ])];

  async function refreshRemote() {
    const response = await fetch("/api/campaign/drafts");
    if (response.ok) {
      const data = await response.json();
      setSources(data.sources);
      setRemoteDrafts(data.drafts);
    }
  }

  async function sync(body: { action: string; [key: string]: unknown }) {
    setSyncing(true);
    setMessage("");
    try {
      const response = await fetch("/api/campaign/drafts", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
      });
      const data = await response.json();
      if (data.id) setRemoteId(data.id);
      if (!response.ok) throw new Error(data.message);
      if (body.action === "authorize" && campaignId && typeof data.proof === "string") {
        if (!deleteName) {
          const editResponse = await fetch(`/api/campaign/drafts?edit=${encodeURIComponent(campaignId)}`, {
            headers: { "X-Campaign-Action": data.proof }
          });
          const editData = await editResponse.json();
          if (!editResponse.ok) throw new Error(editData.message);
          const campaign = editData.campaign as RemoteDraft;
          setDraft({ ...blank, name: campaign.name, season: campaign.season, start: campaign.start_date,
            end: campaign.end_date, catalog: campaign.catalog, overview: overviewText(campaign.overview) });
          setRules(getCampaignProgressRules(campaignId, campaign.rules));
          setEditLoaded(true);
        }
        setActionToken(data.proof);
        return;
      }
      if (body.action === "archive" || data.campaignId) {
        onPublished(body.action === "archive" ? "キャンペーンを一覧から削除しました。" :
          body.action === "edit" ? "キャンペーンを更新しました。" :
          body.action === "saveRules" ? "進捗・報酬設定を保存しました。" : "キャンペーンを登録しました。");
        return;
      }
      if (data.id) {
        setRemoteId(data.id);
        setDraft((current) => ({ ...current, pdf: "" }));
        setMessage("下書きを保存しました。");
      }
      await refreshRemote();
    } catch (error) {
      if (body.action === "archive" || body.action === "edit") {
        setActionToken("");
        if (body.action === "edit") setEditLoaded(false);
      }
      setMessage(error instanceof Error ? error.message : "Supabaseに接続できませんでした。");
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    void refreshRemote().catch((error) => setMessage(error.message));
    if (campaignId) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const restored = { ...blank, ...JSON.parse(saved) } as Draft;
        if (restored.overview === '{"sections":[],"reviewNotes":[]}') restored.overview = "";
        setDraft(restored);
      }
    } catch {
      setMessage("保存済みの下書きを読み込めませんでした。");
    }
  }, []);

  function change(key: keyof Draft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === "products" || key === "overview") setPreviews((current) => ({ ...current, [key]: undefined }));
  }

  function addProducts(products: Product[]) {
    setDraft((current) => {
      const existing = new Set(current.catalog.map(({ code }) => code));
      return { ...current, catalog: [...current.catalog, ...products.filter(({ code }) => !existing.has(code))] };
    });
  }

  function submitToSupabase(action: "save" | "publish" | "edit") {
    if (!draft.name.trim() || !draft.start || !draft.end || draft.end < draft.start) {
      setMessage("キャンペーン名と開始日・終了日を確認してください。");
      return;
    }
    try {
      const overview = draft.overview.trim() ? object(JSON.parse(draft.overview)) : { sections: [] };
      if (draft.overview.trim()) parsePreview("overview", draft.overview);
      if ((action === "publish" || action === "edit") && draft.catalog.some(({ price }) => price === null)) {
        setMessage("商品一覧に税別定価が未確定の商品があります。金額を入力するか、一覧から外してください。");
        return;
      }
      if (action !== "edit" && !parseProgressRules(rules)) {
        setMessage("進捗・報酬設定の集計対象と報酬段階を確認してください。");
        return;
      }
      void sync({ action, campaignId, proof: actionToken, draft: { ...draft, id: remoteId, overview: overview.sections, rules } });
    } catch {
      setMessage("概要のJSONを確認してください。");
    }
  }

  if (remoteDrafts === null) return (
    <section className="mx-auto max-w-sm space-y-4 px-2">
      <button className={button} onClick={onBack} aria-label="戻る"><ArrowLeft size={17} /></button>
      <h1 className="text-lg font-bold">管理者ログイン</h1>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void sync({ action: "login", password: form.get("password") });
        event.currentTarget.reset();
      }}>
        <label className="block">パスワード<input className={field} name="password" type="password" required autoComplete="current-password" /></label>
        <button className={button} disabled={syncing}>ログイン</button>
      </form>
      <p role="status" className="text-sm">{message}</p>
    </section>
  );

  if (deleteName && actionToken) return (
    <section className="mx-auto max-w-md space-y-3">
      <h1 className="font-bold">本当に削除してよろしいですか？</h1>
      <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">
        「{deleteName}」を一覧から削除します。既存の販売記録はSupabaseに保持されます。
      </p>
      <button type="button" className={`${button} bg-red-700 text-white`} disabled={syncing}
        onClick={() => void sync({ action: "archive", campaignId, confirmed: true, proof: actionToken })}>削除する</button>
      <button type="button" className={button} disabled={syncing} onClick={onBack}>キャンセル</button>
    </section>
  );

  if (campaignId && !editLoaded) return (
    <section className="mx-auto max-w-md space-y-3">
      <h1 className="font-bold">{deleteName ? "キャンペーンの削除" : "管理者ログイン（キャンペーンの修正）"}</h1>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        void sync({ action: "authorize", purpose: deleteName ? "archive" : "edit", campaignId, password: values.get("password") });
        event.currentTarget.reset();
      }}>
        <label className="block">管理者パスワード<input name="password" type="password" className={field} required autoComplete="current-password" /></label>
        <button type="submit" className={button} disabled={syncing}>{deleteName ? "削除を確定" : "ログインして修正"}</button>
        <button type="button" className={button} onClick={onBack}>キャンセル</button>
      </form>
      <p role="status">{message}</p>
    </section>
  );

  return (
    <section className="space-y-5 px-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className={button} onClick={onBack} aria-label="戻る"><ArrowLeft size={17} /></button>
        <h1 className="text-lg font-bold">{campaignId ? "キャンペーンを修正" : "キャンペーンを追加"}</h1>
        {!campaignId && <button className={button} disabled={syncing} onClick={() => submitToSupabase("save")}><Save size={16} />下書き保存</button>}
      </div>
      <p role="status" className="text-sm text-slate-700">{message}</p>
        {!campaignId && remoteDrafts.length > 0 && <section className="space-y-2 border-b border-slate-200 pb-3">
          <h2 className="font-bold">保存済みの下書き</h2>
          {remoteDrafts.map((remote) => <button key={remote.id} className={button} onClick={() => {
            setRemoteId(remote.id);
            setDraft({ ...blank, name: remote.name, season: remote.season, start: remote.start_date, end: remote.end_date, catalog: remote.catalog,
              overview: overviewText(remote.overview) });
            setRules(getCampaignProgressRules(remote.id, remote.rules));
            setPreviews({});
            setEditing(null);
            setAdding(false);
          }}>{remote.name}を編集</button>)}
        </section>}
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 font-bold">基本情報</legend>
        <label>キャンペーン名<input className={field} value={draft.name} onChange={(e) => change("name", e.target.value)} /></label>
        <label>開催区分<select className={field} value={draft.season} onChange={(e) => change("season", e.target.value)}>
          {["春", "夏", "秋", "冬"].map((season) => <option key={season}>{season}</option>)}
        </select></label>
        <label>開始日<input className={field} type="date" value={draft.start} onChange={(e) => change("start", e.target.value)} /></label>
        <label>終了日<input className={field} type="date" min={draft.start} value={draft.end} onChange={(e) => change("end", e.target.value)} /></label>
      </fieldset>
      {(["products", "overview"] as const).map((kind) => {
        const title = kind === "products" ? "商品登録" : "概要";
        const preview = previews[kind];
        return (
          <section key={kind} className="space-y-3 border-t border-slate-200 pt-4">
            <h2 className="font-bold">{title}</h2>
            {kind === "products" && (
              <div className="space-y-2">
                <label className="block text-sm">引き継ぎ元のキャンペーン
                  <select className={field} value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
                    <option value="">キャンペーンを選択</option>
                    {sources.map((item) => (
                      <option key={item.id} value={item.id} disabled={item.catalog.length === 0}>
                        {item.name}（{item.start_date}〜{item.end_date}・{item.catalog.length}件）
                      </option>
                    ))}
                  </select>
                </label>
                <button className={button} disabled={!source?.catalog.length} onClick={() => {
                  if (!source) return;
                  const existing = new Set(draft.catalog.map(({ code }) => code));
                  const additions = source.catalog.filter(({ code }) => !existing.has(code));
                  addProducts(additions);
                  const skipped = source.catalog.length - additions.length;
                  setMessage(`${additions.length}件の商品を追加しました。${skipped ? `登録済みの${skipped}件はそのままです。` : ""}`);
                }}>
                  選んだキャンペーンの商品を引き継ぐ
                </button>
                <p className="text-sm font-bold">商品一覧 {draft.catalog.length}件</p>
                <ul className="divide-y divide-slate-200">
                  {draft.catalog.map((product, index) => (
                    <li key={product.code} className="py-2">
                      <button className="min-h-11 w-full break-words text-left text-sm" type="button" aria-expanded={editing === index} onClick={() => setEditing(editing === index ? null : index)}>
                        {productLabel(product)}
                      </button>
                      {editing === index && (
                        <form className="grid gap-2 sm:grid-cols-2" onSubmit={(event) => {
                          event.preventDefault();
                          const form = new FormData(event.currentTarget);
                          const category = String(form.get("category")).trim();
                          const name = String(form.get("name")).trim();
                          const code = String(form.get("code")).trim();
                          const price = Number(form.get("price"));
                          if (!category || !name || !code || !Number.isSafeInteger(price) || price < 0) {
                            setMessage("カテゴリ・商品名・品番と正しい税別定価を入力してください。");
                            return;
                          }
                          if (draft.catalog.some((row, position) => position !== index && row.code === code)) {
                            setMessage(`品番 ${code} は既に一覧にあります。`);
                            return;
                          }
                          setDraft({ ...draft, catalog: draft.catalog.map((row, position) => position === index ? { category, name, code, price } : row) });
                          setEditing(null);
                          setMessage("商品を更新しました。");
                        }}>
                          <label>カテゴリ<input className={field} name="category" required defaultValue={product.category} /></label>
                          <label>商品名<input className={field} name="name" required defaultValue={product.name} /></label>
                          <label>品番<input className={field} name="code" required defaultValue={product.code} /></label>
                          <label>税別定価<input className={field} name="price" type="number" min="0" step="1" required defaultValue={product.price ?? ""} /></label>
                          <div className="flex flex-wrap gap-2">
                            <button className={button} type="submit">変更を反映</button>
                            <button className={button} type="button" onClick={() => {
                              setDraft({ ...draft, catalog: draft.catalog.filter((_, position) => position !== index) });
                              setEditing(null);
                            }}>一覧から外す</button>
                          </div>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
                {adding ? (
                  <form className="grid gap-2 sm:grid-cols-2" onSubmit={(event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    const category = String(form.get("category")).trim();
                    const name = String(form.get("name")).trim();
                    const code = String(form.get("code")).trim();
                    const price = Number(form.get("price"));
                    if (!category || !name || !code || !Number.isSafeInteger(price) || price < 0) {
                      setMessage("カテゴリ・商品名・品番と正しい税別定価を入力してください。");
                      return;
                    }
                    if (draft.catalog.some((product) => product.code === code)) {
                      setMessage(`品番 ${code} は既に一覧にあります。`);
                      return;
                    }
                    addProducts([{ category, name, code, price }]);
                    setAdding(false);
                    setMessage(`${code} を商品一覧に追加しました。`);
                  }}>
                    <label>カテゴリ<input className={field} name="category" required /></label>
                    <label>商品名<input className={field} name="name" required /></label>
                    <label>品番<input className={field} name="code" required /></label>
                    <label>税別定価<input className={field} name="price" type="number" min="0" step="1" required /></label>
                    <div className="flex flex-wrap gap-2">
                      <button className={button} type="submit">一覧に追加</button>
                      <button className={button} type="button" onClick={() => setAdding(false)}>キャンセル</button>
                    </div>
                  </form>
                ) : (
                  <button className={button} type="button" onClick={() => {
                    setEditing(null);
                    setAdding(true);
                  }}>商品を手動で追加</button>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} onClick={async () => {
                try {
                  await navigator.clipboard.writeText(prompts[kind]);
                  setPromptStatus((current) => ({ ...current, [kind]: "コピーしました。" }));
                } catch {
                  setOpenPrompts((current) => ({ ...current, [kind]: true }));
                  setPromptStatus((current) => ({ ...current, [kind]: "自動コピーできなかったため、下の文章を選択してコピーしてください。" }));
                }
              }}><Copy size={16} />{title}用プロンプトをコピー</button>
              <button type="button" className={button} aria-expanded={Boolean(openPrompts[kind])} onClick={() => {
                setOpenPrompts((current) => ({ ...current, [kind]: !current[kind] }));
              }}>{openPrompts[kind] ? "プロンプトを閉じる" : "プロンプトを表示"}</button>
            </div>
            {promptStatus[kind] && <p role="status" className="text-sm text-slate-700">{promptStatus[kind]}</p>}
            {openPrompts[kind] && (
              <textarea aria-label={`${title}用プロンプト`} className={field} rows={7}
                readOnly value={prompts[kind]} onFocus={(event) => event.currentTarget.select()} />
            )}
            <label className="block">AIの回答を貼り付け
              <textarea className={field} rows={4} value={draft[kind]} onChange={(e) => change(kind, e.target.value)} />
            </label>
            <button className={button} onClick={() => {
              try {
                const result = parsePreview(kind, draft[kind]);
                setPreviews((current) => ({ ...current, [kind]: result }));
                setMessage("");
              } catch (error) {
                setMessage(error instanceof SyntaxError ? "AIの回答をJSON形式で貼り付けてください。" : (error as Error).message);
              }
            }}>取り込み内容を確認</button>
            {preview && <div className="space-y-2 text-sm">
              <p className="font-bold">{preview.rows.length}件</p>
              <ul className="space-y-1">{preview.rows.map((row, index) => <li key={index} className="break-words">{row}</li>)}</ul>
              {preview.catalog && <button className={button} onClick={() => {
                const catalog = preview.catalog ?? [];
                const duplicates = catalog.filter((row) => draft.catalog.some((existing) => existing.code === row.code));
                addProducts(catalog);
                setMessage(duplicates.length ? `既存品番は一覧で編集できます。重複: ${duplicates.map(({ code }) => code).join("、")}` : "商品一覧に追加しました。");
              }}>商品一覧に追加</button>}
              {preview.notes.length > 0 && <ul className="space-y-1 text-amber-800">{preview.notes.map((note, index) => <li key={index} className="break-words">{note}</li>)}</ul>}
            </div>}
          </section>
        );
      })}
      <fieldset className="space-y-3 border-t border-slate-200 pt-3">
        <legend className="font-bold">進捗・報酬設定</legend>
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-sm">引き継ぎ元の設定
            <select className={field} value={rulesSource} onChange={(event) => setRulesSource(event.target.value)}>
              <option value="">キャンペーンを選択</option>
              {sources.filter((source) => source.id !== campaignId).map((source) => <option key={source.id} value={source.id}>{source.name}</option>)}
            </select>
          </label>
          <button type="button" className={button} disabled={!rulesSource} onClick={() => {
            const previous = sources.find((source) => source.id === rulesSource);
            if (previous) setRules(previous.rules);
          }}>設定を引き継ぐ</button>
        </div>
        <label className="block text-sm">販売金額の基準
          <select className={field} value={rules.basis} onChange={(event) => setRules({ ...rules, basis: event.target.value === "list" ? "list" : "sales" })}>
            <option value="sales">実売額</option><option value="list">税別定価</option>
          </select>
        </label>
        <fieldset className="flex flex-wrap gap-3 text-sm">
          <legend>集計対象</legend>
          {categoryOptions.map((id) => <label key={id} className="flex min-h-11 items-center gap-1">
            <input type="checkbox" checked={rules.categories.includes(id)} onChange={(event) => {
              setRules({ ...rules, categories: event.target.checked ? [...rules.categories, id] : rules.categories.filter((category) => category !== id) });
            }} />{progressCategoryLabel(id)}
          </label>)}
        </fieldset>
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-sm">追加する集計カテゴリ
            <input className={field} maxLength={120} value={categoryToAdd} onChange={(event) => setCategoryToAdd(event.target.value)} />
          </label>
          <button className={button} type="button" disabled={!categoryToAdd.trim()} onClick={() => {
            const id = progressCategoryId(categoryToAdd);
            setRules((current) => ({ ...current, categories: [...new Set([...current.categories, id])] }));
            setCategoryToAdd("");
          }}>集計対象に追加</button>
        </div>
        {rules.categories.includes("toilet") && <fieldset className="space-y-2 border-t border-slate-200 pt-2">
          <legend className="text-sm font-bold">トイレの報酬段階</legend>
          {rules.tiers.map((tier, index) => (
            <div key={index} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              <label className="min-w-0 text-sm">達成金額（円以上）
                <input className={field} type="number" min="0" step="1" value={Number.isNaN(tier.min) ? "" : tier.min}
                  onChange={(event) => {
                    const min = event.target.valueAsNumber;
                    setRules((current) => ({ ...current, tiers: current.tiers.map((row, i) => i === index ? { ...row, min } : row) }));
                  }} />
              </label>
              <label className="min-w-0 text-sm">報酬（円）
                <input className={field} type="number" min="0" step="1" value={Number.isNaN(tier.reward) ? "" : tier.reward}
                  onChange={(event) => {
                    const reward = event.target.valueAsNumber;
                    setRules((current) => ({ ...current, tiers: current.tiers.map((row, i) => i === index ? { ...row, reward } : row) }));
                  }} />
              </label>
              <button className={button} type="button" disabled={rules.tiers.length <= 1} aria-label={`報酬段階${index + 1}を削除`}
                onClick={() => setRules((current) => ({ ...current, tiers: current.tiers.filter((_, i) => i !== index) }))}>外す</button>
            </div>
          ))}
          <button className={button} type="button" onClick={() => setRules((current) => ({
            ...current, tiers: [...current.tiers, { min: NaN, reward: NaN }]
          }))}>報酬段階を追加</button>
        </fieldset>}
        <h3 className="text-sm font-bold">カテゴリ別報酬</h3>
        {[...new Set([...rules.categories, ...Object.keys(rules.categoryRewards)])].filter((id) => id !== "toilet").map((id) => {
          const reward = rules.categoryRewards[id];
          return <fieldset key={id} className="space-y-2 border-t border-slate-200 pt-2">
            <legend className="text-sm font-bold">{progressCategoryLabel(id)}</legend>
            <label className="block text-sm">報酬方式
              <select className={field} value={reward?.type ?? ""} onChange={(event) => {
                const categoryRewards = { ...rules.categoryRewards };
                if (event.target.value === "unit") categoryRewards[id] = { type: "unit", amount: NaN };
                else if (event.target.value === "ranking") categoryRewards[id] = { type: "ranking", prizes: [null, null, null] };
                else if (event.target.value === "amount") categoryRewards[id] = { type: "amount", tiers: [{ min: NaN, reward: NaN }] };
                else delete categoryRewards[id];
                setRules({ ...rules, categoryRewards });
              }}>
                <option value="">報酬なし</option><option value="unit">1台・1個あたり</option><option value="ranking">販売数量ランキング</option>
                <option value="amount">販売金額別</option>
              </select>
            </label>
            {reward?.type === "unit" && <label className="block text-sm">1台・1個あたりの報酬（円）
              <input className={field} type="number" min="0" step="1" value={Number.isNaN(reward.amount) ? "" : reward.amount}
                onChange={(event) => setRules({ ...rules, categoryRewards: { ...rules.categoryRewards, [id]: { type: "unit", amount: event.target.valueAsNumber } } })} />
            </label>}
            {reward?.type === "amount" && <div className="space-y-2">
              {reward.tiers.map((tier, index) => (
                <div key={index} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                  {(["min", "reward"] as const).map((key) => <label key={key} className="min-w-0 text-sm">
                    {key === "min" ? "達成金額（円以上）" : "報酬（円）"}
                    <input className={field} type="number" min="0" step="1" value={Number.isNaN(tier[key]) ? "" : tier[key]} onChange={(event) => {
                      const value = event.target.valueAsNumber;
                      setRules({ ...rules, categoryRewards: { ...rules.categoryRewards, [id]: {
                        type: "amount", tiers: reward.tiers.map((row, i) => i === index ? { ...row, [key]: value } : row)
                      } } });
                    }} />
                  </label>)}
                  <button type="button" className={button} disabled={reward.tiers.length === 1}
                    aria-label={`${progressCategoryLabel(id)}の報酬段階${index + 1}を外す`}
                    onClick={() => setRules({ ...rules, categoryRewards: { ...rules.categoryRewards, [id]: {
                      type: "amount", tiers: reward.tiers.filter((_, i) => i !== index)
                    } } })}>外す</button>
                </div>
              ))}
              <button type="button" className={button} onClick={() => setRules({ ...rules, categoryRewards: { ...rules.categoryRewards, [id]: {
                type: "amount", tiers: [...reward.tiers, { min: NaN, reward: NaN }]
              } } })}>報酬段階を追加</button>
            </div>}
            {reward?.type === "ranking" && <div className="grid gap-2 sm:grid-cols-3">
              {reward.prizes.map((prize, index) => <label key={index} className="text-sm">{index + 1}位の報酬（円）
                <input className={field} type="number" min="0" step="1" value={prize ?? ""}
                  onChange={(event) => {
                    const amount = event.target.value === "" ? null : event.target.valueAsNumber;
                    setRules({ ...rules, categoryRewards: { ...rules.categoryRewards, [id]: { type: "ranking",
                      prizes: reward.prizes.map((value, position) => position === index ? amount : value) } } });
                  }} />
              </label>)}
            </div>}
          </fieldset>;
        })}
        {campaignId && <button type="button" className={button} disabled={syncing} onClick={() => {
          const validated = parseProgressRules(rules);
          if (!validated) { setMessage("集計対象と報酬金額を確認してください。"); return; }
          void sync({ action: "saveRules", campaignId, proof: actionToken, rules: validated });
        }}>進捗・報酬設定を保存</button>}
        {message && <p role="status" className="text-sm">{message}</p>}
      </fieldset>
      <label className="block text-sm">PDF原本
        <input className={field} type="file" accept="application/pdf" onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (file.type !== "application/pdf" || file.size > 2_000_000) {
            setMessage("2MB以下のPDFを選んでください。");
            return;
          }
          const reader = new FileReader();
          reader.onload = () => change("pdf", String(reader.result));
          reader.onerror = () => setMessage("PDFを読み込めませんでした。");
          reader.readAsDataURL(file);
        }} />
      </label>
      {draft.pdf.startsWith("data:application/pdf;base64,") && <a className={button} href={draft.pdf} download="campaign.pdf">添付PDFを確認</a>}
      <button type="button" className={`${button} bg-[#a94816] text-white`} disabled={syncing} onClick={() => submitToSupabase(campaignId ? "edit" : "publish")}>
        <Save size={16} />{syncing ? "保存中…" : campaignId ? "変更を保存" : "キャンペーンを登録"}
      </button>
      {message && <p className="text-sm" role="status">{message}</p>}
    </section>
  );
}
