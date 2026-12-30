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
const WANT = [['Save', '⚡ is clicked'], ['Minutes', 'not > is greater than 5'], ['Minutes', 'Add 1'], ['Total', 'Set text to Minutes'], ['System', 'Show toast "Hi"']];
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

test('If, Else if and Else are labels on a line that joins one decision', async () => {
  const p = await page({ view: [1600, 860] });
  await openApp(p);
  const over = (value) => ({ type: 'compareVar', var: 'Minutes', op: '>', value });
  const ev = (id, els, conds) => ({ id, else: els, conds, actions: [{ type: 'setText', target: 'Total', value: '"' + id + '"' }], children: [] });
  const events = [ev('a', false, [over('50')]), ev('b', true, [over('20')]), ev('c', true, [over('5'), over('1')]), ev('d', true, []), ev('e', false, [over('9')])];
  await loadProject(p, { ...project, screens: [{ ...project.screens[0], events }] });
  await p.click("[data-ab='tab:events']");
  const said = await p.$$eval('.view-events .ev', (rows) => rows.map((r) => [r.querySelector('.chain-label')?.textContent || '', r.querySelectorAll('.chain-line').length]));
  assert.deepEqual(said, [['If', 1], ['Else if', 1], ['Else if', 1], ['Else', 1], ['', 0]]);
  // the lines meet, with no gap from one event to the next
  const y = await p.$$eval('.view-events .chain-line', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; }));
  for (let i = 1; i < y.length; i++) assert.ok(y[i][0] - y[i - 1][1] <= 1.5, `gap before event ${i + 1}`);
  // a false condition of an Else if is still the one that's marked
  await p.evaluate(() => document.querySelector('.view-events event-sheet').falseAt('c', 1));
  assert.match(await p.textContent(".view-events .ev[data-id='c'] .item.false"), /> is greater than 1/);
  // the label is level with its event's first condition
  const level = await p.$eval(".view-events .ev[data-id='b']", (r) => { const [a, b] = ['.chain-label', '.item'].map((q) => r.querySelector(q).getBoundingClientRect()); return Math.abs((a.top + a.bottom) / 2 - (b.top + Math.min(b.height, 34) / 2)); });
  assert.ok(level < 5, `${level}px apart`);
  assert.deepEqual(p.errors, []);
});

test('If comes with an Else and goes with it', async () => {
  const p = await page({ view: [1600, 860] });
  await openApp(p);
  const events = [{ id: 'a', else: false, conds: [{ type: 'compareVar', var: 'Minutes', op: '>', value: '5' }], actions: [], children: [] }];
  await loadProject(p, { ...project, screens: [{ ...project.screens[0], events }] });
  await p.click("[data-ab='tab:events']");
  const labels = () => p.$$eval('.view-events .chain-label', (els) => els.map((e) => e.textContent));
  assert.deepEqual(await labels(), []);
  await p.click(".view-events [data-ab='event-menu']");
  await p.getByText('Add an Else below').click();
  assert.deepEqual(await labels(), ['If', 'Else']);
  // a second Else could never run, so it isn't offered, and the menu says why
  await p.locator(".view-events [data-ab='event-menu']").nth(1).click();
  assert.ok(await p.isDisabled("[data-ab='menu:add-an-else-below']"));
  assert.match(await p.textContent("[data-ab='menu:add-an-else-below']"), /already runs if nothing above did/);
  await p.keyboard.press('Escape');
  await p.locator(".view-events [data-ab='event-menu']").nth(1).click();
  await p.getByText('Delete this event').click();
  assert.deepEqual(await labels(), []);
  assert.deepEqual(p.errors, []);
});

test('ALL or ANY of these is above the conditions, with and / or beside each one', async () => {
  const p = await page({ view: [1600, 860] });
  await openApp(p);
  const over = (value) => ({ type: 'compareVar', var: 'Minutes', op: '>', value });
  const ev = (id, conds) => ({ id, else: false, conds, actions: [], children: [] });
  const events = [ev('a', [over('1'), over('2'), over('3')]), ev('b', [{ type: 'onClicked', target: 'Save' }, over('1')]),
    ev('c', [{ type: 'repeat', count: '3' }, over('1'), over('2')]), ev('d', [over('1'), { type: 'triggerOnce' }]), ev('e', [{ type: 'onClicked', target: 'Save' }, over('1'), over('2')])];
  await loadProject(p, { ...project, screens: [{ ...project.screens[0], events }] });
  await p.click("[data-ab='tab:events']");
  const words = () => p.$$eval('.view-events .ev', (rows) => rows.map((r) => [...r.querySelectorAll('.es-all, .es-word')].map((e) => { const s = e.querySelector('select'); return s ? e.querySelector('.lbl')?.textContent.trim() + ' ' + s.value : e.textContent; })));
  // no menu for one condition after a trigger, and nothing before Trigger once
  assert.deepEqual(await words(), [['undefined all', 'and', 'and'], ['and'], ['where all', 'and'], [], ['and all', 'and']]);
  const or = () => p.evaluate(() => window.__app.S.project.screens[0].events[0].or);
  const menu = ".view-events .ev[data-id='a'] [data-ab='all-or-any']";
  await p.click(menu); // opening it doesn't redraw the sheet
  assert.equal(await p.locator('.view-events .ev.sel').count(), 0);
  await p.keyboard.press('Escape');
  await p.selectOption(menu, 'any');
  assert.deepEqual((await words())[0], ['undefined any', 'or', 'or']);
  assert.equal(await or(), true);
  await p.selectOption(menu, 'all');
  assert.equal(await or(), undefined);
  await p.selectOption(".view-events .ev[data-id='e'] [data-ab='all-or-any']", 'any');
  assert.deepEqual((await words())[4], ['and any', 'or']);
  assert.equal(await p.locator('.view-events .ev-warn').count(), 0);
  // the word is on the same line as its condition's name, to the left of it
  const gap = await p.$eval(".view-events .ev[data-id='a'] .es-word", (w) => { const r = document.createRange(); r.selectNodeContents(w); const a = r.getBoundingClientRect(), b = w.nextElementSibling.querySelector('.it-name').getBoundingClientRect(); return { left: b.left - a.right, y: Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) }; });
  assert.ok(gap.left >= 0 && gap.y < 6, JSON.stringify(gap));
  await p.click("[data-ab='tab:run']");
  assert.equal(await p.locator('.view-run .es-all select').count(), 0);
  assert.match(await p.textContent('.view-run .es-all'), /ALL of these/);
  assert.deepEqual(p.errors, []);
});

test('Add an Else if below asks for its condition straight away', async () => {
  const p = await page({ view: [1600, 860] });
  await openApp(p);
  const events = [{ id: 'a', else: false, conds: [{ type: 'compareVar', var: 'Minutes', op: '>', value: '5' }], actions: [], children: [] }];
  await loadProject(p, { ...project, screens: [{ ...project.screens[0], events }] });
  await p.click("[data-ab='tab:events']");
  await p.click(".view-events [data-ab='event-menu']");
  await p.click("[data-ab='menu:add-an-else-if-below']");
  await p.click("dialog[open] [data-ab='group:Variables']");
  await p.click("dialog[open] [data-ab='entry:compareVar']");
  await p.fill("dialog[open] [data-ab='param:value']", '2');
  await p.click("dialog[open] [data-ab='done']");
  assert.deepEqual(await p.$$eval('.view-events .chain-label', (els) => els.map((e) => e.textContent)), ['If', 'Else if']);
  assert.deepEqual(p.errors, []);
});
