import { agent } from "@/lib/agents";
import type { AgentKey } from "@/lib/types";

/** A colored circle with the agent's initials: color plus letters, so it works for color-blind readers too. */
export function AgentAvatar({ k, size = "md" }: { k: AgentKey | "you"; size?: "sm" | "md" | "lg" }) {
  const dims = size === "sm" ? "h-6 w-6 text-[10px]" : size === "lg" ? "h-11 w-11 text-sm" : "h-8 w-8 text-xs";
  if (k === "you") {
    return <span className={`${dims} grid shrink-0 place-items-center rounded-full bg-slate-800 font-semibold text-white`}>You</span>;
  }
  const a = agent(k);
  return (
    <span aria-label={a.name} className={`${dims} ${a.color.dot} grid shrink-0 place-items-center rounded-full font-semibold text-white`}>
      {a.initials}
    </span>
  );
}

export function AgentName({ k }: { k: AgentKey | "you" }) {
  if (k === "you") return <span className="font-semibold text-slate-800">You</span>;
  const a = agent(k);
  return <span className={`font-semibold ${a.color.text}`}>{a.name}</span>;
}
