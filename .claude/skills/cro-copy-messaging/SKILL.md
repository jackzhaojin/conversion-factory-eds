---
name: cro-copy-messaging
description: CRO lens — does the wording lead with the visitor's value, specifically and concretely? Surveyed by the Analyst.
---

# Copy & Messaging

**Lens question:** Does the headline/CTA copy state a concrete value to the visitor
("Start saving in 2 minutes") rather than a feature or a generic verb ("Submit")?

**Signal of the gap (DOM/RUM):**
- DOM: generic CTA labels, feature-first headlines, jargon, hedged value claims,
  copy that describes the product instead of the visitor's outcome.
- RUM: solid traffic and visibility but weak click-through — the offer reads but
  doesn't compel.

**Variant kind it implies:** a **text/content-adjacent** change. Because this is the
*code* factory, a copy variant is delivered as a class-gated alternate node or a JS
text swap on the variant path — never by editing authored content (that would be the
document-routing model we deliberately reject, PRD §3.5). Keep the change small.
