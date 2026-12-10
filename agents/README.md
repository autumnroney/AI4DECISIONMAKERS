# Crossroads agents

Fifteen Claude Managed Agents in two teams. Each folder holds one agent: `agent.md` has the settings at the top and the system prompt below them.

## War Room team (analyzes a company's growth options)

| Agent | Model | Role |
| --- | --- | --- |
| `ceo/` | Claude Opus 5.5 | Coordinator. Delegates to the five specialists, runs the debate, scores the options and writes the board memo |
| `cfo/` | Claude Sonnet 5.5 | 3-year projection, ROI, NPV and payback, all computed in Python |
| `market-research-analyst/` | Claude Sonnet 5.5 | Market size, competitors and demand, with a cited source for every figure |
| `risk-officer/` | Claude Sonnet 5.5 | Top risks and a recession stress test of the CFO's numbers |
| `operations-lead/` | Claude Sonnet 5.5 | Hiring, supply chain and time to launch |
| `marketing-director/` | Claude Sonnet 5.5 | Brand fit, customer acquisition cost and a launch campaign |

Sandbox: `ceo/environment.yaml` (open internet access). Demo prompt: `ceo/kickoff.yaml` (Coastline Coffee Co.).

## Build Team (builds the Crossroads website)

| Agent | Model | Role |
| --- | --- | --- |
| `project-lead/` | Claude Opus 5.5 | Coordinator. Plans the 8-week build, assigns work and guards the MVP scope |
| `finance-analyst/` | Claude Sonnet 5.5 | Scenario numbers, TypeScript finance model and tests |
| `prompt-engineer/` | Claude Sonnet 5.5 | War Room prompts, JSON formats and the debate design |
| `web-developer/` | Claude Sonnet 5.5 | Next.js pages, API route and dashboard |
| `ux-designer/` | Claude Sonnet 5.5 | Layouts, agent identities and the design system |
| `qa-reviewer/` | Claude Sonnet 5.5 | Tests and content checks (does not edit app code) |
| `finance-advisor/` | Claude Sonnet 5.5 | Read-only reviewer playing a finance professor or CPA |
| `industry-advisor/` | Claude Sonnet 5.5 | Read-only reviewer playing an experienced café owner |
| `legal-advisor/` | Claude Sonnet 5.5 | Read-only reviewer of the disclaimer and privacy wording |

Sandbox: `project-lead/environment.yaml` (open internet access).

## What every agent can do

- **Search the web and read pages** (`web_search`, `web_fetch`). They run their own searches and must cite the URL and date for any fact they use.
- **Work with files in a sandbox.** Specialists write their reports to `/mnt/session/outputs/`, and teammates read each other's files there.
- **Talk to each other through their coordinator.** The CEO or Project Lead sends each teammate a task. The teammate works in its own thread and reports back. The CEO also runs a debate round where specialists challenge each other's reports.
- **Run workflows.** A coordinator can start a workflow run that spreads a large job across many agents at once, such as analyzing several companies. Every agent in a run uses tokens, so each session has a spending cap. To turn workflows off, set `workflows: {type: disabled}` in `ceo/agent.md` or `project-lead/agent.md`.

The agents cannot use Claude in Chrome. That extension controls the Chrome browser on your own computer, and these agents run in Anthropic's cloud. Web search and web fetch give them their own way to look things up.

## Setup (one time)

1. Install the `ant` command-line tool (version 1.40.0 or later): see https://platform.claude.com/docs/en/home.
2. Sign in:

   ```bash
   ant auth login
   ```

   Or set `ANTHROPIC_API_KEY` to a key from the Claude Console.
3. Preview what will be created (this changes nothing):

   ```bash
   ant apply --dry-run agents
   ```

4. Create the 2 sandboxes and 15 agents. This writes `claude-lock.json` at the repo root; commit that file.

   ```bash
   ant apply agents
   ```

5. Install the script's packages:

   ```bash
   npm install
   ```

## Watch the agents talk

```bash
npm run war-room
```

```bash
npm run war-room -- "Your own question for the CEO"
```

```bash
npm run build-team -- "Your question for the Project Lead"
```

The terminal prints, in color per agent:

- `CEO -> CFO`: a task or follow-up the coordinator sends.
- `CFO -> CEO`: a teammate's report back.
- `Market Research Analyst searches the web: "..."`: each teammate's own searches and file work.
- `CEO -> You`: the coordinator's answer.

Files the agents wrote are saved to `outputs/<session-id>/`. The terminal also prints a Console link that shows the same session, thread by thread.

Each run stops at $5.00 of usage. To raise or lower the cap, set `BUDGET_CENTS`, for example `BUDGET_CENTS=1000` for $10.
