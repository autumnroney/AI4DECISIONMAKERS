/**
 * Server-only: runs the War Room on Claude Managed Agents and reads its results.
 *
 * Agent and environment IDs come from environment variables, or from claude-lock.json
 * (written by `ant apply agents`). Credentials: ANTHROPIC_API_KEY, or an `ant auth login` profile.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import path from "node:path";
import { agentKeyFrom } from "./agents";
import type { AgentKey, AnalysisResult, CompanyProfile, DebateEntry, FeedEvent } from "./types";

export function liveConfig(): { agentId: string; environmentId: string } | null {
  let agentId = process.env.CROSSROADS_CEO_AGENT_ID;
  let environmentId = process.env.CROSSROADS_WAR_ROOM_ENV_ID;
  if (!agentId || !environmentId) {
    try {
      const lock = JSON.parse(fs.readFileSync(path.join(process.cwd(), "claude-lock.json"), "utf8"));
      agentId ??= lock.resources?.["./agents/ceo/agent.md"]?.id;
      environmentId ??= lock.resources?.["./agents/ceo/environment.yaml"]?.id;
    } catch {
      // no lock file: live mode is off
    }
  }
  return agentId && environmentId ? { agentId, environmentId } : null;
}

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

const BUDGET_CENTS = process.env.BUDGET_CENTS ?? "500"; // $5.00 cap per analysis

export function promptFor(p: CompanyProfile): string {
  const money = (n: number) => `$${n.toLocaleString("en-US")}`;
  return [
    "Analyze this company and recommend one option.",
    "",
    `Company: ${p.name}`,
    `Industry: ${p.industry}`,
    `Location: ${p.location}${p.locations ? `, ${p.locations} locations` : ""}`,
    `Annual revenue: ${money(p.revenue)}`,
    `Operating margin: ${Math.round(p.operatingMargin * 1000) / 10}%`,
    `Cash: ${money(p.cash)}`,
    `Debt: ${money(p.debt)}`,
    "",
    "Options:",
    ...p.options.map((o) => `${o.id}. ${o.name}: ${o.description}`),
  ].join("\n");
}

export async function startAnalysis(profile: CompanyProfile): Promise<string> {
  const cfg = liveConfig();
  if (!cfg) throw new Error("Live analysis is not configured");
  const session = await anthropic().beta.sessions.create({
    agent: cfg.agentId,
    environment_id: cfg.environmentId,
    title: `Crossroads: ${profile.name}`.slice(0, 100),
    budget: { type: "limit", max_list_cost: { amount: BUDGET_CENTS, currency: "USD" } },
    metadata: { app: "crossroads" },
  });
  await anthropic().beta.sessions.events.send(session.id, {
    events: [{ type: "user.message", content: [{ type: "text", text: promptFor(profile) }] }],
  });
  return session.id;
}

const textOf = (content: Array<{ type: string }>) =>
  content.map((b) => ("text" in b ? String((b as { text: unknown }).text) : "")).join("\n").trim();

function describeTool(name: string, input: Record<string, unknown>): string {
  if (name === "web_search") return `searches the web: "${input.query}"`;
  if (name === "web_fetch") return `reads ${input.url}`;
  const target = input.file_path ?? input.path ?? input.pattern ?? input.command;
  const shown = target ? String(target).replace("/mnt/session/outputs/", "").slice(0, 90) : "";
  return `${name === "bash" ? "runs" : `uses ${name}`}${shown ? `: ${shown}` : ""}`;
}

type AnyEvent = { type: string; id?: string } & Record<string, unknown>;

/** Turns one Managed Agents event into a feed line, or null if it isn't worth showing. */
export function toFeed(ev: AnyEvent, threadAgent?: AgentKey): FeedEvent | null {
  const content = (ev.content as Array<{ type: string }>) ?? [];
  switch (ev.type) {
    case "user.message":
      return { kind: "task", from: "you", to: "ceo", text: textOf(content) };
    case "session.thread_created": {
      const key = agentKeyFrom(ev.agent_name as string);
      return key && key !== "ceo" ? { kind: "joined", from: key, text: "joined the room" } : null;
    }
    case "agent.thread_message_sent":
      return { kind: "task", from: "ceo", to: agentKeyFrom(ev.to_agent_name as string), text: textOf(content) };
    case "agent.thread_message_received":
      return { kind: "report", from: agentKeyFrom(ev.from_agent_name as string), to: "ceo", text: textOf(content) };
    case "agent.message":
      return threadAgent ? null : { kind: "lead", from: "ceo", to: "you", text: textOf(content) };
    case "agent.tool_use":
      return { kind: "tool", from: threadAgent ?? "ceo", text: describeTool(ev.name as string, (ev.input as Record<string, unknown>) ?? {}) };
    case "session.error":
      return { kind: "error", text: String((ev.error as { message?: string })?.message ?? "The session reported an error.") };
    case "session.status_idle": {
      const reason = (ev.stop_reason as { type?: string })?.type;
      if (reason === "requires_action") return null;
      if (reason === "budget_reached") return { kind: "error", text: `Stopped at the $${(Number(BUDGET_CENTS) / 100).toFixed(2)} budget for this analysis.` };
      return { kind: "done", from: "ceo", to: "you", text: "The War Room has finished." };
    }
    case "session.status_terminated":
      return { kind: "error", text: "The session ended unexpectedly." };
    default:
      return null;
  }
}

/** Past events of the main thread, oldest first (for a page that connects mid-run or reloads). */
export async function pastEvents(sessionId: string): Promise<AnyEvent[]> {
  const out: AnyEvent[] = [];
  for await (const ev of anthropic().beta.sessions.events.list(sessionId, { order: "asc" })) out.push(ev as unknown as AnyEvent);
  return out;
}

export const sessionStream = (sessionId: string) => anthropic().beta.sessions.events.stream(sessionId);
export const threadStream = (sessionId: string, threadId: string) =>
  anthropic().beta.sessions.threads.events.stream(threadId, { session_id: sessionId });

/** Downloads the files the agents wrote and assembles them. Returns null while nothing is written yet. */
export async function loadResults(sessionId: string): Promise<AnalysisResult | null> {
  const files = await anthropic().beta.files.list({ scope_id: sessionId, betas: ["managed-agents-2026-04-01"] });
  if (files.data.length === 0) return null;
  const read = async (id: string) => (await (await anthropic().beta.files.download(id)).text());
  const byName = new Map<string, string>();
  const debate: DebateEntry[] = [];
  for (const f of files.data) {
    const name = f.filename.split("/").pop()!;
    const isDebateFile = f.filename.includes("debate/") || (name.endsWith(".md") && name !== "debate.md" && name !== "board-memo.md");
    if (isDebateFile) {
      const from = agentKeyFrom(name.replace(".md", ""));
      if (from) debate.push({ from, kind: "statement", text: await read(f.id) });
      continue;
    }
    byName.set(name, await read(f.id));
  }
  const json = <T,>(name: string): T | undefined => {
    const raw = byName.get(name);
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  };
  const company = json<Record<string, unknown>>("company.json");
  const profile: CompanyProfile = {
    name: String(company?.name ?? "Your company"),
    industry: String(company?.industry ?? ""),
    location: String(company?.location ?? ""),
    revenue: Number(company?.revenue ?? company?.annual_revenue ?? 0),
    operatingMargin: Number(company?.operating_margin ?? company?.operatingMargin ?? 0),
    cash: Number(company?.cash ?? 0),
    debt: Number(company?.debt ?? 0),
    options: Array.isArray(company?.options) ? (company!.options as CompanyProfile["options"]) : [],
  };
  if (debate.length === 0 && byName.get("debate.md")) debate.push({ from: "ceo", kind: "statement", text: byName.get("debate.md")! });
  return {
    id: sessionId,
    isDemo: false,
    company: profile,
    reports: {
      cfo: json("cfo.json"),
      market: json("market-research.json"),
      risk: json("risk.json"),
      operations: json("operations.json"),
      marketing: json("marketing.json"),
    },
    decision: json("decision.json"),
    debate,
    memo: byName.get("board-memo.md"),
  };
}
