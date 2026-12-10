"use client";

import { useState } from "react";
import { AGENTS, usd, pct } from "@/lib/agents";
import type { AnalysisResult, OptionScore } from "@/lib/types";
import { AgentAvatar } from "./AgentBadge";

const SPECIALISTS = AGENTS.filter((a) => a.reportKey);

function Scores({ scores, label }: { scores: OptionScore[]; label: string }) {
  return (
    <div>
      <h3 className="font-semibold">{label}</h3>
      <ul className="mt-3 space-y-3">
        {scores.map((s) => (
          <li key={s.option} className="grid gap-1 sm:grid-cols-[3rem_10rem_1fr] sm:items-start">
            <span className="font-semibold">{s.option}</span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-24 rounded-full bg-slate-200" aria-hidden>
                <span className="block h-2.5 rounded-full bg-slate-700" style={{ width: `${s.score * 10}%` }} />
              </span>
              <span className="text-sm font-semibold">{s.score}/10</span>
            </span>
            <span className="text-sm text-slate-700">{s.rationale}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function List({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
        {items.map((x, i) => <li key={i}>{x}</li>)}
      </ul>
    </div>
  );
}

const th = "border-b border-slate-300 py-2 pr-4 text-left font-semibold";
const td = "border-b border-slate-200 py-2 pr-4 align-top";

export function ReportTabs({ result }: { result: AnalysisResult }) {
  const [active, setActive] = useState(SPECIALISTS[0].key);
  const a = SPECIALISTS.find((s) => s.key === active)!;
  const r = result.reports;
  const report = r[a.reportKey!];

  return (
    <div>
      <div role="tablist" aria-label="Agent reports" className="flex flex-wrap gap-2">
        {SPECIALISTS.map((s) => (
          <button
            key={s.key}
            role="tab"
            aria-selected={s.key === active}
            onClick={() => setActive(s.key)}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${
              s.key === active ? `${s.color.border} ${s.color.bg} ${s.color.text}` : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <AgentAvatar k={s.key} size="sm" />
            {s.name}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-6 space-y-8 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <AgentAvatar k={a.key} size="lg" />
          <div>
            <h2 className={`text-xl font-semibold ${a.color.text}`}>{a.name} report</h2>
            <p className="text-sm text-slate-600">{a.role}</p>
            {report && <p className="mt-1 text-xs text-slate-500">Confidence: {report.confidence}</p>}
          </div>
        </div>

        {!report && <p className="text-slate-600">This agent has not written its report yet.</p>}
        {report && <Scores scores={report.option_scores} label="Score for each option" />}
        {report && <List title="Key findings" items={report.key_findings} />}

        {active === "cfo" && r.cfo && (
          <div className="space-y-6">
            {r.cfo.projections.map((p) => (
              <div key={p.option} className="overflow-x-auto">
                <h3 className="font-semibold">
                  Option {p.option}: NPV {usd(p.npv)} · ROI {pct(p.roi)} · payback {p.payback_months === null ? "not within 5 years" : `${p.payback_months} months`}
                </h3>
                <table className="mt-2 w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr><th className={th}>Year</th><th className={th}>Revenue</th><th className={th}>Operating profit</th><th className={th}>Investment</th><th className={th}>Cash flow</th><th className={th}>Ending cash</th></tr>
                  </thead>
                  <tbody>
                    {p.years.map((y) => (
                      <tr key={y.year}>
                        <td className={td}>{y.year}</td><td className={td}>{usd(y.revenue, 2)}</td><td className={td}>{usd(y.operating_profit, 2)}</td>
                        <td className={td}>{y.investment ? usd(y.investment, 2) : "-"}</td><td className={td}>{usd(y.cash_flow, 2)}</td><td className={td}>{usd(y.ending_cash, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <List title="Assumptions" items={r.cfo.assumptions} />
          </div>
        )}

        {active === "market" && r.market && (
          <div className="space-y-6">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead><tr><th className={th}>Option</th><th className={th}>Market</th><th className={th}>Growth</th><th className={th}>Competitors</th><th className={th}>Entry difficulty</th></tr></thead>
                <tbody>
                  {r.market.markets.map((m) => (
                    <tr key={m.option}>
                      <td className={td}>{m.option}</td><td className={td}>{m.market_size}</td><td className={td}>{m.growth}</td>
                      <td className={td}>{m.competitors.join(", ") || "-"}</td><td className={td}>{m.entry_difficulty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3 className="font-semibold">Sources</h3>
              {r.market.sources.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">No web sources in this sample report. In a live run the agent cites a source for every figure.</p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {r.market.sources.map((s, i) => (
                    <li key={i}>
                      {s.claim} (<a className="text-indigo-700 underline" href={s.url} target="_blank" rel="noreferrer">{new URL(s.url).hostname}</a>, {s.year})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {active === "risk" && r.risk && (
          <div className="space-y-6">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead><tr><th className={th}>Option</th><th className={th}>Risk</th><th className={th}>Likelihood</th><th className={th}>Impact</th><th className={th}>Mitigation</th></tr></thead>
                <tbody>
                  {r.risk.risks.map((x, i) => (
                    <tr key={i}><td className={td}>{x.option}</td><td className={td}>{x.risk}</td><td className={td}>{x.likelihood}</td><td className={td}>{x.impact}</td><td className={td}>{x.mitigation}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h3 className="font-semibold">Recession stress test: lowest cash balance</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {r.risk.stress_test.map((s) => (
                  <li key={s.option}>Option {s.option}: {usd(s.lowest_cash, 2)} · {s.survives ? "stays solvent" : "runs out of cash"}</li>
                ))}
              </ul>
            </div>
            <List title="Red flags" items={r.risk.red_flags} />
          </div>
        )}

        {active === "operations" && r.operations && (
          <div className="grid gap-4 md:grid-cols-3">
            {r.operations.plans.map((p) => (
              <div key={p.option} className="rounded-lg border border-slate-200 p-4 text-sm">
                <p className="font-semibold">Option {p.option} · {p.months_to_first_revenue ? `${p.months_to_first_revenue} months to first revenue` : "immediate"}</p>
                <div className="mt-3 space-y-3">
                  <List title="Hiring" items={p.hiring} />
                  <List title="Supply chain" items={p.supply_chain} />
                  <List title="Phases" items={p.phases} />
                  <List title="Bottlenecks" items={p.bottlenecks} />
                </div>
              </div>
            ))}
          </div>
        )}

        {active === "marketing" && r.marketing && (
          <div className="grid gap-4 md:grid-cols-3">
            {r.marketing.campaigns.map((c) => (
              <div key={c.option} className="rounded-lg border border-slate-200 p-4 text-sm">
                <p className="font-semibold">Option {c.option}</p>
                <p className="mt-2"><span className="text-slate-500">Message:</span> {c.message}</p>
                <p className="mt-1"><span className="text-slate-500">Audience:</span> {c.audience}</p>
                <p className="mt-1"><span className="text-slate-500">Cost per customer:</span> {c.cac_estimate}</p>
                <div className="mt-3 space-y-3">
                  <List title="Channels" items={c.channels} />
                  <List title="First 90 days" items={c.first_90_days} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
