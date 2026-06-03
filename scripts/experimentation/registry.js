/**
 * Active experiment configuration — the "experiment config" switch (PRD §3.6).
 *
 * This is a static module, read at runtime before paint. It is flipped ON when a
 * variant PR merges (Phase 2) and cleared on promote/rollback (Phase 3). The
 * Builder agent edits the `EXPERIMENTS` map to register a new challenger.
 *
 * Each entry is keyed by block name. `name` is the experiment id reused for the
 * Adobe-native RUM body classes (`experiment-<name>` / `variant-<name>`) and the
 * `sampleRUM('experiment', …)` tag, so we inherit Adobe's RUM tooling for free
 * (PRD §3.7).
 *
 * @typedef {Object} Experiment
 * @property {string}  name        Experiment id (used for body classes + RUM).
 * @property {boolean} active      Whether the A/B is live right now.
 * @property {number}  split       Fraction [0,1) bucketed into the variant.
 * @property {string} [variantCss] Code-base-relative path to the class-gated CSS payload.
 */

/** @type {Object<string, Experiment>} */
export const EXPERIMENTS = {
  // Seed example — left inactive so the boilerplate ships unchanged. Flip
  // `active: true` (or let the Builder do it) to take the hero CTA challenger live.
  // hero: {
  //   name: 'hero-cta-clarity',
  //   active: true,
  //   split: 0.5,
  //   variantCss: '/blocks/hero/hero.variants.css',
  // },
};

/**
 * @returns {Object<string, Experiment>} only the currently-active experiments.
 */
export function getActiveExperiments() {
  return Object.fromEntries(
    Object.entries(EXPERIMENTS).filter(([, exp]) => exp && exp.active),
  );
}
