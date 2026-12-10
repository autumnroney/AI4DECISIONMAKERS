/**
 * Crossroads finance model. Pure functions, no AI: every number the site shows
 * for a projection comes from here, so it can be tested and checked by hand.
 *
 * All figures are pre-tax and in US dollars. Year 1 is the first year after the decision.
 */

export interface CompanyBase {
  revenue: number; // current annual revenue
  operatingMargin: number; // 0.10 = 10%
  growthRate: number; // annual growth of the existing business
  cash: number;
  debt: number;
  interestRate: number; // on existing debt
}

export interface OptionInput {
  id: string; // "A", "B", "C"
  name: string;
  /** Extra revenue from the option in each projection year. */
  incrementalRevenue: number[];
  /** Operating margin earned on that extra revenue, per year. */
  incrementalMargin: number[];
  /** One-time spending (build-outs, equipment, launch costs), per year. */
  investment: number[];
  /** New borrowing taken on, per year. */
  newDebt: number[];
  newDebtRate: number;
  /** Extra debt principal repaid from cash, per year. */
  debtPaydown: number[];
  /** Value left at the end of the NPV horizon (retired debt, equipment), counted once in the final year. */
  residualValue: number;
}

export interface YearRow {
  year: number;
  revenue: number;
  operatingProfit: number;
  interest: number;
  investment: number;
  cashFlow: number;
  endingCash: number;
  endingDebt: number;
}

export interface OptionResult {
  option: string;
  name: string;
  years: YearRow[];
  /** Incremental cash flow vs. doing nothing, per year (projection years only). */
  incrementalCashFlow: number[];
  totalInvestment: number;
  npv: number;
  roi: number; // over the NPV horizon, 0.25 = 25%
  paybackMonths: number | null; // null = not paid back within the horizon
  lowestCash: number;
}

export const DEFAULT_DISCOUNT_RATE = 0.1;
export const NPV_HORIZON_YEARS = 5; // projection years, then the final projection year's run-rate carried forward

const at = (xs: number[], i: number) => xs[i] ?? 0;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Projects the company with one option applied. Pass an option with all zeros for "do nothing". */
export function project(base: CompanyBase, option: OptionInput, years = 3): YearRow[] {
  const rows: YearRow[] = [];
  let cash = base.cash;
  let oldDebt = base.debt;
  let newDebt = 0;
  for (let t = 0; t < years; t++) {
    const baseRevenue = base.revenue * Math.pow(1 + base.growthRate, t + 1);
    const incRevenue = at(option.incrementalRevenue, t);
    const operatingProfit = baseRevenue * base.operatingMargin + incRevenue * at(option.incrementalMargin, t);
    const paydown = Math.min(at(option.debtPaydown, t), oldDebt);
    // Interest on the opening balance; a paydown or new loan in year t affects interest from year t on.
    oldDebt -= paydown;
    newDebt += at(option.newDebt, t);
    const interest = oldDebt * base.interestRate + newDebt * option.newDebtRate;
    const investment = at(option.investment, t);
    const cashFlow = operatingProfit - interest - investment - paydown + at(option.newDebt, t);
    cash += cashFlow;
    rows.push({
      year: t + 1,
      revenue: baseRevenue + incRevenue,
      operatingProfit,
      interest,
      investment,
      cashFlow,
      endingCash: cash,
      endingDebt: oldDebt + newDebt,
    });
  }
  return rows;
}

export const doNothing = (years = 3): OptionInput => ({
  id: "baseline",
  name: "Do nothing",
  incrementalRevenue: Array(years).fill(0),
  incrementalMargin: Array(years).fill(0),
  investment: Array(years).fill(0),
  newDebt: Array(years).fill(0),
  newDebtRate: 0,
  debtPaydown: Array(years).fill(0),
  residualValue: 0,
});

/** Net present value of a series of yearly cash flows, the first one a year from now. */
export function npv(rate: number, flows: number[]): number {
  return flows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + rate, i + 1), 0);
}

/** Months until cumulative cash flow turns positive, interpolating within a year. */
export function paybackMonths(flows: number[]): number | null {
  let cumulative = 0;
  for (let i = 0; i < flows.length; i++) {
    const before = cumulative;
    cumulative += flows[i];
    if (before < 0 && cumulative >= 0) return Math.round((i + -before / flows[i]) * 12);
    if (i === 0 && before === 0 && cumulative >= 0) return 0;
  }
  return null;
}

/**
 * Full analysis of one option against "do nothing": projection, NPV, ROI and payback.
 * Debt principal moves are financing, not returns: incremental cash flow counts the option's
 * extra profit, its investment and the change in interest. Retired debt or remaining assets
 * come back through residualValue in the last horizon year.
 */
export function analyzeOption(
  base: CompanyBase,
  option: OptionInput,
  { years = 3, discountRate = DEFAULT_DISCOUNT_RATE, horizon = NPV_HORIZON_YEARS } = {},
): OptionResult {
  const rows = project(base, option, years);
  const baseline = project(base, doNothing(years), years);
  const incremental = rows.map((r, i) => {
    const extraProfit = r.operatingProfit - baseline[i].operatingProfit;
    const extraInterest = r.interest - baseline[i].interest;
    return extraProfit - extraInterest - r.investment;
  });
  // Carry the last projection year's run-rate (without investment) to the horizon.
  const last = years - 1;
  const runRate = incremental[last] + rows[last].investment;
  const horizonFlows = [...incremental];
  while (horizonFlows.length < horizon) horizonFlows.push(runRate);
  horizonFlows[horizon - 1] += option.residualValue;
  // Cash put into a debt paydown is committed up front (year 1) and comes back through residualValue.
  const flows = horizonFlows.map((f, i) => (i === 0 ? f - sum(option.debtPaydown) : f));

  // Money committed: investment plus debt repaid. Net gain over the horizon is the sum of the flows,
  // which already subtract the investment and paydown, so ROI = net gain / money committed.
  const committed = sum(option.investment) + sum(option.debtPaydown);
  return {
    option: option.id,
    name: option.name,
    years: rows,
    incrementalCashFlow: incremental,
    totalInvestment: committed,
    npv: npv(discountRate, flows),
    roi: committed > 0 ? sum(flows) / committed : 0,
    paybackMonths: paybackMonths(flows),
    lowestCash: Math.min(...rows.map((r) => r.endingCash)),
  };
}

/**
 * Recession stress test, as the Risk Officer runs it: revenue falls below plan for the first
 * years, and only the variable share of costs (coffee, cups, hourly staff) falls with it;
 * rent, salaries and loan payments stay the same.
 */
export function stressTest(
  base: CompanyBase,
  option: OptionInput,
  { revenueShock = 0.15, variableCostShare = 0.6, shockYears = 2, years = 3 } = {},
) {
  const rows = project(base, option, years);
  let cash = base.cash;
  const stressed = rows.map((r, i) => {
    const shock = i < shockYears ? revenueShock : 0;
    const planCosts = r.revenue - r.operatingProfit;
    const revenue = r.revenue * (1 - shock);
    const costs = planCosts * (1 - variableCostShare * shock);
    const operatingProfit = revenue - costs;
    const cashFlow = r.cashFlow - r.operatingProfit + operatingProfit;
    cash += cashFlow;
    return { year: r.year, revenue, operatingProfit, cashFlow, endingCash: cash };
  });
  const threeMonthsOfCosts = (base.revenue * (1 - base.operatingMargin)) / 4;
  const lowestCash = Math.min(...stressed.map((s) => s.endingCash));
  return {
    years: stressed,
    lowestCash,
    threeMonthsOfCosts,
    survives: lowestCash >= 0, // the company can still pay its bills
    keepsCushion: lowestCash >= threeMonthsOfCosts, // and keeps three months of costs in the bank
  };
}
