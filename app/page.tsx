"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  Database,
  ExternalLink,
  FileText,
  Gauge,
  Pencil,
  Plus,
  Save,
  Send,
  Trash2,
  Trophy,
  X
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  campaigns,
  formatYen,
  getToiletReward,
  productLines,
  productMaster,
  progressByStaff,
  ProductKey,
  ProgressByStaff,
  STAFF,
  StaffName,
  STORAGE_KEY
} from "./lib/campaign-data";

type Screen = "top" | "campaign";
type Tab = "progress" | "input" | "data" | "overview";
type SalesRecord = {
  id: string;
  sold_on: string;
  quantity: number;
  product_code_snapshot: string;
  product_name_snapshot: string;
  variant_name_snapshot: string;
  list_price_snapshot: number;
  discount_rate: number;
  sales_amount: number;
  usage_period: string;
  replacement_reason: string;
  notes: string;
  staff: { name: string } | null;
  products: { product_group_id: ProductKey } | null;
};

const tabs: { id: Tab; label: string; icon: typeof BarChart3 }[] = [
  { id: "progress", label: "進捗", icon: BarChart3 },
  { id: "input", label: "入力", icon: ClipboardList },
  { id: "data", label: "データ", icon: Database },
  { id: "overview", label: "概要", icon: FileText }
];

const staffColors: Record<StaffName, { bg: string; border: string; text: string }> = {
  南: { bg: "bg-sky-50", border: "border-sky-200", text: "text-sky-700" },
  新田: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700" },
  徳重: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700" }
};

const productColors = {
  satis: { bg: "bg-orange-50", border: "border-l-orange-300", text: "text-orange-700" },
  ameju: { bg: "bg-cyan-50", border: "border-l-cyan-300", text: "text-cyan-700" },
  pleat: { bg: "bg-violet-50", border: "border-l-violet-300", text: "text-violet-700" },
  refresh: { bg: "bg-teal-50", border: "border-l-teal-300", text: "text-teal-700" },
  seat: { bg: "bg-lime-50", border: "border-l-lime-300", text: "text-lime-700" },
  otherToilet: { bg: "bg-slate-100", border: "border-l-slate-300", text: "text-slate-700" },
  deodorant: { bg: "bg-rose-50", border: "border-l-rose-300", text: "text-rose-700" },
  ecoaqua: { bg: "bg-blue-50", border: "border-l-blue-300", text: "text-blue-700" }
};

const quickProductCodes: Record<ProductKey, string> = {
  satis: "DV-S815",
  ameju: "DT-Z381",
  pleat: "DT-CL114AU",
  refresh: "DWV-SA23G",
  seat: "CW-EA21A",
  otherToilet: "TOILET-OTHER",
  deodorant: "CWA-29",
  ecoaqua: "SPA-U"
};

export default function Home() {
  const [screen, setScreen] = useState<Screen>("top");
  const [tab, setTab] = useState<Tab>("progress");
  const [progress, setProgress] = useState<ProgressByStaff>(progressByStaff);
  const [records, setRecords] = useState<SalesRecord[]>([]);
  const [quickProductKey, setQuickProductKey] = useState<ProductKey | null>(null);
  const [quickStaff, setQuickStaff] = useState<StaffName | null>(null);
  const currentCampaign = campaigns[0];

  const loadProgress = useCallback(async () => {
    const response = await fetch("/api/campaign", { cache: "no-store" });
    if (!response.ok) return;
    const payload = await response.json();
    if (!payload.ok || payload.mock || !Array.isArray(payload.progress)) return;

    const nextProgress = structuredClone(progressByStaff);
    for (const row of payload.progress) {
      const staff = row.staff_name as StaffName;
      const product = row.product_group_id as ProductKey;
      if (STAFF.includes(staff) && product in nextProgress[staff]) {
        nextProgress[staff][product] = {
          quantity: Number(row.quantity),
          amount: Number(row.sales_amount)
        };
      }
    }
    setProgress(nextProgress);
    setRecords(Array.isArray(payload.records) ? payload.records : []);
  }, []);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  function handleQuickInput(productKey: ProductKey, staff?: StaffName) {
    setQuickProductKey(productKey);
    setQuickStaff(staff ?? null);
    setTab("input");
  }

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto min-h-screen w-full max-w-5xl px-2 py-3 sm:px-5 sm:py-5">
        <AnimatePresence mode="wait">
          {screen === "top" ? (
            <motion.div
              key="top"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-4"
            >
              <TopHeader />
              <CurrentCampaignCard progress={progress} onOpen={() => setScreen("campaign")} />
              <PastCampaigns />
            </motion.div>
          ) : (
            <motion.div
              key="campaign"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setScreen("top")}
                  className="grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm"
                  aria-label="トップへ戻る"
                >
                  <ArrowLeft size={18} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#f37021]">{currentCampaign.status}</p>
                  <h1 className="truncate text-lg font-bold text-slate-950">{currentCampaign.name}</h1>
                </div>
              </div>
              <TabBar active={tab} onChange={setTab} />
              {tab === "progress" && (
                <ProgressView
                  progress={progress}
                  records={records}
                  onSaved={loadProgress}
                  onQuickInput={handleQuickInput}
                />
              )}
              {tab === "input" && (
                <InputView
                  records={records}
                  initialProductKey={quickProductKey}
                  initialStaff={quickStaff}
                  onSaved={loadProgress}
                />
              )}
              {tab === "data" && <DataView records={records} />}
              {tab === "overview" && <OverviewView />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}

function TopHeader() {
  return (
    <header className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-bold text-[#f37021]">LIXIL 九州協賛</p>
      <h1 className="mt-1 text-2xl font-black tracking-normal text-slate-950">
        キャンペーン進捗管理
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        南・新田・徳重の販売進捗を、現場で素早く確認して入力できます。
      </p>
    </header>
  );
}

function CurrentCampaignCard({
  progress,
  onOpen
}: {
  progress: ProgressByStaff;
  onOpen: () => void;
}) {
  const totalUnits = STAFF.reduce((sum, staff) => sum + getToiletQuantity(progress, staff), 0);
  const totalAmount = STAFF.reduce((sum, staff) => sum + getToiletAmount(progress, staff), 0);
  const target = 3000000;
  const progressPercent = Math.min(Math.round((totalAmount / target) * 100), 100);

  return (
    <section className="rounded-lg border border-orange-100 bg-[#fff8f3] p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#f37021]">現在開催中</p>
          <h2 className="mt-1 text-xl font-black text-slate-950">2026 夏キャンペーン</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
            <CalendarDays size={15} />
            2026.06.01 - 08.31
          </p>
        </div>
        <div className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#f37021] shadow-sm">
          {progressPercent}%
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Metric label="販売台数" value={`${totalUnits}台`} />
        <Metric label="販売金額" value={formatYen(totalAmount)} />
      </div>

      <div className="mt-4 h-2 rounded-full bg-white">
        <div className="h-2 rounded-full bg-[#f37021]" style={{ width: `${progressPercent}%` }} />
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#f37021] px-4 text-sm font-bold text-white shadow-sm"
      >
        キャンペーンを見る
        <ChevronRight size={17} />
      </button>
    </section>
  );
}

function PastCampaigns() {
  return (
    <section>
      <h2 className="mb-2 px-1 text-sm font-bold text-slate-700">過去履歴</h2>
      <div className="space-y-2">
        {campaigns.slice(1).map((campaign) => (
          <div
            key={campaign.id}
            className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-950">{campaign.name}</p>
                <p className="mt-1 text-xs text-slate-500">{campaign.period}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-black text-slate-950">22台</p>
                <p className="text-xs font-bold text-slate-500">{formatYen(3412000)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white p-3 shadow-sm">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-1 truncate text-lg font-black text-slate-950">{value}</p>
    </div>
  );
}

function TabBar({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  return (
    <div className="sticky top-0 z-20 grid grid-cols-4 rounded-lg border border-slate-200 bg-slate-50 p-1 shadow-sm">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const selected = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`flex h-10 items-center justify-center gap-1.5 rounded-md text-sm font-bold ${
              selected ? "bg-white text-[#f37021] shadow-sm" : "text-slate-500"
            }`}
          >
            <Icon size={16} />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

function ProgressView({
  progress,
  records,
  onSaved,
  onQuickInput
}: {
  progress: ProgressByStaff;
  records: SalesRecord[];
  onSaved: () => Promise<void>;
  onQuickInput: (productKey: ProductKey, staff?: StaffName) => void;
}) {
  const totalUnits = STAFF.reduce((sum, staff) => sum + getToiletQuantity(progress, staff), 0);
  const totalAmount = STAFF.reduce((sum, staff) => sum + getToiletAmount(progress, staff), 0);
  const [selectedHistory, setSelectedHistory] = useState<{
    productKey: ProductKey;
    staff?: StaffName;
  } | null>(null);
  const [editingRecord, setEditingRecord] = useState<SalesRecord | null>(null);
  const selectedProduct = productLines.find((line) => line.key === selectedHistory?.productKey);
  const selectedRecords = records.filter(
    (record) =>
      selectedHistory &&
      record.products?.product_group_id === selectedHistory.productKey &&
      (!selectedHistory.staff || record.staff?.name === selectedHistory.staff)
  );

  async function handleDelete(record: SalesRecord) {
    const confirmed = window.confirm(
      `${record.staff?.name ?? ""} / ${record.variant_name_snapshot} の登録を削除しますか？`
    );
    if (!confirmed) return;

    const response = await fetch(`/api/campaign?id=${record.id}`, { method: "DELETE" });
    if (response.ok) {
      setEditingRecord(null);
      await onSaved();
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingRecord) return;

    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const response = await fetch("/api/campaign", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingRecord.id, data })
    });
    if (response.ok) {
      setEditingRecord(null);
      await onSaved();
    }
  }

  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Metric label="トイレ販売台数" value={`${totalUnits}台`} />
        <Metric label="トイレ販売金額" value={formatYen(totalAmount)} />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
        <div className="progress-grid grid items-center gap-1 border-b border-slate-100 pb-2">
          <div className="text-[11px] font-bold text-slate-500">商品</div>
          {STAFF.map((staff) => {
            const color = staffColors[staff];
            const toiletAmount = getToiletAmount(progress, staff);
            return (
              <div
                key={staff}
                className={`min-w-0 rounded-md border px-1 py-1 text-center ${color.bg} ${color.border}`}
              >
                <p className={`text-sm font-black ${color.text}`}>{staff}</p>
                <p className="mt-0.5 truncate text-[10px] font-black text-slate-700">
                  {formatYen(toiletAmount)}
                </p>
              </div>
            );
          })}
        </div>
        <div className="divide-y divide-slate-100">
          {productLines.map((line) => {
            const productColor = productColors[line.key];
            return (
            <div key={line.key} className="progress-grid grid items-center gap-1 py-2">
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setSelectedHistory({ productKey: line.key });
                }}
                className={`min-h-11 rounded-md px-1.5 py-1 text-left active:opacity-70 ${productColor.bg}`}
              >
                <p className={`text-[11px] font-black leading-tight sm:text-xs ${productColor.text}`}>
                  {line.shortLabel}
                </p>
                <p className="mt-1 text-[10px] font-bold text-[#f37021]">
                  {line.category === "toilet"
                    ? "対象"
                    : line.category === "deodorant"
                      ? "500円"
                      : "別集計"}
                </p>
              </button>
              {STAFF.map((staff) => {
                const value = progress[staff][line.key];
                const staffColor = staffColors[staff];
                return (
                  <button
                    type="button"
                    key={staff}
                    onClick={() => {
                      setEditingRecord(null);
                      setSelectedHistory({ productKey: line.key, staff });
                    }}
                    className={`min-h-11 min-w-0 rounded-md border-l-2 px-1 py-1.5 text-center active:opacity-70 ${staffColor.bg} ${productColor.border}`}
                    aria-label={`${staff} ${line.label} ${value.quantity}${line.category === "deodorant" ? "個" : "台"}`}
                  >
                    <p className="text-base font-black leading-none text-slate-950">
                      {value.quantity}
                      <span className="ml-0.5 text-[10px] font-bold text-slate-500">
                        {line.category === "deodorant" ? "個" : "台"}
                      </span>
                    </p>
                    <p className="mt-1 truncate text-[10px] font-bold text-slate-500">
                      {formatYen(value.amount)}
                    </p>
                  </button>
                );
              })}
            </div>
          );
          })}
        </div>
      </div>

      {selectedProduct && selectedHistory && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/35 sm:items-center sm:justify-center sm:p-3"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedHistory.staff ? `${selectedHistory.staff} ` : ""}${selectedProduct.label}の履歴`}
        >
          <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-lg bg-white pb-[env(safe-area-inset-bottom)] shadow-xl sm:max-h-[85vh] sm:rounded-lg">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-3">
              <div>
                <p className="text-xs font-bold text-[#f37021]">販売履歴</p>
                <h2 className="text-base font-black text-slate-950">
                  {selectedHistory.staff && `${selectedHistory.staff} / `}
                  {selectedProduct.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setSelectedHistory(null);
                }}
                className="grid size-11 place-items-center rounded-md border border-slate-200 text-slate-600"
                aria-label="閉じる"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-3">
              <SalesHistory
                title="登録履歴"
                records={selectedRecords}
                editingRecord={editingRecord}
                onEdit={setEditingRecord}
                onCancel={() => setEditingRecord(null)}
                onDelete={handleDelete}
                onUpdate={handleUpdate}
                onQuickCreate={() => onQuickInput(selectedProduct.key, selectedHistory.staff)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-3">
        {STAFF.map((staff) => {
          const amount = getToiletAmount(progress, staff);
          const reward = getToiletReward(amount);
          const deodorantQty = progress[staff].deodorant.quantity;
          const ecoaqua = progress[staff].ecoaqua;
          const staffColor = staffColors[staff];

          return (
            <article
              key={staff}
              className={`rounded-lg border bg-white p-3 shadow-sm ${staffColor.border}`}
            >
              <div className="flex items-center justify-between">
                <h3 className={`text-base font-black ${staffColor.text}`}>{staff}</h3>
                <Trophy size={17} className={staffColor.text} />
              </div>
              <div className={`mt-2 rounded-md px-2 py-1.5 ${staffColor.bg}`}>
                <p className="text-[10px] font-bold text-slate-500">トイレ販売金額</p>
                <p className="mt-0.5 text-base font-black text-slate-950">{formatYen(amount)}</p>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                <MiniStat label="現在報酬" value={formatYen(reward.currentReward)} />
                <MiniStat label="NEXT" value={reward.nextAmount ? formatYen(reward.nextAmount) : "達成"} />
                <MiniStat label="脱臭" value={formatYen(deodorantQty * 500)} />
              </div>
              <div className="mt-2 rounded-md bg-[#fff8f3] px-2 py-1.5 text-xs font-bold text-slate-700">
                エコアクア {ecoaqua.quantity}台 / {formatYen(ecoaqua.amount)}
                <span className="ml-1 text-[#f37021]">2台以上で対象</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-50 p-2">
      <p className="text-[10px] font-bold text-slate-500">{label}</p>
      <p className="mt-1 truncate text-xs font-black text-slate-950">{value}</p>
    </div>
  );
}

function InputView({
  records,
  initialProductKey,
  initialStaff,
  onSaved
}: {
  records: SalesRecord[];
  initialProductKey: ProductKey | null;
  initialStaff: StaffName | null;
  onSaved: () => Promise<void>;
}) {
  const [staff, setStaff] = useState<StaffName>("南");
  const productCategories = useMemo(
    () => Array.from(new Set(productMaster.map((product) => product.category))),
    []
  );
  const [selectedCategory, setSelectedCategory] = useState(productMaster[0].category);
  const filteredProducts = useMemo(
    () => productMaster.filter((product) => product.category === selectedCategory),
    [selectedCategory]
  );
  const [selectedCode, setSelectedCode] = useState("DV-S815");
  const [customCode, setCustomCode] = useState("");
  const [selectedProductName, setSelectedProductName] = useState(productMaster[0].name);
  const [quantity, setQuantity] = useState(1);
  const [salesAmount, setSalesAmount] = useState(productMaster[0].price);
  const [editingRecord, setEditingRecord] = useState<SalesRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [soldOn, setSoldOn] = useState("");
  const productNames = useMemo(
    () => Array.from(new Set(filteredProducts.map((product) => product.name))),
    [filteredProducts]
  );
  const productVariants = useMemo(
    () => filteredProducts.filter((product) => product.name === selectedProductName),
    [filteredProducts, selectedProductName]
  );
  const selectedProduct = useMemo(
    () => productVariants.find((product) => product.code === selectedCode) ?? productVariants[0],
    [productVariants, selectedCode]
  );
  const isCustomCode = selectedCode === "TOILET-OTHER";
  const isDeodorant = selectedCategory === "脱臭";

  useEffect(() => {
    setSalesAmount(selectedProduct.price * quantity);
  }, [selectedProduct.code, selectedProduct.price, quantity]);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (STAFF.includes(saved as StaffName)) {
      setStaff(saved as StaffName);
    }
    setSoldOn(getLocalDateValue());
  }, []);

  useEffect(() => {
    if (!initialStaff) return;
    setStaff(initialStaff);
    window.localStorage.setItem(STORAGE_KEY, initialStaff);
  }, [initialStaff]);

  useEffect(() => {
    if (!initialProductKey) return;
    const product = productMaster.find(
      (candidate) => candidate.code === quickProductCodes[initialProductKey]
    );
    if (!product) return;
    setSelectedCategory(product.category);
    setSelectedProductName(product.name);
    setSelectedCode(product.code);
    setCustomCode("");
  }, [initialProductKey]);

  function handleStaffChange(nextStaff: StaffName) {
    setStaff(nextStaff);
    window.localStorage.setItem(STORAGE_KEY, nextStaff);
  }

  function handleCategoryChange(nextCategory: string) {
    const defaultCode =
      nextCategory === "脱臭" ? "CWA-29" : nextCategory === "トイレ" ? "DV-S815" : undefined;
    const firstProduct =
      productMaster.find((product) => product.code === defaultCode) ??
      productMaster.find((product) => product.category === nextCategory);
    setSelectedCategory(nextCategory);
    setCustomCode("");
    if (firstProduct) {
      setSelectedProductName(firstProduct.name);
      setSelectedCode(firstProduct.code);
    }
  }

  function handleProductNameChange(nextProductName: string) {
    const firstVariant = filteredProducts.find((product) => product.name === nextProductName);
    setSelectedProductName(nextProductName);
    setCustomCode("");
    if (firstVariant) {
      setSelectedCode(firstVariant.code);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    try {
      const response = await fetch("/api/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", data: payload })
      });
      if (response.ok) {
        await onSaved();
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(record: SalesRecord) {
    const confirmed = window.confirm(
      `${record.staff?.name ?? ""} / ${record.variant_name_snapshot} の登録を削除しますか？`
    );
    if (!confirmed) return;

    const response = await fetch(`/api/campaign?id=${record.id}`, { method: "DELETE" });
    if (response.ok) {
      setEditingRecord(null);
      await onSaved();
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingRecord) return;

    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const response = await fetch("/api/campaign", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingRecord.id, data })
    });
    if (response.ok) {
      setEditingRecord(null);
      await onSaved();
    }
  }

  return (
    <section className="space-y-3">
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-black text-slate-950">販売入力</h2>
        <div className="flex rounded-lg bg-slate-100 p-1">
          {STAFF.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => handleStaffChange(name)}
              className={`h-10 rounded-md px-3 text-sm font-bold ${
                staff === name ? "bg-white text-[#f37021] shadow-sm" : "text-slate-500"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
        <Field label="販売日">
          <input
            name="販売日"
            type="date"
            value={soldOn}
            onChange={(event) => setSoldOn(event.target.value)}
            required
            className={fieldClass}
          />
        </Field>
        <Field label="担当者">
          <input name="担当者名" value={staff} readOnly className={fieldClass} />
        </Field>
        <input type="hidden" name="商品名" value={selectedProduct.name} />
        <input type="hidden" name="商品定価" value={selectedProduct.price} />
        <input type="hidden" name="マスタ品番" value={selectedProduct.code} />
        <Field label="商品カテゴリ">
          <select
            name="商品カテゴリ"
            value={selectedCategory}
            onChange={(event) => handleCategoryChange(event.target.value)}
            className={fieldClass}
          >
            {productCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>
        <Field label="商品名">
          <select
            value={selectedProductName}
            onChange={(event) => handleProductNameChange(event.target.value)}
            className={fieldClass}
          >
            {productNames.map((productName) => (
              <option key={productName} value={productName}>
                {productName}
              </option>
            ))}
          </select>
        </Field>
        <Field label="品番">
          {isCustomCode ? (
            <input
              name="品番"
              value={customCode}
              onChange={(event) => setCustomCode(event.target.value)}
              placeholder="品番を入力"
              required
              className={fieldClass}
            />
          ) : (
            <select
              name="品番"
              value={selectedProduct.code}
              onChange={(event) => {
                setSelectedCode(event.target.value);
                setCustomCode("");
              }}
              className={fieldClass}
            >
              {productVariants.map((product) => (
                <option key={product.code} value={product.code}>
                  {product.code} / {formatYen(product.price)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="数量">
          <input
            name="数量"
            type="number"
            min="1"
            value={quantity}
            onChange={(event) => setQuantity(Math.max(1, Number(event.target.value)))}
            required
            className={fieldClass}
          />
        </Field>
        {isDeodorant ? (
          <>
            <input type="hidden" name="販売金額" value="0" />
            <input type="hidden" name="値引率" value="0" />
            <input type="hidden" name="使用年数" value="5年未満" />
            <input type="hidden" name="交換理由" value="" />
          </>
        ) : (
          <>
            <Field label="販売金額">
              <input
                name="販売金額"
                inputMode="numeric"
                value={salesAmount}
                onChange={(event) => setSalesAmount(Number(event.target.value))}
                className={fieldClass}
              />
            </Field>
            <Field label="値引率">
              <select name="値引率" defaultValue="" required className={fieldClass}>
                <option value="" disabled>
                  選択してください
                </option>
                {[0, 5, 10, 15, 20, 25, 30].map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}%
                  </option>
                ))}
              </select>
            </Field>
            <Field label="使用年数">
              <select name="使用年数" defaultValue="" required className={fieldClass}>
                <option value="" disabled>
                  選択してください
                </option>
                <option value="5年未満">5年未満</option>
                <option value="6〜9年">6〜9年</option>
                <option value="10年以上">10年以上</option>
              </select>
            </Field>
            <Field label="交換理由">
              <select name="交換理由" defaultValue="" required className={fieldClass}>
                <option value="" disabled>
                  選択してください
                </option>
                {replacementReasons.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}
        <Field label="備考">
          <textarea name="備考" rows={2} className={fieldClass} />
        </Field>
        <button
          type="submit"
          disabled={isSaving}
          className="flex h-12 items-center justify-center gap-2 rounded-lg bg-[#f37021] text-sm font-black text-white shadow-sm disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
        >
          <Save size={17} />
          {isSaving ? "登録中..." : "登録する"}
        </button>
      </form>
      </div>
      <SalesHistory
        records={records}
        editingRecord={editingRecord}
        onEdit={setEditingRecord}
        onCancel={() => setEditingRecord(null)}
        onDelete={handleDelete}
        onUpdate={handleUpdate}
      />
    </section>
  );
}

function DataView({ records }: { records: SalesRecord[] }) {
  const [staffFilter, setStaffFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const filteredRecords = useMemo(
    () =>
      records.filter((record) => {
        const category = getRecordCategory(record);
        return (
          (staffFilter === "all" || record.staff?.name === staffFilter) &&
          (categoryFilter === "all" || category === categoryFilter)
        );
      }),
    [categoryFilter, records, staffFilter]
  );

  return (
    <section className="space-y-3">
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Database size={18} className="text-[#f37021]" />
          <h2 className="text-base font-black text-slate-950">販売データ</h2>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Field label="担当者">
            <select value={staffFilter} onChange={(event) => setStaffFilter(event.target.value)} className={fieldClass}>
              <option value="all">全担当者</option>
              {STAFF.map((staff) => <option key={staff} value={staff}>{staff}</option>)}
            </select>
          </Field>
          <Field label="商品区分">
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className={fieldClass}>
              <option value="all">全商品</option>
              <option value="toilet">トイレ</option>
              <option value="deodorant">脱臭</option>
              <option value="ecoaqua">エコアクア</option>
            </select>
          </Field>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="p-3 text-base font-black text-slate-950">保存済みデータ</h2>
          <p className="p-3 text-xs font-bold text-slate-500">{filteredRecords.length}件</p>
        </div>
        {filteredRecords.length === 0 ? (
          <p className="border-t border-slate-200 p-3 text-sm text-slate-500">該当するデータはありません。</p>
        ) : (
          <div className="overflow-x-auto border-t border-slate-200">
            <table className="min-w-[1060px] border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 text-slate-600">
                <tr>
                  {["販売日", "担当者", "商品区分", "商品名", "品番", "数量", "販売金額", "値引率", "使用年数", "交換理由", "備考"].map((label) => (
                    <th key={label} className="whitespace-nowrap border-b border-r border-slate-200 px-3 py-2 font-black last:border-r-0">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => {
                  const category = getRecordCategory(record);
                  const isDeodorantRecord = category === "deodorant";
                  return (
                    <tr key={record.id} className="odd:bg-white even:bg-slate-50">
                      <DataCell>{record.sold_on}</DataCell>
                      <DataCell>{record.staff?.name ?? "-"}</DataCell>
                      <DataCell>{getCategoryLabel(category)}</DataCell>
                      <DataCell>{record.variant_name_snapshot}</DataCell>
                      <DataCell>{record.product_code_snapshot}</DataCell>
                      <DataCell>{record.quantity}{isDeodorantRecord ? "個" : "台"}</DataCell>
                      <DataCell>{isDeodorantRecord ? "-" : formatYen(record.sales_amount)}</DataCell>
                      <DataCell>{isDeodorantRecord ? "-" : `${record.discount_rate ?? 0}%`}</DataCell>
                      <DataCell>{isDeodorantRecord ? "-" : record.usage_period}</DataCell>
                      <DataCell>{isDeodorantRecord ? "-" : record.replacement_reason || "-"}</DataCell>
                      <DataCell>{record.notes || "-"}</DataCell>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function DataCell({ children }: { children: React.ReactNode }) {
  return (
    <td className="whitespace-nowrap border-b border-r border-slate-200 px-3 py-2.5 font-bold text-slate-700 last:border-r-0">
      {children}
    </td>
  );
}

function SalesHistory({
  title = "登録履歴",
  records,
  editingRecord,
  onEdit,
  onCancel,
  onDelete,
  onUpdate,
  onQuickCreate
}: {
  title?: string;
  records: SalesRecord[];
  editingRecord: SalesRecord | null;
  onEdit: (record: SalesRecord) => void;
  onCancel: () => void;
  onDelete: (record: SalesRecord) => Promise<void>;
  onUpdate: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onQuickCreate?: () => void;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-black text-slate-950">{title}</h2>
        <div className="flex items-center gap-2">
          <p className="text-xs font-bold text-slate-500">{records.length}件</p>
          {onQuickCreate && (
            <button
              type="button"
              onClick={onQuickCreate}
              className="flex h-10 items-center gap-1 rounded-md bg-[#f37021] px-2.5 text-xs font-black text-white"
            >
              <Plus size={14} />
              新規入力
            </button>
          )}
        </div>
      </div>

      {records.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">まだ登録はありません。</p>
      ) : (
        <div className="mt-3 space-y-2">
          {records.map((record) => {
            const isDeodorantRecord = record.products?.product_group_id === "deodorant";
            return (
            <article key={record.id} className="rounded-lg border border-slate-200 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-950">
                    {record.staff?.name} / {record.variant_name_snapshot}
                  </p>
                  <p className="mt-1 text-xs font-bold text-slate-500">
                    {record.sold_on} ・ {record.quantity}{isDeodorantRecord ? "個" : "台"}
                    {!isDeodorantRecord && ` ・ ${formatYen(record.sales_amount)}`}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(record)}
                    className="grid size-11 place-items-center rounded-md border border-slate-200 text-slate-600"
                    aria-label="登録を編集"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDelete(record)}
                    className="grid size-11 place-items-center rounded-md border border-red-200 text-red-600"
                    aria-label="登録を削除"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {editingRecord?.id === record.id && (
                <SalesHistoryEditForm
                  record={record}
                  isDeodorantRecord={isDeodorantRecord}
                  onCancel={onCancel}
                  onUpdate={onUpdate}
                />
              )}
            </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SalesHistoryEditForm({
  record,
  isDeodorantRecord,
  onCancel,
  onUpdate
}: {
  record: SalesRecord;
  isDeodorantRecord: boolean;
  onCancel: () => void;
  onUpdate: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  const [quantity, setQuantity] = useState(record.quantity);
  const [salesAmount, setSalesAmount] = useState(record.sales_amount);
  const unitPrice =
    record.list_price_snapshot || Math.round(record.sales_amount / Math.max(record.quantity, 1));

  function handleQuantityChange(nextQuantity: number) {
    const safeQuantity = Math.max(1, nextQuantity);
    setQuantity(safeQuantity);
    if (!isDeodorantRecord) {
      setSalesAmount(unitPrice * safeQuantity);
    }
  }

  return (
    <form onSubmit={onUpdate} className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
      <Field label="販売日">
        <input name="sold_on" type="date" defaultValue={record.sold_on} required className={fieldClass} />
      </Field>
      <Field label="数量">
        <input
          name="quantity"
          type="number"
          min="1"
          value={quantity}
          onChange={(event) => handleQuantityChange(Number(event.target.value))}
          required
          className={fieldClass}
        />
      </Field>
      {isDeodorantRecord ? (
        <>
          <input type="hidden" name="sales_amount" value="0" />
          <input type="hidden" name="discount_rate" value="0" />
          <input type="hidden" name="usage_period" value="5年未満" />
          <input type="hidden" name="replacement_reason" value="" />
        </>
      ) : (
        <>
          <Field label="販売金額">
            <input
              name="sales_amount"
              inputMode="numeric"
              value={salesAmount}
              onChange={(event) => setSalesAmount(Number(event.target.value))}
              required
              className={fieldClass}
            />
          </Field>
          <Field label="値引率">
            <select name="discount_rate" defaultValue={record.discount_rate} required className={fieldClass}>
              {[0, 5, 10, 15, 20, 25, 30].map((rate) => (
                <option key={rate} value={rate}>{rate}%</option>
              ))}
            </select>
          </Field>
          <Field label="使用年数">
            <select name="usage_period" defaultValue={record.usage_period} required className={fieldClass}>
              <option value="5年未満">5年未満</option>
              <option value="6〜9年">6〜9年</option>
              <option value="10年以上">10年以上</option>
            </select>
          </Field>
          <Field label="交換理由">
            <select name="replacement_reason" defaultValue={record.replacement_reason} required className={fieldClass}>
              {replacementReasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
            </select>
          </Field>
        </>
      )}
      <Field label="備考">
        <textarea name="notes" defaultValue={record.notes} rows={2} className={fieldClass} />
      </Field>
      <div className="flex items-end gap-2">
        <button type="submit" className="h-11 flex-1 rounded-lg bg-[#f37021] text-sm font-black text-white">
          更新
        </button>
        <button type="button" onClick={onCancel} className="h-11 rounded-lg border border-slate-200 px-3 text-sm font-bold text-slate-600">
          キャンセル
        </button>
      </div>
    </form>
  );
}

const replacementReasons = [
  "提案",
  "長期使用",
  "安全面",
  "修理金額との比較",
  "清掃性",
  "汚れが気になる",
  "匂いが気になる",
  "機能性"
];

function getRecordCategory(record: SalesRecord) {
  return productLines.find((line) => line.key === record.products?.product_group_id)?.category;
}

function getCategoryLabel(category?: "toilet" | "deodorant" | "ecoaqua") {
  if (category === "toilet") return "トイレ";
  if (category === "deodorant") return "脱臭";
  if (category === "ecoaqua") return "エコアクア";
  return "-";
}

function getLocalDateValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getToiletAmount(progress: ProgressByStaff, staff: StaffName) {
  return productLines
    .filter((line) => line.category === "toilet")
    .reduce((sum, line) => sum + progress[staff][line.key].amount, 0);
}

function getToiletQuantity(progress: ProgressByStaff, staff: StaffName) {
  return productLines
    .filter((line) => line.category === "toilet")
    .reduce((sum, line) => sum + progress[staff][line.key].quantity, 0);
}

const fieldClass =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-950 outline-none focus:border-[#f37021] focus:ring-2 focus:ring-orange-100 disabled:bg-slate-50";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function OverviewView() {
  return (
    <section className="space-y-3">
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <Gauge size={18} className="text-[#f37021]" />
          <h2 className="text-base font-black text-slate-950">キャンペーン概要</h2>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <OverviewItem icon={<Check size={16} />} label="トイレ販売金額のみAmazonギフト判定" />
          <OverviewItem icon={<Send size={16} />} label="脱臭は1個500円の別報酬" />
          <OverviewItem icon={<Trophy size={16} />} label="エコアクアは2台以上でランキング対象" />
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-3">
          <p className="text-sm font-black text-slate-950">添付PDF</p>
          <a
            href="/campaign-assets/lwt-kyushu-campaign.pdf"
            target="_blank"
            className="text-xs font-bold text-[#f37021]"
          >
            開く
          </a>
        </div>
        <div className="border-b border-slate-100 p-3">
          <a
            href="/campaign-assets/lwt-kyushu-campaign.pdf"
            target="_blank"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#f37021] text-sm font-black text-white"
          >
            <ExternalLink size={16} />
            キャンペーン資料を開く
          </a>
        </div>
        <a
          href="/campaign-assets/lwt-kyushu-campaign.pdf"
          target="_blank"
          className="block bg-slate-50 p-3"
        >
          <Image
            src="/campaign-assets/lwt-kyushu-campaign-preview.png"
            alt="LWT九州協賛 CW販売キャンペーン資料の表紙"
            width={780}
            height={540}
            className="h-auto w-full rounded-md border border-slate-200 bg-white"
          />
        </a>
      </div>
    </section>
  );
}

function OverviewItem({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm font-bold text-slate-700">
      <span className="text-[#f37021]">{icon}</span>
      {label}
    </div>
  );
}
