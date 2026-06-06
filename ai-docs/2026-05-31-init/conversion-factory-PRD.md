# Conversion Factory — Product Requirements Document

**Owner:** Jack Jin (Associate Director & Technical Architect, Accenture)
**Context:** Reference implementation + open-source framework for adaptTo() 2026 talk, "The Agentic Experience — AI-Driven Block Evolution for Edge Delivery Services"
**Status:** Phase 1 (coordinator → PR generation) is **built and merged** — the runtime in `agent-runtime/` generates real, reasoning-backed PRs. Phases 2–4 are designed, not yet built. PRD + diagram current as of **2026-06-05**.
**Companion artifact:** `conversion-factory.excalidraw` (editable source) + `conversion-factory.png` (rendered) — the architecture diagram. The diagram is the authoritative picture: a **coordinator hub + four phases**, color-coded by *who acts* (§3). This PRD follows the diagram top to bottom.

**How to read this document.** Part I (§1–§6) is the business case: the thesis, why it works, where humans stay in command, and the loops that make it compound — written to be read without an engineering background. Part II (§7–§10) walks the diagram phase by phase. Part III (§11 onward) is the settled engineering record, kept precise for the build team and safe for business readers to skip.

---

# Part I — The business case

## 1. Thesis — why this exists

The product answers one question: **how do you keep improving a website that is already mature?**

The framing narrative is a property with billions in revenue, where every block and component is already justified and has existed for years across the AEM lifetime. Adding features is exhausted. Content-swap personalization is exhausted. The only remaining lever is **theory-driven, agentic iteration on functionality that already works** — advancing one well-reasoned hypothesis at a time and proving it against real traffic.

This is **value over volume**. The factory does not throw variants at the wall. It advances a single hypothesis, proves or disproves it with live revenue data, and learns. A human can stand in front of the diagram and point at exactly where they fit — and every decision that matters is theirs.

## 2. Why this works — the four bets

The thesis rests on four bets, each of which is visible in the diagram.

**Bet 1 — Code is the last untouched variable.** Every experimentation tool on the market varies *content*: a different headline, a different image, a different authored page. On a mature property that vein is mined out. The Conversion Factory varies the *code* — how a block behaves, how an action presents itself, how friction is removed — while the authored content stays exactly as it is. Content teams are not asked to do anything; the experiment is invisible to them. Nobody automates this today because it cuts against how the platform is designed to work (§11.5) — which is exactly why it is open ground.

**Bet 2 — Every change is an argument, not a guess.** The factory never ships a mystery. Each variant arrives as a pull request whose body *is* the reasoning chain: what was observed, what theory follows, what revenue delta is projected, and whether the change passed validation. The honesty is structural — a hypothesis must declare whether it is grounded in measured data or in reasoning alone, and the projected revenue is later held against the *realized* revenue. The gap between promise and proof is itself what the system learns from. A business owner can read any PR and understand, in plain language, why the change is being proposed and what it is expected to be worth.

**Bet 3 — Humans command every gate.** AI proposes; humans decide. Nothing reaches production, and nothing changes how the agents themselves think, without a person saying yes (§4). This is not a compliance afterthought — it is the trust model that makes the system deployable on a property where revenue is at stake. The diagram paints every human decision point orange so the chain of command is literally visible.

**Bet 4 — Two ratchets make it compound.** First, the *site* ratchets: every proven winner is absorbed into the permanent baseline and every loser is deleted, so the codebase only ever moves upward and never accumulates a graveyard of dead experiments (§9). Second, the *factory* ratchets: across many cycles, a retrospective distills what worked, what failed, and what humans kept pushing back on into the agents' standing instructions — memory that is curated by humans and committed like code (§10). The site gets better per cycle; the factory gets better per dozen cycles.

**Why this could be a product.** Every mature digital property hits the same ceiling this thesis describes, and the pattern is not EDS-specific: *agentic hypothesis → gated PR → measured proof → human-curated memory* is a portable factory shape. The open-source core (coordinator, agents, selection layer, artifact chain) is the on-ramp; the compounding, site-specific committed memory is the part that grows more valuable the longer the factory runs. The adaptTo() reference implementation is the existence proof.

## 3. How to read the diagram — the color language

Every box in the diagram is colored by **who acts**. Once you know the legend, you can read the whole system at a glance — and in particular, you can see the chain of command without reading a single label.

| Color | Legend name | What it means | What a business reader should take from it |
|---|---|---|---|
| 🟣 Purple | **coordinator (hub)** | The one AI that conducts — it forms a theory and orchestrates the specialists | There is a single accountable orchestrator, not a swarm |
| 🔴 Red | **agent (spoke)** | A specialist AI doing exactly one job (analyze, theorize, build, validate, conclude, retrospect) | AI judgment is decomposed into narrow, reviewable steps |
| 🔵 Blue | **deterministic** | Plumbing with no judgment — triggers, PR mechanics, deploys, traffic splits. Same input, same output, every time | The boring parts are boring on purpose; no AI improvisation in the machinery |
| 🟠 Orange | **human + AI** | A person in command, usually working alongside Claude Code | **These are the decision points.** Find the orange and you have found the humans |
| ⚫ Black | **artifact / data (git)** | The durable paper trail — markdown files, results, instructions, all version-controlled | Every decision leaves an auditable record that travels with the code |

The arrangement is as telling as the colors: orange sits **above** the purple hub (humans can ignite the factory), **between** every AI output and production (humans gate every merge), and **between** the factory's findings and its memory (humans curate what it learns). Red never connects directly to production — there is always blue machinery and an orange gate in between.

## 4. The humans in the box — five orange gates

This system is emphatically **not** "AI runs your website." The diagram has five orange touchpoints, and together they form the human chain of command:

1. **Human Trigger, with analysis and/or theory** (Phase 1). The factory has two ignition keys, and one of them is human. A person — a marketer, an analyst, an architect — can hand the coordinator their own analysis or a theory worth testing, and the factory runs the full disciplined cycle on *their* idea. The factory amplifies human intuition; it does not replace it.
2. **Review & merge the variant PR** (Phase 2). The AI opened a pull request; a human now decides whether the experiment runs at all. If the PR needs work, the human refines it *with* Claude Code, directly on the branch — an ordinary, conversational working session. The merge decision is deliberately **its own cycle**, owned by the human, with **no loop back to the coordinator**: fixing a PR is human-led collaboration, not re-orchestration.
3. **"Human in the loop?" at the verdict** (Phase 2). When the live data is in, an agent draws the conclusion — promote or retire — from the data, against a consistent template, so verdicts are uniform and not vibes. The diagram deliberately marks the hand-off from data to verdict with an orange question: *human in the loop?* This is the system's one designed **autonomy dial**. A cautious operation puts a person at this gate for every verdict; a confident one lets the agent conclude alone within pre-agreed statistical thresholds. The dial is set by the business, not by the AI.
4. **Review & merge the promotion PR** (Phase 3). Even a *proven* winner — positive, statistically significant, measured on live traffic — does not enter the permanent codebase until a human reviews and merges a second, separate PR. Winning the A/B earns a variant a hearing, not a merge.
5. **Human review of instruction changes** (Phase 4). The most protected gate of all. When the factory proposes changes to *how its own agents reason*, the diagram is explicit: **humans gate how agents reason — humans meet and curate memory together.** This is not one person clicking approve; it is a deliberate, collective curation of the factory's accumulated memory. The system can get smarter only in ways its operators have read, discussed, and signed.

One sentence captures the model: **the AI does the legwork; the humans own the judgment.**

## 5. The cycles — three loops at three speeds

The user-visible flow is one diagram, but it contains three distinct loops, and keeping their tempos separate is a core design insight.

**The fast loop — one hypothesis, per cycle (Phases 1 → 2 → 3).** Ignite → generate a reasoned PR → human merges → live A/B on real traffic → verdict → promote the winner or retire the loser. This is the production line. It runs on the cadence of evidence (a block underperforming, or a human bringing a theory), and each run advances exactly one hypothesis. Safety inside the fast loop is deterministic: baseline is always the fail-safe default, and an underperforming live variant can be auto-rolled-back against pre-defined thresholds (§9).

**The review micro-cycle — human + Claude Code on the branch (inside Phase 2).** The merge decision is its own little loop: a person and Claude Code iterating on the open PR — tighten the code, challenge the hypothesis, re-run validation — until the human is satisfied or rejects it. Deliberately simple, deliberately human-paced, and deliberately **not** wired back into the coordinator. Earlier designs routed review feedback back into the orchestration machinery; that was dropped as over-engineering. A PR conversation is a conversation.

**The slow loop — the factory improves itself, across many cycles (Phase 4).** Not per PR. After many fast-loop cycles, a retrospective agent reads across all the results — including *what humans kept challenging in review* — and proposes changes to the agents' standing instructions via its own gated PR. Humans meet, curate, and merge. The updated instructions feed back into how the coordinator reasons (the long dashed line up the right edge of the diagram). **Fast loop acts; slow loop is gated.** The loop that touches the site is quick and reversible; the loop that changes how the machine *thinks* is slow, collective, and human-curated.

## 6. The four phases at a glance

| Phase | What happens | Who acts (in diagram colors) | Produces |
|---|---|---|---|
| **1 — Generate the PR** | A human brings analysis/theory 🟠 or a deterministic trigger fires 🔵; the Coordinator 🟣 forms a theory and orchestrates the four specialist agents 🔴 on a shared branch/worktree ⚫; AI opens the PR 🔵 | Human or trigger → coordinator + 4 agents | A PR: variant code + the full reasoning chain |
| **2 — Review + live A/B** | Human + Claude Code refine and merge the PR 🟠; agentic validation before deploy 🔴; deploy through the temporary test framework 🔵; live traffic A/B 🔵 measured by the RUM store ⚫; agentic conclusion 🔴 — with the *human in the loop?* dial 🟠 — routes the outcome | Human gate, then machinery, then agent verdict | `result.md` + the promote/retire decision |
| **3 — Promote to permanent fixture** | An agent assembles a real PR into the core codebase and validates it thoroughly 🔴; separate PR 🔵; human reviews & merges 🟠; the winner becomes the new standing implementation ⚫ | Agent prepares, human decides | The new **permanent baseline** |
| **4 — Retrospective (slow loop)** | Across many cycles, an agent finds patterns and what humans kept challenging 🔴 → `findings.md` ⚫ → gated instruction PR 🔵 → humans meet and curate memory together 🟠 → committed agent instructions ⚫ feed back into the coordinator | Agent proposes, humans curate | Updated committed memory → a smarter factory |

**Every PR in the system passes a human review & merge gate** — the variant PR (Phase 2), the promotion PR (Phase 3), and the instruction PR (Phase 4). Nothing reaches production, and nothing changes how the agents reason, without a human in the loop.

---

# Part II — The flow in detail (following the diagram top to bottom)

## 7. Phase 1 — Coordinator generates the PR (on a branch / worktree)

**Goal:** turn a signal — machine-detected or human-supplied — into a reviewable PR: variant code plus the reasoning that justifies it.

1. **Two ignition paths into the hub:**
   - **Human Trigger with analysis and/or theory** 🟠 — a person hands the coordinator a starting analysis or a theory to test. The factory runs the same disciplined cycle on a human hunch as on a machine signal.
   - **Deterministic trigger** 🔵 — fires on evidence (a block crossing an underperformance threshold), on a controllable batch cadence (~4×/day is the working figure). Evidence-based beats purely clock-based: cheaper, and the factory acts on signal (§11.8).
2. **Coordinator agent — the hub** 🟣. The agentic work is **hub-and-spoke**, not a hand-coded linear pipeline. The coordinator forms a theory from the current analysis and orchestrates the four spoke agents — it owns *control flow* (which agent runs, whether to iterate), which is what makes the loop adaptable rather than scripted.
3. **The four spoke agents** 🔴 — each does one job and writes one artifact:
   - **Analyst** — scores the block against the objective function; writes `observation.md`.
   - **Architect + Theorist** — forms the testable theory, projected delta, and theoretical revenue; writes `hypothesis.md`.
   - **Builder** — writes the variant code (CSS and/or JS, §11.6) plus its self-identifying variant metadata.
   - **Validator** — Lighthouse, accessibility, visual regression; writes `verdict.md`.
4. **The shared markdown pool ⚫ — the branch / worktree is the shared store.** Within a cycle, the agents do **not** pass data through a message bus or database. Every agent reads and writes the same pool of markdown files on the same branch (`observation.md` · `hypothesis.md` · `verdict.md`), and the PR is opened directly from those files. The reasoning literally travels with the code it describes. (See §11.3 for the git-vs-database split.)
5. **AI opens the PULL REQUEST** 🔵 (variant + markdown files). The **PR body is the rendered reasoning chain** — observation → hypothesis → verdict — so the reviewer sees the full reasoning path, not just a diff. *(In the reference implementation, rendering the PR body is handled by a lightweight fifth spoke, the PR-author — mechanical assembly work, consistent with the diagram drawing this step blue.)*

All agent output is human-readable and reviewable; agents **explain their reasoning, they do not just emit code.**

> **Built:** this phase exists and runs — `agent-runtime/` orchestrates the coordinator + spokes over a per-cycle git worktree (`cf-<id>` branch) and produces real PRs, plus a committed per-cycle ledger the Analyst reads so the factory never re-proposes an already-tried experiment — the first concrete piece of the factory's committed memory (§10).

## 8. Phase 2 — Human review + live A/B experiment (the test framework)

**Goal:** decide whether the experiment runs at all, then measure whether the code change actually beats baseline on live traffic.

### 8.1 Review & merge 🟠 — the human gate, and its own cycle

The AI opened the PR; now a human decides:

- The **human reviews** the PR — the full reasoning path is in the body, readable without opening the diff.
- If changes are needed, the **human works with Claude Code directly on the branch** — refine the code, fix the implementation, or challenge the reasoning — in an ordinary Claude Code session.
- The **human merges** when satisfied. As the diagram notes: *the merge decision is its own cycle — human + Claude Code work the PR on the branch, then human merges.*
- **No loop back to the coordinator.** Earlier designs routed "challenge code → builder / challenge hypothesis → theorist" back into the orchestration; that is intentionally dropped. Fixing a PR is normal human + AI collaboration, not re-orchestration.

### 8.2 Agentic validation and testing prior to deploy 🔴

Between the human's merge and the live deploy sits a final agentic validation pass — re-verifying the variant wires through the real selection mechanism and the guardrails still hold *as merged*, not just as originally built. The human gate decides *whether* it ships; this step proves *that what ships works*.

### 8.3 Deploy and measure 🔵⚫ — the test / experiment framework

- **Deploy** 🔵 goes through the **test / experiment framework — explicitly temporary**. Both baseline and variant code ship; selection happens in-page at decorate time and is stable per visitor. **CSS toggles; JS branches** (§11.6). RUM reuses the platform's native variant-tagging convention (§11.7) — measurement is inherited, not rebuilt.
- **Live traffic** 🔵 runs the A/B — baseline vs variant, stable per visitor, so the same person always sees the same version.
- The **RUM store** ⚫ measures the delta. The store is pluggable: **this could be Adobe Target, Monetize, or something custom** — the factory depends on the measurement *convention*, not on any one vendor's product.

### 8.4 `result.md` ⚫ → *human in the loop?* 🟠 → Agentic Conclusion 🔴

- **`result.md`** records the outcome in one place: *is the change actually better?* — delta vs projection, realized revenue vs theoretical, and significance.
- The hand-off from data to verdict carries the diagram's orange question — ***human in the loop?*** This is the autonomy dial described in §4: the verdict can be human-witnessed on every cycle, or delegated to the agent within pre-agreed thresholds. The dial belongs to the business.
- The **Agentic Conclusion** draws the verdict **from data, against a consistent template** — *the artifact records; the agent decides.* Significance is judged against the pre-defined threshold (§11.4): no calling winners early on insufficient samples.

### 8.5 Terminal outcomes

- **Positive, significant delta → Phase 3** (promote to permanent).
- **Negative / inconclusive → retire — never merged.** The variant is removed and baseline remains; a retired variant never touches the core codebase. Its only deployment was through the temporary test harness, and that is unwound.
- Either way, the result feeds the Phase 4 slow loop — **losses teach the factory as much as wins.**

## 9. Phase 3 — Promote to permanent fixture (a separate PR)

**Goal:** graduate a proven winner out of the temporary test framework into the real codebase.

1. **An agent puts together the PR for the real code change and validates it thoroughly** 🔴. Promotion is not a rubber stamp on the experiment diff — it is a properly assembled, freshly validated change against the core codebase.
2. **SEPARATE PR** 🔵 — a distinct, real PR that merges the variant into the **core codebase, NOT the test framework**. The experiment harness was temporary; this is permanent code.
3. **Review & merge** 🟠 — the promotion PR gets its own human review and merge. Winning the A/B earned the variant a hearing; a human still signs the merge.
4. **PERMANENT BASELINE** ⚫ — on merge, the variant **becomes the new standing implementation**. The old baseline is deleted, the experiment config cleared, the variant gating removed; the block has one code path again.

**Promote-or-retire — never cumulative.** A variant is a temporary challenger, not a permanent fork. Both terminal outcomes collapse the codebase back to a single path:

- **Promote (win):** absorbed into baseline. "Baseline" at cycle *N+1* is the promoted winner of an earlier cycle — a moving, monotonically-improving target. **The site ratchets up.**
- **Retire (loss / inconclusive):** variant removed, baseline remains. The fast-loop **auto-rollback** can execute this without a human when a live variant underperforms beyond a pre-defined threshold over a sufficient sample — define the threshold before going live so the autonomy is safe.

There is never a graveyard of dead variant code shipping to users. At steady state (one experiment at a time, §11.4), dormant-code overhead is negligible.

## 10. Phase 4 — Retrospective self-improvement (slow loop, across many cycles)

**Goal:** make the *factory itself* get better — not the site, but how the agents reason. Runs **across many cycles, not per PR.**

1. **Retrospective agent** 🔴 reads across many `result.md` files plus the RUM record, and looks for two kinds of signal: patterns in what won and lost, and — just as important — **what humans kept challenging** in review. Recurring human pushback is the strongest evidence that the agents' instructions need to change.
2. **`findings.md`** ⚫ — the patterns and the proposed instruction changes, written down as a durable artifact.
3. **PULL REQUEST (instructions)** 🔵 — a diff against the agent instruction files. **Option A: always gated** — nothing about how agents reason changes until a human merges.
4. **HUMAN REVIEW (instructions)** 🟠 — the diagram's strongest human statement: **humans gate how agents reason. Humans meet and curate memory together.** Reviewing a reasoning change is a collective, deliberate act — the operators read, discuss, and decide what the factory is allowed to internalize.
5. **Agent instructions — committed memory (git)** ⚫. The factory's memory is not hidden in a model or a database; it is version-controlled text, diffable and revertable like everything else.
6. **The dashed line closes the slow loop:** *updated instructions → how the coordinator reasons.* The next fast-loop cycle starts from everything the factory has learned — and everything its humans have approved.

**Build A; earn B later.** The architecture makes *tiered autonomy* (auto-applying a safe subclass of instruction changes) a later config flag, not a rewrite. **Demo-scope fallback:** ship the retrospective read-only (it produces findings; a human authors the instruction change) and present the gated-write design as the architecture.

---

# Part III — Settled engineering decisions

*This part is the precise technical record for the build team. Business readers have the full story by the end of Part II.*

## 11. Cross-cutting decisions (settled, span all phases)

These are fixed constraints, not options.

### 11.1 One repository, started from the block library

- Start a fresh codebase from the latest da.live / EDS block library and make it the root.
- Keep everything in **one repo**, not a separately versioned monorepo with workspaces. Folders, not workspaces, until something concrete forces a split.
- The agentic code lives in the same repo as the EDS site, with **Helix configured to ignore** the non-edge parts.

### 11.2 Three runtimes, one repo

The repo holds source for three things that deploy through three different paths:

1. **Ships to the edge** (Helix builds and serves): the blocks (baseline + variants) and the client-side orchestration JS.
2. **Runs in CI / agent executor** (never ships to edge): the coordinator + agent layer via the Claude Agent SDK. Holds credentials.
3. **Runs as an external service**: the RUM collector + store.

The boundary between "ships to browser" and "runs in CI" is enforced by **folder separation + `.hlxignore` + CI-held secrets**. Nothing the browser can fetch should be able to reach a credential.

### 11.3 Storage: git for reasoning, database for aggregation

The split is **decision-grade context vs operational data**:

- **Git (markdown):** everything a human reviews, approves, or learns from — `observation.md`, `hypothesis.md`, `verdict.md`, `result.md`, `findings.md`, and the agent instruction files. Git is the source of truth for anything reasoned about or reviewed. This is also the **shared store between agents within a cycle** (§7).
- **Database:** raw RUM events, variant↔traffic assignment, and live tallies — high-volume, append-heavy, queried by aggregation. Database is the source of truth for anything aggregated. The store itself is pluggable (Target, Monetize, or custom — §8.3).
- On conflict, **git wins**. Results may be mirrored to the DB for cross-cycle queries, but they are authored to git first.
- At demo scale the retrospective just reads the directory of `result.md` files as context; a DB query layer for cross-cycle analysis is only needed at hundreds of cycles.
- RUM platform is external (Adobe or a lightweight collector, e.g. an Azure Function pattern). Airtable is acceptable as a human-facing dashboard but **not** as the RUM collector.

### 11.4 A/B only, single challenger, one hypothesis at a time

- **A/B, not multivariant.** One baseline vs one challenger.
- One hypothesis per cycle.
- Objective function is **composite with guardrails** (e.g. conversion, but a guardrail metric like LCP or bounce can veto a "winner").

### 11.5 The experiment subject is **code**, not content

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

### 11.6 Variant runtime model — three switches, baseline-default

How a variant actually runs in the browser. Three distinct switches operate at three tempos. Conflating them (especially calling the per-visitor selector "the trigger") is the most common way to muddle the design.

| Switch | Where it lives | Decides | Flips when |
|---|---|---|---|
| **Experiment config** (is experiment X active?) | a registry/flag read at runtime | whether a block has a live A/B right now, and the split | **on at PR merge** (Phase 2), cleared on rollback / promote |
| **Per-visitor selector** | client JS, **eager (before paint)** | given an active experiment, which bucket *this visitor* gets | every page load, stable per visitor |
| **Cycle ignition** (deterministic trigger or human trigger, §7) | CI / offline — or a person | *when to kick off the coordinator* for the next hypothesis | on underperformance signal (~4×/day cadence), or when a human brings analysis/theory |

- **Both baseline and variant code are loaded on page load**, like every EDS block, and selection happens at **decorate time**. Shipping both versions' code (a few KB of dormant variant code) is an **accepted trade**; it removes the flash-of-baseline / FOUC risk because there is no post-paint swap.
- Allocation must be **stable per visitor** — same visitor, same variant across pages and sessions (hashed visitor ID → bucket, decided client-side, persisted), or conversion attribution smears.
- **Baseline is always the default, fail-safe path.** If the config can't load, the selector errors, or the variant code throws, the block renders baseline. Nothing experimental may take a block down — the cold-start "do no harm" guarantee.
- **Selection is always a thin shared JS layer; the variant payload need not be JS.** Per-visitor stable bucketing requires JavaScript (CSS cannot hash a visitor ID, persist, or beacon). But that selector is written **once** and reused by every block. The variant the agent generates can be:
  - **CSS-only** (class-gated rules — `body.variant-x .block { … }`): cleanest, cheapest, safest. Tiny payload, cannot throw, trivial rollback. **Preferred for any purely visual/layout/affordance hypothesis.**
  - **JS** (alternate decorate logic): for genuine *behavioral* hypotheses. Higher risk; full a11y + visual-regression validation.
  - **Mixed**: structural + behavioral.
- **CSS toggles; JS branches.** A CSS variant is genuinely load-both-and-toggle (inactive rules are inert). A JS variant is **not** run-both-and-disable-one — the selector **branches**, executing *either* the baseline *or* the variant decorate path; both ship, only one runs per visitor.
- **One class does three jobs.** Reusing the native `variant-<name>` convention (§11.7), a single class simultaneously *marks* selection, *tags* RUM, and *gates* CSS. For layout-affecting variants the class must be set **eagerly, before LCP paint**, or FOUC is merely traded for CLS — which pollutes the very metric being measured.
- Even a pure-CSS variant is still a **code experiment**: a committed, `git diff`-able, PR-reviewable change to a `.css` file. Allowing CSS does not drift back toward content (§11.5).

### 11.7 Reuse the native RUM measurement convention; own only selection + generation

Do **not** rebuild measurement. Adobe's plugin already defines a RUM convention — the `experiment-<name>` / `variant-<name>` body-class tagging and the RUM conversion checkpoints. The orchestration JS should **adopt that exact convention**, inheriting Adobe's RUM tooling/dashboards for free. The backing store is pluggable (Target, Monetize, or something custom — §8.3); the convention is the contract.

The only two things the Factory replaces:

1. **Selection** — decorate-time / in-page, instead of document-routing.
2. **Generation** — agent-authored *code* variant, instead of human-authored *document*.

Positioning, defensible at an Adobe conference: *"I'm not replacing the experimentation framework — I'm extending its measurement convention down to the code layer it was never designed to reach."*

### 11.8 Cost posture

- Token spend occurs only at **analysis and coding** bursts (Phase 1) and the occasional retrospective (Phase 4). Data collection is passive and cheap, even at 10M visits.
- A batch cadence (e.g. ~4×/day) is trivially controllable.
- Preferred trigger is **evidence-based** (fire when a block crosses an underperformance threshold) or **human-initiated** (§7), not purely clock-based — cheaper and more defensible, since the factory acts on signal or on human intent.

### 11.9 Open-source boundary

- **Ships in the open-source core:** the coordinator + orchestration JS, the self-identifying block pattern, and the agent skill/instruction definitions, plus a reference EDS project.
- **Stays out:** the RUM collector and any Adobe/account coupling.
- Draw this line from the first commit so credentials never have to be untangled later.

## 12. The artifact chain (data model)

Each step produces a durable, human-readable artifact in git that the next step (human or agent) consumes. The chain *is* the audit trail and *is* the PR body. Within a cycle these files live on the branch/worktree (§7).

| Artifact | Phase | Produced by | Key fields |
|---|---|---|---|
| `observation.md` | 1 | Analyst | block identity, RUM performance, gap vs objective function |
| `hypothesis.md` | 1 | Architect + Theorist | testable theory, projected delta, `evidence_basis: measured \| reasoned`, `theoretical_revenue` (projected $/yr) |
| `verdict.md` | 1 | Validator | Lighthouse, accessibility, visual-regression results, pass/fail |
| `result.md` | 2 | Measurement (post-deploy) | did the theory hold, delta vs projection, `realized_revenue` vs theoretical, `significance: insufficient_data \| significant \| inconclusive`, rollback trigger state, terminal outcome: **`promote`** → Phase 3 \| **`retire`** — the outcome is **drawn by the Agentic Conclusion** (§8.4), not by the artifact itself |
| `findings.md` | 4 | Retrospective | patterns across N cycles, what humans kept challenging, proposed instruction changes |

In addition, the reference implementation commits a per-cycle **ledger** (`tried-experiments.jsonl`, one line per cycle) that the Analyst reads to avoid re-proposing tried experiments — durable cross-cycle memory that complements the per-cycle markdown chain.

**Honesty fields that are non-negotiable:**

- `evidence_basis` distinguishes data-driven hypotheses from cold-start reasoned guesses. Cold-start blocks have no RUM data, so the first hypothesis is necessarily `reasoned`. This must be visible, not hidden.
- `significance` prevents declaring winners on insufficient samples. A minimum sample threshold gates whether a result counts; no calling it early.
- `theoretical_revenue` (projected) and `realized_revenue` (actual) are first-class. The delta between them is what the retrospective learns from, and the revenue story is the headline of the whole system.

## 13. Build sequence

Build in this order. The foundation must be proven before the agents are worth adding.

1. ✅ **Variant-serving JS + RUM variant-tagging, no agents at all.** One hand-written A/B variant runs at decorate time with clean per-variant metrics (§11.6, §11.7) — built as the `scripts/experimentation/` foundation (registry + eager variant selector).
2. ✅ **The artifact chain + PR shape** — observation → hypothesis → verdict on a branch, rendered as a PR body.
3. ✅ **The coordinator + agent loop** — the hub orchestrating Analyst → Architect+Theorist → Builder → Validator over a shared per-cycle worktree, generating real PRs — built as `agent-runtime/` (merged in PR #3, with the false-PASS hole in visual verification closed).
4. ⬜ **Phase 2 cycle** — human + Claude Code review/merge on the branch, pre-deploy agentic validation, deploy via the test framework, live A/B, `result.md` + Agentic Conclusion closing the fast loop.
5. ⬜ **Phase 3 promote-or-retire** — the terminal action: an agent assembles the separate promotion PR, a human merges the winner into baseline (new permanent fixture), or the loser is retired. Proving the loop *collapses back to one code path* is part of "done."
6. ⬜ **Phase 4 retrospective + instruction PR** — the slow loop, Option A gated (or read-only as the demo fallback).

## 14. Demo scope (refine later)

- Scope the demo to **one block and one objective function** — embarrassingly specific. Generality is told, not shown.
- One block (e.g. a hero CTA), one metric, one clean loop closing on stage.
- Pre-seeded / real-enough RUM so the loop actually *completes* on stage; the measurement step needs traffic to be convincing.
- Manual ignition for the human + Claude Code review step (no webhook dependency live) — which the human-trigger path (§7) now makes a first-class flow rather than a demo hack.

## 15. Open threads

- **Where does the scheduled coordinator execute?** The runtime currently runs locally or in CI; the scheduled/triggered production home (GitHub Actions vs long-lived container vs Azure) is still to be confirmed — this is the one detail that changes how the CI/secrets wiring is done.
- **The "human in the loop?" dial's default position** (§8.4). Option A posture says start with a human at the verdict gate; define the statistical thresholds that would justify delegating routine conclusions to the agent.
- ~~Worktree mechanics for the shared store~~ — **resolved:** each cycle gets its own git worktree on a `cf-<id>` branch (clean isolation per hypothesis; the branch name doubles as the preview-URL label).

## 16. Packaging note

Start with a **single root `package.json`** where agent dependencies are `devDependencies` (never served, only run in CI). Helix ignores `node_modules`; EDS blocks do not import from it. Move to npm workspaces only if the agent orchestration becomes a publishable package or the dependency trees genuinely conflict.
