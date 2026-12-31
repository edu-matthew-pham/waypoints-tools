// Events and Run share one running app (views/live-app.js): it carries on from one to the other, with one history, and
// starts again only when it's stopped or edited, or another screen is picked to edit.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, loadProject, ROOT } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const { project } = readEventText(readFileSync(ROOT + 'tests/fixtures/tool-hire-computed.events.md', 'utf8'));

test('one running app in Events and Run', async () => {
  const p = await page(); p.setDefaultTimeout(6000);
  await openApp(p); await loadProject(p, project);
  const tab = (t) => p.click(`[data-ab='tab:${t}']`), said = (v) => p.locator(`.view-${v} .past-latest`).innerText();
  const w = (v, n) => p.locator(`.view-${v} [data-ab='widget:${n}']`);
  await tab('events');
  await w('events', 'OtherHiresCards').getByText('Floor sander').click();
  await w('events', 'ToolInput').waitFor();
  // to Run: the same screen and history, and only one app
  await tab('run'); await w('run', 'ToolInput').waitFor();
  assert.match(await said('run'), /^You chose Floor sander/);
  assert.equal(await p.locator('.view-events .stage').count(), 0);
  assert.match(await p.locator('.view-run .run-screen').innerText(), /Hire/);
  // and back
  await tab('events'); await w('events', 'ToolInput').waitFor();
  await p.waitForTimeout(400);
  assert.match(await said('events'), /^You chose Floor sander/);
  // Stop ends it, so Events starts it again
  await tab('run'); await w('run', 'ToolInput').waitFor(); await tab('run');
  await w('events', 'OtherHiresCards').waitFor();
  await p.waitForFunction(() => /Your app opened/.test(document.querySelector('.view-events .past-latest').textContent));
  // an edit made while it runs starts it again in the other tab
  await w('events', 'OtherHiresCards').getByText('Floor sander').click(); await tab('run'); await w('run', 'ToolInput').waitFor();
  await p.evaluate(() => { window.__app.S.project.name = 'Changed'; });
  await tab('events'); await w('events', 'OtherHiresCards').waitFor();
  // and so does going by Design
  await w('events', 'OtherHiresCards').getByText('Floor sander').click(); await tab('design');
  assert.equal(await p.evaluate(() => document.documentElement.classList.contains('ab-running')), false);
  await tab('run'); await w('run', 'OtherHiresCards').waitFor();
  assert.deepEqual(p.errors, []);
});

test('a page inside the app carries on too', async () => {
  const p = await page(); p.setDefaultTimeout(8000);
  await openApp(p, '?template=pendulum');
  await p.click("[data-ab='tab:events']");
  const frame = async (v) => (await p.locator(`.view-${v} .stage iframe`).first().elementHandle()).contentFrame();
  await p.locator('.view-events .stage iframe').first().waitFor(); await p.waitForTimeout(400);
  await (await frame('events')).evaluate(() => { window.__same = true; });
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(400);
  assert.equal(await (await frame('run')).evaluate(() => window.__same), true, 'the page did not load again');
  assert.deepEqual(p.errors, []);
});
