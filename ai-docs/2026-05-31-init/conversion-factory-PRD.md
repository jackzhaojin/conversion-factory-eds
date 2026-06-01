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

---

## 3. The artifact chain (data model)

Each step produces a durable, human-readable artifact in git that the next step (human or agent) consumes. The chain *is* the audit trail and *is* the PR body.

| Artifact | Produced by | Key fields |
|---|---|---|
| `observation.md` | Analyst | block identity, RUM performance, gap vs objective function |
| `hypothesis.md` | Architect + Theorist | testable theory, projected delta, `evidence_basis: measured \| reasoned`, `theoretical_revenue` (projected $/yr); appends v2+ on human challenge |
| `verdict.md` | Validator | Lighthouse, accessibility, visual-regression results, pass/fail |
| `result.md` | Measurement (post-deploy) | did the theory hold, delta vs projection, `realized_revenue` vs theoretical, `significance: insufficient_data \| significant \| inconclusive`, rollback trigger state, promote-to-baseline or retire |
| `findings.md` | Retrospective | patterns across N cycles, what humans kept challenging, proposed instruction changes |

**Honesty fields that are non-negotiable:**

- `evidence_basis` distinguishes data-driven hypotheses from cold-start reasoned guesses. Cold-start blocks have no RUM data, so the first hypothesis is necessarily `reasoned`. This must be visible, not hidden.
- `significance` prevents declaring winners on insufficient samples. A minimum sample threshold gates whether a result counts; no calling it early.
- `theoretical_revenue` (projected) and `realized_revenue` (actual) are first-class. The delta between them is what the retrospective learns from, and the revenue story is the headline of the whole system.

---

## 4. Components to build

### 4.1 Block layer (edge)
- Baseline and variant blocks coexist in the repo.
- Self-identifying variant metadata so a block declares which variant it is.
- Decorate-time selection logic.

### 4.2 Client-side orchestration JS (edge)
- Traffic allocation, stable per visitor (hashed-ID bucket, persisted).
- Variant serving at decorate time.
- RUM beaconing with **variant-level tags**.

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
- Full audit trail = the artifact chain itself.

---

## 5. Build sequence

Build in this order. The foundation must be proven before the agents are worth adding.

1. **Variant-serving JS + RUM variant-tagging, no agents at all.** Prove one hand-written A/B variant can run at decorate time and produce clean per-variant metrics. If this foundation is not solid, no agent sophistication saves it.
2. **The artifact chain + PR shape** — agents (or stubs) that produce the observation → hypothesis → verdict chain and render it as a PR body.
3. **The agent loop** — analyst → theorist → builder → validator generating real PRs.
4. **Measurement write-back** — `result.md` closing the fast loop.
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
