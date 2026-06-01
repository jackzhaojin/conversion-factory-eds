---
date: 2026-06-01
time: "00:21"
platform: claude-ai
model: claude-opus-4-8
topic: conversion-factory-eds-agentic-architecture
tags: [agentic-ai, aem-eds, agent-sdk, multi-agent, ab-testing, monorepo]
prompt_count: 12
status: in-progress
---

# Conversion Factory — Agentic Block Evolution on EDS — Conversation Log

**Date**: 2026-06-01 00:21
**Platform**: Claude.ai
**Topic**: Designing the architecture for an adaptTo() 2026 talk — AI agents that evolve EDS block functionality via a closed RUM-driven feedback loop, later named "Conversion Factory"

---

## Session: Conversion Factory architecture design

### Prompt 1: Talk accepted, opening architecture question (repo + RUM)

**Inputs**: text + pasted document (~450 words)

> Hello! I submitted a talk to AdaptTo and we've moving forward most likely.
>
> Hi there,
> I'd like to submit a talk for adaptTo() 2026. Details below.
> Title: The Agentic Experience - AI-Driven Block Evolution for Edge Delivery Services
> Abstract:
> Personalization in AEM has traditionally meant swapping content. Different hero images, different copy, different CTAs. But what if personalization wasn't limited to content? What if the code and functionality itself could evolve?
> I was fortunate enough to be part of an elite group of A/B testing folks who went through a rigorous process of doing hypothesis to permanent production fixtures and code deployments. This got me thinking - how much of this can be made more agentic with human in the loop?
> This talk introduces the Agentic Experience. It's a system where AI agents analyze block performance via RUM data, generate new block variants as pull requests with full rationale, and self-track their impact after deployment. This creates a closed feedback loop that continuously improves the experience. Not by swapping content, but by building and iterating on dynamic functionality.
> The architecture runs on Edge Delivery Services and is composed of several key layers:
> - A block layer with self-identifying variant metadata and baseline/variant coexistence in the repo
> - A measurement layer extending EDS RUM with variant-level tracking and configurable objective functions
> - A multi-agent layer (analyst, architect, builder, theorist, validator) orchestrated via the Claude Agent SDK
> - A lightweight client-side JS orchestration layer that handles traffic allocation and variant serving
> - A governance layer with human-in-the-loop PR review, automated rollback triggers, and full audit trails
> Agents don't just generate code. They explain their reasoning. Every PR includes a testable theory on why the variant should outperform. It includes performance projections, validation results (Lighthouse, accessibility, visual regression), and clear objective function targets. Humans review and merge. The agent measures and learns. The loop closes.
> The talk will cover the architecture end to end and the design decisions behind each layer. It will include a live demo of the full agent loop: from performance analysis to PR generation to deployment and measurement.
> I plan to open source the core framework. That includes the orchestration JS, the self-identifying block pattern, and the agent skill definitions. Attendees will be able to experiment with this in their own EDS projects.
> Speaker: Jack Jin, Associate Director & Technical Architect, Accenture. 2024 AEM Rockstar Winner
> Time: 45 minutes (including live demo)
> Style: Front presentation with live demo
> Materials: Open source GitHub repo with the orchestration framework, self-identifying block pattern, agent skill definitions, and a reference EDS project. Code samples and architecture diagrams will be available to attendees.
> Happy to provide any additional details. Looking forward to hearing from you.
>
> ---
>
> The vision is grand however execution doesn't have to be super grand. i was thinking of starting a new code base from the latest block library da.live code base, and have that be the source of the mono repo if we need things outside of hte da.live site, le me know what you think.
>
> we'll need somewhere for the RUM data but that cna be done in a separate platform either adobe or not. but if i do, we can manage the code base and setup logic in the da.live eds repo but with helix ignored, what do you think?

📎 *Pasted: the full adaptTo() 2026 talk submission for "The Agentic Experience"*

→ Response: Endorsed starting from the block library codebase; advised single repo with folders over a true monorepo until something forces the split; confirmed Helix-ignore pattern and external RUM are the right shape.
→ Action: Flagged the hard wall needed between ships-to-edge (orchestration JS) and runs-in-CI (agent SDK) code; raised live-demo measurement as the biggest execution risk.
→ Tools: none

---

### Prompt 2: Data should be observable and inclusive to humans

**Inputs**: text only

> I think data for the whole thing can be architected. Ideally we some how make data driven decisions sometimes, and all analyzes and pr requirement should be observable. We don’t need a full on second brain but I think a lot of this need to have inclusive to humans, which means humans and AI need the right context at the right steps

→ Response: Reframed the system as a shared workspace where humans and agents read/write the same context per step; observability = the interface, not an afterthought.
→ Action: Proposed the artifact-per-step chain (observation → hypothesis → PR → verdict → result); proposed `evidence_basis: measured | reasoned` field; established the PR body as the rendered artifact chain.
→ Tools: none

---

### Prompt 3: Request for a process diagram

**Inputs**: text only

> I’ll need a diagram I can reflect on, can you draw a process diagram first and let me see if we’re aligning and maybe get some inspiration from you

→ Response: Built a top-to-bottom process diagram of the artifact chain, color-coded by owner (agentic/human-AI/deterministic).
→ Action: Created agentic-experience.drawio; flagged two open forks — collapse vs expand the five agents, and whether reject loops to theorist (bad hypothesis) or builder (bad code). ✅
→ Tools: view, bash_tool, create_file, present_files

---

### Prompt 4: Output as SVG for phone viewing

**Inputs**: text only

> Can you output in svg? I’m on my phone

→ Response: Drawio headless render needs a display, so hand-built a clean phone-friendly SVG of the same diagram.
→ Action: Created agentic-experience.svg; reiterated the two open forks for gut check. ✅
→ Tools: bash_tool, create_file, present_files

---

### Prompt 5: Add retrospective + self-improvement, name the project

**Inputs**: text only

> ya looks pretty close. retrosepctive and how it worked should be collected in data like you're doing, and uhmm.. ideally all the data AI contributes and saves should be human readable and reviewable.
>
> retrospective data should have its own process to be put back into the agent instructions so it's self improving.
>
> also let's call this project conversion factory

→ Response: Named the project Conversion Factory; identified two feedback loops at different tempos — fast (result→RUM→next analysis) and slow (result→retrospective→updated agent instructions).
→ Action: Established that retrospective instruction-updates should themselves be reviewable PRs against instruction files; posed the open question of human-gated vs auto-applied instruction changes (leaned gated).
→ Tools: none

---

### Prompt 6: Where to store what — DB vs markdown

**Inputs**: text only

> Storage for the whole thing is interesting - we need to find out what should be stored in a database like cosmo db, supabase, air table, or others, and what should be like markdown files that can be easily human readiable and modifiable

→ Response: Reframed the split as decision-grade context (git markdown) vs operational data (database), not "DB vs files."
→ Action: Recommended reasoning artifacts + instruction files in git; raw RUM events + variant/traffic assignment + live tallies in a DB; retrospective reads markdown directory at demo scale, DB only at hundreds of cycles. Principle: git = source of truth for what's reasoned/reviewed, DB = source of truth for what's aggregated.
→ Tools: none

---

### Prompt 7: Any other high-level topics before low-level design

**Inputs**: text only

> ya i think you got it correct, any other approach or high level topics i should consider before starting to build out at a lower level design?

→ Response: Named six pre-build considerations, biggest being the variant-serving JS (FOUC/measurement-pollution risk).
→ Action: Covered statistical significance as credibility landmine, concurrency + objective-function shape, cost/rate-limit ceilings, cold-start "do no harm" rollback threshold, demo scoping to one block/metric, and the open-source boundary; recommended building variant-serving + RUM tagging first with no agents.
→ Tools: none

---

### Prompt 8: User resolves variant serving, stats story, scope, cost

**Inputs**: text only

> oh the variance thing - i think for the a/b test to work, both code has to be loaded on page load similar to every block, and it's done at decorate time in eds block so like, this is just efficient. it also means that this variation of the block will also load multiple versions, which i'm ok with.
>
> agreed that statistical significance, and, a simlar concept was done at a larger company where theortical revenue was calculated. i think it's really important that we can tell that story.
>
> yeah maybe to start just A/B and not multivariant. one hypotheis at a time and value over volumn. In the original narrative, this company has billions of dollars and revenue, where any block or component is easily justfiable in returns to revenue, and the company already has all the blocks/components it could want over the years AEM was there. but how do you improve something this mature? this is what this is about. Theory and proof and a lot of done agentically.
>
> cost for tokens is only at analysis and coding, if the sites gets 10M visits, it just collects data and until it gets parsed, cost should be easily controlable, even a thing runs x4 a day shouldn't be that bad

→ Response: Confirmed decorate-time serving resolves FOUC (deliberate trade: ship both, render one); elevated theoretical revenue to the talk's headline; endorsed A/B + value-over-volume; confirmed cost model.
→ Action: Flagged stable-per-visitor allocation (hashed ID bucket); reframed the talk thesis as "how do you improve a mature, saturated site"; recommended evidence-based trigger over clock-based; pushed theoretical_revenue as a first-class field on hypothesis.md and result.md.
→ Tools: none

---

### Prompt 9: PR review should challenge both code and hypothesis

**Inputs**: text only

> Oh one thing I'd like to add that the human gated PR should be able to challenge both the code implementation and the human hypothesis. it would be a nice to have for github to have a hook that listens for its own PR comments and mentions, but for the stage demo that would be optional.  For the demo maybe human leaves a feedback, challenges either code or the hypotheisis, and then AI takes it back on the same branch and does modification.

→ Response: Upgraded the review gate to a two-layer challenge (hypothesis → theorist, code → builder), mapping onto the earlier reject-fork; webhook is ignition not architecture, so manual trigger is fine and safer for the demo.
→ Action: Established same-branch append (not overwrite) for the artifact chain — challenges + responses become readable history feeding the retrospective; defined three review exits (approve / challenge code / challenge hypothesis).
→ Tools: none

---

### Prompt 10: Choose the self-improvement governance model

**Inputs**: text only

> retrospective feels essential for not only for the performance to get better and its essential memory we'll need to commit into code base with human review.
>
> what do you recommend? give me some options and assessments of why i would choose each

→ Response: Laid out four models — A (fully gated PR), B (tiered autonomy), C (auto-apply + rollback), D (read-only findings) — with tradeoffs.
→ Action: Recommended A for build + talk (consistent with the hypothesis-challenge precedent), architected so B is a later config flag, D as demo-scope escape hatch, C avoided for reasoning changes; named the fast-auto/slow-gated asymmetry as a slide-worthy insight.
→ Tools: none

---

### Prompt 11: Confirm Option A, update the SVG

**Inputs**: text only

> Ya let’s go option A for human in the loop, update the svg file from our conversation

→ Response: Confirmed Option A and rebuilt the full diagram as Conversion Factory.
→ Action: Created conversion-factory.svg with fast loop, slow loop (retrospective→findings→instruction PR→human review→instruction store), three-exit review gate, evidence_basis/theoretical_revenue/significance fields, git/DB visual split, governance + open-source annotations. ✅
→ Tools: create_file, bash_tool, present_files

---

### Prompt 12: Monorepo feasibility for agentic + EDS code

**Inputs**: text only

> looking at this - i guess we have the EDS code base with the blocks and the actual PR, as well as the agentic capabilities and agent looping. is it still possible keep the same mono repo? all the agentic stuff needs to run and deploy, which can live in the same repo

→ Response: Yes — one repo, three runtimes (ships-to-edge, runs-in-CI, external service); the monorepo is what makes "PR body = artifact chain" and the slow-loop instruction PRs coherent.
→ Action: Recommended folder boundary + .hlxignore + CI-held secrets (the real footgun is credentials, not coexistence); single root package.json with agent deps as devDependencies to start, workspaces only if forced; asked where the Agent SDK executes (assumed GitHub Actions on schedule).
→ Tools: none

---

**Session summary**: 12 prompts. Designed the Conversion Factory architecture end-to-end for an adaptTo() 2026 talk — settled the artifact-chain-in-git model, the git/database storage split, two-tempo feedback loops, three-exit human review gate, Option A (gated) self-improvement, decorate-time A/B serving, theoretical-revenue framing, and single-repo/three-runtime structure. Produced two diagrams (drawio + SVG, latest is conversion-factory.svg). Open thread: where the Agent SDK executes.

<!-- The /log invocation that triggered this file is not itself logged, so the live chat has one more user turn than prompt_count reflects. -->
