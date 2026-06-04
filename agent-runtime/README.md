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
npm run cycle                 # full Phase 1 cycle on hero, in an isolated worktree
npm run cycle -- columns      # target a different block
npm run cycle -- hero --no-worktree    # run in-place on the current branch instead
npm run cycle -- hero --model opus     # heavier model for the analyst-driven cycle
npm run cycle -- hero --open-pr        # also let pr-author open the PR via gh
npm run cycle -- hero --max-turns 120  # raise the turn ceiling
```

Outputs land in `<work-root>/cycles/<cycle-id>/`:
`cycle.md` (coordinator log) · `observation.md` · `hypothesis.md` · `verdict.md` ·
`pr-body.md` · **`trace.jsonl` + `trace.md`** (the run's tool/skill/cost timeline) ·
**`control.png` + `variant.png`** (the visual check), plus the variant code edits under
`blocks/<block>/` and the registry entry in `scripts/experimentation/registry.js`.

### Isolation — per-cycle git worktree (default)

`npm run cycle` cuts a throwaway worktree at `.cf-worktrees/<id>` on a fresh
`cf-<id>` branch (from HEAD — hyphenated so the branch doubles as a valid
`https://<branch>--<repo>--<owner>.aem.page` preview subdomain) and runs the SDK
there, so spokes mutate an isolated
copy, not your live checkout. **Commit foundation/registry changes before a cycle** —
the worktree is cut from HEAD. Inspect it after, then
`git worktree remove --force .cf-worktrees/<id>`. Use `--no-worktree` to run in-place
(e.g. to pick up uncommitted edits).

### Observability — the local trace

Every streamed event is persisted to `cycles/<id>/trace.{jsonl,md}`, tagged by kind so
you can answer *which CRO lens did the Analyst load* (`skill-load`) and *did the
Builder really open a browser* (`browser`), plus per-run cost/tokens/turns. This is the
"tracing skill and tool use" requirement (PRD §3.8).

### Verification — Builder & Validator must SEE the variant

Both spokes are required to render the variant in a real browser via
`scripts/visual-check.mjs` (Playwright) against the local dev server and the demo page
`drafts/hero-demo.html`, screenshot control + variant, and fail on an identical
computed style — so no cycle can "build" a variant it never looked at. Prereqs:
`npx playwright install chromium` once, and the dev server up
(`npx -y @adobe/aem-cli up --no-open --html-folder drafts`; the coordinator starts it
if absent). Run it standalone with `npm run visual-check -- --name <exp> --selector <sel>`.

### Durable memory — the tried-experiments ledger

`ledger/tried-experiments.jsonl` is what the Analyst reads to avoid re-proposing a
tried lens (the per-cycle `cycles/*` pool is gitignored and ephemeral). The Coordinator
appends one line per cycle. See `ledger/README.md`.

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
