import Link from "next/link";
import { AGENTS } from "@/lib/agents";
import { AgentAvatar } from "@/components/AgentBadge";

const STEPS = [
  { title: "Describe the company", text: "Revenue, margin, cash, debt, and two to four options you are weighing." },
  { title: "Five specialists analyze it", text: "CFO, Market Research, Risk, Operations and Marketing each write a report, at the same time." },
  { title: "They debate", text: "Each specialist reads the others' work and challenges what it disagrees with." },
  { title: "The CEO decides", text: "A weighted scorecard, a 3-year cash projection and a one-page board memo." },
];

export default function Home() {
  return (
    <div>
      <section className="bg-white border-b border-slate-200">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">An AI war room for growth decisions</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
              Six AI executives. One recommendation.
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              Should a company expand, launch a new product, or pay down debt? Crossroads puts the question to a team of AI agents,
              lets them argue it out, and gives you a board-ready answer with the numbers behind it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/session/demo" className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">
                Watch the Coastline Coffee demo
              </Link>
              <Link href="/analyze" className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-800 hover:bg-slate-50">
                Analyze your own company
              </Link>
            </div>
            <p className="mt-3 text-sm text-slate-500">The demo is free and takes about a minute.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm font-semibold text-slate-700">The demo question</p>
            <p className="mt-1 text-slate-900">
              <span className="font-semibold">Coastline Coffee Co.</span> runs 12 cafés in South Florida ($9M revenue, $2.5M cash, $3M debt).
              Its options:
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="rounded-lg bg-white p-3 shadow-sm"><b>A.</b> Expand to Texas with 5 new cafés</li>
              <li className="rounded-lg bg-white p-3 shadow-sm"><b>B.</b> Launch a grocery product line</li>
              <li className="rounded-lg bg-white p-3 shadow-sm"><b>C.</b> Pay down $1.5M of debt</li>
            </ul>
            <p className="mt-3 text-xs text-slate-500">Fictional company, invented for the demo.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold tracking-tight">Meet the war room</h2>
        <p className="mt-2 text-slate-600">Each agent has one job and its own point of view, so they disagree in useful ways.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((a) => (
            <div key={a.key} className={`rounded-xl border bg-white p-5 ${a.color.border}`}>
              <div className="flex items-center gap-3">
                <AgentAvatar k={a.key} size="lg" />
                <div>
                  <p className={`font-semibold ${a.color.text}`}>{a.name}</p>
                  <p className="text-xs text-slate-500">{a.viewpoint}</p>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-700">{a.role}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-2xl font-bold tracking-tight">How it works</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-xl border border-slate-200 p-5">
                <span className="text-sm font-semibold text-indigo-600">Step {i + 1}</span>
                <p className="mt-1 font-semibold">{s.title}</p>
                <p className="mt-2 text-sm text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-slate-600">
            Financial math (ROI, NPV, payback and the recession stress test) is done in code, not by the AI, so the numbers can be checked.
            The agents run on Claude Managed Agents and can search the web for current market data.
          </p>
        </div>
      </section>
    </div>
  );
}
