# Verdict — {{TARGET_BLOCK}}

> Produced by **Validator** · cycle `{{CYCLE_ID}}` · overall: `{{PASS | FAIL}}`

## Guardrail results
| Guardrail | Threshold | Result | Evidence |
|---|---|---|---|
| lint | no new errors | {{PASS / FAIL}} | {{`npm run lint` output summary}} |
| wiring contract | registry.js active entry, no rogue files/flags | {{PASS / FAIL}} | {{grep + diff-stat + `wiredThroughSelector` evidence}} |
| {{lcp_ms_p75}} | {{≤ 2500}} | {{PASS / FAIL / NOT-RUN (Phase 1 stub)}} | {{evidence or "not wired"}} |
| {{cls_p75}} | {{≤ 0.1}} | {{…}} | {{…}} |
| accessibility | {{≥ 100 / no regression}} | {{…}} | {{contrast/focus/target reasoning + code-review items}} |
| visual regression | no above-fold shift | {{…}} | {{…}} |
| viewport 375px (mobile) | layout sane, change present, no console errors | {{PASS / FAIL}} | {{screenshot + console summary}} |
| viewport 768px (tablet) | layout sane, change present, no console errors | {{…}} | {{…}} |
| viewport 1200px (desktop) | layout sane, change present, no console errors | {{…}} | {{…}} |

## Overall verdict
`{{PASS | FAIL}}` — {{one line}}

## If FAIL — actionable note for the Builder
{{Specific, line-referenced change that would pass. Omit if PASS.}}
