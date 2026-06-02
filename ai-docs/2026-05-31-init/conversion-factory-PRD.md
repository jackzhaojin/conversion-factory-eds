# Conversion Factory — Product Requirements Document

**Owner:** Jack Jin (Associate Director & Technical Architect, Accenture)
**Context:** Reference implementation + open-source framework for adaptTo() 2026 talk, "The Agentic Experience — AI-Driven Block Evolution for Edge Delivery Services"
**Status:** Design refined, ready to build
**Companion artifact:** `conversion-factory.excalidraw` (editable source) + `conversion-factory.png` (rendered) — the architecture diagram. The build should match it. The diagram is organized as a **coordinator hub + four phases**; this PRD follows the same structure.

---

## 1. Thesis

The product answers one question: **how do you keep improving a website that is already mature?**

The framing narrative is a property with billions in revenue, where every block and component is already justified and has existed for years across the AEM lifetime. Adding features is exhausted. Content-swap personalization is exhausted. The only remaining lever is **theory-driven, agentic iteration on functionality that already works** — advancing one well-reasoned hypothesis at a time and proving it against real traffic.

This is **value over volume**. The factory does not throw variants at the wall. It advances a single hypothesis, proves or disproves it, and learns.

---

## 2. Architecture at a glance — a coordinator hub + four phases

The system is one closed loop, organized so a human can stand in front of the diagram and point at where they fit.

### 2.1 The coordinator hub (the orchestration model)

The agentic work is **hub-and-spoke**, not a hand-coded linear pipeline. A single **Coordinator agent** is the hub. When the deterministic trigger fires, the coordinator:

- **forms a theory from the current analysis**, and
- **orchestrates the four spoke agents** — Analyst, Architect + Theorist, Builder, Validator — dispatching work and collecting results.

The coordinator owns the *control flow*; the four agents are specialists it calls. This is what makes the loop adaptable: the coordinator decides what to do next (which agent to run, whether to iterate) rather than a fixed script.

### 2.2 The branch / worktree is the shared store

Within a cycle, the agents do **not** pass data through a message bus or a database. **The git branch / worktree is the common data store.** Every agent reads and writes the same pool of markdown files on that branch (`observation.md`, `hypothesis.md`, `verdict.md`), and the **PR is opened directly from those files**. The reasoning literally travels with the code it describes, and the branch *is* the working memory shared between agents. (See §3.3 for the git-vs-database split.)

### 2.3 The four phases

| Phase | What happens | Who acts | Produces |
|---|---|---|---|
| **1 — Generate the PR** | Coordinator forms a theory and orchestrates the 4 agents on a branch/worktree; AI opens the PR | Coordinator (hub) + 4 agents | a PR (variant code + markdown files) |
| **2 — Review + live A/B** | Human + Claude Code refine the PR on the branch, human merges; deploy via the test/experiment framework; live A/B; RUM measures the delta; an agent draws the conclusion and routes the outcome | Human + Claude Code; then the test framework; then the conclusion agent | `result.md` + the agentic promote/retire decision |
| **3 — Promote to permanent** | If the delta is positive, a **separate, real PR** merges the winner into the core codebase; its own review & merge gate | Human (reviews & merges the promotion PR) | the new **permanent baseline** |
| **4 — Retrospective (slow loop)** | Across many cycles, learn patterns; open a gated PR against the agent instructions; updated instructions feed back into how the coordinator reasons | Retrospective agent + human gate | `findings.md` → updated agent instructions |

**Two tempos, deliberately asymmetric.** Phases 1–3 are the **fast loop** — one hypothesis, one PR, one measured result, possibly auto-rolled-back (§6.4). Phase 4 is the **slow loop** — it changes *how the agents reason*, runs across many cycles, and is always human-gated. *Fast loop acts; slow loop is gated* is itself a key insight of the system.

**Every PR passes a human review/merge gate.** The variant PR (Phase 2), the promotion PR (Phase 3), and the instruction PR (Phase 4) each require a human to merge. Nothing reaches production — or changes how agents reason — without a human in the loop.

---

## 3. Cross-cutting decisions (settled, span all phases)

These are fixed constraints, not options.

### 3.1 One repository, started from the block library

- Start a fresh codebase from the latest da.live / EDS block library and make it the root.
- Keep everything in **one repo**, not a separately versioned monorepo with workspaces. Folders, not workspaces, until something concrete forces a split.
- The agentic code lives in the same repo as the EDS site, with **Helix configured to ignore** the non-edge parts.

### 3.2 Three runtimes, one repo

The repo holds source for three things that deploy through three different paths:

1. **Ships to the edge** (Helix builds and serves): the blocks (baseline + variants) and the client-side orchestration JS.
2. **Runs in CI / agent executor** (never ships to edge): the coordinator + agent layer via the Claude Agent SDK. Holds credentials.
3. **Runs as an external service**: the RUM collector + store.

The boundary between "ships to browser" and "runs in CI" is enforced by **folder separation + `.hlxignore` + CI-held secrets**. Nothing the browser can fetch should be able to reach a credential.

### 3.3 Storage: git for reasoning, database for aggregation

The split is **decision-grade context vs operational data**:

- **Git (markdown):** everything a human reviews, approves, or learns from — `observation.md`, `hypothesis.md`, `verdict.md`, `result.md`, `findings.md`, and the agent instruction files. Git is the source of truth for anything reasoned about or reviewed. This is also the **shared store between agents within a cycle** (§2.2).
- **Database:** raw RUM events, variant↔traffic assignment, and live tallies — high-volume, append-heavy, queried by aggregation. Database is the source of truth for anything aggregated.
- On conflict, **git wins**. Results may be mirrored to the DB for cross-cycle queries, but they are authored to git first.
- At demo scale the retrospective just reads the directory of `result.md` files as context; a DB query layer for cross-cycle analysis is only needed at hundreds of cycles.
- RUM platform is external (Adobe or a lightweight collector, e.g. an Azure Function pattern). Airtable is acceptable as a human-facing dashboard but **not** as the RUM collector.

### 3.4 A/B only, single challenger, one hypothesis at a time

- **A/B, not multivariant.** One baseline vs one challenger.
- One hypothesis per cycle.
- Objective function is **composite with guardrails** (e.g. conversion, but a guardrail metric like LCP or bounce can veto a "winner").

### 3.5 The experiment subject is **code**, not content

This is the wedge that distinguishes the Conversion Factory from everything EDS ships natively. It is settled and it is the spine of the talk.

**The EDS axiom, and our inversion.** Edge Delivery's entire model is *"content is the variable, code is the global constant"* — one branch ships to the CDN and every page runs identical code; only the authored documents differ. Adobe's native experimentation plugin (`adobe/aem-experimentation`, a lightweight Franklin plugin — not a productized feature) lives **inside** that axiom: an experiment variant is a **separate authored document** placed in `/experiments/<id>/`, wired up by page metadata (`Experiment`, `Experiment Variants`, `Experiment Split`), and selection is **document-routing** — the plugin decides which published page a visitor sees. Code can only *appear* in such an experiment as a second-order effect of an author placing a different, **already-deployed** block into the duplicated document; the code itself is never the subject.

The Conversion Factory **inverts the axiom for a controlled subset**: **code becomes the variable**, selected client-side at decorate time, while content stays fixed. The author authors nothing; the experiment is invisible to content. No tool automates this on EDS today precisely because it cuts against the platform's grain — which is exactly why it is a talk.

| | Adobe native plugin | Conversion Factory |
|---|---|---|
| Unit of variation | a **document** | a **block's code** (baseline + variant in repo) |
| Who creates the variant | a human authors a copy | an **agent generates** it, with a reasoning artifact |
| Selection | route to a different published page | **decorate-time, in-page**; both loaded, one rendered, stable per visitor |
| Content-author involvement | must author every variant page | **zero — experiment is invisible to content** |
| Reviewability | no `git diff`, no PR over a copied doc | a **code diff in a PR** — which is why the git-native artifact chain works here and cannot work for document-swap |

**Explicit non-goals (drawn from the first commit):**

- **Default-content experiments are out.** They duplicate Adobe's plugin, they break our git-native data model (authored content lives in the DA content store, not git — no diff, no PR, no merge gate), and they contradict the thesis (§1: content-swap personalization is *exhausted*; the differentiator is functionality).
- **Global-code experiments are out as a default mode.** `styles.css` is eager / LCP-critical, and a global change has site-wide blast radius that destroys clean attribution — the one thing the revenue story depends on. A genuine global-design-token test is a **rare, explicitly-flagged, solo** experiment, never the default.
- **Cross-cutting code (`scripts.js`, orchestration, shared utilities) stays human-only**, never in the auto loop.

**Fair caveat to state out loud:** Adobe's document approach is zero-code, fully author-driven, and adds no payload. Ours ships dormant variant code and is developer/agent territory. That is the right trade *for this thesis* (mature, saturated site; functionality is the only lever left; value over volume), but naming the trade is what makes the position credible rather than salesy.

### 3.6 Variant runtime model — three switches, baseline-default

How a variant actually runs in the browser. Three distinct switches operate at three tempos. Conflating them (especially calling the per-visitor selector "the trigger") is the most common way to muddle the design.

| Switch | Where it lives | Decides | Flips when |
|---|---|---|---|
| **Experiment config** (is experiment X active?) | a registry/flag read at runtime | whether a block has a live A/B right now, and the split | **on at PR merge** (Phase 2), cleared on rollback / promote |
| **Per-visitor selector** | client JS, **eager (before paint)** | given an active experiment, which bucket *this visitor* gets | every page load, stable per visitor |
| **Agentic trigger (~4x/day)** | CI / offline | *when to kick off the coordinator* for the next hypothesis | on underperformance signal |

- **Both baseline and variant code are loaded on page load**, like every EDS block, and selection happens at **decorate time**. Shipping both versions' code (a few KB of dormant variant code) is an **accepted trade**; it removes the flash-of-baseline / FOUC risk because there is no post-paint swap.
- Allocation must be **stable per visitor** — same visitor, same variant across pages and sessions (hashed visitor ID → bucket, decided client-side, persisted), or conversion attribution smears.
- **Baseline is always the default, fail-safe path.** If the config can't load, the selector errors, or the variant code throws, the block renders baseline. Nothing experimental may take a block down — the cold-start "do no harm" guarantee.
- **Selection is always a thin shared JS layer; the variant payload need not be JS.** Per-visitor stable bucketing requires JavaScript (CSS cannot hash a visitor ID, persist, or beacon). But that selector is written **once** and reused by every block. The variant the agent generates can be:
  - **CSS-only** (class-gated rules — `body.variant-x .block { … }`): cleanest, cheapest, safest. Tiny payload, cannot throw, trivial rollback. **Preferred for any purely visual/layout/affordance hypothesis.**
  - **JS** (alternate decorate logic): for genuine *behavioral* hypotheses. Higher risk; full a11y + visual-regression validation.
  - **Mixed**: structural + behavioral.
- **CSS toggles; JS branches.** A CSS variant is genuinely load-both-and-toggle (inactive rules are inert). A JS variant is **not** run-both-and-disable-one — the selector **branches**, executing *either* the baseline *or* the variant decorate path; both ship, only one runs per visitor.
- **One class does three jobs.** Reusing the native `variant-<name>` convention (§3.7), a single class simultaneously *marks* selection, *tags* RUM, and *gates* CSS. For layout-affecting variants the class must be set **eagerly, before LCP paint**, or FOUC is merely traded for CLS — which pollutes the very metric being measured.
- Even a pure-CSS variant is still a **code experiment**: a committed, `git diff`-able, PR-reviewable change to a `.css` file. Allowing CSS does not drift back toward content (§3.5).

### 3.7 Reuse the native RUM measurement convention; own only selection + generation

Do **not** rebuild measurement. Adobe's plugin already defines a RUM convention — the `experiment-<name>` / `variant-<name>` body-class tagging and the RUM conversion checkpoints. The orchestration JS should **adopt that exact convention**, inheriting Adobe's RUM tooling/dashboards for free.

The only two things the Factory replaces:

1. **Selection** — decorate-time / in-page, instead of document-routing.
2. **Generation** — agent-authored *code* variant, instead of human-authored *document*.

Positioning, defensible at an Adobe conference: *"I'm not replacing the experimentation framework — I'm extending its measurement convention down to the code layer it was never designed to reach."*

### 3.8 Cost posture

- Token spend occurs only at **analysis and coding** bursts (Phase 1) and the occasional retrospective (Phase 4). Data collection is passive and cheap, even at 10M visits.
- A batch cadence (e.g. ~4x/day) is trivially controllable.
- Preferred trigger is **evidence-based** (fire when a block crosses an underperformance threshold), not purely clock-based — cheaper and more defensible, since the factory acts on signal.

### 3.9 Open-source boundary

- **Ships in the open-source core:** the coordinator + orchestration JS, the self-identifying block pattern, and the agent skill/instruction definitions, plus a reference EDS project.
- **Stays out:** the RUM collector and any Adobe/account coupling.
- Draw this line from the first commit so credentials never have to be untangled later.

---

## 4. Phase 1 — Coordinator generates the PR (the hub model)

**Goal:** turn an underperformance signal into a reviewable PR — variant code plus the reasoning that justifies it.

1. **Deterministic trigger** (`~4x/day`, evidence-based) fires when a block crosses an underperformance threshold and **kicks off the Coordinator** (§3.8).
2. **Coordinator (hub)** forms a theory from the current analysis and orchestrates the four spoke agents. It owns control flow — which agent runs, whether to iterate — rather than following a fixed script.
3. **The four agents (spokes):**
   - **Analyst** — scores the block vs the objective function; writes `observation.md`.
   - **Architect + Theorist** — form the testable theory, projected delta, theoretical revenue; write `hypothesis.md`.
   - **Builder** — writes the variant code (CSS and/or JS, §3.6) + self-identifying variant metadata.
   - **Validator** — Lighthouse, a11y, visual regression; writes `verdict.md`.
4. **Shared store = the branch / worktree** (§2.2). Every agent reads & writes the same markdown pool; the coordinator marshals it. There is no separate message bus.
5. **AI opens the PR** — variant code + the markdown files. The **PR body is the rendered artifact chain** (observation → hypothesis → verdict + target), so the reviewer sees the full reasoning path, not just a diff.

All agent output is human-readable and reviewable; agents **explain their reasoning, they do not just emit code.**

---

## 5. Phase 2 — Human review + live A/B experiment (the test framework)

**Goal:** decide whether to run the experiment, then measure whether the code change actually beats baseline.

### 5.1 Review & merge is its own human + Claude Code cycle

This is deliberately **simple — not over-engineered**. The AI opened the PR; now:

- The **human reviews** the PR (the full reasoning path is in the body).
- If changes are needed, the **human works with Claude Code directly on the branch** — refine the code, fix the implementation, or rethink the reasoning — in an ordinary Claude Code session.
- The **human merges** when satisfied. The merge decision is its **own agentic cycle** (human + Claude Code on the branch).
- **No feedback loop back to the Phase 1 coordinator.** Earlier designs routed "challenge code → builder / challenge hypothesis → theorist" back into the orchestration; that is intentionally dropped. Fixing a PR is a normal human + AI collaboration on the branch, not a re-orchestration.

### 5.2 Deploy and measure (the test / experiment framework)

- On merge, the variant deploys through the **test / experiment framework** — a **temporary** harness. Both baseline and variant ship; selection is decorate-time and stable per visitor (§3.6).
- **Live traffic** runs the A/B; **RUM measures the delta** against the composite objective function (§3.4).
- **`result.md`** records the outcome: *did the change actually beat baseline?* — delta vs projection, `realized_revenue` vs theoretical, significance, and the terminal decision.

### 5.3 Agentic conclusion — interpret the delta

- An **agentic-conclusion step** reads `result.md` + the live RUM tallies and judges significance against the **pre-defined threshold** (§3.4) — no calling it early on insufficient samples.
- **The artifact records; the agent decides.** `result.md` is the data; the agent draws the terminal conclusion (promote vs retire) from it rather than the artifact appearing to branch on its own.
- It **routes the outcome**: promote → Phase 3, retire → discard the variant — and the result feeds the Phase 4 slow loop **regardless** of which way it went.

### 5.4 Terminal outcomes

Driven by the conclusion agent (§5.3):

- **Positive, significant delta → Phase 3** (promote to permanent).
- **Negative / inconclusive → retire.** The variant is removed; baseline remains. This is the only branch that does **not** advance to Phase 3.

---

## 6. Phase 3 — Promote the winner to a permanent fixture

**Goal:** graduate a proven winner out of the temporary test framework into the real codebase.

1. **Separate PR.** A **distinct, real PR** opens the promotion — it merges the variant into the **core codebase**, *not* the test/experiment framework. The experiment harness was temporary; this is permanent code.
2. **Review & merge gate.** The promotion PR gets its **own human review & merge** — `SEPARATE PR → REVIEW & MERGE → PERMANENT BASELINE`. (Every PR in the system passes a human merge gate; this is no exception.)
3. **Permanent baseline.** On merge, the variant **becomes the new standing implementation** — it *replaces* the old control. The old baseline is deleted, the experiment config cleared, the `variant-<name>` gating removed; the block has one code path again.

### 6.4 Promote-or-retire — not cumulative

A variant is a **temporary challenger, not a permanent fork.** Both terminal outcomes **collapse the codebase back to a single path**:

- **Promote (win):** absorbed into baseline as above. The baseline is a **moving, monotonically-improving target** — "baseline" at cycle *N+1* is the promoted winner of an earlier cycle, not the original boilerplate. The site ratchets upward.
- **Retire (loss / inconclusive):** variant removed, baseline remains. The **fast-loop auto-rollback** can execute this without a human when a live variant underperforms baseline beyond a defined threshold over a sufficient sample (define the threshold before going live so the autonomy is safe to demo).

**Never cumulative.** Promote-or-retire deletes the loser and absorbs the winner, so there is never a graveyard of dead variant code shipping to users. At steady state (≈ one experiment at a time, §3.4) dormant-code overhead is negligible.

---

## 7. Phase 4 — Retrospective self-improvement (slow loop)

**Goal:** make the *factory itself* get better — not the site, but how the agents reason. Runs **across many cycles, not per PR.**

- The **Retrospective agent** reads across many `result.md` files + RUM, finds patterns and *what humans kept challenging*, and writes **`findings.md`**.
- It opens a **PR against the agent instruction files / skill definitions** (the committed memory) — proposed changes to how the coordinator and agents reason.
- **Option A — always human-gated.** Nothing changes in how agents reason until a human merges that instruction PR (its own review gate). This is consistent with the precedent that humans gate reasoning changes; letting the system silently rewrite how it reasons would contradict that.
- On merge, the **updated instructions feed back into the coordinator** (Phase 1) — closing the slow loop.
- **Build A; earn B later.** The architecture should make *tiered autonomy* (auto-applying a safe subclass of instruction changes) a later config flag, not a rewrite.
- **Demo-scope fallback:** ship the retrospective as **read-only** (produces findings; a human authors the instruction change) and present the gated-write design as the architecture.

---

## 8. The artifact chain (data model)

Each step produces a durable, human-readable artifact in git that the next step (human or agent) consumes. The chain *is* the audit trail and *is* the PR body. Within a cycle these files live on the branch/worktree (§2.2).

| Artifact | Phase | Produced by | Key fields |
|---|---|---|---|
| `observation.md` | 1 | Analyst | block identity, RUM performance, gap vs objective function |
| `hypothesis.md` | 1 | Architect + Theorist | testable theory, projected delta, `evidence_basis: measured \| reasoned`, `theoretical_revenue` (projected $/yr) |
| `verdict.md` | 1 | Validator | Lighthouse, accessibility, visual-regression results, pass/fail |
| `result.md` | 2 | Measurement (post-deploy) | did the theory hold, delta vs projection, `realized_revenue` vs theoretical, `significance: insufficient_data \| significant \| inconclusive`, rollback trigger state, terminal outcome: **`promote`** → Phase 3 \| **`retire`** — the outcome is **drawn by the agentic-conclusion step** (§5.3), not by the artifact itself |
| `findings.md` | 4 | Retrospective | patterns across N cycles, what humans kept challenging, proposed instruction changes |

**Honesty fields that are non-negotiable:**

- `evidence_basis` distinguishes data-driven hypotheses from cold-start reasoned guesses. Cold-start blocks have no RUM data, so the first hypothesis is necessarily `reasoned`. This must be visible, not hidden.
- `significance` prevents declaring winners on insufficient samples. A minimum sample threshold gates whether a result counts; no calling it early.
- `theoretical_revenue` (projected) and `realized_revenue` (actual) are first-class. The delta between them is what the retrospective learns from, and the revenue story is the headline of the whole system.

---

## 9. Build sequence

Build in this order. The foundation must be proven before the agents are worth adding.

1. **Variant-serving JS + RUM variant-tagging, no agents at all.** Prove one hand-written A/B variant can run at decorate time and produce clean per-variant metrics (§3.6, §3.7). If this foundation is not solid, no agent sophistication saves it.
2. **The artifact chain + PR shape** — produce the observation → hypothesis → verdict chain on a branch and render it as a PR body (Phase 1 output), stubs are fine.
3. **The coordinator + agent loop** — the hub orchestrating Analyst → Theorist → Builder → Validator over the shared branch, generating real PRs (Phase 1).
4. **Phase 2 cycle** — human + Claude Code review/merge on the branch, deploy via the test framework, live A/B, `result.md` closing the fast loop.
5. **Phase 3 promote-or-retire** — the terminal action: a separate promotion PR merges the winner into baseline (new permanent fixture), or the loser is retired. Proving the loop *collapses back to one code path* is part of "done."
6. **Phase 4 retrospective + instruction PR** — the slow loop, Option A gated (or read-only as the demo fallback).

---

## 10. Demo scope (refine later)

- Scope the demo to **one block and one objective function** — embarrassingly specific. Generality is told, not shown.
- One block (e.g. a hero CTA), one metric, one clean loop closing on stage.
- Pre-seeded / real-enough RUM so the loop actually *completes* on stage; the measurement step needs traffic to be convincing.
- Manual ignition for the human + Claude Code review step (no webhook dependency live).

---

## 11. Open threads

- **Where does the Agent SDK / coordinator execute?** Assumed GitHub Actions on a schedule. Confirm (Actions vs long-lived container vs Azure vs local) — this is the one detail that changes how the CI/secrets wiring is done. Everything else is settled.
- **Worktree mechanics for the shared store.** Confirm whether each cycle gets its own git worktree (clean isolation per hypothesis) or works on a feature branch in place. Either satisfies §2.2; the choice affects how the coordinator sets up and tears down.

---

## 12. Packaging note

Start with a **single root `package.json`** where agent dependencies are `devDependencies` (never served, only run in CI). Helix ignores `node_modules`; EDS blocks do not import from it. Move to npm workspaces only if the agent orchestration becomes a publishable package or the dependency trees genuinely conflict.
