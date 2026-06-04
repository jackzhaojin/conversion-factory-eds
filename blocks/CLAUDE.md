# blocks/ — block conventions + Conversion Factory opt-in

All standard EDS block rules from the root `CLAUDE.md` apply (decorate contract,
block-scoped CSS, mobile-first 600/900/1200 breakpoints, accessibility). This file
adds what is specific to this repo.

## Repo-specific decoration facts

- **Buttons** (`decorateButtons` in `scripts/scripts.js`): authored `strong > a` →
  `a.button.primary`, `em > a` → `a.button.secondary`, `strong+em > a` →
  `a.button.accent`, each wrapped in `p.button-wrapper`. This repo does **NOT** use
  the boilerplate's `.button-container` — target `.button-wrapper a.button`.
- Use the CSS custom properties from `styles/styles.css`; don't hardcode theme values.

## Conversion Factory opt-in (per block)

A block enters the agentic A/B loop by adding two files next to its baseline code:

| File | Purpose | Ships to edge? |
|---|---|---|
| `<block>.manifest.json` | Objective function (metric, baseline, direction) + guardrails (LCP/CLS/INP p75, accessibility, baseline_is_failsafe) the Validator enforces | No (`*.manifest.json` is hlxignored) |
| `<block>.variants.css` | Class-gated variant payload, rules gated on `body.variant-<name> .<block> { … }` | Yes — loaded by `variant-selector.js` only when an experiment is active |

See `blocks/hero/` for the seed example of both.

## Variant rules (enforced by Builder/Validator agents — follow them as a human too)

- **Never edit baseline `<block>.css`/`<block>.js` to change the control.** The
  variant is additive and class-gated; baseline must remain the fail-safe default.
- CSS-only variants: extend `<block>.variants.css`; leave `<block>.js` untouched.
- JS variants (behavioral only): branch inside the existing decorate path on
  `document.body.classList.contains('variant-<name>')` — execute *either* baseline
  *or* variant logic, never both. The body class set by
  `scripts/experimentation/variant-selector.js` is the only signal (see
  `scripts/experimentation/CLAUDE.md` for the full wiring contract).
- The `<name>` in the CSS gate must exactly match the `name` registered in
  `scripts/experimentation/registry.js`.
- Note: `body.variant-<name>` gating (Conversion Factory, code-side, invisible to
  authors) is distinct from EDS-native authored block variants (`Hero (Dark)` →
  `.hero.dark`, chosen in the document). Both exist; don't conflate them.
