// "Why didn't it run?" in the editor (29 Nov 2026): click a button in the Events tab's preview; a condition that was
// false is marked on the sheet, and a button no event listens for gets a note under the app.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';

after(close);
const W = (name, kind, extra = {}) => ({ name, kind, instanceVars: [], instances: [{ id: name, x: 20, y: name === 'Help' ? 80 : 20, w: 120, h: 40, text: name, visible: true, vars: {}, ...extra }] });
const project = { version: 1, name: 'Why', device: 'web', features: { level: 2 }, variables: [{ name: 'Minutes', value: 0 }],
  screens: [{ id: 'main', name: 'Home', objects: [W('Save', 'button'), W('Help', 'button')],
    events: [{ id: 'e1', else: false, conds: [{ type: 'onClicked', target: 'Save' }, { type: 'compareVar', var: 'Minutes', op: '>', value: '5' }], actions: [{ type: 'setVar', var: 'Minutes', value: '0' }], children: [] }] }] };

test('a false condition is marked when its event is checked; an unheard button gets a note', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, project);
  await p.click("[data-ab='tab:events']");
  await p.click(".view-events .preview-col [data-ab='widget:Save']");
  const cond = p.locator(".view-events .ev[data-id='e1'] .item.cond").nth(1);
  await assert.doesNotReject(cond.and(p.locator('.false')).waitFor({ timeout: 2000 }), 'the Minutes > 5 condition is marked');
  assert.match(await cond.getAttribute('title'), /False just now/);
  assert.match(await p.textContent('.view-events .ab-runnote'), /Save was clicked, but “Variable Minutes > 5” was false/);
  await p.click(".view-events .preview-col [data-ab='widget:Help']");
  await p.waitForSelector('.view-events .ab-runnote:not([hidden])');
  assert.match(await p.textContent('.view-events .ab-runnote'), /Nothing happens when Help is clicked/);
  assert.deepEqual(p.errors, []);
});
