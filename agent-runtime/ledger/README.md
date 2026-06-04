# Tried-experiments ledger

`tried-experiments.jsonl` is the **durable memory** of the Conversion Factory: one
line per experiment ever attempted, per block. It exists because the per-cycle
`cycles/<id>/` pool is gitignored and recreated every run — so without this file the
Analyst would see **zero** prior art on every fresh branch and happily re-propose a
lens that was already tried and rejected.

- **The Analyst reads this file first**, filters to the `TARGET_BLOCK`, and treats
  every listed `(block, lens)` pair as *already tried* — it must pick an untried gap
  or justify revisiting one with new evidence.
- **The Coordinator appends one line at the end of every cycle** (including no-ops),
  so the memory accumulates. It is committed with the cycle's PR, so once merged to
  `main` it is visible to all future cycles.

This file is committed (durable) but lives under `agent-runtime/`, which `.hlxignore`
excludes from the edge — it never ships to the browser.

## Schema (one JSON object per line)

| field | type | meaning |
|---|---|---|
| `cycle_id` | string | the cycle that produced this entry |
| `date` | string | `YYYY-MM-DD` |
| `block` | string | target block |
| `lens` | string | the CRO lens chosen (e.g. `cro-cta-clarity`) — or `none` for a no-op |
| `variant_name` | string\|null | the registry experiment id, if a variant was built |
| `hypothesis` | string | one-line theory |
| `evidence_basis` | `measured`\|`reasoned` | honesty field carried from the Analyst |
| `verdict` | `pass`\|`fail`\|`no-op` | the Validator's outcome (or `no-op`) |
| `outcome` | string | short human note: why it ended this way / what to avoid repeating |
| `source` | string | `cycle` for real runs, `seed` for hand-authored history |

## Appending (Coordinator)

```bash
echo '{"cycle_id":"…","date":"…","block":"hero","lens":"cro-cta-clarity","variant_name":"hero-cta-clarity","hypothesis":"…","evidence_basis":"reasoned","verdict":"pass","outcome":"…","source":"cycle"}' \
  >> agent-runtime/ledger/tried-experiments.jsonl
```
