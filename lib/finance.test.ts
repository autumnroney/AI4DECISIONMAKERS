import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeOption, doNothing, npv, paybackMonths, project, type CompanyBase, type OptionInput } from "./finance.ts";
import { weightedTotal } from "./scoring.ts";

const near = (a: number, b: number, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

// Simple company: no growth, so every number can be checked by hand.
const base: CompanyBase = { revenue: 1_000_000, operatingMargin: 0.1, growthRate: 0, cash: 500_000, debt: 1_000_000, interestRate: 0.07 };

test("npv discounts each flow by its year", () => {
  near(npv(0.1, [110, 121]), 200);
});

test("payback interpolates months within the year it turns positive", () => {
  assert.equal(paybackMonths([-100, 50, 100]), 30); // cumulative -100, -50, +50: halfway through year 3
  assert.equal(paybackMonths([-100, -50]), null);
});

test("do nothing: profit minus interest flows into cash", () => {
  const [y1] = project(base, doNothing());
  near(y1.operatingProfit, 100_000);
  near(y1.interest, 70_000);
  near(y1.endingCash, 530_000);
});

test("debt paydown: ROI equals the interest saved over the horizon, counted once", () => {
  const payDown: OptionInput = { ...doNothing(), id: "C", name: "Pay down", debtPaydown: [500_000, 0, 0], residualValue: 500_000 };
  const r = analyzeOption(base, payDown);
  // 35,000 interest saved a year for 5 years = 175,000 on 500,000 committed.
  near(r.roi, 0.35, 0.0001);
  near(r.years[0].endingCash, 500_000 + 100_000 - 35_000 - 500_000);
});

test("investment: NPV and ROI from extra profit", () => {
  const invest: OptionInput = {
    ...doNothing(), id: "A", name: "Invest",
    investment: [100_000, 0, 0], incrementalRevenue: [200_000, 200_000, 200_000], incrementalMargin: [0.2, 0.2, 0.2],
  };
  const r = analyzeOption(base, invest);
  // Flows: -60,000 then 40,000 for years 2-5. Net gain 100,000 on 100,000 = 100% ROI.
  near(r.roi, 1, 0.0001);
  near(r.npv, -60_000 / 1.1 + 40_000 / 1.21 + 40_000 / 1.331 + 40_000 / 1.4641 + 40_000 / 1.61051);
  assert.equal(r.paybackMonths, 30); // -60k, -20k, +20k: halfway through year 3
});

test("weighted total uses the business plan weights", () => {
  assert.equal(weightedTotal({ financial_return: 10, risk: 10, operational_readiness: 10, market_opportunity: 10, brand_fit: 10 }), 10);
  assert.equal(weightedTotal({ financial_return: 8, risk: 6, operational_readiness: 7, market_opportunity: 5, brand_fit: 9 }), 7.1); // 2.8 + 1.5 + 1.4 + 0.5 + 0.9
});
