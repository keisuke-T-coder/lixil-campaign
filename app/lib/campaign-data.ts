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
  | "refresh"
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
  listAmount?: number;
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
  { key: "pleat", label: "プレアスLS", shortLabel: "プレアス", category: "toilet" },
  { key: "refresh", label: "リフレッシュ", shortLabel: "リフレッシュ", category: "toilet" },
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
    refresh: { quantity: 0, amount: 0 },
    seat: { quantity: 0, amount: 0 },
    otherToilet: { quantity: 0, amount: 0 },
    deodorant: { quantity: 0, amount: 0 },
    ecoaqua: { quantity: 0, amount: 0 }
  },
  新田: {
    satis: { quantity: 0, amount: 0 },
    ameju: { quantity: 0, amount: 0 },
    pleat: { quantity: 0, amount: 0 },
    refresh: { quantity: 0, amount: 0 },
    seat: { quantity: 0, amount: 0 },
    otherToilet: { quantity: 0, amount: 0 },
    deodorant: { quantity: 0, amount: 0 },
    ecoaqua: { quantity: 0, amount: 0 }
  },
  徳重: {
    satis: { quantity: 0, amount: 0 },
    ameju: { quantity: 0, amount: 0 },
    pleat: { quantity: 0, amount: 0 },
    refresh: { quantity: 0, amount: 0 },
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
  { code: "DV-S815", name: "サティスSタイプ", category: "トイレ", price: 262000 },
  { code: "DV-S816", name: "サティスSタイプ", category: "トイレ", price: 297000 },
  { code: "DV-S815H", name: "サティスSタイプ", category: "トイレ", price: 267000 },
  { code: "DV-S816H", name: "サティスSタイプ", category: "トイレ", price: 302000 },
  { code: "DV-S825", name: "サティスSタイプ", category: "トイレ", price: 257000 },
  { code: "DV-S826", name: "サティスSタイプ", category: "トイレ", price: 297000 },
  { code: "DV-S825H", name: "サティスSタイプ", category: "トイレ", price: 262000 },
  { code: "DV-S826H", name: "サティスSタイプ", category: "トイレ", price: 302000 },
  { code: "DV-G315", name: "サティスGタイプ", category: "トイレ", price: 255000 },
  { code: "DV-G316", name: "サティスGタイプ", category: "トイレ", price: 295000 },
  { code: "DV-G318", name: "サティスGタイプ", category: "トイレ", price: 332000 },
  { code: "DV-G315H", name: "サティスGタイプ", category: "トイレ", price: 260000 },
  { code: "DV-G316H", name: "サティスGタイプ", category: "トイレ", price: 300000 },
  { code: "DV-G318H", name: "サティスGタイプ", category: "トイレ", price: 340000 },
  { code: "DV-X116/BW1", name: "サティスXタイプ", category: "トイレ", price: 280000 },
  { code: "DV-X116H/BW1", name: "サティスXタイプ", category: "トイレ", price: 285000 },
  { code: "DV-X116/BKG", name: "サティスXタイプ", category: "トイレ", price: 318000 },
  { code: "DV-X116/TPG", name: "サティスXタイプ", category: "トイレ", price: 318000 },
  { code: "DV-X116/GYG", name: "サティスXタイプ", category: "トイレ", price: 318000 },
  { code: "DV-X116H/BKG", name: "サティスXタイプ", category: "トイレ", price: 323000 },
  { code: "DV-X116H/TPG", name: "サティスXタイプ", category: "トイレ", price: 323000 },
  { code: "DV-X116H/GYG", name: "サティスXタイプ", category: "トイレ", price: 323000 },
  { code: "DT-CL114AU", name: "プレアスLS", category: "トイレ", price: 221200 },
  { code: "DT-CL115AU", name: "プレアスLS", category: "トイレ", price: 241200 },
  { code: "DT-CL116AU", name: "プレアスLS", category: "トイレ", price: 281200 },
  { code: "DT-CL114AHU", name: "プレアスLS", category: "トイレ", price: 226200 },
  { code: "DT-CL115AHU", name: "プレアスLS", category: "トイレ", price: 246200 },
  { code: "DT-CL116AHU", name: "プレアスLS", category: "トイレ", price: 286200 },
  { code: "DT-Z381", name: "アメージュ", category: "トイレ", price: 183600 },
  { code: "DT-Z382", name: "アメージュ", category: "トイレ", price: 193600 },
  { code: "DT-Z384", name: "アメージュ", category: "トイレ", price: 217600 },
  { code: "DT-Z386", name: "アメージュ", category: "トイレ", price: 277600 },
  { code: "DT-Z381H", name: "アメージュ", category: "トイレ", price: 185600 },
  { code: "DT-Z382H", name: "アメージュ", category: "トイレ", price: 195600 },
  { code: "DT-Z384H", name: "アメージュ", category: "トイレ", price: 219600 },
  { code: "DT-Z386H", name: "アメージュ", category: "トイレ", price: 279600 },
  { code: "DWV-SA23G", name: "リフレッシュ", category: "トイレ", price: 184000 },
  { code: "DWV-SA24G", name: "リフレッシュ", category: "トイレ", price: 224000 },
  { code: "DWV-SB23G", name: "リフレッシュ", category: "トイレ", price: 189000 },
  { code: "DWV-SB24G", name: "リフレッシュ", category: "トイレ", price: 229000 },
  { code: "DWV-SA23GH", name: "リフレッシュ", category: "トイレ", price: 184000 },
  { code: "DWV-SA24GH", name: "リフレッシュ", category: "トイレ", price: 224000 },
  { code: "DWV-SB23GH", name: "リフレッシュ", category: "トイレ", price: 189000 },
  { code: "DWV-SB24GH", name: "リフレッシュ", category: "トイレ", price: 229000 },
  { code: "DWT-ZC181", name: "リフレッシュ", category: "トイレ", price: 114000 },
  { code: "DWT-ZB182", name: "リフレッシュ", category: "トイレ", price: 139000 },
  { code: "DWT-ZB186", name: "リフレッシュ", category: "トイレ", price: 179000 },
  { code: "DWT-ZA182", name: "リフレッシュ", category: "トイレ", price: 139000 },
  { code: "DWT-ZA186", name: "リフレッシュ", category: "トイレ", price: 179000 },
  { code: "DWT-ZB152", name: "リフレッシュ", category: "トイレ", price: 134000 },
  { code: "DWT-ZB156", name: "リフレッシュ", category: "トイレ", price: 174000 },
  { code: "DWT-ZA152", name: "リフレッシュ", category: "トイレ", price: 134000 },
  { code: "DWT-ZA156", name: "リフレッシュ", category: "トイレ", price: 174000 },
  { code: "CW-EA21A", name: "シートタイプ", category: "トイレ", price: 128000 },
  { code: "CW-EA21AQ", name: "シートタイプ", category: "トイレ", price: 138000 },
  { code: "CW-EA22A", name: "シートタイプ", category: "トイレ", price: 149000 },
  { code: "CW-EA22AQ", name: "シートタイプ", category: "トイレ", price: 159000 },
  { code: "CW-EA23A", name: "シートタイプ", category: "トイレ", price: 181000 },
  { code: "CW-EA23AQ", name: "シートタイプ", category: "トイレ", price: 191000 },
  { code: "CW-EA24A", name: "シートタイプ", category: "トイレ", price: 191000 },
  { code: "CW-EA24AQ", name: "シートタイプ", category: "トイレ", price: 201000 },
  { code: "CW-KA31A", name: "シートタイプ", category: "トイレ", price: 111000 },
  { code: "CW-KA31AQ", name: "シートタイプ", category: "トイレ", price: 126000 },
  { code: "CW-KA32A", name: "シートタイプ", category: "トイレ", price: 133000 },
  { code: "CW-KA32AQ", name: "シートタイプ", category: "トイレ", price: 148000 },
  { code: "CW-KB31", name: "シートタイプ", category: "トイレ", price: 92900 },
  { code: "CW-KB32", name: "シートタイプ", category: "トイレ", price: 113500 },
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
