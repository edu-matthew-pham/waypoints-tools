// Pictures for the guide's sections ("Blocks and event text", guide/index.html; the apps in src/core/guide-apps.js): opens each section app in App Builder (real
// Chromium, as the browser tests do), runs it, does its steps (click a button, draw a line) and photographs the app's
// screen, cut off below its last object. Run after changing a section app or App Builder's look:
//   node tools/guide-pictures.mjs [folder]        (default guide/, beside the page; commit the pictures)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { page, openApp, close, loadProject } from '../tests/browser/helpers.mjs';
import { GUIDE_APPS } from '../src/core/guide-apps.js';
import { doSteps } from './app-steps.mjs';

const out = process.argv[2] || new URL('../guide/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const p = await page({ view: [1300, 900], dpr: 2 });
await openApp(p);
for (const [id, { app, steps }] of Object.entries(GUIDE_APPS)) {
  await loadProject(p, app);
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(400);
  await doSteps(p, steps);
  await p.waitForTimeout(300);
  const clip = await p.evaluate(() => {
    const stage = document.querySelector('.view-run .stage').getBoundingClientRect();
    const bottoms = [...document.querySelectorAll('.view-run .stage .w')].filter((w) => w.offsetParent && getComputedStyle(w).visibility !== 'hidden').map((w) => w.getBoundingClientRect().bottom);
    return { x: stage.x, y: stage.y, width: stage.width, height: Math.min(stage.height, Math.max(...bottoms) - stage.y + 24) };
  });
  const problems = await p.evaluate(() => [...document.querySelectorAll('.problem')].map((e) => e.textContent));
  if (problems.length || p.errors.length) throw new Error(`${id}: ${[...problems, ...p.errors].join('; ')}`);
  await p.screenshot({ path: join(out, `${id}.png`), clip });
  console.log(`${id}.png  ${Math.round(clip.width)}×${Math.round(clip.height)}`);
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(150); // stop
}
await close();
