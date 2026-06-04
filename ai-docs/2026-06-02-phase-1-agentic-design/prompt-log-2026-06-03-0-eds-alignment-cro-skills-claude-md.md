# EDS Alignment of CRO Skills + Agents, Layered CLAUDE.md — Prompt Log

**Date**: 2026-06-03
**Stage**: 0
**Agent**: claude-code
**Project**: conversion-factory-eds
**Status**: Complete ✅
**Deliverable**: 8 CRO lens cards + 5 spoke agents aligned with the EDS skill library; `cf-<id>` branch fix; layered CLAUDE.md set (root, `scripts/experimentation/`, `blocks/`, `agent-runtime/`, `.claude/`)

---

## Session: Reassess pre-EDS work against the installed EDS skill library

### Prompt 1: Reassess CRO skills + agents with EDS knowledge (8:18 PM)

> /plan OK now we have 42 skills loaded, including the skills in cro, those were written witout deep understnadindg of EDS edge delivery services. now that we have deep understanidng of EDS with skills loaded properly, can we reassess all the work done since the initial commit and make sure we update it? CRO skills need to be updated based on the knowledge of the rest of the skills '/Users/jackjin/dev/conversion-factory-eds/.claude/skills' and '/Users/jackjin/dev/conversion-factory-eds/.claude/agents' needs to be refreshed based on latest knowledge now

→ Response: 3 Explore agents + 1 Plan agent confirmed CRO skills/agents predate the EDS install (8bc02ce < fae31c7); plan-mode choices: enrich lens cards in place, hybrid agent knowledge, include adjacent runtime files. Key finds: pr-author missing required aem.page preview URL, `cf/<id>` branch breaks preview subdomains, repo uses `.button-wrapper` not `.button-container`.
→ Action: Plan approved → 17 files updated; verified via lint, tsc, smoke (5 spokes), visual-check `wiredThroughSelector:true`, frontmatter parse. ✅

---

### Prompt 2: Layered CLAUDE.md for the monorepo (9:20 PM)

> can you update CLAUDE.md and relevant claude rules for this? since this is a mono repo it's important to create different and layered claude.md file where appropriate. let's make srue all our work is clearly able to be maintained by claude

→ Response: Root CLAUDE.md gained a Conversion Factory section + map; 4 new layered files (wiring contract, blocks CF opt-in, agent-runtime guide, skills/agents maintenance rules); fixed stale `cf/<id>` in .gitignore comment.
→ Action: All referenced paths verified to exist; new .md files git-tracked but hlx-excluded (`*.md`). ✅

---

### Prompt 3: Commit + log the session (9:39 PM)

> /jack-git-commit single commit please and /conversation-logger to /Users/jackjin/dev/conversion-factory-eds/ai-docs/2026-06-02-phase-1-agentic-design

→ Response: Wrote this prompt log, staged everything, single conventional commit with provenance footers.
→ Action: `git add -A` + commit on main (no push). ✅
