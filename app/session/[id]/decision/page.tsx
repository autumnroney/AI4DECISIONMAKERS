import Link from "next/link";
import { CashChart, ScoreChart } from "@/components/Charts";
import { NotReady } from "@/components/NotReady";
import { AgentAvatar } from "@/components/AgentBadge";
import { getResult } from "@/lib/results";
import { CRITERIA, weightedTotal } from "@/lib/scoring";
import { usd, pct } from "@/lib/agents";

export default async function DecisionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const state = await getResult(id);
  if (state.status !== "ok") return <NotReady id={id} state={state} />;
  const { decision, company, reports } = state.result;
  if (!decision) return <NotReady id={id} state={{ status: "pending" }} />;

  const optionName = (oid: string) => company.options.find((o) => o.id === oid)?.name ?? `Option ${oid}`;
  // Recompute every weighted total in code, so the scorecard always matches the published weights.
  const scored = decision.scores.map((s) => ({ ...s, total: weightedTotal(s) }));
  const recommended = scored.find((s) => s.option === decision.recommended_option);
  const rec = reports.cfo?.projections.find((p) => p.option === decision.recommended_option);
  const stress = reports.risk?.stress_test.find((s) => s.option === decision.recommended_option);

  const options = company.options.length ? company.options : scored.map((s) => ({ id: s.option, name: `Option ${s.option}`, description: "" }));
  const cashRows = reports.cfo
    ? [0, 1, 2, 3].map((y) => {
        const row: Record<string, number | string> = { label: y === 0 ? "Today" : `Year ${y}` };
        for (const p of reports.cfo!.projections) row[p.option] = y === 0 ? company.cash : p.years[y - 1]?.ending_cash ?? 0;
        return row;
      })
    : null;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border-2 border-indigo-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <AgentAvatar k="ceo" size="lg" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">The CEO recommends</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">
              Option {decision.recommended_option}: {optionName(decision.recommended_option)}
            </h2>
            <p className="mt-2 text-slate-700">
              Weighted score <b>{recommended?.total}</b> out of 10
              {rec && <> · 5-year NPV <b>{usd(rec.npv)}</b> · ROI <b>{pct(rec.roi)}</b></>}
              {rec?.payback_months != null && <> · payback in <b>{rec.payback_months} months</b></>}
              {stress && <> · recession-test cash low <b>{usd(stress.lowest_cash, 2)}</b></>}
            </p>
            <p className="mt-1 text-sm text-slate-500">Confidence: {decision.confidence}</p>
          </div>
        </div>
        <div className="no-print mt-5 flex flex-wrap gap-3">
          <Link href={`/session/${id}/memo`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Open the board memo (print or save as PDF)
          </Link>
          <Link href={`/session/${id}/debate`} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">
            Read the debate
          </Link>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold">Weighted score by option</h3>
          <p className="text-sm text-slate-600">Out of 10, using the weights in the scorecard below.</p>
          <ScoreChart data={scored.map((s) => ({ option: s.option, name: `${s.option}. ${optionName(s.option)}`, total: s.total }))} recommended={decision.recommended_option} />
        </section>
        {cashRows && (
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold">Cash in the bank, next 3 years</h3>
            <p className="text-sm text-slate-600">From the CFO&apos;s projections, before any recession.</p>
            <CashChart rows={cashRows} options={options} />
          </section>
        )}
      </div>

      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="font-semibold">Scorecard</h3>
        <table className="mt-3 w-full min-w-[40rem] text-sm">
          <thead>
            <tr>
              <th className="border-b border-slate-300 py-2 pr-4 text-left font-semibold">Criterion (weight) · scored by</th>
              {scored.map((s) => (
                <th key={s.option} className="border-b border-slate-300 py-2 pr-4 text-left font-semibold">{s.option}. {optionName(s.option)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CRITERIA.map((c) => (
              <tr key={c.key}>
                <td className="border-b border-slate-200 py-2 pr-4">{c.label} ({pct(c.weight)}) · <span className="text-slate-500">{c.from}</span></td>
                {scored.map((s) => (
                  <td key={s.option} className="border-b border-slate-200 py-2 pr-4">{s[c.key]}</td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="py-2 pr-4 font-semibold">Weighted total</td>
              {scored.map((s) => (
                <td key={s.option} className={`py-2 pr-4 font-bold ${s.option === decision.recommended_option ? "text-indigo-700" : ""}`}>{s.total}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold">Conditions for success</h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
            {decision.conditions_for_success.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold">Disagreements the CEO overruled</h3>
          <ul className="mt-3 space-y-3 text-sm">
            {decision.overruled_disagreements.map((d, i) => (
              <li key={i}>
                <p><b>{d.agent}:</b> {d.their_view}</p>
                <p className="mt-1 text-slate-600">CEO: {d.why_overruled}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
