/** The CEO's scorecard. Weights come from the Crossroads business plan. */

export const CRITERIA = [
  { key: "financial_return", label: "Financial return", weight: 0.35, from: "CFO" },
  { key: "risk", label: "Risk (10 = safest)", weight: 0.25, from: "Risk Officer" },
  { key: "operational_readiness", label: "Operational readiness", weight: 0.2, from: "Operations Lead" },
  { key: "market_opportunity", label: "Market opportunity", weight: 0.1, from: "Market Research Analyst" },
  { key: "brand_fit", label: "Brand fit", weight: 0.1, from: "Marketing Director" },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];
export type Scores = Record<CriterionKey, number>;

/** Weighted total on a 1-10 scale, rounded to two decimals. */
export function weightedTotal(scores: Scores): number {
  const total = CRITERIA.reduce((acc, c) => acc + scores[c.key] * c.weight, 0);
  return Math.round(total * 100) / 100;
}
