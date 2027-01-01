// Money columns in a Table (2.99.0): ticked in Properties, shown in Design and in the running app
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const APP = (set = '') => checkProject(readEventText(`# App Jobs\n- size: phone\n- table jobs: job, cost (number)\n\n  | job | cost |\n  |---|---|\n  | Fence | 1450 |\n  | Gate | 89.5 |\n\n# Screen Jobs\n\n- JobTable: table; x: 24; y: 24; width: 342; height: 300; lists: jobs${set}\n`).project);
const right = (cell) => cell.evaluate((e) => getComputedStyle(e).textAlign);

for (const [name, set] of [['a plain Table', ''], ['a Table people can sort, search and change', '; sorts: yes; search: yes; edits: "job"']]) test(`${name}: tick Money, and it’s in Design and in the app`, async () => {
  const p = await page(); await openApp(p); p.setDefaultTimeout(6000);
  await loadProject(p, APP(set));
  await p.evaluate(() => { const { S } = window.__app; S.selId = S.project.screens[0].objects[0].instances[0].id; window.__app.setTab('design'); });
  const ab = (n) => p.locator(`[data-ab="${n}"]`), design = p.locator('.stage.design'), run = p.locator('.stage:not(.design)');
  await design.getByText('1450', { exact: true }).waitFor(); assert.equal(await ab('money:job').count(), 0, 'only number columns');
  await ab('prop:summary').check(); await ab('money:cost').check();
  await design.getByText('$1,450.00', { exact: true }).waitFor(); await design.getByText('$1,539.50').waitFor(); assert.equal(await right(design.getByText('$1,450.00', { exact: true })), 'right');
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-money${set ? 2 : 1}.png` });
  await p.evaluate(() => window.__app.setTab('run'));
  await run.getByText('$89.50', { exact: true }).waitFor();
  if (set) { await run.getByRole('searchbox').fill('$1,450'); await run.getByText('1 of 2').waitFor(); await run.getByText('$89.50').waitFor({ state: 'detached' }); }
  await p.evaluate(() => window.__app.setTab('design')); await ab('money:cost').uncheck(); await design.getByText('1450', { exact: true }).waitFor();
  assert.deepEqual(p.errors, []);
});

test('pasting values with a $ makes a number column, and a Table made later shows it as money', async () => {
  const p = await page(); await openApp(p); p.setDefaultTimeout(6000);
  await loadProject(p, checkProject(readEventText('# App Jobs\n- size: phone\n- table jobs: job, field2\n\n# Screen Jobs\n\n- JobTable: table; x: 24; y: 24; width: 342; height: 300\n').project));
  const ab = (n) => p.locator(`[data-ab="${n}"]`), design = p.locator('.stage.design');
  await ab('paste-rows:jobs').click(); await ab('paste-text').fill('Fence\t$1,450.00\nGate\t$89.50'); await ab('paste-add').click();
  await p.getByText('field2 is a number column now. field2 will show as money in a Table.').waitFor();
  await ab('field-menu:jobs.field2').click(); await p.getByRole('menuitem', { name: 'Rename' }).click(); await p.keyboard.press('Control+A'); await p.keyboard.type('total'); await p.keyboard.press('Enter'); await ab('field-menu:jobs.total').waitFor();
  await p.evaluate(() => { const { S } = window.__app; S.selId = S.project.screens[0].objects[0].instances[0].id; window.__app.setTab('design'); });
  await ab('prop:source').selectOption('jobs'); await design.getByText('$1,450.00', { exact: true }).waitFor(); assert.equal(await ab('money:total').isChecked(), true);
  await ab('money:total').uncheck(); await design.getByText('1450', { exact: true }).waitFor();
  await ab('cell:jobs:2:total').fill('$95'); await ab('cell:jobs:2:total').blur(); await design.getByText('$95.00', { exact: true }).waitFor();
  assert.deepEqual(p.errors, []);
});
