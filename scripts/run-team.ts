/**
 * Run a Crossroads agent team and print the conversation between the agents live.
 *
 *   npm run war-room                         # Coastline Coffee demo (agents/ceo/kickoff.yaml)
 *   npm run war-room -- "Your own prompt"    # any question for the CEO's team
 *   npm run build-team -- "Your prompt"      # the Project Lead's build team
 *
 * Needs: `ant apply` already run (agent IDs come from claude-lock.json) and credentials
 * (`ant auth login`, or ANTHROPIC_API_KEY). Each run is capped by a session budget.
 */
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const TEAMS = {
  "war-room": { lead: "CEO", agent: "./agents/ceo/agent.md", env: "./agents/ceo/environment.yaml", kickoff: "agents/ceo/kickoff.yaml" },
  build: { lead: "Project Lead", agent: "./agents/project-lead/agent.md", env: "./agents/project-lead/environment.yaml", kickoff: null },
} as const;

const BUDGET_CENTS = process.env.BUDGET_CENTS ?? "500"; // $5.00 cap per run; raise it for bigger jobs

const team = process.argv[2] as keyof typeof TEAMS;
if (!(team in TEAMS)) throw new Error('Usage: tsx scripts/run-team.ts <war-room|build> "prompt"');
const cfg = TEAMS[team];
const LEAD = cfg.lead;

// The prompt: from the command line, or the team's demo kickoff.
let prompt = process.argv.slice(3).join(" ").trim();
if (!prompt) {
  if (!cfg.kickoff) throw new Error('Give the build team a prompt, for example: npm run build-team -- "Plan week 1"');
  prompt = parse(fs.readFileSync(cfg.kickoff, "utf8")).events[0].content[0].text;
}

// IDs written by `ant apply`.
const lock = JSON.parse(fs.readFileSync("claude-lock.json", "utf8"));
const idFor = (p: string): string => {
  const id = lock.resources?.[p]?.id;
  if (!id) throw new Error(`${p} is not in claude-lock.json - run "ant apply agents" first`);
  return id;
};

// Pretty printing: one color per agent.
const COLORS = [36, 33, 35, 32, 34, 91, 92, 93, 94, 95, 96];
const colorOf = new Map<string, number>();
const paint = (name: string, text: string) => {
  if (!colorOf.has(name)) colorOf.set(name, COLORS[colorOf.size % COLORS.length]);
  return `\x1b[${colorOf.get(name)}m${text}\x1b[0m`;
};
const short = (name?: string | null) => (name ?? "?").replace("Crossroads ", "");
const textOf = (content: Array<{ type: string }>) =>
  content.map((b) => ("text" in b ? String((b as { text: unknown }).text) : `[${b.type}]`)).join("\n");
const indent = (s: string) => s.split("\n").map((line) => "    " + line).join("\n");
const describeTool = (name: string, input: Record<string, unknown>) => {
  if (name === "web_search") return `searches the web: "${input.query}"`;
  if (name === "web_fetch") return `reads ${input.url}`;
  const target = input.file_path ?? input.path ?? input.pattern ?? input.command;
  return `uses ${name}${target ? `: ${String(target).slice(0, 100)}` : ""}`;
};

const client = new Anthropic();

// Each teammate works in its own thread; follow it to show its searches and tool calls.
const followed = new Set<string>();
async function followThread(sessionId: string, threadId: string, agentName: string) {
  if (followed.has(threadId)) return;
  followed.add(threadId);
  const who = short(agentName);
  const stream = await client.beta.sessions.threads.events.stream(threadId, { session_id: sessionId });
  for await (const ev of stream) {
    if (ev.type === "agent.tool_use") console.log(paint(who, `  ${who} ${describeTool(ev.name, ev.input)}`));
    if (ev.type === "session.thread_status_idle" || ev.type === "session.thread_status_terminated") break;
  }
}

async function main() {
  const session = await client.beta.sessions.create({
    agent: idFor(cfg.agent),
    environment_id: idFor(cfg.env),
    title: `Crossroads ${team}: ${prompt.slice(0, 60)}`,
    budget: { type: "limit", max_list_cost: { amount: BUDGET_CENTS, currency: "USD" } },
  });
  console.log(`Session ${session.id}  (budget $${(Number(BUDGET_CENTS) / 100).toFixed(2)})`);
  console.log(`Watch it in the Console: https://platform.claude.com/workspaces/default/agents/sessions/${session.id}\n`);
  console.log(paint("You", `You -> ${LEAD}:\n${indent(prompt)}\n`));

  // Stream-first: open the stream, then send the message.
  const stream = await client.beta.sessions.events.stream(session.id);
  await client.beta.sessions.events.send(session.id, {
    events: [{ type: "user.message", content: [{ type: "text", text: prompt }] }],
  });

  loop: for await (const ev of stream) {
    switch (ev.type) {
      case "session.thread_created":
        console.log(paint(short(ev.agent_name), `+ ${short(ev.agent_name)} joined the room`));
        followThread(session.id, ev.session_thread_id, ev.agent_name).catch(() => {});
        break;
      case "agent.thread_message_sent": // the lead hands a task or follow-up to a teammate
        console.log(paint(LEAD, `\n${LEAD} -> ${short(ev.to_agent_name)}:\n${indent(textOf(ev.content))}\n`));
        break;
      case "agent.thread_message_received": // a teammate reports back to the lead
        console.log(paint(short(ev.from_agent_name), `\n${short(ev.from_agent_name)} -> ${LEAD}:\n${indent(textOf(ev.content))}\n`));
        break;
      case "agent.message": // the lead talking to you
        console.log(paint(LEAD, `\n${LEAD} -> You:\n${indent(textOf(ev.content))}\n`));
        break;
      case "agent.tool_use":
        console.log(paint(LEAD, `  ${LEAD} ${describeTool(ev.name, ev.input)}`));
        if (ev.evaluated_permission === "ask") {
          // Nobody is watching this run to approve a risky call, so decline it and let the agent adapt.
          await client.beta.sessions.events.send(session.id, {
            events: [{ type: "user.tool_confirmation", tool_use_id: ev.id, result: "deny" }],
          });
          console.log(`  (declined a call that needed approval: ${ev.name})`);
        }
        break;
      case "session.status_idle":
        if (ev.stop_reason.type === "requires_action") break;
        console.log(`\n--- finished (${ev.stop_reason.type}) ---`);
        break loop;
      case "session.status_terminated":
        console.log("\n--- session terminated ---");
        break loop;
    }
  }

  // Download what the agents wrote to /mnt/session/outputs/.
  const outDir = path.join("outputs", session.id);
  fs.mkdirSync(outDir, { recursive: true });
  for (let attempt = 0; attempt < 3; attempt++) {
    const files = await client.beta.files.list({ scope_id: session.id, betas: ["managed-agents-2026-04-01"] });
    if (files.data.length === 0) {
      await new Promise((r) => setTimeout(r, 2000));
      continue;
    }
    for (const f of files.data) {
      const dest = path.join(outDir, f.filename);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const resp = await client.beta.files.download(f.id);
      fs.writeFileSync(dest, Buffer.from(await resp.arrayBuffer()));
    }
    console.log(`Saved ${files.data.length} output files to ${outDir}/`);
    break;
  }
  const final = await client.beta.sessions.retrieve(session.id);
  const cost = final.usage?.list_cost;
  if (cost) console.log(`Cost at list price: $${(Number(cost.amount) / 100).toFixed(2)}`);
}

main().catch((err) => {
  if (err instanceof Anthropic.AuthenticationError) console.error("Not signed in: run `ant auth login` or set ANTHROPIC_API_KEY.");
  else if (err instanceof Anthropic.APIError) console.error(`API error ${err.status}: ${err.message}`);
  else console.error(err);
  process.exit(1);
});
