// What a condition or action is about has a cell of its own on the event sheet, as in Construct (core/block-cells.js):
// in guided and quick edit and on the Run tab, side by side when there's room and one above the other when there isn't.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';

after(close);
const W = (name, kind, y) => ({ name, kind, instanceVars: [], instances: [{ id: name, x: 20, y, w: 120, h: 40, text: name, visible: true, vars: {} }] });
const project = { version: 1, name: 'Cells', device: 'web', features: { level: 4 }, variables: [{ name: 'Minutes', value: 0 }],
  screens: [{ id: 'main', name: 'Home', objects: [W('Save', 'button', 20), W('Total', 'text', 80)],
    events: [{ id: 'e1', else: false, conds: [{ type: 'onClicked', target: 'Save' }, { type: 'compareVar', var: 'Minutes', op: '>', value: '5', not: true }],
      actions: [{ type: 'addTo', var: 'Minutes', value: '1' }, { type: 'setText', target: 'Total', value: 'Minutes' }, { type: 'showToast', message: '"Hi"' }], children: [] }] }] };
const cells = (p, view) => p.$$eval(`${view} .ev[data-id="e1"] .item`, (items) => items.map((el) => [...el.querySelectorAll('.it-on, .it-do')].map((c) => c.textContent.replace(/\s+/g, ' ').trim())));
const WANT = [['Save', '⚡ is clicked'], ['Minutes', 'not > 5'], ['Minutes', 'Add 1'], ['Total', 'Set text to Minutes'], ['System', 'Show toast "Hi"']];
// is the name beside the words, or above them?
const beside = (p, sel) => p.$eval(sel, (el) => { const [a, b] = ['.it-on', '.it-do'].map((c) => el.querySelector(c).getBoundingClientRect()); return b.left >= a.right - 1; });

test('the name has its own cell in guided edit and on the Run tab', async () => {
  const p = await page({ view: [1600, 860] });
  await openApp(p);
  await loadProject(p, project);
  await p.click("[data-ab='tab:events']");
  assert.deepEqual(await cells(p, '.view-events'), WANT);
  assert.ok(await beside(p, ".view-events [data-ab='item:setText']"));
  // each has the icon for its kind, with the kind in words. System says so itself
  assert.deepEqual(await p.$$eval('.view-events .ev[data-id="e1"] .it-ic', (els) => els.map((e) => e.querySelector('svg') && e.getAttribute('aria-label'))), ['Button', 'Variable', 'Variable', 'Text', null]);
  await p.click(".view-events [data-ab='item:setText'] .it-on"); // either cell opens it
  await p.waitForSelector("dialog[open] [data-ab='param:value']");
  await p.keyboard.press('Escape');
  await p.click("[data-ab='tab:run']");
  assert.deepEqual(await cells(p, '.view-run'), WANT);
  assert.deepEqual(p.errors, []);
});

test('quick edit: the name is picked in its own cell, and × still removes', async () => {
  const p = await page({ view: [1600, 860] });
  await openApp(p);
  await loadProject(p, project);
  await p.click("[data-ab='tab:events']");
  await p.getByText('switch to quick edit').click();
  await p.selectOption(".view-events [data-ab='item:setText'] .it-on [data-ab='param:target']", 'Save');
  const acts = () => p.evaluate(() => window.__app.S.project.screens[0].events[0].actions.map((a) => a.target || a.var || a.type));
  assert.deepEqual(await acts(), ['Minutes', 'Save', 'showToast']);
  await p.click(".view-events [data-ab='item:showToast'] > .x");
  assert.deepEqual(await acts(), ['Minutes', 'Save']);
  assert.deepEqual(p.errors, []);
});

test('on a phone the name goes above, and nothing is cut off', async () => {
  const p = await page({ view: [390, 800] });
  await openApp(p);
  await loadProject(p, project);
  await p.click("[data-ab='tab:events']");
  assert.ok(!(await beside(p, ".view-events [data-ab='item:onClicked']")));
  assert.deepEqual(await p.$$eval('.view-events .it-on, .view-events .it-do', (els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)), []);
});
