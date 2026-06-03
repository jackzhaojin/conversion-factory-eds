import { loadCSS, sampleRUM } from '../aem.js';
import { getActiveExperiments } from './registry.js';

/**
 * Conversion Factory — client-side variant selection (the thin shared layer).
 *
 * Written ONCE and reused by every block (PRD §3.6): given the active-experiment
 * config, decide which bucket THIS visitor gets, set the eager body classes that
 * select + RUM-tag + CSS-gate the variant, and tag RUM. The variant payload itself
 * lives in a block's `*.variants.css` (or JS); this file never changes per block.
 *
 * Invariants:
 *  - Stable per visitor: same visitor → same bucket across pages/sessions, or
 *    conversion attribution smears.
 *  - Eager, before LCP paint: classes must be set before `decorateMain`/`appear`
 *    so layout-affecting variants don't trade FOUC for CLS.
 *  - Do no harm: any failure renders baseline (no experiment classes). Nothing
 *    experimental may take a block down.
 */

const VISITOR_ID_KEY = 'cf-visitor-id';

/**
 * Stable, persisted visitor id. Independent of Adobe's per-session `hlx.rum.id`
 * (which is not stable enough for cross-session attribution).
 * @returns {string}
 */
function getVisitorId() {
  try {
    const store = window.localStorage;
    let id = store.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = (window.crypto && window.crypto.randomUUID)
        ? window.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      store.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch (e) {
    // localStorage blocked (private mode / cookie wall) — volatile id keeps the
    // page working; attribution for this visitor is simply not persisted.
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/**
 * Deterministic string → [0,1) hash. No bitwise ops (kept within Number-safe
 * range) so the same visitor+experiment always lands in the same bucket.
 * @param {string} str
 * @returns {number}
 */
function hashToUnit(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) % 2147483647;
  }
  return h / 2147483647;
}

/**
 * Select active variants and set the eager body classes. Call at the very top of
 * `loadEager`, before `decorateMain` and `appear`.
 * @param {Document} doc
 */
export default function selectVariants(doc = document) {
  try {
    const experiments = getActiveExperiments();
    const blockKeys = Object.keys(experiments);
    if (!blockKeys.length) return;

    const visitorId = getVisitorId();

    blockKeys.forEach((blockKey) => {
      const {
        name, split = 0.5, variantCss,
      } = experiments[blockKey];
      const inVariant = hashToUnit(`${visitorId}:${name}`) < split;
      const variantClass = inVariant ? `variant-${name}` : 'variant-control';

      // One class does three jobs: select, RUM-tag, CSS-gate (PRD §3.6).
      doc.body.classList.add(`experiment-${name}`, variantClass);

      // Load the class-gated payload present-but-inert before paint (no FOUC/CLS).
      if (inVariant && variantCss) {
        loadCSS(`${window.hlx.codeBasePath}${variantCss}`);
      }

      // Reuse Adobe's native RUM convention — inherit their tooling/dashboards.
      sampleRUM('experiment', { source: name, target: inVariant ? 'variant' : 'control' });
    });
  } catch (e) {
    // Do-no-harm fail-safe: baseline renders, no experiment classes set.
    // eslint-disable-next-line no-console
    console.warn('[conversion-factory] variant selection skipped', e);
  }
}
