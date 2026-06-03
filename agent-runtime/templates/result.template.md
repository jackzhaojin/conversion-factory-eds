# Result — {{TARGET_BLOCK}}

> Phase 2 artifact (post-deploy) · cycle `{{CYCLE_ID}}` · drawn by the agentic-conclusion step (PRD §5.3)

## Did the theory hold?
{{Plain-language answer.}}

## Measured vs projected
- **Objective delta — projected:** {{from hypothesis}}
- **Objective delta — realized:** {{measured}}
- **theoretical_revenue:** {{from hypothesis}}
- **realized_revenue:** {{measured}}

## Significance
`{{insufficient_data | significant | inconclusive}}` — sample {{n}}, threshold {{n}}.
_No calling it early on insufficient samples._

## Rollback trigger state
{{armed / not-triggered / triggered — and why}}

## Terminal outcome
`{{promote | retire}}` → {{Phase 3 promotion PR | variant removed, baseline remains}}
