---
name: cro-cta-clarity
description: CRO lens — is the primary action obvious, singular, and labeled with a value-bearing verb? Surveyed by the Analyst.
---

# CTA Clarity

**Lens question:** Can a visitor tell, in under a second, what the one action is —
and is it labeled with what they get, not what they do?

**Signal of the gap (DOM/RUM):**
- DOM: no visually dominant button; multiple competing CTAs of equal weight; vague
  labels ("Submit", "Learn more"); the primary action rendered as a plain text link.
- RUM: high impressions but low click-through on the objective action; clicks
  scattered across secondary links instead of the intended one.

**Variant kind it implies:** usually **CSS-only** — promote one button to a single
dominant affordance (size, color, weight, spacing). Copy changes are CSS-adjacent
but may need a JS/text variant. Cheapest, safest class of experiment.
