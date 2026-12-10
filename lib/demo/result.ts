/**
 * The Coastline Coffee demo analysis, so visitors see a full War Room run without spending anything.
 *
 * The CFO projections and the Risk Officer's stress test are computed by lib/finance.ts.
 * The rest is a sample written to match those numbers, in the same format the agents produce.
 * It is labeled on the site as a sample; replace it with the files from a real run when you have one.
 */
import { analyzeOption, stressTest } from "../finance";
import { weightedTotal } from "../scoring";
import { usd, pct } from "../agents";
import type { AnalysisResult, CfoReport, Decision, DebateEntry, RiskReport } from "../types";
import { BASE, COMPANY, OPTION_INPUTS } from "./scenario";

const analyses = OPTION_INPUTS.map((o) => analyzeOption(BASE, o));
const stress = OPTION_INPUTS.map((o) => stressTest(BASE, o));
const [A, B, C] = analyses;
const [sA, sB, sC] = stress;
const payback = (m: number | null) => (m === null ? "not within 5 years" : `${m} months`);

const cfo: CfoReport = {
  agent: "cfo",
  projections: analyses.map((a) => ({
    option: a.option,
    years: a.years.map((y) => ({
      year: y.year,
      revenue: Math.round(y.revenue),
      operating_costs: Math.round(y.revenue - y.operatingProfit),
      investment: y.investment,
      operating_profit: Math.round(y.operatingProfit),
      cash_flow: Math.round(y.cashFlow),
      ending_cash: Math.round(y.endingCash),
    })),
    roi: Math.round(a.roi * 100) / 100,
    payback_months: a.paybackMonths,
    npv: Math.round(a.npv),
  })),
  option_scores: [
    { option: "A", score: 4, rationale: `Largest revenue gain (${usd(A.years[2].revenue)} in year 3) but ${usd(A.totalInvestment)} of build-outs and a ${usd(1_500_000)} loan leave a 5-year NPV of ${usd(A.npv)}.` },
    { option: "B", score: 8, rationale: `Only option with a positive NPV (${usd(B.npv)}) and a ${pct(B.roi)} 5-year ROI on ${usd(B.totalInvestment)} invested; payback in ${payback(B.paybackMonths)}.` },
    { option: "C", score: 5, rationale: `A guaranteed 7% return from interest saved, but below our 10% hurdle rate, so NPV is slightly negative (${usd(C.npv)}).` },
  ],
  key_findings: [
    `Option B returns ${pct(B.roi)} over 5 years and pays back in ${payback(B.paybackMonths)}.`,
    `Option A does not pay back within 5 years; year-3 cash flow turns positive only once all five cafés are open.`,
    `Every option keeps ending cash above ${usd(1_800_000)} in the base case.`,
  ],
  assumptions: [
    "Existing cafés grow 3% a year at a 10% operating margin.",
    "New Texas cafés reach $750k a year at maturity, 60% of that in their first year; build-out is $600k each.",
    "Grocery margin is negative in year 1 (slotting fees, launch promotions) and reaches 15% by year 3.",
    "Discount rate 10%; NPV horizon 5 years, with year-3 results carried forward for years 4-5.",
    "All figures pre-tax. Fictional company.",
  ],
  confidence: "medium",
};

const risk: RiskReport = {
  agent: "risk",
  option_scores: [
    { option: "A", score: 3, rationale: `Debt rises to ${usd(4_500_000)}; in a recession cash falls to ${usd(sA.lowestCash)}, under half of the three-month cushion.` },
    { option: "B", score: 7, rationale: `Smallest commitment and the highest stressed cash (${usd(sB.lowestCash)}). A failed product can be pulled from shelves.` },
    { option: "C", score: 7, rationale: `Lower debt, but spending ${usd(1_500_000)} up front leaves only ${usd(sC.lowestCash)} in a recession.` },
  ],
  risks: [
    { option: "A", risk: "New cafés ramp slower than plan in an unfamiliar market", likelihood: "medium", impact: "high", mitigation: "Open 2 cafés, then decide on the other 3 after 12 months of results." },
    { option: "A", risk: "Construction delays push openings back 3-6 months", likelihood: "high", impact: "medium", mitigation: "Prefer second-generation café sites that need less build-out." },
    { option: "A", risk: "Managing stores 1,000 miles away strains the leadership team", likelihood: "medium", impact: "medium", mitigation: "Hire an experienced regional manager before the first lease is signed." },
    { option: "B", risk: "Products sell slowly and grocers drop them after slotting fees are paid", likelihood: "medium", impact: "medium", mitigation: "Start with one regional chain and a sell-through target before adding a second." },
    { option: "B", risk: "Co-packer quality problems damage the café brand", likelihood: "low", impact: "high", mitigation: "Quality checks on every batch; contract terms that allow switching co-packers." },
    { option: "C", risk: "Competitors take South Florida growth while we stand still", likelihood: "medium", impact: "medium", mitigation: "Revisit growth options in 12 months with a stronger balance sheet." },
  ],
  stress_test: stress.map((s, i) => ({ option: OPTION_INPUTS[i].id, lowest_cash: Math.round(s.lowestCash), survives: s.survives })),
  red_flags: [`Option A in a recession leaves ${usd(sA.lowestCash)} in cash against ${usd(4_500_000)} of debt: no room for a second shock.`],
  key_findings: [
    `Test: revenue 15% below plan for 2 years, with 60% of costs falling with sales. All three options stay solvent.`,
    `None keeps the full three-month cushion of ${usd(sA.threeMonthsOfCosts)} in that test; Option B comes closest.`,
  ],
  confidence: "medium",
};

const market = {
  agent: "market-research" as const,
  option_scores: [
    { option: "A", score: 8, rationale: "Austin and Houston are large, fast-growing coffee markets, but national chains and strong local roasters are already there." },
    { option: "B", score: 6, rationale: "Packaged coffee is a big category, but shelf space is crowded and won mostly on price and promotions." },
    { option: "C", score: 2, rationale: "Opens no new market." },
  ],
  markets: [
    { option: "A", market_size: "Large metro markets (illustrative)", growth: "Above the national average", competitors: ["National chains", "Regional drive-thru chains", "Independent local roasters"], target_customer: "Young professionals and students", entry_difficulty: "Medium: good sites are contested and the brand is unknown there" },
    { option: "B", market_size: "Regional grocery coffee aisle (illustrative)", growth: "Steady; cold brew growing faster than bagged coffee", competitors: ["National coffee brands", "Store brands", "Other local roasters"], target_customer: "Existing café regulars buying for home", entry_difficulty: "Medium: slotting fees and a distributor are needed" },
    { option: "C", market_size: "No change", growth: "-", competitors: [], target_customer: "Existing customers", entry_difficulty: "None" },
  ],
  sources: [],
  key_findings: [
    "Cold brew is the fastest-growing part of the packaged coffee aisle.",
    "Coastline's loyal café customers are the most likely first grocery buyers.",
    "Sample report: in a live run this agent searches the web and cites a source for every figure.",
  ],
  confidence: "low" as const,
};

const operations = {
  agent: "operations" as const,
  option_scores: [
    { option: "A", score: 4, rationale: "Needs about 60 new hires, a regional manager and a Texas supply route; 9-10 months to the first opening." },
    { option: "B", score: 6, rationale: "A co-packer does the production; the hard part is distribution and grocery compliance." },
    { option: "C", score: 9, rationale: "Nothing to build; finance team handles the loan payoff." },
  ],
  plans: [
    { option: "A", hiring: ["1 regional manager", "5 café managers", "About 55 baristas"], supply_chain: ["Ship roasted beans from Florida or contract a Texas roaster", "New equipment vendor and service contracts"], months_to_first_revenue: 10, phases: ["Site search and leases (months 1-4)", "Build-out and hiring (months 5-9)", "First 2 cafés open (month 10)", "3 more cafés in year 2"], bottlenecks: ["Lease negotiations", "Hiring managers from out of state"] },
    { option: "B", hiring: ["1 grocery sales and category manager", "Part-time quality lead"], supply_chain: ["Contract a co-packer for bags and cold brew", "Distributor for grocery delivery", "Food-safety and labeling compliance"], months_to_first_revenue: 6, phases: ["Co-packer and packaging (months 1-3)", "Retailer pitch and slotting (months 3-5)", "First shelves (month 6)"], bottlenecks: ["Co-packer minimum order sizes", "Grocery buyer review cycles"] },
    { option: "C", hiring: [], supply_chain: [], months_to_first_revenue: 0, phases: ["Pay off $1.5M of the loan (month 1)"], bottlenecks: ["Check the loan for prepayment penalties"] },
  ],
  key_findings: ["Option B can reach shelves in about 6 months with 2 hires.", "Option A's timeline depends on leases we do not control."],
  confidence: "medium" as const,
};

const marketing = {
  agent: "marketing" as const,
  option_scores: [
    { option: "A", score: 8, rationale: "Cafés are the brand. Texas spreads the coastal story to new fans." },
    { option: "B", score: 6, rationale: "Puts the brand in homes, but a cheap-looking bag could dilute the café experience." },
    { option: "C", score: 5, rationale: "Neutral for the brand; no new story to tell." },
  ],
  campaigns: [
    { option: "A", audience: "Young professionals in Austin and Houston", channels: ["Instagram and TikTok", "Grand-opening events", "Local influencers"], message: "A taste of the Florida coast, now in Texas", cac_estimate: "$25-$40 per regular customer (estimate)", first_90_days: ["Pre-opening social buzz", "Free drink week", "Loyalty app sign-ups"] },
    { option: "B", audience: "Current café regulars, then grocery shoppers in Florida", channels: ["In-café displays and QR codes", "In-store sampling", "Email to loyalty members"], message: "Your Coastline morning, at home", cac_estimate: "$8-$15 per repeat buyer (estimate)", first_90_days: ["Launch in cafés first", "Sampling at the first chain", "Loyalty points for grocery purchases"] },
    { option: "C", audience: "Existing customers", channels: ["Loyalty program"], message: "No change", cac_estimate: "-", first_90_days: [] },
  ],
  key_findings: ["Option B reaches customers at the lowest cost because they already know the brand.", "Packaging design will decide whether B helps or hurts the brand."],
  confidence: "medium" as const,
};

const scores = [
  { option: "A", financial_return: 4, risk: 3, operational_readiness: 4, market_opportunity: 8, brand_fit: 8 },
  { option: "B", financial_return: 8, risk: 7, operational_readiness: 6, market_opportunity: 6, brand_fit: 6 },
  { option: "C", financial_return: 5, risk: 7, operational_readiness: 9, market_opportunity: 2, brand_fit: 5 },
].map((s) => ({ ...s, weighted_total: weightedTotal(s) }));

const decision: Decision = {
  recommended_option: "B",
  scores,
  conditions_for_success: [
    "Launch with one regional chain; add a second only after 6 months of sell-through above target.",
    "Approve the packaging design with the Marketing Director so the bag matches the café experience.",
    "Keep at least $1.5M in cash at all times; pause the second chain if cash drops below that.",
    "Revisit Texas in 18-24 months, funded by grocery profits rather than new debt.",
  ],
  overruled_disagreements: [
    { agent: "Marketing Director", their_view: "Texas cafés are the strongest brand move.", why_overruled: `True, but Texas does not pay back within 5 years and adds ${usd(1_500_000)} of debt. B builds brand awareness at lower risk and can fund Texas later.` },
    { agent: "Operations Lead", their_view: "Paying down debt is the easiest option to carry out.", why_overruled: "Easy to execute, but it earns less than our 10% hurdle rate and leaves growth to competitors." },
  ],
  confidence: "medium",
};

const debate: DebateEntry[] = [
  { from: "risk", to: "cfo", kind: "challenge", text: `Your Texas plan assumes new cafés hit 60% of mature sales in year 1. In an unknown market that is optimistic. If they ramp at 45% instead, year-1 losses grow and Texas falls even further from paying back.` },
  { from: "cfo", to: "risk", kind: "response", text: "Fair. I kept 60% because it matches how Coastline's last two Florida cafés ramped, but I agree Texas is less certain. It strengthens the case for opening 2 cafés first and deciding on the other 3 later." },
  { from: "marketing", to: "cfo", kind: "challenge", text: "The NPV ignores what Texas does for the brand. Five cafés in two of the fastest-growing cities would make Coastline a regional name, which also helps a future grocery launch." },
  { from: "cfo", to: "marketing", kind: "response", text: `I can't put a number on that, so I left it out. Even with half the build-out value counted at year 5, Texas is still ${usd(A.npv)} in NPV. The brand benefit would have to be worth more than that.` },
  { from: "operations", to: "market", kind: "challenge", text: "You rate the grocery market a 6, but who will actually stock us? Without a distributor relationship we could wait months for a buyer meeting." },
  { from: "market", to: "operations", kind: "response", text: "Agreed, that's the biggest unknown. Regional chains often add local brands that already have loyal customers. Our café sales data is our strongest pitch, so the first chain should be one near our cafés." },
  { from: "ceo", kind: "statement", text: `I'm recommending Option B. It's the only option with a positive NPV (${usd(B.npv)}), it keeps the most cash in a recession (${usd(sB.lowestCash)}), and it can fund Texas later. Marketing is right about Texas's brand value, so we revisit it in 18-24 months.` },
];

const [sa, sb, sc] = scores;
const memo = `# Board memo: ${COMPANY.name}

**Recommendation: Option B, launch a grocery product line,** starting with one regional chain.

| Option | Financial return | Risk | Ops readiness | Market | Brand fit | Weighted score |
| --- | --- | --- | --- | --- | --- | --- |
| A. Expand to Texas | ${sa.financial_return} | ${sa.risk} | ${sa.operational_readiness} | ${sa.market_opportunity} | ${sa.brand_fit} | **${sa.weighted_total}** |
| B. Grocery product line | ${sb.financial_return} | ${sb.risk} | ${sb.operational_readiness} | ${sb.market_opportunity} | ${sb.brand_fit} | **${sb.weighted_total}** |
| C. Pay down debt | ${sc.financial_return} | ${sc.risk} | ${sc.operational_readiness} | ${sc.market_opportunity} | ${sc.brand_fit} | **${sc.weighted_total}** |

Weights: financial return 35%, risk 25%, operational readiness 20%, market opportunity 10%, brand fit 10%.

## Why B

- Positive 5-year NPV of ${usd(B.npv)} and a ${pct(B.roi)} ROI on ${usd(B.totalInvestment)} invested; payback in about ${B.paybackMonths} months.
- In a recession test it keeps ${usd(sB.lowestCash)} in cash, the most of any option.
- It reaches shelves in about 6 months with 2 new hires.

## Three biggest risks

1. Slow sales lead grocers to drop the products after slotting fees are paid.
2. Co-packer quality problems damage the café brand.
3. Competitors expand in our markets while we focus on grocery.

## First 90 days: what to watch

- Co-packer signed and packaging approved by month 3.
- First chain's buyer meeting booked by month 3; shelves by month 6.
- Cash stays above $1.5M every month.

*Fictional company. Educational analysis generated by AI agents. Not professional financial, legal or investment advice.*
`;

export function demoResult(): AnalysisResult {
  return {
    id: "demo",
    isDemo: true,
    company: COMPANY,
    reports: { cfo, market, risk, operations, marketing },
    decision,
    debate,
    memo,
  };
}
