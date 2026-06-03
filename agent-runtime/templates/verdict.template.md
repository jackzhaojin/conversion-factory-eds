# Verdict — {{TARGET_BLOCK}}

> Produced by **Validator** · cycle `{{CYCLE_ID}}` · overall: `{{PASS | FAIL}}`

## Guardrail results
| Guardrail | Threshold | Result | Evidence |
|---|---|---|---|
| lint | no new errors | {{PASS / FAIL}} | {{`npm run lint` output summary}} |
| {{lcp_ms_p75}} | {{≤ 2500}} | {{PASS / FAIL / NOT-RUN (Phase 1 stub)}} | {{evidence or "not wired"}} |
| {{cls_p75}} | {{≤ 0.1}} | {{…}} | {{…}} |
| accessibility | {{≥ 100 / no regression}} | {{…}} | {{contrast/focus/target reasoning}} |
| visual regression | no above-fold shift | {{…}} | {{…}} |

## Overall verdict
`{{PASS | FAIL}}` — {{one line}}

## If FAIL — actionable note for the Builder
{{Specific, line-referenced change that would pass. Omit if PASS.}}
