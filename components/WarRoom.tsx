"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AGENTS } from "@/lib/agents";
import { demoFeed } from "@/lib/demo/feed";
import type { AgentKey, FeedEvent } from "@/lib/types";
import { AgentAvatar, AgentName } from "./AgentBadge";
import { Markdown } from "./Markdown";

type Status = "waiting" | "working" | "done";

/** Each agent's status, worked out from the feed so far. */
function statuses(feed: FeedEvent[]): Record<AgentKey, Status> {
  const s = Object.fromEntries(AGENTS.map((a) => [a.key, "waiting"])) as Record<AgentKey, Status>;
  for (const f of feed) {
    if (f.kind === "task" && f.to === "ceo") s.ceo = "working";
    if (f.kind === "task" && f.to && f.to !== "you" && f.to !== "ceo") s[f.to] = "working";
    if ((f.kind === "joined" || f.kind === "tool") && f.from && f.from !== "you" && s[f.from] === "waiting") s[f.from] = "working";
    if (f.kind === "report" && f.from && f.from !== "you" && f.to === "ceo") s[f.from] = "done";
    if (f.kind === "done") for (const k of Object.keys(s) as AgentKey[]) s[k] = "done";
  }
  return s;
}

const STATUS_STYLE: Record<Status, string> = {
  waiting: "bg-slate-100 text-slate-500",
  working: "bg-amber-100 text-amber-800",
  done: "bg-emerald-100 text-emerald-800",
};

function FeedLine({ f }: { f: FeedEvent }) {
  if (f.kind === "tool" || f.kind === "joined") {
    return (
      <li className="feed-in flex items-center gap-2 pl-11 text-xs text-slate-500">
        {f.from && f.from !== "you" && <AgentAvatar k={f.from} size="sm" />}
        <span>{f.from && <AgentName k={f.from} />} {f.text}</span>
      </li>
    );
  }
  if (f.kind === "status") {
    return <li className="feed-in rounded-lg bg-indigo-50 px-4 py-2 text-center text-sm font-medium text-indigo-800">{f.text}</li>;
  }
  if (f.kind === "error") {
    return <li role="alert" className="feed-in rounded-lg bg-rose-50 px-4 py-2 text-sm text-rose-800">{f.text}</li>;
  }
  const from = f.from ?? "ceo";
  return (
    <li className={`feed-in flex gap-3 ${f.kind === "done" ? "rounded-xl border-2 border-emerald-300 bg-emerald-50 p-3" : ""}`}>
      <AgentAvatar k={from} />
      <div className="min-w-0 flex-1 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm">
          <AgentName k={from} />
          {f.to && (
            <>
              <span className="text-slate-400"> to </span>
              <AgentName k={f.to} />
            </>
          )}
        </p>
        <div className="mt-1 text-sm text-slate-800">
          <Markdown>{f.text}</Markdown>
        </div>
      </div>
    </li>
  );
}

export function WarRoom({ id }: { id: string }) {
  const isDemo = id === "demo";
  const script = useMemo(() => (isDemo ? demoFeed() : []), [isDemo]);
  const [feed, setFeed] = useState<FeedEvent[]>([]);
  const [run, setRun] = useState(0); // bump to replay the demo
  const [speed, setSpeed] = useState(1);
  const bottom = useRef<HTMLDivElement>(null);

  // Demo: replay the scripted run, pausing longer on longer messages.
  useEffect(() => {
    if (!isDemo) return;
    setFeed([]);
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      if (i >= script.length) return;
      const f = script[i++];
      setFeed((prev) => [...prev, f]);
      const pause = f.kind === "tool" || f.kind === "joined" ? 500 : 900 + Math.min(f.text.length * 12, 2600);
      timer = setTimeout(next, pause / speed);
    };
    timer = setTimeout(next, 400);
    return () => clearTimeout(timer);
  }, [isDemo, script, run, speed]);

  // Live: server-sent events. The server replays history on every (re)connect, so start fresh each time.
  useEffect(() => {
    if (isDemo) return;
    const es = new EventSource(`/api/sessions/${id}/stream`);
    es.onopen = () => setFeed([]);
    es.onmessage = (msg) => {
      const f = JSON.parse(msg.data) as FeedEvent;
      setFeed((prev) => [...prev, f]);
      if (f.kind === "done") es.close();
    };
    return () => es.close();
  }, [id, isDemo]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [feed.length]);

  const status = statuses(feed);
  const finished = feed.some((f) => f.kind === "done");

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <aside className="space-y-3 lg:sticky lg:top-4 lg:self-start">
        {AGENTS.map((a) => (
          <div key={a.key} className={`flex items-center gap-3 rounded-xl border bg-white p-3 ${status[a.key] === "working" ? a.color.border : "border-slate-200"}`}>
            <AgentAvatar k={a.key} />
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold ${a.color.text}`}>{a.name}</p>
              <p className="truncate text-xs text-slate-500">{a.viewpoint}</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status[a.key]]}`}>
              {status[a.key] === "working" ? "Working" : status[a.key] === "done" ? "Done" : "Waiting"}
            </span>
          </div>
        ))}
        {isDemo && (
          <div className="no-print flex flex-wrap items-center gap-2 pt-2 text-sm">
            <button onClick={() => setRun((r) => r + 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium hover:bg-slate-50">
              Replay
            </button>
            <button onClick={() => setSpeed((s) => (s === 1 ? 3 : 1))} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium hover:bg-slate-50">
              {speed === 1 ? "Speed up" : "Normal speed"}
            </button>
          </div>
        )}
      </aside>

      <section aria-label="War Room conversation" aria-live="polite">
        {feed.length === 0 && <p className="text-slate-500">{isDemo ? "The War Room is assembling..." : "Connecting to the War Room..."}</p>}
        <ol className="space-y-3">
          {feed.map((f, i) => (
            <FeedLine key={i} f={f} />
          ))}
        </ol>
        <div ref={bottom} />
        {finished && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/session/${id}/decision`} className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">
              See the decision
            </Link>
            <Link href={`/session/${id}/reports`} className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold hover:bg-slate-50">
              Read the agent reports
            </Link>
          </div>
        )}
        {isDemo && (
          <p className="mt-6 text-xs text-slate-500">
            This is a replay of a sample run. The CFO and Risk Officer numbers come from the site&apos;s finance model; the other messages are
            sample text. A live analysis shows your own agents&apos; messages as they happen.
          </p>
        )}
      </section>
    </div>
  );
}
