// Showing a table's rows: Show them as, the grid of columns, + Computed column, and a screen made for a form (2.84.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const shot = async (p, name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };
const FORM = `# App Hire\n- size: phone\n- table hires: tool, days (number), dueBack\n\n  | tool | days | dueBack |\n  |---|---|---|\n  | Floor sander | 2 | 2027-01-04 |\n  | Ladder | 5 | 2027-01-09 |\n\n# Screen Hire\n\n- ToolInput: text input; label: "Tool"; savesTo: "hires.tool"; x: 24; y: 24; width: 342; height: 66\n- DaysInput: text input; label: "Days"; takes: "number"; savesTo: "hires.days"; x: 24; y: 104; width: 342; height: 66\n- DueInput: text input; label: "Due"; takes: "date"; savesTo: "hires.dueBack"; x: 24; y: 184; width: 342; height: 66\n- SaveButton: button "Save"; x: 24; y: 264; width: 342; height: 46\n  - behaviour SavesForm; table: hires; then: new\n`;

test('a form gets a screen for its rows, which is changed from the grid and used', async () => {
  const p = await page(); await openApp(p); p.setDefaultTimeout(6000);
  await loadProject(p, app(FORM));
  await p.evaluate(() => window.__app.setTab('design'));
  const ab = (n) => p.locator(`[data-ab="${n}"]`), stage = p.locator('.stage.design');
  await ab('show-rows:cards').click();
  assert.equal(await ab('prop:look').inputValue(), 'stack');
  await stage.getByText('Due back: 4 January 2027').waitFor(); await shot(p, 'cards');
  await ab('label:days').fill('For'); await ab('label:days').blur(); await stage.getByText('For 2').waitFor();
  await ab('up:dueBack').click();
  await ab('add-computed-column').click(); await ab('computed-name').fill('cost'); await ab('computed-formula').fill('days * 12'); await shot(p, 'computed'); await ab('computed-save').click();
  await stage.getByText('Cost: 24').waitFor();
  await ab('prop:look').selectOption('short'); await stage.getByText('Floor sander · Due back: 4 January 2027 · For 2 · Cost: 24').waitFor();
  await ab('prop:look').selectOption('table'); await stage.getByRole('columnheader', { name: 'Due back' }).waitFor();
  await ab('heading:cost').fill('Price'); await ab('heading:cost').blur(); await stage.getByRole('columnheader', { name: 'Price' }).waitFor(); await shot(p, 'table');
  await ab('column:days').uncheck(); assert.equal(await stage.getByRole('columnheader').count(), 3);
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), button = (name) => run.getByRole('button', { name, exact: true });
  await run.getByText('4 January 2027').waitFor(); await shot(p, 'run');
  await button('New hire').click(); await run.getByLabel('Tool').fill('Drill'); await run.getByLabel('Days').fill('3'); await shot(p, 'form'); await button('Save').click();
  await run.getByText('36').waitFor();
  await run.getByText('Ladder').click(); await button('Remove').click(); await run.getByText('Drill').waitFor(); assert.equal(await run.getByText('Ladder').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('my own design keeps its look, and events are never left with nothing', async () => {
  const p = await page(); await openApp(p); p.setDefaultTimeout(6000);
  await loadProject(p, app(`# App Hire\n- size: phone\n- table hires: tool, days (number)\n\n  | tool | days |\n  |---|---|\n  | Saw | 2 |\n\n# Screen Hires\n\n- HireCards: cards; x: 24; y: 24; width: 342; height: 300; shows: hires\n\n## HireCards.item clicked\n- Toast "Hi"\n`));
  await p.evaluate(() => { const { S } = window.__app; S.selId = S.project.screens[0].objects[0].instances[0].id; window.__app.setTab('design'); });
  const ab = (n) => p.locator(`[data-ab="${n}"]`);
  await ab('prop:look').selectOption('own'); assert.equal(await ab('prop:look').inputValue(), 'own'); assert.equal(await ab('what-to-show').count(), 0); await ab('add-to-card').waitFor();
  await ab('prop:look').selectOption('stack'); await ab('what-to-show').waitFor();
  await ab('prop:look').selectOption('table'); assert.equal(await ab('prop:look').inputValue(), 'stack');
  assert.equal(await p.evaluate(() => window.__app.S.project.screens[0].objects[0].kind), 'repeater');
  assert.deepEqual(p.errors, []);
});

test('a summary row for the rows showing, and a Text that keeps its total', async () => {
  const p = await page(); await openApp(p); p.setDefaultTimeout(6000);
  await loadProject(p, app(`# App Hire\n- size: phone\n- computed totalDays = sum(hires, "days")\n- table hires: tool, days (number)\n\n  | tool | days |\n  |---|---|\n  | Saw | 2 |\n  | Drill | 5 |\n\n# Screen Hires\n\n- TotalText: text "{totalDays} days in all"; x: 24; y: 10; width: 342; height: 32\n- HireTable: table; x: 24; y: 50; width: 342; height: 300; shows: hires; search: yes; edits: "days"\n- NameInput: text input; label: "Name"; x: 24; y: 370; width: 342; height: 66\n- HiText: text "Hi {NameInput.text}!"; x: 24; y: 450; width: 342; height: 32\n`));
  await p.evaluate(() => { const { S } = window.__app; S.selId = S.project.screens[0].objects[1].instances[0].id; window.__app.setTab('design'); });
  const ab = (n) => p.locator(`[data-ab="${n}"]`), foot = (s) => p.locator(`${s} tfoot`);
  await p.locator('.stage.design').getByText('7 days in all').waitFor();
  await ab('prop:summary').check(); assert.equal(await ab('sum:days').inputValue(), 'Total'); assert.deepEqual(await ab('sum:tool').locator('option').allTextContents(), ['None', 'Count']);
  await ab('sum:tool').selectOption('Count'); await foot('.stage.design').getByText('Count2').waitFor(); await shot(p, 'summary');
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)');
  assert.equal(await foot('.stage:not(.design)').innerText().then((t) => t.replace(/\s+/g, ' ').trim()), 'Count 2 Total 7'); await shot(p, 'summary-run');
  await run.getByRole('searchbox').fill('drill'); await foot('.stage:not(.design)').getByText('Total5').waitFor();
  await run.getByRole('searchbox').fill(''); await run.getByLabel('days, Saw').fill('10'); await run.getByLabel('days, Saw').press('Enter');
  await run.getByLabel('Name', { exact: true }).fill('Mia'); await run.getByText('Hi Mia!').waitFor();
  await run.getByText('15 days in all').waitFor(); await foot('.stage:not(.design)').getByText('Total15').waitFor();
  assert.deepEqual(p.errors, []);
});
