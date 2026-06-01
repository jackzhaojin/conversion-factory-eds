# Conversion Factory — Product Requirements Document

**Owner:** Jack Jin (Associate Director & Technical Architect, Accenture)
**Context:** Reference implementation + open-source framework for adaptTo() 2026 talk, "The Agentic Experience — AI-Driven Block Evolution for Edge Delivery Services"
**Status:** Design complete, ready to build
**Companion artifact:** `conversion-factory.svg` (architecture diagram — the build should match it)

---

## 1. Thesis

The product answers one question: **how do you keep improving a website that is already mature?**

The framing narrative is a property with billions in revenue, where every block and component is already justified and has existed for years across the AEM lifetime. Adding features is exhausted. Content-swap personalization is exhausted. The only remaining lever is **theory-driven, agentic iteration on functionality that already works** — advancing one well-reasoned hypothesis at a time and proving it against real traffic.

This is **value over volume**. The factory does not throw variants at the wall. It advances a single hypothesis, proves or disproves it, and learns.

---

## 2. Decisions that define the build

These are settled. The builder should treat them as fixed constraints, not options.

### 2.1 One repository, started from the block library

- Start a fresh codebase from the latest da.live / EDS block library and make it the root.
- Keep everything in **one repo**, not a separately versioned monorepo with workspaces. Folders, not workspaces, until something concrete forces a split.
- The agentic code lives in the same repo as the EDS site, with **Helix configured to ignore** the non-edge parts.

### 2.2 Three runtimes, one repo

The repo holds source for three things that deploy through three different paths:

1. **Ships to the edge** (Helix builds and serves): the blocks (baseline + variants) and the client-side orchestration JS.
2. **Runs in CI / agent executor** (never ships to edge): the full agent layer via the Claude Agent SDK. Holds credentials.
3. **Runs as an external service**: the RUM collector + store.

The boundary between "ships to browser" and "runs in CI" is enforced by **folder separation + `.hlxignore` + CI-held secrets**. Nothing the browser can fetch should be able to reach a credential.

### 2.3 Storage: git for reasoning, database for aggregation

The split is **decision-grade context vs operational data**:

- **Git (markdown):** everything a human reviews, approves, or learns from — `observation.md`, `hypothesis.md`, `verdict.md`, `result.md`, `findings.md`, and the agent instruction files. Git is the source of truth for anything reasoned about or reviewed. The reasoning travels with the code it describes.
- **Database:** raw RUM events, variant↔traffic assignment, and live tallies — high-volume, append-heavy, queried by aggregation. Database is the source of truth for anything aggregated.
- On conflict, **git wins**. Results may be mirrored to the DB for cross-cycle queries, but they are authored to git first.
- At demo scale the retrospective just reads the directory of `result.md` files as context; a DB query layer for cross-cycle analysis is only needed at hundreds of cycles.
- RUM platform is external (Adobe or a lightweight collector, e.g. an Azure Function pattern). Airtable is acceptable as a human-facing dashboard but **not** as the RUM collector.

### 2.4 A/B only, single challenger, one hypothesis at a time

- **A/B, not multivariant.** One baseline vs one challenger.
- One hypothesis per cycle.
- Objective function is **composite with guardrails** (e.g. conversion, but a guardrail metric like LCP or bounce can veto a "winner").

### 2.5 Variant serving at decorate time

- Both baseline and variant code are **loaded on page load**, like every EDS block, and selection happens at **decorate time**. This is deliberate and efficient.
- Shipping both versions' code (a few KB of dormant variant code) is an **accepted trade**. At this scale it is noise; clean measurement is what matters. This removes the flash-of-baseline / FOUC risk because there is no post-paint swap.
- Allocation must be **stable per visitor** — the same visitor sees the same variant across pages and sessions (hashed visitor ID into a bucket, decided client-side, persisted), or conversion attribution smears.
- **Baseline is always the default, fail-safe path.** If the experiment config can't load, the selector errors, or the variant code throws, the block renders baseline. Nothing experimental may take a block down — this is the cold-start "do no harm" guarantee.
- Full runtime mechanics (the three control switches, CSS-toggle vs JS-branch, eager selection) are specified in **§2.12**; the experiment *subject* (code, not content) in **§2.11**; the promote-or-retire lifecycle in **§2.13**.

### 2.6 Two feedback loops at different tempos

- **Fast loop (per variant):** result → RUM → next analysis. Block-level changes can be **auto-rolled-back** because the feedback is fast and the blast radius is one block.
- **Slow loop (cross-variant):** result → retrospective → updated agent instructions. Reasoning-level changes are **human-gated** (see 2.8).
- This asymmetry — *fast loop auto, slow loop gated* — is intentional and is itself a key insight of the system.

### 2.7 Human review gate has three exits

The human-in-the-loop PR review is a dialogue, not a binary. A reviewer can:

1. **Approve / merge** → deploy.
2. **Challenge the code** → routes to the builder (theory is fine, implementation is wrong). Same branch.
3. **Challenge the hypothesis** → routes to the theorist (the theory itself is wrong; re-reason). Same branch.

When the AI takes feedback back on the same branch, the artifact chain **appends, not overwrites** (e.g. `hypothesis.md` gets a v2 recording the human's challenge and the revised theory). The accumulated back-and-forth becomes readable history and feeds the retrospective — including the signal of *what humans keep challenging*.

A GitHub webhook that listens for PR comments/mentions to trigger the AI is a **nice-to-have, optional**. The capability that matters is "agent reads human feedback and revises on-branch." For the stage demo, manual ignition (a command after leaving a comment) is preferred — safer, no webhook latency, same capability.

### 2.8 Self-improvement is Option A — always human-gated

The retrospective is **essential committed memory**, reviewed by a human before it enters the codebase.

- The retrospective produces `findings.md` and opens a **PR against the agent instruction files / skill definitions**.
- Nothing changes in how agents reason until a human merges that PR. **Always gated.**
- This is consistent with the precedent that humans gate changes to reasoning (the hypothesis-challenge exit). Letting the system silently rewrite how it reasons would contradict that.
- The architecture should be built so that **tiered autonomy (auto-applying a safe subclass of instruction changes) is a later config flag**, not a rewrite. Build A; earn B later.
- Acceptable demo-scope fallback: ship the retrospective as **read-only** (produces findings, a human authors the instruction change) and present the gated-write design as the architecture.

### 2.9 Open-source boundary

- **Ships in the open-source core:** the orchestration JS, the self-identifying block pattern, and the agent skill/instruction definitions, plus a reference EDS project.
- **Stays out:** the RUM collector and any Adobe/account coupling.
- Draw this line from the first commit so credentials never have to be untangled later.

### 2.10 Cost posture

- Token spend occurs only at **analysis and coding** bursts. Data collection is passive and cheap, even at 10M visits.
- A batch cadence (e.g. ~4x/day) is trivially controllable.
- Preferred trigger is **evidence-based** (fire when a block crosses an underperformance threshold), not purely clock-based — cheaper and more defensible, since the factory acts on signal.

### 2.11 The experiment subject is **code**, not content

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

### 2.12 Variant runtime model — three switches, baseline-default

Three distinct switches operate at three tempos. Conflating them (especially calling the per-visitor selector "the trigger") is the most common way to muddle the design.

| Switch | Where it lives | Decides | Flips when |
|---|---|---|---|
| **Experiment config** (is experiment X active?) | a registry/flag read at runtime | whether a block has a live A/B right now, and the split | **on at PR merge**, cleared on rollback / promote |
| **Per-visitor selector** | client JS, **eager (before paint)** | given an active experiment, which bucket *this visitor* gets | every page load, stable per visitor |
| **Agentic trigger (~4x/day)** | CI / offline | *when to author the next* hypothesis + variant | on underperformance signal |

**Selection is always a thin shared JS layer; the variant payload need not be JS.** Per-visitor stable bucketing requires JavaScript — CSS cannot read a visitor ID, hash it, persist the assignment, or beacon to RUM. But that selector is written **once** in the orchestration layer and reused by every block. The per-experiment variant the agent generates can be:

- **CSS-only** (class-gated rules — `body.variant-x .block { … }`): the cleanest, cheapest, safest code experiment. Tiny payload, cannot throw, trivial rollback. **Preferred for any purely visual/layout/affordance hypothesis.**
- **JS** (alternate decorate logic): for genuine *behavioral* hypotheses. Higher risk; full a11y + visual-regression validation.
- **Mixed**: structural + behavioral.

**CSS toggles; JS branches.** A CSS variant is genuinely load-both-and-toggle (inactive rules are inert). A JS variant is **not** run-both-and-disable-one — the selector **branches**, executing *either* the baseline *or* the variant decorate path; both functions ship in the bundle, only one runs per visitor.

**One class does three jobs.** Reusing the native `variant-<name>` convention (see §2.14), a single class simultaneously *marks* selection, *tags* RUM, and *gates* CSS. For layout-affecting variants the class must be set **eagerly, before the LCP paint**, or FOUC is merely traded for CLS — which pollutes the very metric being measured.

Even a pure-CSS variant is still a **code experiment**: a committed, `git diff`-able, PR-reviewable change to a `.css` file, agent-authored and decorate-time-selected. It sits squarely on the code side of §2.11 — allowing CSS does not drift back toward content.

### 2.13 Promote-or-retire — winners become permanent fixtures (not cumulative)

A variant is a **temporary challenger, not a permanent fork.** Every experiment terminates in one of two outcomes, and both **collapse the codebase back to a single path** — dormant variant overhead is bounded to *currently active* experiments, never accumulated:

- **Promote (variant wins):** the variant is **merged into the baseline as the new permanent fixture** — it *replaces* the control. The old baseline is deleted, the experiment config is cleared, the `variant-<name>` gating is removed, and the block once again has one code path. This is the payoff: a proven, theory-backed improvement becomes the standing implementation, and the next cycle's hypotheses are measured against *it*. The site ratchets upward.
- **Retire (variant loses / inconclusive):** the variant code is removed, config cleared, baseline remains. The fast-loop auto-rollback can execute this without a human when a variant underperforms baseline beyond the defined threshold over a sufficient sample.

Consequences worth holding onto:

- **Not cumulative.** Promote-or-retire deletes the loser and absorbs the winner, so there is never a graveyard of dead variant code shipping to users. At steady state (≈ one experiment at a time, per §2.4) the dormant-code overhead is negligible.
- **The baseline is a moving, monotonically-improving target.** "Baseline" at cycle *N+1* is the promoted winner of some earlier cycle, not the original boilerplate.
- **Promotion is itself a reviewable code event** (the merge that makes the variant permanent), keeping the whole lifecycle inside the git-native audit trail.

### 2.14 Reuse the native RUM measurement convention; own only selection + generation

Do **not** rebuild measurement. Adobe's plugin already defines a RUM convention — the `experiment-<name>` / `variant-<name>` body-class tagging and the RUM conversion checkpoints. The orchestration JS should **adopt that exact convention** (set the same classes, beacon the same variant tags), inheriting Adobe's RUM tooling/dashboards for free.

The only two things the Factory replaces:

1. **Selection** — decorate-time / in-page, instead of document-routing.
2. **Generation** — agent-authored *code* variant, instead of human-authored *document*.

Positioning, defensible at an Adobe conference: *"I'm not replacing the experimentation framework — I'm extending its measurement convention down to the code layer it was never designed to reach."*

---

## 3. The artifact chain (data model)

Each step produces a durable, human-readable artifact in git that the next step (human or agent) consumes. The chain *is* the audit trail and *is* the PR body.

| Artifact | Produced by | Key fields |
|---|---|---|
| `observation.md` | Analyst | block identity, RUM performance, gap vs objective function |
| `hypothesis.md` | Architect + Theorist | testable theory, projected delta, `evidence_basis: measured \| reasoned`, `theoretical_revenue` (projected $/yr); appends v2+ on human challenge |
| `verdict.md` | Validator | Lighthouse, accessibility, visual-regression results, pass/fail |
| `result.md` | Measurement (post-deploy) | did the theory hold, delta vs projection, `realized_revenue` vs theoretical, `significance: insufficient_data \| significant \| inconclusive`, rollback trigger state, terminal outcome: **`promote`** (variant becomes the new permanent baseline, replacing control) \| **`retire`** (variant removed, baseline remains) — see §2.13 |
| `findings.md` | Retrospective | patterns across N cycles, what humans kept challenging, proposed instruction changes |

**Honesty fields that are non-negotiable:**

- `evidence_basis` distinguishes data-driven hypotheses from cold-start reasoned guesses. Cold-start blocks have no RUM data, so the first hypothesis is necessarily `reasoned`. This must be visible, not hidden.
- `significance` prevents declaring winners on insufficient samples. A minimum sample threshold gates whether a result counts; no calling it early.
- `theoretical_revenue` (projected) and `realized_revenue` (actual) are first-class. The delta between them is what the retrospective learns from, and the revenue story is the headline of the whole system.

---

## 4. Components to build

### 4.1 Block layer (edge)
- Baseline and variant blocks coexist in the repo (a **temporary** coexistence — collapsed by promote-or-retire, §2.13).
- Self-identifying variant metadata so a block declares which variant it is.
- Decorate-time selection logic: **CSS variant toggles via the `variant-<name>` class; JS variant branches** the decorate path (§2.12).
- Variant payload is **CSS-only, JS, or mixed** — builder prefers CSS-only for purely visual hypotheses.

### 4.2 Client-side orchestration JS (edge)
- Traffic allocation, stable per visitor (hashed-ID bucket, persisted).
- **Eager** per-visitor selection — sets the `variant-<name>` class **before LCP paint** to avoid CLS; baseline is the fail-safe default.
- Reads the **experiment config/registry** to know which blocks have a live A/B and the split (§2.12).
- RUM beaconing with **variant-level tags**, reusing the **native `experiment-<name>` / `variant-<name>` convention** (§2.14).

### 4.3 Measurement layer (external + edge tagging)
- Extends EDS RUM with variant-level tracking.
- Configurable objective function (composite + guardrails).
- External RUM store for raw events, assignment, and live tallies.

### 4.4 Agent layer (CI / Claude Agent SDK)
- **Analyst** — scores blocks vs objective function, fires on underperformance signal.
- **Architect + Theorist** — form the testable theory, projected delta, theoretical revenue.
- **Builder** — writes the variant block + self-identifying metadata.
- **Validator** — Lighthouse, a11y, visual regression.
- **Retrospective** — reads across results + RUM, proposes instruction changes (slow loop).
- All agent output is human-readable and reviewable; agents explain their reasoning, they do not just emit code.

### 4.5 Governance layer
- Human-in-the-loop PR review with the three exits (4.2.7 above).
- Automated rollback triggers on the fast loop (auto-revert if a variant underperforms baseline beyond a defined threshold over a defined sample) — define the threshold before going live so the autonomy is safe to demo.
- **Promote-or-retire executor** (§2.13): on a significant win, merge the variant into the baseline as the new permanent fixture and delete the old control; on loss/inconclusive, remove the variant. Both clear the experiment config and collapse the block back to one code path.
- Full audit trail = the artifact chain itself.

---

## 5. Build sequence

Build in this order. The foundation must be proven before the agents are worth adding.

1. **Variant-serving JS + RUM variant-tagging, no agents at all.** Prove one hand-written A/B variant can run at decorate time and produce clean per-variant metrics. If this foundation is not solid, no agent sophistication saves it.
2. **The artifact chain + PR shape** — agents (or stubs) that produce the observation → hypothesis → verdict chain and render it as a PR body.
3. **The agent loop** — analyst → theorist → builder → validator generating real PRs.
4. **Measurement write-back + promote-or-retire** — `result.md` closing the fast loop, then the terminal action: promote the winner into baseline (new permanent fixture) or retire the loser (§2.13). Proving the loop *collapses back to one code path* is part of "done."
5. **The retrospective + instruction PR** — the slow loop, Option A gated (or read-only as the demo fallback).

---

## 6. Demo scope (refine later)

- Scope the demo to **one block and one objective function** — embarrassingly specific. Generality is told, not shown.
- One block (e.g. a hero CTA), one metric, one clean loop closing on stage.
- Pre-seeded / real-enough RUM so the loop actually *completes* on stage; the measurement step needs traffic to be convincing.
- Manual ignition for the feedback-driven revision (no webhook dependency live).

---

## 7. Open thread

- **Where does the Agent SDK execute?** Assumed GitHub Actions on a schedule. Confirm (Actions vs long-lived container vs Azure vs local) — this is the one detail that changes how the CI/secrets wiring is done. Everything else is settled.

---

## 8. Packaging note

Start with a **single root `package.json`** where agent dependencies are `devDependencies` (never served, only run in CI). Helix ignores `node_modules`; EDS blocks do not import from it. Move to npm workspaces only if the agent orchestration becomes a publishable package or the dependency trees genuinely conflict.
