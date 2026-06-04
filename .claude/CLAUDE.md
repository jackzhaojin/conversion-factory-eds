# .claude/ — maintaining the skills and spoke agents

Two skill families live in `skills/`, plus the five Conversion Factory spoke
definitions in `agents/`. They are consumed by BOTH interactive Claude Code sessions
and the headless Agent SDK runtime (`agent-runtime/`), so changes here change agent
behavior — treat edits like code, not docs.

## Skill families

- **EDS library** (`aem-cli`, `building-blocks`, `content-driven-development`,
  `da-content`, `testing-blocks`, `code-review`, …): vendored from Adobe's skill
  set. Prefer minimal local divergence; if a skill is wrong for this repo,
  consider documenting the repo-specific fact in a layered CLAUDE.md (e.g.
  `blocks/CLAUDE.md`) instead of forking the skill.
- **CRO lenses** (`cro-*`): ours. Eight one-page lens cards the Analyst spoke
  surveys every cycle to pick the highest-value gap.

## CRO lens-card rules (locked by design)

- **Shape is fixed:** `# Title` → **Lens question** → **Signal of the gap
  (DOM/RUM)** → **Variant kind it implies** → optional `## Related Skills` footer.
- **One screen max (~35 lines).** The Analyst reads all eight every cycle; brevity
  is a feature. Depth belongs in the EDS library skills they link to.
- **`description:` frontmatter is the Analyst's survey index** — keep it stable;
  rewording it changes lens selection behavior.
- **Frontmatter house style** (matches the EDS library):
  ```yaml
  ---
  name: cro-<lens>
  description: CRO lens — <question>? Surveyed by the Analyst.
  license: Apache-2.0
  metadata:
    version: "x.y.z"   # bump on every content change
  ---
  ```
- DOM signals must use **repo-accurate vocabulary** (e.g. `a.button` +
  `.primary`/`.secondary`/`.accent` in `p.button-wrapper` — never the boilerplate's
  `.button-container`). Verify against `scripts/scripts.js` before citing selectors.
- Ethical guardrails (no fabricated proof/scarcity) are non-negotiable — never
  soften them.

## Spoke agent rules (`agents/*.md`)

- The five spokes (analyst, architect-theorist, builder, validator, pr-author) are
  dispatched in sequence by `agent-runtime/prompts/coordinator.md`. Each reads the
  prior artifact, does ONE job, writes ONE artifact. Don't merge or split spokes
  without changing the coordinator.
- **Locked sections — do not soften or remove:**
  - builder.md: "The activation contract — DO NOT improvise it" + the MUST NOT list
    + the "Never again" institutional memory (a real prior failure).
  - validator.md: wiring-contract-first ordering + "a false PASS is the worst
    outcome" + the mandatory browser check.
  - pr-author.md: the preview-URL requirement (project CLAUDE.md: PRs without an
    aem.page link are rejected).
- **Knowledge model is hybrid:** non-negotiable standards are inlined in the spoke;
  EDS library skills are referenced by name for depth. Keep inlined facts in sync
  with the skills they came from (building-blocks, testing-blocks, code-review).
- **Paired files** — when you edit one side, check the other:
  - `validator.md` ↔ `agent-runtime/templates/verdict.template.md`
  - `pr-author.md` ↔ `agent-runtime/templates/pr-body.template.md`
  - `builder.md`/`validator.md` ↔ `scripts/experimentation/CLAUDE.md` (the contract)
  - `analyst.md` ↔ the CRO lens cards it surveys
- Frontmatter: `name`, `description` (used for dispatch), `tools` (keep minimal —
  the validator gets Bash, the architect doesn't), optional `model` (pr-author runs
  haiku).

## Verifying changes here

1. Frontmatter still parses (a broken `---` block silently drops the skill/agent).
2. `cd agent-runtime && npm run smoke` — all five spokes must be discovered.
3. For CRO skills: confirm each is still one screen and the description line is
   unchanged (unless changing it is the point).
