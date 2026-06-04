# agent-runtime/ — the Conversion Factory runtime

TypeScript runtime (Claude Agent SDK) that orchestrates one experiment cycle:
Coordinator (hub) dispatches five spokes — analyst → architect-theorist → builder →
validator → pr-author — over a shared git branch. **Nothing here ships to the edge**
(`.hlxignore` excludes `agent-runtime`); it runs locally or in CI.

## Commands (run from this directory)

```bash
npm run cycle [-- <block>] [--no-worktree] [--model opus] [--open-pr] [--max-turns N]
npm run smoke          # auth check + list discovered spokes (cheap, no model work)
npx tsc --noEmit       # typecheck after editing src/
```

## Auth

`CLAUDE_CODE_OAUTH_TOKEN` in `agent-runtime/.env` (gitignored; see `.env.example`).
Generate with `claude setup-token`. This project uses the OAuth token, **not**
`ANTHROPIC_API_KEY` (supported as fallback in `src/config.ts`).

## Map

| Path | Role |
|---|---|
| `src/coordinator.ts` | Entry point; spawns spokes via the Agent SDK |
| `prompts/coordinator.md` | The hub's system prompt (control flow, delegation values) |
| `../.claude/agents/*.md` | The five spoke definitions (see `.claude/CLAUDE.md`) |
| `templates/*.template.md` | Artifact skeletons the spokes fill (observation, hypothesis, verdict, pr-body, result) |
| `ledger/tried-experiments.jsonl` | **Durable, committed** memory — one line per cycle; the Analyst reads it to avoid re-proposing tried (block, lens) pairs |
| `seed/rum-summary.json` | Seeded RUM baseline (replace with a live export to make hypotheses `measured`) |
| `scripts/visual-check.mjs` | Browser proof that a variant wires through the real selector |
| `src/cycle.ts` | Worktree + branch creation per cycle |
| `src/tracer.ts` | Per-cycle `trace.jsonl`/`trace.md` (which skills loaded, which tools ran, cost) |
| `reference/` | Vendored Agent SDK POCs — read-only learning material |

Cycle artifacts land in `<work-root>/cycles/<cycle-id>/` (gitignored; the committed
ledger line is what survives).

## Invariants (do not regress)

- **Cycle branches are `cf-<id>` — hyphenated, never `cf/<id>`.** The branch doubles
  as the aem.page preview subdomain label
  (`https://<branch>--<repo>--<owner>.aem.page/`); a `/` breaks the URL. The
  pr-author spoke depends on this.
- **`visual-check.mjs` must never inject classes.** It forces the visitor bucket via
  the same localStorage hash the real selector uses, then asserts the PAGE set
  `body.variant-<name>` itself. A previous version "passed" a dead variant from a
  screenshot (the false-PASS hole, fixed in 5b43bf4); injection would reopen it.
  PASS = exit 0 + `wiredThroughSelector: true` + non-empty `changed`.
- **Ledger schema is append-only** (`cycle_id, date, block, lens, variant_name,
  hypothesis, evidence_basis, verdict, outcome, source`). The Analyst's no-repeat
  logic parses it; don't rename fields. Note `verdict` is the Validator's guardrail
  pass/fail, not the Phase 2 measured A/B result.
- **Honesty fields** (`evidence_basis: measured|reasoned`, `theoretical_revenue`)
  flow Analyst → Architect → PR body. Template token names are part of the spoke
  contracts — change both sides or neither (e.g. `verdict.template.md` ↔
  `validator.md`, `pr-body.template.md` ↔ `pr-author.md`).
- Worktrees are cut from HEAD — commit foundation/registry changes before a cycle,
  or run `--no-worktree` to pick up uncommitted edits.

## Verifying changes here

1. `npx tsc --noEmit` — typecheck.
2. `npm run smoke` — all five spokes must appear in the discovery list.
3. Wiring proof — see "Verifying any change here" in
   `scripts/experimentation/CLAUDE.md`.
4. A real `npm run cycle -- hero` is the only end-to-end test; it costs model
   tokens — reserve it for after the cheap checks pass.
