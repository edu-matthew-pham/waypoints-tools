// Undo after removing: ticked in Properties, then pressed, by mouse and by keyboard (2.82.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const JOBS = `# App Jobs
- size: phone
- table jobs: job

  | job |
  |---|
  | Fence |
  | Gate |
  | Roof |

# Screen Home

- JobTable: table; x: 16; y: 20; width: 340; height: 200; shows: jobs
- RemoveButton: button "Remove the first"; x: 16; y: 240; width: 200; height: 44
- HelloButton: button "Hello"; x: 16; y: 300; width: 200; height: 44

## RemoveButton clicked
- Remove jobs[0]

## HelloButton clicked
- Toast "Hello there"
`;
test('an Undo button after removing, once it’s ticked', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(JOBS));
  const run = p.locator('.stage:not(.design):has(.w)'), remove = run.getByRole('button', { name: 'Remove the first' }), undo = p.getByRole('button', { name: 'Undo', exact: true }).and(p.locator('.ab-undo')), first = (words) => run.locator('.tbl-row').first().getByText(words).waitFor();
  await p.evaluate(() => window.__app.setTab('run'));
  await remove.click(); await first('Gate'); assert.equal(await undo.count(), 0, 'as it was until it’s chosen');
  await p.evaluate(() => { window.__app.S.selId = null; window.__app.setTab('design'); });
  await p.locator('[data-ab="prop:undo"]').check();
  await p.evaluate(() => window.__app.setTab('run'));
  await remove.click(); await undo.waitFor(); await first('Gate');
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-undo.png` });
  // something else the app says doesn't take it away
  await run.getByRole('button', { name: 'Hello' }).click(); await p.locator('.ab-toast').getByText('Hello there').waitFor(); await undo.click();
  await first('Fence'); await p.locator('.ab-toast').getByText('Put back').waitFor(); assert.equal(await undo.count(), 0);
  await remove.click(); await undo.waitFor(); await p.keyboard.press('ControlOrMeta+z'); await first('Fence'); assert.equal(await undo.count(), 0);
  // it goes by itself, but not while someone is on it
  await remove.click(); await undo.focus(); await p.waitForTimeout(8600); assert.equal(await undo.isVisible(), true);
  await p.keyboard.press('Enter'); await first('Fence'); assert.equal(await run.evaluate((x) => x === document.activeElement), true, 'the app has the keyboard again');
  await remove.click(); await undo.waitFor(); await p.mouse.move(5, 5); await undo.waitFor({ state: 'hidden', timeout: 10000 });
  assert.deepEqual(p.errors, []);
});
