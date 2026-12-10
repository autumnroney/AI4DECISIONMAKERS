import "server-only";
import { demoResult } from "./demo/result";
import { liveConfig, loadResults } from "./live";
import type { AnalysisResult } from "./types";

export type ResultState =
  | { status: "ok"; result: AnalysisResult }
  | { status: "pending" } // the run hasn't written its files yet
  | { status: "unavailable"; reason: string };

/** Loads a War Room run: the built-in demo, or a live Managed Agents session. */
export async function getResult(id: string): Promise<ResultState> {
  if (id === "demo") return { status: "ok", result: demoResult() };
  if (!liveConfig()) return { status: "unavailable", reason: "Live analysis is not set up on this server." };
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return { status: "unavailable", reason: "That analysis does not exist." };
  try {
    const result = await loadResults(id);
    return result ? { status: "ok", result } : { status: "pending" };
  } catch {
    return { status: "unavailable", reason: "Could not load this analysis from the Claude API." };
  }
}
