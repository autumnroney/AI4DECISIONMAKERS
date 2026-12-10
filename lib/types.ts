/** Shapes of the files the War Room agents write (see agents/<role>/agent.md). */

export type AgentKey = "ceo" | "cfo" | "market" | "risk" | "operations" | "marketing";
export type Confidence = "low" | "medium" | "high";

export interface OptionScore {
  option: string;
  score: number; // 1-10
  rationale: string;
}

interface ReportBase {
  option_scores: OptionScore[];
  key_findings: string[];
  assumptions?: string[];
  confidence: Confidence;
}

export interface CfoReport extends ReportBase {
  agent: "cfo";
  projections: {
    option: string;
    years: { year: number; revenue: number; operating_costs: number; investment: number; operating_profit: number; cash_flow: number; ending_cash: number }[];
    roi: number;
    payback_months: number | null;
    npv: number;
  }[];
}

export interface MarketReport extends ReportBase {
  agent: "market-research";
  markets: { option: string; market_size: string; growth: string; competitors: string[]; target_customer: string; entry_difficulty: string }[];
  sources: { claim: string; url: string; year: string }[];
}

export interface RiskReport extends ReportBase {
  agent: "risk";
  risks: { option: string; risk: string; likelihood: string; impact: string; mitigation: string }[];
  stress_test: { option: string; lowest_cash: number; survives: boolean }[];
  red_flags: string[];
}

export interface OperationsReport extends ReportBase {
  agent: "operations";
  plans: { option: string; hiring: string[]; supply_chain: string[]; months_to_first_revenue: number; phases: string[]; bottlenecks: string[] }[];
}

export interface MarketingReport extends ReportBase {
  agent: "marketing";
  campaigns: { option: string; audience: string; channels: string[]; message: string; cac_estimate: string; first_90_days: string[] }[];
}

export interface Decision {
  recommended_option: string;
  scores: {
    option: string;
    financial_return: number;
    risk: number;
    operational_readiness: number;
    market_opportunity: number;
    brand_fit: number;
    weighted_total: number;
  }[];
  conditions_for_success: string[];
  overruled_disagreements: { agent: string; their_view: string; why_overruled: string }[];
  confidence: Confidence;
}

export interface CompanyProfile {
  name: string;
  industry: string;
  location: string;
  locations?: number;
  revenue: number;
  operatingMargin: number;
  cash: number;
  debt: number;
  options: { id: string; name: string; description: string }[];
  fictional?: boolean;
}

export interface DebateEntry {
  from: AgentKey;
  to?: AgentKey;
  kind?: "challenge" | "response" | "statement";
  text: string; // markdown
}

/** Everything one War Room run produced. Missing reports are undefined (the run may have failed or is still going). */
export interface AnalysisResult {
  id: string;
  isDemo: boolean;
  company: CompanyProfile;
  reports: {
    cfo?: CfoReport;
    market?: MarketReport;
    risk?: RiskReport;
    operations?: OperationsReport;
    marketing?: MarketingReport;
  };
  decision?: Decision;
  debate: DebateEntry[];
  memo?: string; // markdown
}

/** One line of the live War Room feed. */
export interface FeedEvent {
  kind: "joined" | "task" | "report" | "tool" | "lead" | "status" | "done" | "error";
  from?: AgentKey | "you";
  to?: AgentKey | "you";
  text: string;
}
