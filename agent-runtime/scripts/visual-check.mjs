#!/usr/bin/env node
/*
 * Conversion Factory — variant verification (the "actually wired, not just pretty" gate).
 *
 * The Builder and Validator MUST run this before they report. It does NOT inject the
 * variant class — that would prove the CSS renders while saying nothing about whether
 * the variant actually activates. Instead it drives the REAL selection path:
 *
 *   scripts/experimentation/registry.js  →  variant-selector.js  →  body.variant-<name>
 *   →  loadCSS(variantCss)  →  the variant rule applies.
 *
 * It reads the active experiment straight out of registry.js, forces this visitor into
 * the variant bucket (and, separately, the control bucket) using the SAME hash the
 * selector uses — via a pre-navigation localStorage seed, not a class injection — then
 * asserts the PAGE ITSELF added `body.variant-<name>` and that the target's computed
 * style changed. If the experiment isn't registered/active, or the body class never
 * appears, the variant is dead wiring and this FAILS — which is exactly the bug a
 * pixel-only check misses.
 *
 * Usage:
 *   node agent-runtime/scripts/visual-check.mjs \
 *     --url http://localhost:3000/drafts/hero-demo \
 *     --block hero \
 *     --selector ".hero a.button" \
 *     --out cycles/<id>
 *   (--name <experiment> optional; defaults to the active experiment for --block)
 *
 * Exit 0 = variant is wired through the real selector AND visibly differs from control.
 * Exit 1 = not wired / no visible change / load error. Prints a JSON line to stdout.
 */
import { mkdirSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { pathToFileURL } from 'url';

function arg(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const repoRoot = resolve(arg('--repo-root', process.cwd()));
const url = arg('--url', 'http://localhost:3000/drafts/hero-demo');
const block = arg('--block', '');
let name = arg('--name', '');
const selector = arg('--selector', '.hero a.button');
const outDir = resolve(repoRoot, arg('--out', '.playwright-cli'));

const fail = (msg, code = 2) => { process.stderr.write(`visual-check: ${msg}\n`); process.exit(code); };

if (!block && !name) fail('--block <name> (or --name <experiment>) is required');

// 1. Read the REAL registry. The variant must be registered + active here or it can
//    never activate on the edge — no amount of pretty CSS changes that.
const registryPath = resolve(repoRoot, 'scripts/experimentation/registry.js');
let active;
try {
  const mod = await import(pathToFileURL(registryPath).href);
  const experiments = mod.getActiveExperiments ? mod.getActiveExperiments() : {};
  const entries = Object.values(experiments);
  active = name ? entries.find((e) => e && e.name === name) : (block ? experiments[block] : undefined);
  if (!active && entries.length === 1) [active] = entries;
} catch (e) {
  fail(`could not import ${registryPath}: ${e instanceof Error ? e.message : e}`);
}
if (!active) {
  fail(
    `no ACTIVE experiment for ${name ? `name '${name}'` : `block '${block}'`} in `
    + 'scripts/experimentation/registry.js. The variant is not wired into the real '
    + 'selector — register it in EXPERIMENTS with active:true (do not invent a separate '
    + 'registry file).',
    1,
  );
}
name = active.name;
const split = typeof active.split === 'number' ? active.split : 0.5;

let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  fail('playwright not installed. Run `npx playwright install chromium` (and `npm i` in agent-runtime).');
}

// 2. Same hash the selector uses (variant-selector.js: hashToUnit, key 'cf-visitor-id').
function hashToUnit(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) % 2147483647;
  return h / 2147483647;
}
function visitorIdFor(wantVariant) {
  for (let i = 0; i < 100000; i += 1) {
    const id = `cf-check-${wantVariant ? 'v' : 'c'}-${i}`;
    const inVariant = hashToUnit(`${id}:${name}`) < split;
    if (inVariant === wantVariant) return id;
  }
  return null;
}

mkdirSync(outDir, { recursive: true });
const PROPS = ['min-height', 'padding', 'font-weight', 'border-radius', 'box-shadow', 'background-color', 'color', 'font-size'];
const browser = await chromium.launch();
const result = {
  url, block, name, selector, split, ok: false,
};

async function render(wantVariant, shot) {
  const id = visitorIdFor(wantVariant);
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  // Seed the visitor id BEFORE any page script runs, so the page's own selectVariants
  // buckets us — we never set the class ourselves.
  await page.addInitScript((vid) => {
    try { window.localStorage.setItem('cf-visitor-id', vid); } catch { /* ignore */ }
  }, id);
  const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  if (!resp || !resp.ok()) throw new Error(`page load failed: ${resp ? resp.status() : 'no response'}`);
  await page.waitForSelector(selector, { timeout: 15000 });
  await page.waitForTimeout(300);
  const bodyClass = await page.evaluate(() => document.body.className);
  const computed = await page.$eval(
    selector,
    (el, props) => Object.fromEntries(props.map((p) => [p, getComputedStyle(el).getPropertyValue(p)])),
    PROPS,
  );
  await page.screenshot({ path: resolve(outDir, shot) });
  await page.close();
  return { id, bodyClass, computed };
}

try {
  const variant = await render(true, 'variant.png');
  const control = await render(false, 'control.png');
  result.variant = variant.computed;
  result.control = control.computed;
  result.variantBodyClass = variant.bodyClass;
  result.controlBodyClass = control.bodyClass;

  // The PAGE must have added the class — proof the real selector ran, not us.
  result.wiredThroughSelector = variant.bodyClass.split(/\s+/).includes(`variant-${name}`);
  result.changed = PROPS.filter((p) => control.computed[p] !== variant.computed[p]);
  result.ok = result.wiredThroughSelector && result.changed.length > 0;
  if (!result.wiredThroughSelector) {
    result.error = `page did not set body.variant-${name} via variant-selector.js `
      + `(body was "${variant.bodyClass}") — the variant is registered but not activating; `
      + 'check that variant-selector.js gates on body classes and the CSS targets '
      + `body.variant-${name} .${block} …`;
  } else if (result.changed.length === 0) {
    result.error = `body.variant-${name} is set but ${selector} is unchanged — the CSS `
      + 'rule is not gated on the right selector/class.';
  }
} catch (e) {
  result.error = e instanceof Error ? e.message : String(e);
} finally {
  await browser.close();
}

writeFileSync(resolve(outDir, 'visual-check.json'), `${JSON.stringify(result, null, 2)}\n`);
process.stdout.write(`${JSON.stringify(result)}\n`);
process.stdout.write(
  result.ok
    ? `✅ '${name}' activates through variant-selector.js and changes ${selector}: ${result.changed.join(', ')}\n`
      + `   body(variant)="${result.variantBodyClass}"\n   screenshots: ${outDir}/control.png, ${outDir}/variant.png\n`
    : `❌ '${name}' failed: ${result.error || 'no visible change'}\n`,
);
process.exit(result.ok ? 0 : 1);
