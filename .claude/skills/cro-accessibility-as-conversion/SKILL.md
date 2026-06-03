---
name: cro-accessibility-as-conversion
description: CRO lens — are real users excluded from converting by contrast, target size, focus, or semantics? Surveyed by the Analyst.
---

# Accessibility as Conversion

**Lens question:** Is anyone being prevented from completing the action — low
contrast, tiny tap targets, keyboard traps, missing labels — such that fixing
access *is* a conversion lift, not just compliance?

**Signal of the gap (DOM/RUM):**
- DOM: contrast below WCAG AA on the CTA, target < 44px, action reachable only by
  mouse, unlabeled controls, heading order broken.
- RUM: disproportionate drop-off on mobile / touch; conversion gap that tracks with
  small-viewport or assistive-tech segments.

**Variant kind it implies:** **CSS-only** for contrast, target size, focus-visible
styling. **Mixed** if semantics/ARIA need repair. This lens is also a guardrail —
a variant from another lens must never regress it.
