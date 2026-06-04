# scripts/experimentation/ — the Conversion Factory wiring contract

This directory is the **only experiment code that ships to the edge** (~5KB total).
Everything else in the Conversion Factory — agents, skills, validation — exists to
produce safe edits to the two files here and to the block payloads they activate.
Treat this file as the contract; the agents in `.claude/agents/` are written against it.

## The one activation mechanism

```
registry.js (EXPERIMENTS map, active: true)
  → variant-selector.js runs EAGERLY in loadEager(), BEFORE decorateMain()
    → buckets the visitor (stable hash of localStorage `cf-visitor-id` vs split)
    → sets body classes: `experiment-<name>` + (`variant-<name>` | `variant-control`)
    → loadCSS(variantCss) so the payload is present-but-inert before LCP (no FOUC/CLS)
    → sampleRUM('experiment', { source: name, target: 'variant'|'control' })
  → variant code gates on body.variant-<name> (CSS) or classList.contains (JS branch)
```

## Hard rules (violations have shipped dead code before)

- **There is NO second mechanism.** Never add a JSON registry, a per-cycle config
  file, `window.__cfExperiments`, or any other activation flag. A prior cycle
  shipped exactly that and the variant never activated. `registry.js` (a JS module)
  IS the registry.
- **Baseline is the fail-safe default.** Any throw inside the selector must leave
  the page rendering baseline with no experiment classes. Never make baseline
  rendering depend on experiment code succeeding.
- **Timing is load-bearing.** `selectVariants(doc)` is called at the top of
  `loadEager()` in `scripts/scripts.js`, before `decorateMain`. Moving it later
  breaks class-gated CSS (CLS/FOUC) and JS branches that read the body class at
  decorate time.
- **Naming:** experiment `name` is kebab-case `<block>-<lens>` (e.g.
  `hero-cta-clarity`). It is reused verbatim as the body-class suffix, the RUM tag,
  and the CSS gate `body.variant-<name>` — one name, three uses, must match exactly.
- **Keep it tiny.** This code runs eagerly on every page view. No dependencies, no
  blocking work, minimal bytes.
- `getActiveExperiments()` filters on `active` — flipping `active: false` is the
  rollback switch; deleting the entry is the cleanup after promote/retire.

## Who edits what

- **Builder spoke** adds an `EXPERIMENTS` entry (active) + the block's variant payload.
- **Humans** flip `active` at merge (Phase 2) and clear entries on promote/rollback
  (Phase 3).
- `variant-selector.js` itself should almost never change — if it must, every active
  experiment and the visual-check harness are downstream.

## Verifying any change here

Run the wiring proof (requires a dev server serving THIS working copy, and at least
one active entry — temporarily un-comment the seed hero entry if needed, revert after):

```bash
npx -y @adobe/aem-cli up --no-open --html-folder drafts &
node agent-runtime/scripts/visual-check.mjs \
  --url http://localhost:3000/drafts/hero-demo \
  --block hero --selector ".hero a.button" --out /tmp/cf-check
```

PASS = exit 0 + `"wiredThroughSelector": true` + non-empty `changed`. The check
drives the real selector (it does NOT inject classes); exit 1 means the wiring is
broken, not the check.
