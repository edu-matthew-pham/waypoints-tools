import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const shot = async (p, name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };
export const HIRES = `# App Tool hire\n- size: phone\n- table tools: name\n\n  | name |\n  |---|\n  | Floor sander |\n  | Ladder |\n\n- table hires: tool, hiredBy, days (number), dueBack, status\n\n  | tool | hiredBy | days | dueBack | status |\n  |---|---|---|---|---|\n  | Floor sander | Priya | 2 |  | Out |\n  | Ladder | Tom | 5 |  | Back |\n  | Ladder | Mei | 1 |  | Out |\n  | Ladder | Sam | 3 |  | Out |\n\n# Screen Hires\n\n- HiresCards: cards; x: 24; y: 24; width: 342; height: 400; shows: hires\n`;

for (const [view, name] of [[[1300, 860], 'laptop'], [[390, 800], 'phone']]) test(`a form for a table, its two questions, and using it (${name})`, async () => {
  const p = await page({ view }); await openApp(p); p.setDefaultTimeout(6000);
  await loadProject(p, app(HIRES));
  const ab = (n) => p.locator(`[data-ab="${n}"]`), stage = p.locator('.stage.design'), objects = () => p.evaluate(() => { const { S } = window.__app; return S.project.screens.find((s) => s.id === S.screenId).objects.map((o) => o.name); });
  await shot(p, `${name}-offer`); await ab('make-form').click();
  await ab('form-ask').getByText('Is Due back always a date?').waitFor(); await shot(p, `${name}-ask`);
  await ab('form-yes').click(); await ab('form-ask').getByText('Is Status always one of these: Out, Back?').waitFor(); await ab('form-no').click();
  assert.equal(await ab('form-ask').count(), 0); assert.equal(await ab('form-offer').count(), 0); assert.ok((await objects()).includes('StatusInput')); await shot(p, `${name}-made`);
  await p.keyboard.press('Control+z'); assert.ok((await objects()).includes('StatusPicker')); await p.keyboard.press('Control+z'); await ab('form-offer').waitFor();
  await ab('make-form').click(); await ab('form-yes').click(); await ab('form-yes').click();
  await p.evaluate(() => { const { S } = window.__app; S.screenId = S.project.screens[0].id; window.__app.setTab('run'); });
  const run = p.locator('.stage:not(.design)'), button = (n) => run.getByRole('button', { name: n, exact: true });
  await button('New hire').click(); await run.getByLabel('Hired by').fill('Ana'); await shot(p, `${name}-run`); await button('Save').click(); await run.getByText('Ana').waitFor();
  assert.deepEqual(p.errors, []);
});

test('a Dropdown’s label is drawn above it, on Design and in the app, and said by a screen reader', async () => {
  const p = await page(); await openApp(p); p.setDefaultTimeout(6000);
  await loadProject(p, app('# App A\n- size: phone\n- table shops: name\n\n  | name |\n  |---|\n  | One |\n  | Two |\n\n# Screen B\n\n- A: dropdown; x: 24; y: 24; width: 300; height: 42; options: "One, Two"\n- C: dropdown; label: "Shop"; x: 24; y: 120; width: 300; shows: shops; search: yes\n'));
  await p.evaluate(() => { const { S } = window.__app; S.selId = S.project.screens[0].objects[0].instances[0].id; window.__app.setTab('design'); });
  await p.locator('[data-ab="prop:label"]').fill('Suburb'); await p.locator('[data-ab="prop:label"]').press('Tab');
  for (const at of ['.stage.design', '.stage:not(.design)']) {
    if (at !== '.stage.design') await p.evaluate(() => window.__app.setTab('run'));
    for (const n of ['A', 'C']) { const box = p.locator(`${at} [data-ab="widget:${n}"]`), tall = (q) => box.locator(q).first().evaluate((e) => e.offsetHeight); assert.equal(await tall('.inp-label'), 20); assert.ok(await tall('.inp-label + *') >= 40, `${at} ${n}`); }
  }
  await shot(p, 'label'); await p.locator('.stage:not(.design)').getByLabel('Suburb', { exact: true }).selectOption('Two'); await p.locator('.stage:not(.design)').getByLabel('Shop', { exact: true }).fill('tw');
  await p.evaluate(() => window.__app.setTab('design')); await p.locator('[data-ab="prop:label"]').fill(''); await p.locator('[data-ab="prop:label"]').press('Tab');
  assert.deepEqual(await p.evaluate(() => { const i = window.__app.S.project.screens[0].objects[0].instances[0]; return [i.h, 'label' in i]; }), [42, false]);
  assert.deepEqual(p.errors, []);
});

test('Not now hides it, and the button stays under Tables', async () => {
  const p = await page(); await openApp(p); p.setDefaultTimeout(6000); await loadProject(p, app(HIRES));
  const ab = (n) => p.locator(`[data-ab="${n}"]`);
  await ab('no-form').click(); assert.equal(await ab('form-offer').count(), 0);
  await p.evaluate(() => window.__app.setTab('events')); await ab('make-form:hires').click(); await ab('form-ask').waitFor(); assert.equal(await ab('make-form:hires').count(), 0);
  assert.deepEqual(p.errors, []);
});
