---
name: cro-social-proof
description: CRO lens — does the block show that others already chose this, at the moment of decision? Surveyed by the Analyst.
---

# Social Proof

**Lens question:** At the decision point, is there evidence that other people /
real numbers / authorities already trust this — and is it visible, not buried?

**Signal of the gap (DOM/RUM):**
- DOM: testimonials, ratings, counts, or logos exist in content but render far from
  the action, or are absent entirely next to a high-stakes CTA.
- RUM: low conversion on a block where the offer is sound but trust cues are missing
  or visually disconnected from the action.

**Variant kind it implies:** **CSS-only** when the proof already exists in the DOM
and only needs to be moved/emphasized next to the CTA. **Mixed** if new proof
content must be injected. Never fabricate proof — only surface what is real.
