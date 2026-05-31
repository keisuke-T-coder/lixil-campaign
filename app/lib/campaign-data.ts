export const STAFF = ["南", "新田", "徳重"] as const;

export const STORAGE_KEY = "cw_campaign_staff";

export type StaffName = (typeof STAFF)[number];

export type Campaign = {
  id: string;
  name: string;
  period: string;
  status: "開催中" | "終了";
};

export type ProductKey =
  | "satis"
  | "ameju"
  | "pleat"
  | "seat"
  | "otherToilet"
  | "deodorant"
  | "ecoaqua";

export type ProductLine = {
  key: ProductKey;
  label: string;
  shortLabel: string;
  category: "toilet" | "deodorant" | "ecoaqua";
};

export type StaffProductValue = {
  quantity: number;
  amount: number;
};

export type StaffProgress = Record<ProductKey, StaffProductValue>;

export type ProgressByStaff = Record<StaffName, StaffProgress>;

export const campaigns: Campaign[] = [
  {
    id: "2026_SUMMER",
    name: "2026 夏キャンペーン",
    period: "2026.06.01 - 08.31",
    status: "開催中"
  }
];

export const productLines: ProductLine[] = [
  { key: "satis", label: "サティス", shortLabel: "サティス", category: "toilet" },
  { key: "ameju", label: "アメージュ", shortLabel: "アメージュ", category: "toilet" },
  { key: "pleat", label: "プレアス", shortLabel: "プレアス", category: "toilet" },
  { key: "seat", label: "シートタイプ", shortLabel: "シート", category: "toilet" },
  { key: "otherToilet", label: "その他トイレ", shortLabel: "その他", category: "toilet" },
  { key: "deodorant", label: "脱臭カートリッジ", shortLabel: "脱臭", category: "deodorant" },
  { key: "ecoaqua", label: "エコアクアシャワー", shortLabel: "エコアクア", category: "ecoaqua" }
];

export const progressByStaff: ProgressByStaff = {
  南: {
    satis: { quantity: 0, amount: 0 },
    ameju: { quantity: 0, amount: 0 },
    pleat: { quantity: 0, amount: 0 },
    seat: { quantity: 0, amount: 0 },
    otherToilet: { quantity: 0, amount: 0 },
    deodorant: { quantity: 0, amount: 0 },
    ecoaqua: { quantity: 0, amount: 0 }
  },
  新田: {
    satis: { quantity: 0, amount: 0 },
    ameju: { quantity: 0, amount: 0 },
    pleat: { quantity: 0, amount: 0 },
    seat: { quantity: 0, amount: 0 },
    otherToilet: { quantity: 0, amount: 0 },
    deodorant: { quantity: 0, amount: 0 },
    ecoaqua: { quantity: 0, amount: 0 }
  },
  徳重: {
    satis: { quantity: 0, amount: 0 },
    ameju: { quantity: 0, amount: 0 },
    pleat: { quantity: 0, amount: 0 },
    seat: { quantity: 0, amount: 0 },
    otherToilet: { quantity: 0, amount: 0 },
    deodorant: { quantity: 0, amount: 0 },
    ecoaqua: { quantity: 0, amount: 0 }
  }
};

export const rewardBands = [
  { min: 500000, max: 799999, reward: 2000 },
  { min: 800000, max: 1099999, reward: 4000 },
  { min: 1100000, max: 1399999, reward: 6000 },
  { min: 1400000, max: 1699999, reward: 8000 },
  { min: 1700000, max: 1999999, reward: 10000 },
  { min: 2000000, max: 2499999, reward: 12000 },
  { min: 2500000, max: 2999999, reward: 14000 },
  { min: 3000000, max: Number.POSITIVE_INFINITY, reward: 16000 }
];

export const productMaster = [
  { code: "SATIS_S", name: "サティス", variant: "サティスSタイプ", category: "トイレ", price: 0 },
  { code: "SATIS_G", name: "サティス", variant: "サティスGタイプ", category: "トイレ", price: 342000 },
  { code: "SATIS_X", name: "サティス", variant: "サティスXタイプ", category: "トイレ", price: 0 },
  { code: "AMEJU_INTEGRATED", name: "アメージュ", variant: "アメージュ一体型", category: "トイレ", price: 128000 },
  { code: "AMEJU_3SET", name: "アメージュ", variant: "アメージュ三点式", category: "トイレ", price: 0 },
  { code: "PLEAT", name: "プレアス", variant: "プレアス", category: "トイレ", price: 218000 },
  { code: "CW-PASSO", name: "シートタイプ", variant: "Passoシリーズ", category: "トイレ", price: 0 },
  { code: "CW-KA", name: "シートタイプ", variant: "KAシリーズ", category: "トイレ", price: 92000 },
  { code: "CW-KB", name: "シートタイプ", variant: "KBシリーズ", category: "トイレ", price: 0 },
  { code: "CW-VA", name: "シートタイプ", variant: "VAシリーズ", category: "トイレ", price: 0 },
  { code: "CW-OTHER", name: "シートタイプ", variant: "その他", category: "トイレ", price: 0 },
  { code: "TOILET-OTHER", name: "その他", variant: "その他", category: "トイレ", price: 0 },
  { code: "CWA-23", name: "脱臭カートリッジ", category: "脱臭", price: 3000 },
  { code: "CWA-29", name: "脱臭カートリッジ", category: "脱臭", price: 3000 },
  { code: "CWA-33", name: "脱臭カートリッジ", category: "脱臭", price: 3000 },
  { code: "CWA-342", name: "脱臭カートリッジ", category: "脱臭", price: 3000 },
  { code: "SPA-U", name: "エコアクアシャワーSPA U", category: "エコアクア", price: 45000 },
  { code: "ECOAQUA-PLUS", name: "エコアクアplus", category: "エコアクア", price: 38000 }
];

const yenFormatter = new Intl.NumberFormat("ja-JP", {
  style: "currency",
  currency: "JPY",
  maximumFractionDigits: 0
});

export function formatYen(value: number) {
  return yenFormatter.format(value);
}

export function getStaffToiletAmount(staff: StaffName) {
  return productLines
    .filter((line) => line.category === "toilet")
    .reduce((sum, line) => sum + progressByStaff[staff][line.key].amount, 0);
}

export function getStaffToiletQuantity(staff: StaffName) {
  return productLines
    .filter((line) => line.category === "toilet")
    .reduce((sum, line) => sum + progressByStaff[staff][line.key].quantity, 0);
}

export function getToiletReward(amount: number) {
  const current = rewardBands.find((band) => amount >= band.min && amount <= band.max);
  const next = rewardBands.find((band) => amount < band.min);

  return {
    currentReward: current?.reward ?? 0,
    nextAmount: next ? next.min - amount : 0
  };
}
