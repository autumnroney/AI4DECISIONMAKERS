import { AgentAvatar, AgentName } from "@/components/AgentBadge";
import { Markdown } from "@/components/Markdown";
import { NotReady } from "@/components/NotReady";
import { getResult } from "@/lib/results";

export default async function DebatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const state = await getResult(id);
  if (state.status !== "ok") return <NotReady id={id} state={state} />;
  const { debate } = state.result;

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="text-xl font-semibold">The debate</h2>
      <p className="mt-1 text-sm text-slate-600">
        After writing their reports, each specialist read the others&apos; work and could post one challenge and one response.
      </p>
      {debate.length === 0 && <p className="mt-6 text-slate-600">No debate posts yet.</p>}
      <ol className="mt-6 space-y-4">
        {debate.map((d, i) => {
          const isReply = d.kind === "response";
          return (
            <li key={i} className={`flex gap-3 ${isReply ? "ml-10" : ""}`}>
              <AgentAvatar k={d.from} />
              <div className={`min-w-0 flex-1 rounded-xl p-4 shadow-sm ring-1 ${d.from === "ceo" ? "bg-indigo-50 ring-indigo-200" : "bg-white ring-slate-200"}`}>
                <p className="text-sm">
                  <AgentName k={d.from} />
                  {d.to && (
                    <>
                      <span className="text-slate-400"> {d.kind === "challenge" ? "challenges" : "responds to"} </span>
                      <AgentName k={d.to} />
                    </>
                  )}
                  {d.from === "ceo" && <span className="text-slate-400"> closes the debate</span>}
                </p>
                <div className="mt-2 text-sm text-slate-800">
                  <Markdown>{d.text}</Markdown>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
