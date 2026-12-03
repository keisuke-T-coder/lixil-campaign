import { NextRequest, NextResponse } from "next/server";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { productMaster } from "../../../lib/campaign-data";
import { getCampaignProgressRules, parseProgressRules } from "../../../lib/campaign-progress-rules";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const cookieName = "cw_campaign_admin";
const sessionSeconds = 60 * 60;

function signature(password: string, expires: string) {
  return createHmac("sha256", password).update(`campaign-admin:${expires}`).digest("hex");
}

function matches(left: string, right: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(left), digest(right));
}

function isAdmin(request: NextRequest) {
  const secret = process.env.CAMPAIGN_ADMIN_SESSION_SECRET;
  const token = request.cookies.get(cookieName)?.value;
  if (!secret || !token) return false;
  const [expires, mac] = token.split(".");
  return Boolean(mac && Number(expires) > Date.now() && matches(mac, signature(secret, expires)));
}

function actionProof(secret: string, action: string, campaignId: string, expires: string) {
  return createHmac("sha256", secret).update(JSON.stringify([action, campaignId, expires])).digest("hex");
}

function validProof(action: string, campaignId: string, proof: unknown) {
  const secret = process.env.CAMPAIGN_ADMIN_SESSION_SECRET;
  if (!secret || typeof proof !== "string") return false;
  const [expires, mac] = proof.split(".");
  return Boolean(mac && Number(expires) > Date.now() && matches(mac, actionProof(secret, action, campaignId, expires)));
}

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ message: "管理者ログインが必要です。" }, { status: 401 });
  const db = createSupabaseServerClient();
  const editId = request.nextUrl.searchParams.get("edit");
  if (editId) {
    if (!validProof("edit", editId, request.headers.get("X-Campaign-Action"))) {
      return NextResponse.json({ message: "修正するには管理者パスワードを再入力してください。" }, { status: 403 });
    }
    const [campaign, config] = await Promise.all([
      db.from("campaigns").select("id,name,season,start_date,end_date").eq("id", editId).is("archived_at", null).single(),
      db.from("campaign_configurations").select("catalog,overview,rules").eq("campaign_id", editId).maybeSingle()
    ]);
    if (campaign.error || config.error) return NextResponse.json({ message: "キャンペーンを読み込めませんでした。" }, { status: 404 });
    return NextResponse.json({ campaign: { ...campaign.data, catalog: config.data?.catalog ??
      (editId === "2026_SUMMER" ? productMaster.filter(({ code }) => code !== "TOILET-OTHER") : []),
      overview: config.data?.overview ?? [], rules: getCampaignProgressRules(editId, config.data?.rules) } });
  }
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [drafts, campaigns, configurations] = await Promise.all([
    db.from("campaign_configurations").select("*").is("campaign_id", null).order("updated_at", { ascending: false }),
    db.from("campaigns").select("id,name,start_date,end_date").is("archived_at", null).lte("start_date", today)
      .order("start_date", { ascending: false }).order("id"),
    db.from("campaign_configurations").select("campaign_id,catalog,rules").not("campaign_id", "is", null)
  ]);
  if (drafts.error || campaigns.error || configurations.error) {
    return NextResponse.json({ message: "下書きまたは引き継ぎ元を読み込めませんでした。" }, { status: 502 });
  }
  const configurationsById = new Map(configurations.data.map((row) => [row.campaign_id, row]));
  const legacyCatalog = productMaster.filter(({ code }) => code !== "TOILET-OTHER")
    .map(({ category, name, code, price }) => ({ category, name, code, price }));
  const sources = campaigns.data.map((campaign) => ({
    ...campaign,
    catalog: configurationsById.get(campaign.id)?.catalog ?? (campaign.id === "2026_SUMMER" ? legacyCatalog : []),
    rules: getCampaignProgressRules(campaign.id, configurationsById.get(campaign.id)?.rules)
  }));
  return NextResponse.json({ drafts: drafts.data, sources });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (body?.action === "login") {
    const password = process.env.CAMPAIGN_ADMIN_PASSWORD;
    const secret = process.env.CAMPAIGN_ADMIN_SESSION_SECRET;
    if (!password || !secret || secret.length < 32) {
      return NextResponse.json({ message: "サーバーに管理者パスワードが設定されていません。" }, { status: 503 });
    }
    if (typeof body.password !== "string" || !matches(body.password, password)) {
      return NextResponse.json({ message: "管理者としてログインできませんでした。" }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    const expires = String(Date.now() + sessionSeconds * 1000);
    response.cookies.set(cookieName, `${expires}.${signature(secret, expires)}`, {
      httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "strict",
      path: "/api/campaign", maxAge: sessionSeconds
    });
    return response;
  }

  if (!isAdmin(request)) return NextResponse.json({ message: "管理者ログインが必要です。" }, { status: 401 });
  if (body?.action === "saveRules") {
    const campaignId = body.campaignId;
    if (typeof campaignId !== "string" || !validProof("edit", campaignId, body.proof)) {
      return NextResponse.json({ message: "管理者パスワードを再入力してください。" }, { status: 403 });
    }
    const rules = parseProgressRules(body.rules);
    if (!rules) return NextResponse.json({ message: "集計対象と報酬条件を確認してください。" }, { status: 400 });
    const db = createSupabaseServerClient();
    const campaign = await db.from("campaigns").select("id,name,season,start_date,end_date")
      .eq("id", campaignId).is("archived_at", null).single();
    if (campaign.error) return NextResponse.json({ message: "キャンペーンが見つかりません。" }, { status: 404 });
    const { id, ...fields } = campaign.data;
    const row = await db.from("campaign_configurations").update({ rules, updated_at: new Date().toISOString() })
      .eq("campaign_id", id).select("id").maybeSingle();
    if (row.error) return NextResponse.json({ message: "報酬設定を保存できませんでした。" }, { status: 502 });
    if (!row.data) {
      const catalog = id === "2026_SUMMER" ? productMaster.filter(({ code }) => code !== "TOILET-OTHER") : [];
      const insert = await db.from("campaign_configurations").insert({ ...fields, campaign_id: id, catalog, rules });
      if (insert.error) return NextResponse.json({ message: "報酬設定を保存できませんでした。再度お試しください。" }, { status: 502 });
    }
    return NextResponse.json({ campaignId: id });
  }
  if (body?.action === "authorize") {
    const password = process.env.CAMPAIGN_ADMIN_PASSWORD;
    const secret = process.env.CAMPAIGN_ADMIN_SESSION_SECRET;
    if (!password || !secret || typeof body.password !== "string" || !matches(body.password, password)) {
      return NextResponse.json({ message: "管理者パスワードが正しくありません。" }, { status: 401 });
    }
    if (typeof body.campaignId !== "string" || !["edit", "archive"].includes(body.purpose)) {
      return NextResponse.json({ message: "操作対象を確認してください。" }, { status: 400 });
    }
    const expires = String(Date.now() + (body.purpose === "edit" ? 3600_000 : 120_000));
    return NextResponse.json({ proof: `${expires}.${actionProof(secret, body.purpose, body.campaignId, expires)}` });
  }
  if (body?.action === "archive") {
    if (body.confirmed !== true || typeof body.campaignId !== "string") {
      return NextResponse.json({ message: "削除するキャンペーンを確認してください。" }, { status: 400 });
    }
    if (!validProof("archive", body.campaignId, body.proof)) return NextResponse.json({ message: "削除前にパスワードを確認してください。" }, { status: 403 });
    const { error } = await createSupabaseServerClient().from("campaigns")
      .update({ archived_at: new Date().toISOString() }).eq("id", body.campaignId)
      .is("archived_at", null).select("id").single();
    if (error) return NextResponse.json({ message: "キャンペーンを削除できませんでした。" }, { status: 502 });
    return NextResponse.json({ ok: true });
  }
  const draft = body?.draft;
  const start = draft?.start;
  const end = draft?.end;
  if (!draft || typeof draft.name !== "string" || !draft.name.trim() ||
      !["春", "夏", "秋", "冬"].includes(draft.season) || typeof start !== "string" || typeof end !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
      start > end || !Array.isArray(draft.catalog) || !Array.isArray(draft.overview)) {
    return NextResponse.json({ message: "名称・期間・商品一覧を確認してください。" }, { status: 400 });
  }
  const db = createSupabaseServerClient();
  const editingPublished = body.action === "edit" && typeof body.campaignId === "string";
  if (body.action === "edit" && (!editingPublished || !validProof("edit", body.campaignId, body.proof))) {
    return NextResponse.json({ message: "修正するには管理者パスワードを再入力してください。" }, { status: 403 });
  }
  const id = typeof draft.id === "string" ? draft.id : crypto.randomUUID();
  let previousPdf: string | null = null;
  if (editingPublished) {
    const { data, error } = await db.from("campaign_configurations").select("pdf_path").eq("campaign_id", body.campaignId).maybeSingle();
    if (error) return NextResponse.json({ message: "添付PDFの情報を読み込めませんでした。" }, { status: 502 });
    previousPdf = data?.pdf_path ?? null;
  } else if (draft.id) {
    const existing = await db.from("campaign_configurations").select("pdf_path")
      .eq("id", id).is("campaign_id", null).maybeSingle();
    if (!existing.data) return NextResponse.json({ message: "編集できる下書きが見つかりません。" }, { status: 404 });
    previousPdf = existing.data.pdf_path;
  }
  let newPdf: string | undefined;
  if (typeof draft.pdf === "string" && draft.pdf.startsWith("data:application/pdf;base64,")) {
    const bytes = Buffer.from(draft.pdf.slice("data:application/pdf;base64,".length), "base64");
    if (bytes.length > 10_000_000 || bytes.subarray(0, 5).toString() !== "%PDF-") {
      return NextResponse.json({ message: "10MB以下のPDFを指定してください。" }, { status: 400 });
    }
    newPdf = `${id}/${crypto.randomUUID()}.pdf`;
    const { error } = await db.storage.from("campaign-documents").upload(newPdf, bytes, { contentType: "application/pdf" });
    if (error) return NextResponse.json({ message: "PDFを保存できませんでした。" }, { status: 502 });
  }
  const values = {
    name: draft.name.trim(), season: draft.season, start_date: start, end_date: end,
    catalog: draft.catalog, overview: draft.overview, pdf_path: newPdf ?? previousPdf,
    updated_at: new Date().toISOString(),
    rules: parseProgressRules(draft.rules) ?? {}
  };
  if (editingPublished) {
    const { error } = await db.rpc("edit_published_campaign", { target_id: body.campaignId, changes: values });
    if (error) {
      if (newPdf) await db.storage.from("campaign-documents").remove([newPdf]);
      return NextResponse.json({ message: "キャンペーンを更新できませんでした。" }, { status: 502 });
    }
    return NextResponse.json({ campaignId: body.campaignId });
  }
  const query = draft.id
    ? db.from("campaign_configurations").update(values).eq("id", id).is("campaign_id", null)
    : db.from("campaign_configurations").insert({ ...values, id });
  const { error } = await query.select("id").single();
  if (error) {
    if (newPdf) await db.storage.from("campaign-documents").remove([newPdf]);
    return NextResponse.json({ message: "下書きを保存できませんでした。" }, { status: 502 });
  }
  if (newPdf && previousPdf) await db.storage.from("campaign-documents").remove([previousPdf]);
  if (body.action === "publish") {
    const { data: campaignId, error: publishError } = await db.rpc("publish_campaign_draft", { draft_id: id });
    if (publishError) return NextResponse.json({ id, message: "公開できませんでした。入力内容はSupabaseの下書きに保存しました。" }, { status: 502 });
    return NextResponse.json({ id, campaignId });
  }
  return NextResponse.json({ id });
}
