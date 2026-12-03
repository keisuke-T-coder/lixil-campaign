import { rewardBands } from "./campaign-data";

export const progressCategories = [
  { id: "toilet", label: "トイレ" },
  { id: "deodorant", label: "脱臭" },
  { id: "ecoaqua", label: "エコアクア" }
] as const;

type RewardTier = { min: number; reward: number };

export type ProgressRules = {
  basis: "sales" | "list";
  categories: string[];
  tiers: RewardTier[];
  categoryRewards: Record<string, CategoryReward>;
};

export type CategoryReward = { type: "unit"; amount: number } |
  { type: "ranking"; prizes: (number | null)[] } |
  { type: "amount"; tiers: RewardTier[] };

function integer(value: unknown, min: number) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min;
}

function parseTiers(value: unknown): RewardTier[] | null {
  if (!Array.isArray(value) || !value.every((tier) => tier && integer(tier.min, 0) && integer(tier.reward, 0))) return null;
  const sorted: RewardTier[] = [...value].sort((a, b) => a.min - b.min);
  return new Set(sorted.map(({ min }) => min)).size === sorted.length ? sorted : null;
}

export function progressCategoryId(label: string) {
  const name = label.trim();
  return progressCategories.find((category) => category.label === name)?.id ?? `custom:${name}`;
}

export function progressCategoryLabel(id: string) {
  return progressCategories.find((category) => category.id === id)?.label ?? id.replace(/^custom:/, "");
}

export const defaultProgressRules: ProgressRules = {
  basis: "sales", categories: ["toilet"], tiers: rewardBands.map(({ min, reward }) => ({ min, reward })), categoryRewards: {}
};

export const summerProgressRules: ProgressRules = {
  ...defaultProgressRules,
  categoryRewards: { deodorant: { type: "unit", amount: 500 } }
};

export function parseProgressRules(input: unknown): ProgressRules | null {
  if (!input || typeof input !== "object") return null;
  const rules = input as Partial<ProgressRules> & { deodorantPerUnit?: unknown };
  const validCategory = (category: unknown) => typeof category === "string" &&
    (progressCategories.some((item) => item.id === category) ||
      (category.startsWith("custom:") && category.slice(7).trim().length > 0 && category.length <= 127));
  if ((rules.basis !== "sales" && rules.basis !== "list") ||
      !Array.isArray(rules.categories) || rules.categories.length === 0 ||
      !rules.categories.every(validCategory)) return null;
  const tiers = parseTiers(rules.tiers);
  if (!tiers) return null;
  const categoryRewards: Record<string, CategoryReward> = {};
  if (rules.categoryRewards === undefined) {
    if (typeof rules.deodorantPerUnit === "number" && integer(rules.deodorantPerUnit, 0)) {
      categoryRewards.deodorant = { type: "unit", amount: rules.deodorantPerUnit };
    }
  } else {
    if (!rules.categoryRewards || typeof rules.categoryRewards !== "object" || Array.isArray(rules.categoryRewards)) return null;
    for (const [id, reward] of Object.entries(rules.categoryRewards)) {
      if (id === "toilet") continue;
      if (!validCategory(id) || !reward) return null;
      if (reward.type === "unit" && integer(reward.amount, 0)) {
        categoryRewards[id] = { type: "unit", amount: reward.amount };
      } else if (reward.type === "ranking" && Array.isArray(reward.prizes) && reward.prizes.length === 3 &&
          reward.prizes.every((prize) => prize === null || integer(prize, 0)) && reward.prizes.some((prize) => prize !== null)) {
        categoryRewards[id] = { type: "ranking", prizes: [...reward.prizes] };
      } else if (reward.type === "amount") {
        const amountTiers = parseTiers(reward.tiers);
        if (!amountTiers?.length) return null;
        categoryRewards[id] = { type: "amount", tiers: amountTiers };
      } else return null;
    }
  }
  return {
    basis: rules.basis, categories: [...new Set(rules.categories)],
    tiers: rules.categories.includes("toilet") && tiers.length === 0 ? defaultProgressRules.tiers : tiers, categoryRewards
  };
}

export function calculateCategoryReward(rule: CategoryReward, quantity: number, quantities: number[], amount = 0) {
  if (rule.type === "amount") return { ...calculateTierReward(amount, rule.tiers), rank: null };
  if (rule.type === "unit") return { reward: rule.amount * quantity, rank: null };
  if (quantity <= 0) return { reward: 0, rank: null };
  const rank = 1 + quantities.filter((other) => other > quantity).length;
  return { reward: rule.prizes[rank - 1] ?? 0, rank };
}

export function getCampaignProgressRules(campaignId: string, input?: unknown) {
  return parseProgressRules(input) ?? (campaignId === "2026_SUMMER" ? summerProgressRules : defaultProgressRules);
}

export function calculateCampaignReward(amount: number, rules: ProgressRules) {
  if (!rules.categories.includes("toilet")) return { reward: 0, remaining: null };
  return calculateTierReward(amount, rules.tiers);
}

function calculateTierReward(amount: number, tiers: RewardTier[]) {
  let reward = 0;
  for (const tier of tiers) {
    if (amount < tier.min) return { reward, remaining: tier.min - amount };
    reward = tier.reward;
  }
  return { reward, remaining: null };
}
