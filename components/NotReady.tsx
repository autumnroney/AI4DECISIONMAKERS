import Link from "next/link";
import type { ResultState } from "@/lib/results";

export function NotReady({ id, state }: { id: string; state: Exclude<ResultState, { status: "ok" }> }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
      {state.status === "pending" ? (
        <>
          <p className="text-lg font-semibold">The War Room is still working.</p>
          <p className="mt-2 text-slate-600">Reports appear here once the agents have written them.</p>
          <Link href={`/session/${id}`} className="mt-4 inline-block font-medium text-indigo-700 underline">Watch the War Room live</Link>
        </>
      ) : (
        <>
          <p className="text-lg font-semibold">{state.reason}</p>
          <Link href="/session/demo" className="mt-4 inline-block font-medium text-indigo-700 underline">See the Coastline Coffee demo</Link>
        </>
      )}
    </div>
  );
}
