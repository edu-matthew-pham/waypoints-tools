// What just happened, along the bottom of the Events tab: shut to begin with, a list or a trace table of the same
// moments, and a line opens the event that did it without restarting the app.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, loadProject, ROOT } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const { project } = readEventText(readFileSync(ROOT + 'tests/fixtures/tool-hire-computed.events.md', 'utf8'));

for (const view of [[1300, 860], [390, 800]]) test(`what just happened at ${view[0]} wide`, async () => {
  const p = await page({ view }); p.setDefaultTimeout(6000);
  await openApp(p); await loadProject(p, project);
  await p.click("[data-ab='tab:events']");
  const ab = (n) => p.locator(`[data-ab='${n}']`), w = (n) => p.locator(`.view-events .preview-col [data-ab='widget:${n}']`);
  await p.waitForFunction(() => /The app opened/.test(document.querySelector('.past-latest')?.textContent));
  assert.equal(await ab('past-copy').isVisible(), false, 'one line until it is opened');
  await w('OtherHiresCards').getByText('Floor sander').click();
  await ab('past-open').click();
  assert.match(await p.locator('.past-moment.open').innerText(), /Floor sander clicked in OtherHiresCards[\s\S]*hireId 0 → 2[\s\S]*Went to Hire/);
  await ab('past:table').click();
  assert.equal(await p.locator('.past-table tbody tr').count(), 3); // before, and the same two moments
  await ab('past:list').click();
  await p.locator('.past-line button', { hasText: 'hireId 0' }).click();
  await p.waitForSelector('.view-events .ev.found');
  await p.waitForTimeout(500);
  assert.equal(await p.locator('.past-moment').count(), 2, 'looking at the event did not restart the app');
  assert.equal(await w('ToolInput').count(), 1);
  assert.deepEqual(p.errors, []);
});
