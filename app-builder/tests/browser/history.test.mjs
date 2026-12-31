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
  const ab = (n) => p.locator(`${/^(past)/.test(n) && !/past-(expected|ask-copy|paste)$/.test(n) ? '.view-events ' : ''}[data-ab='${n}']`), w = (n) => p.locator(`.view-events .preview-col [data-ab='widget:${n}']`);
  await p.waitForFunction(() => /Your app opened/.test(document.querySelector('.view-events .past-latest')?.textContent));
  assert.equal(await ab('past-copy').isVisible(), false, 'one line until it is opened');
  assert.equal(await p.locator('.view-events .past-moment').count(), 0);
  await w('OtherHiresCards').getByText('Floor sander').click();
  await ab('past-open').click();
  assert.match(await p.locator('.view-events .past-moment.open').innerText(), /Floor sander clicked in OtherHiresCards[\s\S]*hireId 0 → 2[\s\S]*Went to Hire/);
  await ab('past:table').click();
  assert.equal(await p.locator('.view-events .past-table tbody tr').count(), 3); // before, and the same two moments
  await ab('past:list').click();
  await p.locator('.view-events .past-line button', { hasText: 'hireId 0' }).click();
  await p.waitForSelector('.view-events .ev.found');
  await p.waitForTimeout(500);
  assert.equal(await p.locator('.view-events .past-moment').count(), 2, 'looking at the event did not restart the app');
  assert.equal(await w('ToolInput').count(), 1);
  for (const v of ['how', 'text', 'blocks']) { await ab('view:' + v).click(); await p.waitForTimeout(500); }
  assert.equal(await p.locator('.view-events .past-moment').count(), 2, 'reading the events another way did not restart the app');
  assert.match(await ab('past-latest').innerText(), /^You chose Floor sander\. Then the Hire screen opened\.$/);
  // Something's not right?: asks first, then copies the app, what happened and what was expected
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copied = t; } } }); });
  await ab('past-ask').click();
  await ab('past-ask-copy').click();
  assert.match(await p.locator('.past-next').innerText(), /Say what you expected first/);
  await ab('past-expected').fill('The saw, not the sander');
  await ab('past-ask-copy').click();
  await ab('past-paste').waitFor();
  const copied = await p.evaluate(() => window.__copied);
  for (const part of [/What I expected: The saw, not the sander/, /Floor sander clicked in OtherHiresCards/, /# Screen Hires/]) assert.match(copied, part);
  await ab('past-paste').click();
  assert.equal(await ab('ai-tab-paste').getAttribute('aria-selected'), 'true');
  assert.deepEqual(p.errors, []);
});

for (const view of [[1300, 860], [390, 800]]) test(`what just happened in Run at ${view[0]} wide`, async () => {
  const p = await page({ view }); p.setDefaultTimeout(6000);
  await openApp(p); await loadProject(p, project);
  await p.click("[data-ab='tab:run']");
  const ab = (n) => p.locator(`.view-run [data-ab='${n}']`), said = () => ab('past-latest').innerText();
  await p.waitForFunction(() => /Your app opened/.test(document.querySelector('.view-run .past-latest')?.textContent));
  assert.equal(await p.locator('.view-run .past-moment').count(), 0, 'one line until it is opened');
  await ab('widget:OtherHiresCards').getByText('Floor sander').click();
  await p.waitForFunction(() => /Floor sander/.test(document.querySelector('.view-run .past-latest').textContent));
  assert.match(await said(), /^You chose Floor sander\. Then the Hire screen opened\.$/);
  // full screen is only the app
  await ab('run-fullscreen').click(); assert.equal(await ab('past').isVisible(), false); await ab('run-fullscreen').click();
  // the event is on the screen before this one: it is shown, and the app carries on
  await ab('past-open').click();
  await p.locator('.view-run .past-line button', { hasText: 'hireId 0' }).click();
  await p.waitForSelector('.view-run .ev.found');
  assert.match(await p.locator('.view-run .run-side').innerText(), /Events on Hires/i);
  assert.equal(await ab('widget:ToolInput').count(), 1);
  // using the app puts this screen's events back
  await ab('widget:ToolInput').click();
  assert.match(await p.locator('.view-run .run-side').innerText(), /Events on this screen/i);
  assert.equal(await ab('run-edit-event').isVisible(), false);
  await p.keyboard.press('Escape');
  // Edit this event stops the app and opens it in Events
  await p.locator('.view-run .past-line button', { hasText: 'hireId 0' }).click();
  await ab('run-edit-event').click();
  await p.waitForSelector('.view-events .ev.found');
  assert.equal(await p.locator("[data-ab='tab:events'].on").count(), 1);
  assert.deepEqual(p.errors, []);
});
