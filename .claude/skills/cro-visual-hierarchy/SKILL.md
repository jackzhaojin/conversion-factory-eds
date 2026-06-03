---
name: cro-visual-hierarchy
description: CRO lens — does the eye land on the most important element first? Surveyed by the Analyst.
---

# Visual Hierarchy

**Lens question:** Does the visual weight of the block match the *importance* of its
elements — does attention flow headline → value → action, or is it flat/competing?

**Signal of the gap (DOM/RUM):**
- DOM: the action has the same weight as decoration; key copy is the same size as
  fine print; no clear focal point; contrast too low between primary and secondary.
- RUM: engagement spread thin; the objective element under-clicked relative to its
  intended prominence.

**Variant kind it implies:** **CSS-only**, almost always — type scale, weight,
color, spacing, and z-order. The archetypal cheap, safe code experiment. Must set
the variant class eagerly so re-weighting an above-the-fold element doesn't cause CLS.
