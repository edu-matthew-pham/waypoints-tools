// Photo gallery and Progress bar in a running app (2.43.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const APP = `# App Trips
- table trips: place, photo (picture)

  | place | photo |
  |---|---|
  | Beach | star |
  | Nowhere yet |  |
  | Hills | heart |

# Screen Home

- DoneBar: progress bar; x: 24; y: 20; value: 3; max: 8; says: "count"
- Steps: progress bar; x: 24; y: 80; width: 340; steps: "Basket, Address, Pay"; value: 1
- Next: button "Next"; x: 400; y: 80
- Photos: photo gallery; x: 24; y: 160; width: 420; height: 300; shows: trips; titleField: "place"

## Next clicked
- Steps.value = 2
`;
test('a photo opens big, goes to the next one with a photo, and closes back to where it was', async () => {
  const r = readEventText(APP), p = await page();
  assert.deepEqual(r.errors, []);
  await openApp(p); await loadProject(p, r.project);
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)').last();
  const shot = async (el, name) => { for (const theme of process.env.SHOT ? ['light', 'dark', 'warm', 'contrast'] : []) { await run.evaluate((e, t) => { e.dataset.theme = t; }, theme); await el.screenshot({ path: `${process.env.SHOT}-${name}-${theme}.png` }); } };
  assert.equal(await run.getByRole('progressbar').getAttribute('aria-valuetext'), '3 of 8');
  assert.deepEqual(await run.locator('.prog li').evaluateAll((l) => l.map((x) => x.className)), ['step-done', 'step-now', 'step-next']);
  await shot(run, 'all');
  await run.getByRole('button', { name: 'Next', exact: true }).click();
  await run.locator('.prog li[aria-current]', { hasText: 'Pay' }).waitFor({ timeout: 3000 });
  await run.getByRole('button', { name: 'Beach' }).click();
  const box = p.locator('dialog.gal-big');
  assert.equal(await box.locator('.gal-words').textContent(), 'Beach');
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-big.png` });
  await p.keyboard.press('ArrowRight');
  assert.equal(await box.locator('.gal-words').textContent(), 'Hills');
  assert.equal(await box.locator('.gal-place').textContent(), '2 of 2');
  await p.keyboard.press('Escape');
  assert.equal(await box.isVisible(), false);
  await p.waitForFunction(() => document.activeElement.dataset.index === '2', null, { timeout: 3000 }); // back on the photo last seen
  assert.deepEqual(p.errors, []);
});
