# agent-runtime — Conversion Factory Phase 1

The **runs-in-CI/executor** runtime (PRD §3.2). Never ships to the edge
(`.hlxignore` excludes `agent-runtime`). Holds the OAuth credential and the Claude
Agent SDK coordinator that turns an underperformance signal into a reviewable PR.

## The model: coordinator (main agent) + spoke subagents

```
                 ┌─────────────────────────────────────────┐
   trigger  ───▶ │  COORDINATOR  (main agent — owns control flow)
                 └───┬──────────┬──────────┬──────────┬─────┘   Task tool ↓
                  analyst → architect-theorist → builder → validator → pr-author
                     │           │              │          │           │
            observation.md  hypothesis.md   variant code  verdict.md  pr-body.md
                     └──────── shared store: cycles/<id>/ on the branch ────────┘
```

- **Coordinator = the main agent** (`src/coordinator.ts`, the `query()` call). Its
  orchestration instructions are `prompts/coordinator.md`, loaded as the system
  prompt. It forms a theory, then dispatches the spokes **in sequence** via the
  **Task** tool, checking each artifact before proceeding. It owns control flow
  (stop on empty gap; loop builder↔validator once on a guardrail fail).
- **Spokes = filesystem subagents** in `../.claude/agents/` (`analyst`,
  `architect-theorist`, `builder`, `validator`, `pr-author`). Discovered because
  `settingSources: ['project']` + `cwd = repo root` (the agent-sdk-subagents-poc
  learning). Subagents cannot spawn subagents — which is exactly why the hub is the
  main agent and the spokes are leaves.
- **Shared store = the branch.** Every spoke reads/writes markdown under
  `cycles/<cycle-id>/`. No message bus; the branch is the working memory (PRD §2.2).
- **CRO lens library** the Analyst surveys: `../.claude/skills/cro-*/SKILL.md`
  (each lens is its own discoverable skill, e.g. `cro-cta-clarity`).

## Setup

Credentials live in a single shared, gitignored `.env` at this folder's root
(`agent-runtime/.env`). Both `.env` and `.env.example` are gitignored.

```bash
cp .env.example .env          # then paste your CLAUDE_CODE_OAUTH_TOKEN
npm install                   # in agent-runtime/
```

`CLAUDE_CODE_OAUTH_TOKEN` comes from `claude setup-token` (Claude Pro/Max). This is
how we authenticate the SDK — an OAuth token, not an API key. `ANTHROPIC_API_KEY`
works as a fallback. Optional `MODEL` overrides the default (`sonnet`).

## Run

```bash
npm run smoke                 # cheap: verifies auth + lists discovered subagents
npm run cycle                 # full Phase 1 cycle on the default block (hero)
npm run cycle -- columns      # target a different block
npm run cycle -- hero --model opus     # heavier model for the analyst-driven cycle
npm run cycle -- hero --open-pr        # also let pr-author open the PR via gh
npm run cycle -- hero --max-turns 120  # raise the turn ceiling
```

Outputs land in `../cycles/<cycle-id>/`:
`cycle.md` (coordinator log) · `observation.md` · `hypothesis.md` · `verdict.md` ·
`pr-body.md`, plus the variant code edits under `blocks/<block>/` and the registry
entry in `scripts/experimentation/registry.js`.

## What the agents target on the edge side

The thin foundation the Builder writes against (these DO ship to the edge):

- `scripts/experimentation/registry.js` — the active-experiment switch.
- `scripts/experimentation/variant-selector.js` — eager per-visitor bucketing,
  body-class set, RUM tag, fail-safe to baseline. Wired into `loadEager`.
- `blocks/<block>/<block>.variants.css` — class-gated variant payload.
- `blocks/<block>/<block>.manifest.json` — objective + guardrails.

## Boundary (do-no-harm credential wall)

- `agent-runtime/` and `cycles/` are in `.hlxignore` → never served to the edge.
- `.env` / `.env.example` are gitignored → the token is never committed.
- `node_modules/` and `dist/` are gitignored.
- The edge code (`scripts/experimentation/*`, `blocks/*`) ships and is lint-gated;
  it never imports anything from `agent-runtime/`.

## Reference POCs

`reference/` holds the three validated Agent SDK OAuth POCs (chat-cli,
agent-sdk-skills-poc, agent-sdk-subagents-poc) this runtime is built from. See
`reference/README.md`.
