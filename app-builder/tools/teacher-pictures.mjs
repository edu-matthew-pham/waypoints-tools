// Pictures for the For teachers page (teachers.html): opens each showcase template the way the page's "Open it" link
// does (#template=<id>), runs it, does a few clicks (tools/app-steps.mjs) so the picture shows the app in use, not as
// it opens, and photographs the app's screen. Run after changing a showcase template or App Builder's look:
//   node tools/teacher-pictures.mjs [folder]        (default teachers/, beside the page; commit the pictures)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { page, openApp, close } from '../tests/browser/helpers.mjs';
import { doSteps } from './app-steps.mjs';
import { SHOWCASE } from './showcase.mjs';


const out = process.argv[2] || new URL('../teachers/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const p = await page({ view: [1300, 900], dpr: 2 });
let n = 0;
for (const { id, steps } of SHOWCASE) {
  await openApp(p, `?n=${n++}#template=${id}`);
  await p.waitForTimeout(600);
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(800);
  await doSteps(p, steps);
  await p.evaluate(() => { document.activeElement?.blur(); document.querySelector('.toast')?.remove(); }); await p.mouse.move(0, 0); await p.waitForTimeout(500);
  const clip = await p.evaluate(() => {
    const stage = document.querySelector('.view-run .stage').getBoundingClientRect();
    return { x: stage.x, y: stage.y, width: stage.width, height: stage.height };
  });
  const problems = await p.evaluate(() => [...document.querySelectorAll('.problem')].map((e) => e.textContent));
  if (problems.length || p.errors.length) throw new Error(`${id}: ${[...problems, ...p.errors].join('; ')}`);
  await p.screenshot({ path: join(out, `${id}.png`), clip, type: 'png' });
  console.log(`${id}.png  ${Math.round(clip.width)}×${Math.round(clip.height)}`);
}
await close();
