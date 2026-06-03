#!/usr/bin/env node
/*
 * Conversion Factory — variant visual check (the "actually look at what you coded" gate).
 *
 * The Builder and Validator MUST run this against the running dev server before they
 * report. It loads the page in a real headless browser, screenshots the CONTROL,
 * then forces the variant (adds `body.variant-<name>` + injects the block's
 * variants.css) and screenshots the VARIANT, captures the computed style of the
 * target selector for both, and FAILS if the variant did not visibly change the
 * target. A variant that produces an identical computed style was never really built.
 *
 * Usage:
 *   node agent-runtime/scripts/visual-check.mjs \
 *     --url http://localhost:3000/hero-demo \
 *     --name hero-cta-clarity \
 *     --selector ".hero a.button" \
 *     --css /blocks/hero/hero.variants.css \
 *     --out cycles/<id>            # screenshots + result.json land here
 *
 * Exit 0 = variant renders and differs from control. Exit 1 = no visible change /
 * load error (the verdict the Validator needs). Prints a JSON line to stdout.
 */
import { mkdirSync, writeFileSync } from 'fs';
import { resolve } from 'path';

function arg(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const url = arg('--url', 'http://localhost:3000/hero-demo');
const name = arg('--name', '');
const selector = arg('--selector', '.hero a.button');
const cssPath = arg('--css', '');
const outDir = resolve(process.cwd(), arg('--out', '.playwright-cli'));

if (!name) {
  process.stderr.write('visual-check: --name <experiment-name> is required\n');
  process.exit(2);
}

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  process.stderr.write(
    'visual-check: playwright not installed. Run `npx playwright install chromium` '
    + '(and `npm i -D playwright` in agent-runtime if missing).\n',
  );
  process.exit(2);
}

mkdirSync(outDir, { recursive: true });
const PROPS = ['min-height', 'padding', 'font-weight', 'border-radius', 'box-shadow', 'background-color', 'font-size'];

const browser = await chromium.launch();
const result = { url, name, selector, ok: false };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  if (!resp || !resp.ok()) throw new Error(`page load failed: ${resp ? resp.status() : 'no response'}`);
  await page.waitForSelector(selector, { timeout: 15000 });

  const computed = async () => page.$eval(
    selector,
    (el, props) => Object.fromEntries(props.map((p) => [p, getComputedStyle(el).getPropertyValue(p)])),
    PROPS,
  );

  result.control = await computed();
  await page.screenshot({ path: resolve(outDir, 'control.png') });

  // Force the variant exactly as the edge would: inject the class-gated payload,
  // then add the body class the selector targets.
  if (cssPath) {
    await page.evaluate((href) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
      return new Promise((res) => { link.onload = res; link.onerror = res; setTimeout(res, 1000); });
    }, cssPath);
  }
  await page.evaluate((cls) => document.body.classList.add(`variant-${cls}`), name);
  await page.waitForTimeout(300);

  result.variant = await computed();
  await page.screenshot({ path: resolve(outDir, 'variant.png') });

  result.changed = PROPS.filter((p) => result.control[p] !== result.variant[p]);
  result.ok = result.changed.length > 0;
} catch (e) {
  result.error = e instanceof Error ? e.message : String(e);
} finally {
  await browser.close();
}

writeFileSync(resolve(outDir, 'visual-check.json'), `${JSON.stringify(result, null, 2)}\n`);
process.stdout.write(`${JSON.stringify(result)}\n`);
process.stdout.write(
  result.ok
    ? `✅ variant '${name}' visibly changes ${selector}: ${result.changed.join(', ')}\n   screenshots: ${outDir}/control.png, ${outDir}/variant.png\n`
    : `❌ variant '${name}' did NOT change ${selector}${result.error ? ` — ${result.error}` : ' (identical computed style)'}\n`,
);
process.exit(result.ok ? 0 : 1);
