import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';
import { HIRES } from './hires.mjs';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const shot = async (p, name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };
const APP = '# App Tool hire\n- size: phone\n- table hires: tool, days (number)\n\n# Screen Hire\n\n- Title: text "Tool hire"; x: 24; y: 24; width: 342; height: 34\n- ToolInput: text input; label: "Tool"; savesTo: "hires.tool"; x: 24; y: 72; width: 342; height: 66\n- DaysInput: text input; label: "Days"; takes: "number"; savesTo: "hires.days"; x: 24; y: 152; width: 342; height: 66\n- SaveButton: button "Save"; x: 24; y: 232; width: 342; height: 46\n  - behaviour SavesForm; table: hires; then: new\n\n## Screen starts\n- ToolInput.text = "Ladder"\n\n# Screen Other\n\n- Hello: text "Hello"; x: 24; y: 24; width: 200; height: 30\n';
const tools = (p) => {
  const ab = (n) => p.locator(`[data-ab="${n}"]`), ed = p.locator('[data-ab="screen-text"] .cm-content');
  return { ab, ed, pick: (n) => p.locator('.st-pick', { hasText: n }), text: () => ed.evaluate((e) => [...e.querySelectorAll('.cm-line')].map((l) => l.textContent).join('\n')),
    obj: (n) => p.evaluate((name) => { const { S } = window.__app; return S.project.screens.flatMap((s) => s.objects).find((o) => o.name === name)?.instances[0]; }, n),
    sel: () => p.evaluate(() => { const { S } = window.__app; return S.project.screens.flatMap((s) => s.objects).find((o) => o.instances.some((i) => i.id === S.selId))?.name; }),
    tapOn: (line, words) => ed.locator('.cm-line', { hasText: line }).locator('.st-mine', { hasText: words }).first().click() };
};

for (const [view, name, touch] of [[[1300, 860], 'laptop', false], [[390, 800], 'phone', true]]) test(`change a screen as text: pick what fits, type, add a box (${name})`, async () => {
  const p = await page({ view, touch }); await openApp(p); p.setDefaultTimeout(6000); await loadProject(p, app(APP));
  const { ab, pick, text, obj, sel, tapOn } = tools(p), stage = p.locator('.stage.design');
  await stage.locator('[data-ab="widget:DaysInput"]').click({ force: true }).catch(() => {}); await ab('as:text').click();
  assert.equal(await stage.isVisible(), name === 'laptop'); assert.doesNotMatch(await text(), /width:/); assert.equal(await p.locator('.st-need').count(), await p.locator('.st-key .st-need').count());
  await tapOn('DaysInput', '"number"'); assert.equal(await sel(), 'DaysInput'); assert.equal(await pick('A number').getAttribute('aria-pressed'), 'true'); await shot(p, `${name}-takes`);
  await pick('A long answer').click(); assert.deepEqual(await obj('DaysInput').then((i) => [i.takes, i.h, i.y]), ['long', 144, 152]);
  await ab('undo').click(); assert.equal((await obj('DaysInput')).takes, 'number'); assert.match(await text(), /takes: "number"/);
  // a new box: its two parts are still needed
  await ab('st-add').click(); await p.keyboard.type('Phone number'); await p.locator('.st-next').click(); await pick('Add a phoneNumber column').waitFor(); await shot(p, `${name}-column`); await pick('Add a phoneNumber column').click();
  const made = await obj('Input1'); assert.deepEqual([made.label, made.savesTo, made.y > 200, made.w], ['Phone number', 'hires.phoneNumber', true, 342]); assert.ok((await obj('SaveButton')).y >= made.y + made.h);
  // its kind, with options to fill in
  await tapOn('Input1', 'text input'); await pick('Dropdown').click(); await p.locator('.st-next').click(); await p.keyboard.type('Home, Work'); await p.waitForFunction(() => window.__app.S.project.screens[0].objects.find((o) => o.name === 'Input1').instances[0].options === 'Home, Work'); await shot(p, `${name}-options`);
  await ab('as:design').click(); await stage.locator('[data-ab="widget:Input1"]').waitFor(); assert.equal(await sel(), 'Input1');
  assert.deepEqual(p.errors, []);
});

test('a slip changes nothing, says where, and is still there after a look at Design; keys are the text’s own', async () => {
  const p = await page(); await openApp(p); p.setDefaultTimeout(6000); await loadProject(p, app(APP));
  const { ab, ed, pick, text, obj, sel, tapOn } = tools(p);
  await ab('as:text').click(); await tapOn('SaveButton', '"Save"'); await p.keyboard.press('End'); await p.keyboard.type('; in: Nowhere');
  await ab('screen-text-wrong').getByText('Line 6').waitFor(); await shot(p, 'slip'); assert.equal(await ed.locator('.st-bad').count(), 1);
  await ab('as:design').click(); await ab('as:text').click(); assert.match(await text(), /Nowhere/); await ab('screen-text-wrong').getByRole('button', { name: 'Line 6' }).click();
  for (let k = 0; k < 13; k++) await p.keyboard.press('Backspace'); await ab('screen-text-wrong').waitFor({ state: 'hidden' }); assert.ok(await obj('SaveButton'));
  // typed, then straight to Run
  await tapOn('Title', '"Tool hire"'); await p.keyboard.press('End'); await p.keyboard.press('ArrowLeft'); await p.keyboard.type('!'); await ab('tab:run').click(); await p.locator('.stage:not(.design)').getByText('Tool hire!').first().waitFor();
  await ab('tab:design').click(); await ed.click(); await p.keyboard.press('Control+z'); await p.waitForFunction(() => window.__app.S.project.screens[0].objects[0].instances[0].text === 'Tool hire');
  // a new name goes on into events, and the stage chooses the line
  await ed.locator('.cm-line', { hasText: '- ToolInput' }).click({ position: { x: 14, y: 8 } }); await p.keyboard.press('Home'); for (let k = 0; k < 2; k++) await p.keyboard.press('ArrowRight'); await p.keyboard.type('Which');
  await p.waitForFunction(() => JSON.stringify(window.__app.S.project.screens[0].events).includes('WhichToolInput')); assert.equal(await sel(), 'WhichToolInput');
  await p.evaluate(() => { document.activeElement.blur(); const { S, hooks } = window.__app; const id = S.project.screens[0].objects.at(-1).instances[0].id; (hooks || window.__app).select?.(id); });
  await ab('st-sizes').click(); assert.match(await text(), /x: 24; y: 232/); await ab('st-sizes').click(); assert.doesNotMatch(await text(), /x: 24/); assert.equal(await pick('Label').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('the form button makes its form from here too, and a lesson with its own blocks has no switch', async () => {
  const p = await page({ view: [390, 800] }); await openApp(p); p.setDefaultTimeout(6000); await loadProject(p, app(HIRES));
  const { ab, text } = tools(p);
  await ab('as:text').click(); await ab('make-form').click(); await ab('form-ask').waitFor(); assert.match(await text(), /# Screen Hire\n[\s\S]*DueBackInput: text input; label: "Due back"; takes: "date"/); await ab('form-no').click(); await p.waitForFunction(() => !/takes: "date"/.test(document.querySelector('.cm-content').textContent)); await ab('form-yes').click(); await shot(p, 'form');
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); await ab('st-copy').click(); const said = await p.evaluate(() => navigator.clipboard.readText()); assert.match(said, /^This is one screen of an App Builder app/); assert.match(said, /SavesForm/);
  await p.evaluate(() => { const { S, setTab } = window.__app; S.rf = { ...(S.rf || {}), text: false }; setTab('design'); }); assert.equal(await ab('as:text').count(), 0); assert.equal(await p.locator('.screen-text').isVisible(), false);
  assert.deepEqual(p.errors, []);
});
