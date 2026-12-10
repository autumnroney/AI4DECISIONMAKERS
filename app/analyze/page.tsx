"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Option = { name: string; description: string };
const LETTERS = ["A", "B", "C", "D"];

const EXAMPLE = {
  name: "Coastline Coffee Co.",
  industry: "Specialty coffee cafés",
  location: "South Florida",
  locations: "12",
  revenue: "9000000",
  margin: "10",
  cash: "2500000",
  debt: "3000000",
  options: [
    { name: "Expand to Texas", description: "Open 5 cafés in Austin and Houston over 2 years." },
    { name: "Grocery product line", description: "Sell bagged coffee and cold brew in regional grocery chains." },
    { name: "Pay down debt", description: "Keep 12 cafés and use $1.5M of cash to retire part of the bank loan." },
  ],
};

const EMPTY = { name: "", industry: "", location: "", locations: "", revenue: "", margin: "", cash: "", debt: "", options: [{ name: "", description: "" }, { name: "", description: "" }] };

export default function AnalyzePage() {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notConfigured, setNotConfigured] = useState(false);

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });
  const setOption = (i: number, key: keyof Option, value: string) =>
    setForm({ ...form, options: form.options.map((o, j) => (j === i ? { ...o, [key]: value } : o)) });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const profile = {
      name: form.name.trim(),
      industry: form.industry.trim(),
      location: form.location.trim(),
      locations: form.locations ? Number(form.locations) : undefined,
      revenue: Number(form.revenue),
      operatingMargin: Number(form.margin) / 100,
      cash: Number(form.cash),
      debt: Number(form.debt),
      options: form.options.map((o, i) => ({ id: LETTERS[i], name: o.name.trim(), description: o.description.trim() })),
    };
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(profile) });
      const data = await res.json();
      if (res.status === 503) setNotConfigured(true);
      else if (!res.ok) setError(data.error ?? "Something went wrong starting the analysis.");
      else router.push(`/session/${data.id}`);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";
  const label = "block text-sm font-medium text-slate-700";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Analyze a company</h1>
      <p className="mt-2 text-slate-600">
        Describe the company and the options it is weighing. The War Room takes a few minutes and costs at most $5 in AI usage.
      </p>
      <button type="button" onClick={() => setForm(EXAMPLE)} className="mt-4 text-sm font-medium text-indigo-700 underline">
        Fill in the Coastline Coffee example
      </button>

      <form onSubmit={submit} className="mt-6 space-y-8">
        <fieldset className="rounded-xl border border-slate-200 bg-white p-5">
          <legend className="px-1 font-semibold">Company profile</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>Company name<input required className={input} value={form.name} onChange={set("name")} /></label>
            <label className={label}>Industry<input required className={input} value={form.industry} onChange={set("industry")} placeholder="e.g. Specialty coffee cafés" /></label>
            <label className={label}>Location<input required className={input} value={form.location} onChange={set("location")} placeholder="e.g. South Florida" /></label>
            <label className={label}>Number of locations<input type="number" min="0" className={input} value={form.locations} onChange={set("locations")} /></label>
            <label className={label}>Annual revenue ($)<input required type="number" min="0" className={input} value={form.revenue} onChange={set("revenue")} /></label>
            <label className={label}>Operating margin (%)<input required type="number" step="0.1" className={input} value={form.margin} onChange={set("margin")} /></label>
            <label className={label}>Cash ($)<input required type="number" min="0" className={input} value={form.cash} onChange={set("cash")} /></label>
            <label className={label}>Debt ($)<input required type="number" min="0" className={input} value={form.debt} onChange={set("debt")} /></label>
          </div>
        </fieldset>

        <fieldset className="rounded-xl border border-slate-200 bg-white p-5">
          <legend className="px-1 font-semibold">Options (2 to 4)</legend>
          <div className="space-y-4">
            {form.options.map((o, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[2rem_1fr]">
                <span className="mt-2 grid h-7 w-7 place-items-center rounded-full bg-slate-800 text-xs font-bold text-white">{LETTERS[i]}</span>
                <div className="grid gap-2">
                  <input required aria-label={`Option ${LETTERS[i]} name`} className={input} placeholder="Short name, e.g. Expand to Texas" value={o.name} onChange={(e) => setOption(i, "name", e.target.value)} />
                  <input required aria-label={`Option ${LETTERS[i]} description`} className={input} placeholder="What it involves" value={o.description} onChange={(e) => setOption(i, "description", e.target.value)} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-3 text-sm">
            {form.options.length < 4 && (
              <button type="button" className="font-medium text-indigo-700" onClick={() => setForm({ ...form, options: [...form.options, { name: "", description: "" }] })}>+ Add an option</button>
            )}
            {form.options.length > 2 && (
              <button type="button" className="font-medium text-slate-600" onClick={() => setForm({ ...form, options: form.options.slice(0, -1) })}>Remove the last option</button>
            )}
          </div>
        </fieldset>

        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        {notConfigured && (
          <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Live analysis is not set up on this server yet.</p>
            <p className="mt-1">
              It needs the War Room agents created with <code>ant apply agents</code> and a Claude API key in <code>.env.local</code>
              (see the README). Meanwhile, the <Link href="/session/demo" className="underline">Coastline Coffee demo</Link> shows a full run.
            </p>
          </div>
        )}

        <button disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {busy ? "Starting the War Room..." : "Start the War Room"}
        </button>
      </form>
    </div>
  );
}
