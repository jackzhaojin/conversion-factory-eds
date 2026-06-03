# Conversion Factory — Phase 1 Agentic Design (Implementation Plan)

> **Status:** Draft plan for review. No implementation code written yet — this is the plan to be reviewed and to drop the Agent SDK POC into.
> **Branch:** `claude/phase-1-agentic-design-c7ipZ`
> **Source design:** `ai-docs/2026-05-31-init/` (PRD, architecture log, Excalidraw diagram)

## Context

The repo holds a complete design (`ai-docs/2026-05-31-init/`: PRD, architecture log, Excalidraw diagram) for **Conversion Factory** — an agentic A/B-testing system for an Adobe EDS site that evolves *block code* (not content) via a RUM-driven feedback loop, built for an adaptTo() 2026 talk. **Nothing is implemented yet** — the repo is clean AEM boilerplate (blocks: hero/header/footer/cards/columns/fragment, vanilla three-phase loading, no experimentation plugin, no `.claude/`).

This plan builds **Phase 1** (PRD §4): a deterministic trigger kicks off a **Coordinator** hub that forms a theory and orchestrates 4 spoke agents — **Analyst** → **Architect+Theorist** → **Builder** → **Validator** — sharing the git branch as the data store, then AI opens a PR whose body is the rendered reasoning chain.

**User steer (confirmed):** go heavily agentic, minimize hand-written code, make agents **skills** ("skill as a service"); the **Analyst** is heaviest — it surveys *many* CRO skills, reads prior artifacts to know what's been tried, and picks the one gap. Decisions locked:
1. **Agentic layer + thin foundation** (a minimal but real variant-selector + RUM tagging so the Builder has a convention to target).
2. **Skills-first, both runtimes** — `.claude/skills` is the portable core; works under the Claude Agent SDK (primary, OAuth, POC pasted later) **and** opencode running Kimi K2.6. Provide opencode config + an Agent SDK **entry stub with a marked seam**; do not write the full SDK runner.
3. **CRO skill library** the Analyst surveys.
4. **Block-agnostic** — per-block manifest; pick the live target later (`hero` is the natural first opt-in: CSS-only today).

## Grounding facts (verified in repo)

- `scripts/scripts.js`: `loadPage → loadEager → loadLazy → loadDelayed`. `loadEager` calls `decorateMain(main)` then `body.classList.add('appear')` (lines 133-141). **The variant body-class must be set at the top of `loadEager`, before `decorateMain` and `appear`**, so it gates CSS/JS before LCP paint.
- `scripts/aem.js` exports `sampleRUM`, `loadCSS`, `getMetadata`, `toClassName`; sets `window.hlx.codeBasePath`. **Read-only — never edit** (CLAUDE.md). We only *import* its exports.
- `.hlxignore` already excludes `.*` (so `.claude/`), `*.md`, `package.json`. Non-dot agentic folders must be added explicitly.
- Branch `claude/phase-1-agentic-design-c7ipZ` checked out, clean. Remote `jackzhaojin/conversion-factory-eds`.
- This environment opens PRs via **GitHub MCP tools** (`mcp__github__*`), not `gh` CLI — relevant to the PR seam.

## File layout

```
scripts/experimentation/            # THIN FOUNDATION (ships to edge)
  variant-selector.js               # eager bucket + class set + RUM tag + fail-safe
  registry.js                       # active-experiment config (static module)
scripts/scripts.js                  # ONE added import + one call in loadEager

blocks/hero/
  hero.variants.css                 # hand-authored seed variant (class-gated)
  hero.manifest.json                # per-block: eligible / objective / guardrails

.claude/skills/                     # PORTABLE CORE — runtime-agnostic SKILL.md
  coordinator/SKILL.md
  analyst/SKILL.md
  architect-theorist/SKILL.md
  builder/SKILL.md
  validator/SKILL.md
  pr-author/SKILL.md
  cro/{cta-clarity,friction-reduction,social-proof,visual-hierarchy,
       accessibility-as-conversion,performance-as-conversion,
       copy-messaging,urgency-scarcity}/SKILL.md

agent-runtime/                      # RUNS IN CI/executor — never ships to edge
  opencode.json                     # opencode + Kimi K2.6, skills path
  sdk-entry.js                      # Agent SDK ENTRY STUB — marked POC seam
  templates/{observation,hypothesis,verdict,result,findings,pr-body}.template.md
  README.md                         # dual-runtime run + OAuth token handling

cycles/<cycle-id>/                  # shared markdown pool (the branch IS the store)
  observation.md  hypothesis.md  verdict.md  cycle.md
```

## What gets built

### 1. Thin foundation (the only edge code)
- **`registry.js`** — static export of active experiments, e.g. `{ hero: { name:'hero-cta', active:true, split:0.5, variantCss:'/blocks/hero/hero.variants.css' } }`. This is the "experiment config" switch (PRD §3.6): flipped on at merge, cleared on promote/rollback.
- **`variant-selector.js`** — exports `selectVariants(doc)`:
  1. Stable hashed visitor bucket — persisted localStorage id; `hash(visitorId + name) → [0,1)` vs `split`; same visitor → same bucket across sessions.
  2. Set eager body classes before LCP: `experiment-<name>` + (`variant-<name>` | `variant-control`) — **reuse Adobe's native RUM convention** (PRD §3.7). One class does three jobs: select, RUM-tag, CSS-gate.
  3. If challenger, `loadCSS(variantCss)` (imported from `aem.js`) so class-gated rules are present-but-inert before paint (no FOUC/CLS).
  4. Whole function in try/catch → any throw renders **baseline** (do-no-harm fail-safe).
  5. `sampleRUM('experiment', { experiment, variant })` — inherit Adobe RUM tooling.
- **`scripts.js` edit (only edit to existing code):** import `selectVariants` and call it in `loadEager` immediately after `decorateTemplateAndTheme()`, before `decorateMain` + `appear`. `aem.js` untouched.
- **Opt-in:** add block key to `registry.js` + author `<block>.variants.css` with `body.variant-<name> .<block> {…}`. CSS-only needs nothing more; JS variants branch on `body.classList.contains('variant-<name>')` ("CSS toggles; JS branches", PRD §3.6).

### 2. Skills (the agentic core — runtime-agnostic)
Every SKILL.md only describes *what files to read*, *what artifact to write (from a template)*, and *what it depends on* — never a runtime API call. Both the Agent SDK and opencode load `.claude/skills/*/SKILL.md`; the runtime's native subagent dispatch does the calling. Skills reference an env contract (`$CYCLE_ID`, `$CYCLE_DIR`, `$CYCLE_BRANCH`, `$TARGET_BLOCK`) set by the entry point.

- **coordinator** (hub): reads manifests + prior `cycles/*/result.md`+`findings.md` + RUM signal; forms a theory into `cycle.md`; invokes the spokes **in sequence** over the shared `cycles/<id>/` dir; owns control flow (may stop on empty gap, may loop builder↔validator once on guardrail fail). No bespoke message bus — orchestration *is* the instructions + runtime dispatch.
- **analyst** (heaviest): reads target block + manifest, **all `cro/*/SKILL.md`** (lens menu), and prior `observation/hypothesis/result/findings.md` (what's been tried); identifies the gap; picks ONE lens → writes `observation.md` (block identity, RUM perf, gap, lenses considered, choice + why, what's lacking).
- **architect-theorist**: reads `observation.md` + chosen lens + manifest → `hypothesis.md` (testable theory, projected delta, `evidence_basis: measured|reasoned`, `theoretical_revenue`).
- **builder**: reads `hypothesis.md` + baseline block + `registry.js` format → writes `<block>.variants.css` (CSS preferred / JS for behavioral / mixed) + registry entry + variant metadata. Code *is* the artifact.
- **validator**: reads built variant + manifest guardrails → `verdict.md` (Lighthouse, a11y, visual-regression, pass/fail per guardrail). Tooling may be stubbed at Phase 1; artifact shape must be real.
- **pr-author**: renders `observation → hypothesis → verdict` + diff via `pr-body.template.md`; opens PR from `$CYCLE_BRANCH` → main. **PR-open kept behind one named step** so swapping GitHub MCP ↔ `gh` ↔ API is a runtime change, not a skill change.
- **CRO library** (lens + one-line trigger each): cta-clarity, friction-reduction, social-proof, visual-hierarchy, accessibility-as-conversion, performance-as-conversion, copy-messaging, urgency-scarcity. Each SKILL.md is short: the lens question, the DOM/RUM signal of the gap, and the variant kind it implies (usually CSS-only).

### 3. Runtime seam + packaging
- **`agent-runtime/opencode.json`** — points opencode at `.claude/skills`, Kimi K2.6, env-based key.
- **`agent-runtime/sdk-entry.js`** — Agent SDK entry **stub**: sets the env contract, defines the spoke order, marks a clear `// === POC DROPS IN HERE ===` seam for the user's pasted SDK code. Reads OAuth token from env (`CLAUDE_CODE_OAUTH_TOKEN`) — never committed.
- **`agent-runtime/templates/*`** — the artifact-chain + PR-body templates (the contract, with the non-negotiable honesty fields: `evidence_basis`, `significance`, `theoretical_revenue`/`realized_revenue`).
- **`.hlxignore`** — append `agent-runtime` and `cycles`.
- **`package.json`** — add Agent SDK (`@anthropic-ai/claude-agent-sdk`) + opencode tooling as **devDependencies** (never served; §12), single root package.json, plus `agent:opencode` / `agent:sdk` scripts. Existing lint scripts unchanged.
- **`agent-runtime/README.md`** — how to run under both runtimes, OAuth/Kimi token handling, the credential boundary.

## Decisions taken (were open threads)
- **Worktree vs branch:** in-place feature branch for Phase 1; env contract keeps a later move to per-cycle worktrees a runtime-only change.
- **SDK execution location:** local invocation for the demo; documented seam for GitHub Actions later (skills unaffected).
- **Visitor id:** independent persisted localStorage id (Adobe's `hlx.rum.id` is per-session, not stable enough for cross-session attribution).
- **RUM at Phase 1:** seed a static RUM-summary file so the Analyst's gap analysis runs (external collector is out of OSS scope, §3.9).
- **Manifest:** ship a hand-authored `hero.manifest.json` seed; agent-drafting of manifests deferred.

## Verification (end-to-end)
1. `npm run lint` passes (new JS under Airbnb + `.js`-extension import rules; `hero.variants.css` block-scoped, stylelint-clean).
2. Local dev: `npx -y @adobe/aem-cli up --no-open --forward-browser-logs` (background). With `hero` enabled in `registry.js` + a seed `hero.variants.css`: load `localhost:3000`, confirm `document.body.className` has `experiment-hero-cta` + `variant-*` **before paint**; reload → same bucket (stable hash); force a throw in the selector → no class, hero still renders (fail-safe); `sampleRUM('experiment',…)` fires (console/network).
3. Skill load: run one CRO/analyst skill under opencode (Kimi) to prove `.claude/skills` loads; SDK path stubbed until POC.
4. Chain + PR shape: with **stubbed agents** emitting template-filled artifacts, produce `cycles/<id>/observation→hypothesis→verdict.md`, render `pr-body.template.md`, open a draft PR via GitHub MCP to prove wiring (stubs OK per PRD §9 step 2).
5. Boundary: `curl localhost:3000/agent-runtime/sdk-entry.js` → 404; `curl .../cycles/<id>/observation.md` → 404 (both ignored).

## Critical files
- `scripts/scripts.js` — one `selectVariants` hook in `loadEager`
- `scripts/experimentation/variant-selector.js`, `registry.js` — thin foundation
- `.claude/skills/analyst/SKILL.md` — heaviest agent (CRO survey + prior-artifact check)
- `.claude/skills/coordinator/SKILL.md` — hub orchestration as instructions
- `agent-runtime/sdk-entry.js` — Agent SDK seam + env contract + PR-open step
- `.hlxignore`, `package.json` — boundary + devDeps

## Open items for reviewer / POC
- **Agent SDK POC** drops into `agent-runtime/sdk-entry.js` at the marked seam (OAuth token via `CLAUDE_CODE_OAUTH_TOKEN`).
- Confirm **where the SDK executes** (local vs GitHub Actions vs container) — only affects CI/secrets wiring.
- Confirm the **PR-open mechanism** the POC will use (`gh` / API / MCP) so `pr-author` + entry stub match.
- Confirm the **seed RUM-summary format** the Analyst reads at Phase 1.
- Confirm **Kimi K2.6 honors SKILL.md tool-use** equivalently (heaviest risk: the Analyst's multi-skill survey behaving differently across models).
