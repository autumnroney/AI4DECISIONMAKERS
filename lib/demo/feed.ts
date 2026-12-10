/** A scripted replay of the demo War Room run, in the same form as the live feed. */
import type { FeedEvent } from "../types";
import { demoResult } from "./result";

export function demoFeed(): FeedEvent[] {
  const r = demoResult();
  const cfo = r.reports.cfo!;
  const B = cfo.projections.find((p) => p.option === "B")!;
  const debate: FeedEvent[] = r.debate.map((d) => ({
    kind: d.from === "ceo" ? "lead" : "report",
    from: d.from,
    to: d.to ?? "you",
    text: d.text,
  }));
  return [
    { kind: "task", from: "you", to: "ceo", text: "Analyze Coastline Coffee Co. and recommend one option: A. Expand to Texas, B. Grocery product line, C. Pay down debt." },
    { kind: "tool", from: "ceo", text: "writes the company file: company.json" },
    { kind: "joined", from: "cfo", text: "joined the room" },
    { kind: "task", from: "ceo", to: "cfo", text: "Build a 3-year projection for options A, B and C from company.json. Compute ROI, payback and NPV at 10% in Python. Write reports/cfo.json." },
    { kind: "joined", from: "market", text: "joined the room" },
    { kind: "task", from: "ceo", to: "market", text: "Size the market for each option: competitors, demand and entry difficulty, with a source for every figure. Write reports/market-research.json." },
    { kind: "joined", from: "operations", text: "joined the room" },
    { kind: "task", from: "ceo", to: "operations", text: "For each option: hiring, supply chain, months to first revenue and bottlenecks. Write reports/operations.json." },
    { kind: "joined", from: "marketing", text: "joined the room" },
    { kind: "task", from: "ceo", to: "marketing", text: "Score brand fit, estimate customer acquisition cost and outline a launch campaign per option. Write reports/marketing.json." },
    { kind: "tool", from: "market", text: 'searches the web: "Austin Houston specialty coffee shop market growth"' },
    { kind: "tool", from: "cfo", text: "runs models/cfo_model.py" },
    { kind: "tool", from: "market", text: 'searches the web: "cold brew grocery sales growth regional chains"' },
    { kind: "tool", from: "operations", text: "writes reports/operations.json" },
    { kind: "report", from: "cfo", to: "ceo", text: `Done. Only B has a positive 5-year NPV (+$${Math.round(B.npv / 1000)}k), ${Math.round(B.roi * 100)}% ROI, payback in ${B.payback_months} months. A does not pay back within 5 years. Report: reports/cfo.json.` },
    { kind: "joined", from: "risk", text: "joined the room" },
    { kind: "task", from: "ceo", to: "risk", text: "Read reports/cfo.json. List the top risks per option and stress-test the projections: revenue 15% below plan for 2 years. Write reports/risk.json." },
    { kind: "report", from: "operations", to: "ceo", text: "Done. B reaches shelves in about 6 months with 2 hires. A needs about 60 hires and 10 months to the first opening. Report: reports/operations.json." },
    { kind: "report", from: "marketing", to: "ceo", text: "Done. A is the strongest brand move; B reaches customers at the lowest cost. Report: reports/marketing.json." },
    { kind: "tool", from: "risk", text: "runs models/risk_stress_test.py" },
    { kind: "report", from: "market", to: "ceo", text: "Done. Texas is the biggest market opportunity; grocery shelves are crowded but cold brew is growing. Report: reports/market-research.json." },
    { kind: "report", from: "risk", to: "ceo", text: "Done. All options survive the recession test. A falls to under $1M of cash with $4.5M of debt, which is a red flag. Report: reports/risk.json." },
    { kind: "status", from: "ceo", text: "Debate round: each specialist reads the others' reports and may post one challenge and one response." },
    ...debate,
    { kind: "tool", from: "ceo", text: "computes the weighted scorecard and writes decision.json and board-memo.md" },
    { kind: "done", from: "ceo", to: "you", text: "Recommendation: Option B, launch a grocery product line with one regional chain. See the decision dashboard for the scorecard." },
  ];
}
