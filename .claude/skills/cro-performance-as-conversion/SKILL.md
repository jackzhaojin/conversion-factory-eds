---
name: cro-performance-as-conversion
description: CRO lens — is slowness (LCP/CLS/INP) the thing suppressing conversion? Surveyed by the Analyst.
---

# Performance as Conversion

**Lens question:** Is the block losing conversions to *speed* — slow LCP, layout
shift, sluggish interaction — rather than to clarity or trust?

**Signal of the gap (DOM/RUM):**
- DOM: oversized hero images, render-blocking work, layout that shifts after paint,
  heavy decorate-time JS.
- RUM: poor LCP/CLS/INP percentiles correlated with the conversion gap; bounce that
  rises with load time. **If LCP/CLS are already healthy, this lens is the wrong one**
  — do not pick it just because it's measurable.

**Variant kind it implies:** **CSS-only** (smaller assets, reserve space to kill
CLS) or **JS** (defer/trim decorate work). Note: this overlaps the platform's own
performance budget — only pick it when speed is genuinely the binding constraint.
