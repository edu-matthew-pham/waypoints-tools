import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { HIRES } from './hires.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const shot = async (p, name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };
const APP = '# App Tool hire\n- size: phone\n- table hires: tool, days (number)\n\n# Screen Hire\n\n- Title: text "Tool hire"; x: 24; y: 24; width: 342; height: 34\n- ToolInput: text input; label: "Tool"; savesTo: "hires.tool"; x: 24; y: 72; width: 342; height: 66\n- DaysInput: text input; label: "Days"; takes: "number"; savesTo: "hires.days"; x: 24; y: 152; width: 342; height: 66\n- SaveButton: button "Save"; x: 24; y: 232; width: 342; height: 46\n  - behaviour SavesForm; table: hires; then: new\n\n## Screen starts\n- ToolInput.text = "Ladder"\n';
const tools = (p) => ({ ab: (n) => p.locator(`[data-ab="${n}"]`), focused: () => p.evaluate(() => document.activeElement.dataset.ab),
  obj: (n) => p.evaluate((name) => { const o = window.__app.S.project.screens.flatMap((s) => s.objects).find((x) => x.name === name); return o && { kind: o.kind, ...o.instances[0], must: o.behaviours?.some((b) => b.id === 'mustBeFilledIn') }; }, n),
  until: (n, key, v) => p.waitForFunction(([a, k, x]) => window.__app.S.project.screens.flatMap((s) => s.objects).find((o) => o.name === a)?.instances[0][k] === x, [n, key, v]) });

for (const [view, name, touch] of [[[1300, 860], 'laptop', false], [[390, 800], 'phone', true]]) test(`fill a screen in like a table (${name})`, async () => {
  const p = await page({ view, touch }); await openApp(p); p.setDefaultTimeout(6000); await loadProject(p, app(APP));
  const { ab, focused, obj, until } = tools(p), stage = p.locator('.stage.design');
  await ab('as:objects').click(); assert.equal(await stage.isVisible(), name === 'laptop'); await shot(p, `${name}-lines`);
  // typing changes the screen; Enter goes down, then to a new box
  await ab('ol:ToolInput:label').fill('Which tool?'); await until('ToolInput', 'label', 'Which tool?'); await ab('ol:ToolInput:label').press('Enter'); assert.equal(await focused(), 'ol:DaysInput:label');
  await p.keyboard.press('Enter'); await p.keyboard.type('Phone number'); assert.equal(await focused(), 'ol:Input1:label'); await until('Input1', 'label', 'Phone number');
  await p.locator('.objects-view [data-ab="match:Input1"]').waitFor(); await shot(p, `${name}-offer`); await p.locator('.objects-view [data-ab="match:Input1"]').click(); await until('Input1', 'savesTo', 'hires.phoneNumber'); assert.ok((await obj('SaveButton')).y >= (await obj('Input1')).y + (await obj('Input1')).h);
  await ab('ol:Input1:must').check(); assert.equal((await obj('Input1')).must, true);
  // kind, with events following, and options still to fill in
  await ab('ol:ToolInput:kind').selectOption('dropdown'); assert.equal(await p.locator('.ol-need').count(), 1); await ab('ol:ToolInput:options').fill('Saw, Ladder'); await until('ToolInput', 'options', 'Saw, Ladder'); assert.equal(await p.locator('.ol-need').count(), 0);
  assert.match(await p.evaluate(() => JSON.stringify(window.__app.S.project.screens[0].events)), /setChoice/);
  await ab('ol:DaysInput:kind').selectOption('long'); assert.equal((await obj('DaysInput')).h, 144);
  // More, and straight to Run with something only just typed
  await ab('ol-open:SaveButton').click(); await ab('ol:SaveButton:width').fill('200'); await until('SaveButton', 'w', 200); await shot(p, `${name}-more`);
  await ab('ol:SaveButton:words').fill('Keep it'); await ab('tab:run').click(); await p.locator('.stage:not(.design)').getByRole('button', { name: 'Keep it' }).waitFor();
  await ab('tab:design').click(); await ab('undo').click(); await p.waitForFunction(() => document.querySelector('[data-ab="ol:SaveButton:words"]').value === 'Save');
  await ab('ol-delete').click(); assert.equal(await obj('SaveButton'), undefined); assert.equal(await ab('ol-open:SaveButton').count(), 0);
  assert.deepEqual(p.errors, []);
});

for (const [view, name] of [[[1300, 860], 'laptop'], [[390, 800], 'phone']]) test(`all settings, and changing every line at once (${name})`, async () => {
  const p = await page({ view }); await openApp(p); p.setDefaultTimeout(6000); await loadProject(p, app(APP));
  const { ab, obj, until } = tools(p);
  await ab('as:objects').click(); await ab('ol-full').click(); await shot(p, `${name}-all`);
  await ab('ol:all:width').fill('300'); await ab('ol:all:width').press('Enter'); for (const n of ['Title', 'ToolInput', 'SaveButton']) await until(n, 'w', 300);
  await ab('ol-kind:input').click(); assert.equal(await ab('ol:all:takes').inputValue(), '\0'); await shot(p, `${name}-kind`); await ab('ol:all:must').check(); assert.deepEqual([(await obj('ToolInput')).must, (await obj('DaysInput')).must], [true, true]);
  await ab('ol:all:takes').selectOption('date'); assert.equal((await obj('ToolInput')).takes, 'date');
  await p.locator('[data-ab="ol:DaysInput:label"]').focus(); await ab('as:text').click(); assert.match(await p.locator('.st-on').first().textContent(), /DaysInput/); await ab('as:objects').click(); assert.equal(await p.locator('.ol-line.on').getAttribute('data-id'), (await obj('DaysInput')).id);
  await ab('ol-full').click(); assert.equal(await ab('ol-full').textContent(), 'All settings');
  if (name === 'laptop') { await p.locator('.stage.design [data-ab="widget:Title"]').click({ force: true }); assert.equal(await p.locator('.ol-line.on').getAttribute('data-id'), (await obj('Title')).id); }
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(p.errors, []);
});

test('the form button from here, and a table from loose boxes', async () => {
  const p = await page({ view: [390, 800] }); await openApp(p); p.setDefaultTimeout(6000); await loadProject(p, app(HIRES));
  const { ab, focused, obj } = tools(p);
  await ab('as:objects').click(); await ab('make-form').click(); await ab('form-yes').click(); await ab('ol:HiredByInput:label').waitFor(); await ab('form-yes').click(); assert.equal(await ab('ol:StatusPicker:options').inputValue(), 'Out, Back');
  await loadProject(p, app('# App A\n- size: phone\n\n# Screen Visitors\n')); await ab('ol-add').click(); assert.equal(await focused(), 'ol:Input1:label'); await p.keyboard.type('Name'); await p.keyboard.press('Enter'); await p.keyboard.type('Phone'); await ab('make-table').click(); await ab('make-table-go').click();
  assert.match((await obj('Input2')).savesTo, /\.phone$/); assert.ok((await obj('SaveButton')).y > (await obj('Input2')).y); await shot(p, 'loose'); await ab('tab:run').click(); const run = p.locator('.stage:not(.design)'); await run.getByLabel('Name').fill('Ana'); await run.getByRole('button', { name: 'Save' }).click(); await p.waitForFunction(() => document.querySelector('.stage:not(.design) input').value === '');
  assert.deepEqual(p.errors, []);
});
