/**
 * Server-sent events for the War Room page: replays what already happened in the session,
 * then streams new events live, including each specialist's own searches and tool calls.
 */
import { agentKeyFrom } from "@/lib/agents";
import { liveConfig, pastEvents, sessionStream, threadStream, toFeed } from "@/lib/live";
import type { AgentKey, FeedEvent } from "@/lib/types";

export const dynamic = "force-dynamic";

type AnyEvent = { type: string; id?: string } & Record<string, unknown>;

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!liveConfig() || !/^[A-Za-z0-9_-]+$/.test(id)) return new Response("Not found", { status: 404 });

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {}
      };
      req.signal.addEventListener("abort", close);
      const send = (f: FeedEvent) => {
        if (!closed) controller.enqueue(encoder.encode(`data: ${JSON.stringify(f)}\n\n`));
      };

      const seen = new Set<string>();
      const followed = new Set<string>();
      const follow = async (threadId: string, key: AgentKey) => {
        if (followed.has(threadId)) return;
        followed.add(threadId);
        try {
          const stream = await threadStream(id, threadId);
          for await (const raw of stream) {
            if (closed) break;
            const ev = raw as unknown as AnyEvent;
            if (ev.type === "agent.tool_use") {
              const f = toFeed(ev, key);
              if (f) send(f);
            }
            if (ev.type === "session.thread_status_idle" || ev.type === "session.thread_status_terminated") break;
          }
        } catch {
          // a thread stream ending early only loses tool-call detail
        }
      };
      // Returns true when the run is over.
      const handle = (ev: AnyEvent): boolean => {
        if (ev.id) {
          if (seen.has(ev.id)) return false;
          seen.add(ev.id);
        }
        if (ev.type === "session.thread_created") {
          const key = agentKeyFrom(ev.agent_name as string);
          if (key && key !== "ceo") follow(ev.session_thread_id as string, key);
        }
        const f = toFeed(ev);
        if (f) send(f);
        return f?.kind === "done" || f?.kind === "error";
      };

      try {
        // Stream first, then history, so nothing falls between the two.
        const live = await sessionStream(id);
        let finished = false;
        for (const ev of await pastEvents(id)) if (handle(ev)) finished = true;
        if (!finished) {
          for await (const raw of live) {
            if (closed || handle(raw as unknown as AnyEvent)) break;
          }
        }
      } catch {
        send({ kind: "error", text: "Lost the connection to the War Room. Reload the page to reconnect." });
      }
      close();
    },
  });

  return new Response(body, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" },
  });
}
