import type { AgentKey } from "./types";

export interface AgentInfo {
  key: AgentKey;
  name: string; // as shown on the site
  agentName: string; // the Managed Agent's name (agents/<dir>/agent.md)
  initials: string;
  role: string;
  viewpoint: string;
  /** Tailwind classes, written out in full so Tailwind keeps them. */
  color: { text: string; bg: string; border: string; dot: string; hex: string };
  reportKey?: "cfo" | "market" | "risk" | "operations" | "marketing";
}

export const AGENTS: AgentInfo[] = [
  {
    key: "ceo", name: "CEO", agentName: "Crossroads CEO", initials: "CE",
    role: "Runs the debate, scores every option and makes the final call.",
    viewpoint: "Balanced decision-maker",
    color: { text: "text-indigo-700", bg: "bg-indigo-50", border: "border-indigo-300", dot: "bg-indigo-600", hex: "#4f46e5" },
  },
  {
    key: "cfo", name: "CFO", agentName: "Crossroads CFO", initials: "FO", reportKey: "cfo",
    role: "3-year projections, ROI, NPV and payback, computed in code.",
    viewpoint: "Numbers first",
    color: { text: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-300", dot: "bg-emerald-600", hex: "#059669" },
  },
  {
    key: "market", name: "Market Research", agentName: "Crossroads Market Research Analyst", initials: "MR", reportKey: "market",
    role: "Market size, competitors and customer demand, with sources.",
    viewpoint: "Evidence from the market",
    color: { text: "text-sky-700", bg: "bg-sky-50", border: "border-sky-300", dot: "bg-sky-600", hex: "#0284c7" },
  },
  {
    key: "risk", name: "Risk Officer", agentName: "Crossroads Risk Officer", initials: "RO", reportKey: "risk",
    role: "Top risks and a recession stress test of the CFO's numbers.",
    viewpoint: "Deliberately cautious",
    color: { text: "text-rose-700", bg: "bg-rose-50", border: "border-rose-300", dot: "bg-rose-600", hex: "#e11d48" },
  },
  {
    key: "operations", name: "Operations", agentName: "Crossroads Operations Lead", initials: "OP", reportKey: "operations",
    role: "Hiring, supply chain and time to launch.",
    viewpoint: "Can we actually do it?",
    color: { text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-300", dot: "bg-amber-500", hex: "#d97706" },
  },
  {
    key: "marketing", name: "Marketing", agentName: "Crossroads Marketing Director", initials: "MK", reportKey: "marketing",
    role: "Brand fit, cost to win customers and the launch campaign.",
    viewpoint: "Growth-minded, protects the brand",
    color: { text: "text-fuchsia-700", bg: "bg-fuchsia-50", border: "border-fuchsia-300", dot: "bg-fuchsia-600", hex: "#c026d3" },
  },
];

export const agent = (key: AgentKey) => AGENTS.find((a) => a.key === key)!;

/** Maps a Managed Agent name (or a role file name like "market-research") to its key. */
export function agentKeyFrom(name?: string | null): AgentKey | undefined {
  if (!name) return undefined;
  const n = name.toLowerCase();
  if (n.includes("ceo")) return "ceo";
  if (n.includes("cfo")) return "cfo";
  if (n.includes("market research") || n.includes("market-research")) return "market";
  if (n.includes("risk")) return "risk";
  if (n.includes("operations")) return "operations";
  if (n.includes("marketing")) return "marketing";
  return undefined;
}

export const OPTION_COLORS = ["#4f46e5", "#059669", "#d97706", "#e11d48"]; // A, B, C, D

export const usd = (n: number, digits = 1) => {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(digits)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}k`;
  return `${sign}$${Math.round(abs)}`;
};
export const pct = (n: number) => `${Math.round(n * 100)}%`;
