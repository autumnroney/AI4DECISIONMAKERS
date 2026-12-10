/**
 * Coastline Coffee Co.: the fictional demo company. Every figure here is invented for the class demo.
 * The option assumptions are the CFO's inputs; the finance model turns them into projections.
 */
import type { CompanyBase, OptionInput } from "../finance";

export const COMPANY = {
  name: "Coastline Coffee Co.",
  industry: "Specialty coffee cafés",
  location: "South Florida",
  locations: 12,
  revenue: 9_000_000,
  operatingMargin: 0.1,
  cash: 2_500_000,
  debt: 3_000_000,
  options: [
    { id: "A", name: "Expand to Texas", description: "Open 5 cafés in Austin and Houston over 2 years." },
    { id: "B", name: "Grocery product line", description: "Sell bagged coffee and cold brew in regional grocery chains." },
    { id: "C", name: "Pay down debt", description: "Keep 12 cafés and use $1.5M of cash to retire part of the bank loan." },
  ],
  fictional: true,
};

export const BASE: CompanyBase = {
  revenue: COMPANY.revenue,
  operatingMargin: COMPANY.operatingMargin,
  growthRate: 0.03,
  cash: COMPANY.cash,
  debt: COMPANY.debt,
  interestRate: 0.07,
};

const CAFE_REVENUE = 750_000; // a mature café: $9M / 12 cafés

export const OPTION_INPUTS: OptionInput[] = [
  {
    id: "A",
    name: "Expand to Texas",
    // 2 cafés open in year 1 at 60% of mature sales, 3 more in year 2; year-2 cafés reach 90% in year 3.
    incrementalRevenue: [2 * CAFE_REVENUE * 0.6, 2 * CAFE_REVENUE * 0.9 + 3 * CAFE_REVENUE * 0.6, 2 * CAFE_REVENUE + 3 * CAFE_REVENUE * 0.9],
    incrementalMargin: [-0.04, 0.07, 0.14], // pre-opening costs and a new regional manager weigh on years 1 and 2
    investment: [1_200_000, 1_800_000, 0], // $600k build-out per café
    newDebt: [0, 1_500_000, 0],
    newDebtRate: 0.08,
    debtPaydown: [0, 0, 0],
    residualValue: 1_500_000, // equipment and leaseholds at about half of build-out cost after 5 years
  },
  {
    id: "B",
    name: "Grocery product line",
    incrementalRevenue: [800_000, 1_800_000, 2_600_000],
    incrementalMargin: [-0.02, 0.11, 0.15],
    investment: [650_000, 250_000, 0], // co-packer setup, packaging, slotting fees, launch marketing; a second chain in year 2
    newDebt: [0, 0, 0],
    newDebtRate: 0,
    debtPaydown: [0, 0, 0],
    residualValue: 0,
  },
  {
    id: "C",
    name: "Pay down debt",
    incrementalRevenue: [0, 0, 0],
    incrementalMargin: [0, 0, 0],
    investment: [0, 0, 0],
    newDebt: [0, 0, 0],
    newDebtRate: 0,
    debtPaydown: [1_500_000, 0, 0],
    residualValue: 1_500_000, // the retired loan: $1.5M less debt at the end
  },
];
