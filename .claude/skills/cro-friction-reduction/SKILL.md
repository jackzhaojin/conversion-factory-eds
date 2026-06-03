---
name: cro-friction-reduction
description: CRO lens — what steps, fields, or hesitation points stand between intent and completion? Surveyed by the Analyst.
---

# Friction Reduction

**Lens question:** What is between the visitor's intent and the completed action,
and can a step or a doubt be removed rather than added?

**Signal of the gap (DOM/RUM):**
- DOM: long forms, redundant fields, actions hidden behind hovers/accordions,
  required scrolling to reach the action, modal interruptions.
- RUM: drop-off between impression and engagement; high bounce on a page whose
  action is below the fold; time-on-block high but conversion low (hesitation).

**Variant kind it implies:** **CSS-only** when the fix is surfacing/reordering
(hoist the action above the fold, reveal a hidden control). **JS** when it changes
behavior (defer a field, inline a step). Prefer the CSS framing first.
