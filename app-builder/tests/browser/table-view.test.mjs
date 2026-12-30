// A Table people can sort, search and change: chosen in Properties, then used with a mouse and with keys (2.79.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const STOCK = `# App Stock
- size: web
- table suppliers: name

  | name |
  |---|
  | Beanery |
  | Dairy Co |

- table stock: item, count (number), due, supplier (links to suppliers), seen (number)

  | item | count | due | supplier | seen |
  |---|---|---|---|---|
  | Oat milk | 12 | 2027-02-03 | Dairy Co | 0 |
  | Beans | 3 | 2027-01-20 | Beanery | 0 |
  | Cups | 40 | 2027-03-01 | Beanery | 0 |
${Array.from({ length: 20 }, (_, i) => `  | Tea ${String(i + 1).padStart(2, '0')} | ${i + 50} | 2027-04-01 | Beanery | 0 |`).join('\n')}

# Screen Home

- StockTable: table; x: 24; y: 24; width: 640; height: 300; shows: stock
- SaidText: text "-"; x: 24; y: 340; width: 500; height: 32

## StockTable.item clicked
- SaidText.text = "chose {StockTable.clickedItem.item}"

## Every 1 seconds
- stock[2].seen += 1

## StockTable edited
- SaidText.text = "{StockTable.clickedItem.item} has {StockTable.clickedItem.count}"
`;
const shot = async (p, name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };

test('chosen in Properties, then sorted, searched and changed', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(STOCK));
  const ab = (name) => p.locator(`[data-ab="${name}"]`);
  await p.evaluate(() => { const { S } = window.__app; S.selId = S.project.screens[0].objects[0].instances[0].id; window.__app.setTab('events'); window.__app.setTab('design'); });
  assert.equal(await p.locator('.stage.design .tbl.more').count(), 0, 'as it was until something is chosen');
  for (const name of ['prop:sorts', 'prop:search', 'edits:count', 'edits:due', 'edits:supplier']) await ab(name).check();
  await p.locator('.stage.design .tbl-find').waitFor();
  await shot(p, 'design');

  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), said = run.locator('.w-text'), soon = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))), items = async () => { await soon(); return run.locator('.tbl-row td:first-child').allTextContents(); };
  const cell = (item, field) => run.locator('.tbl-row', { hasText: item }).locator(`[data-field="${field}"]`);
  await run.getByRole('button', { name: 'count' }).click();
  assert.deepEqual((await items()).slice(0, 2), ['Beans', 'Oat milk']);
  assert.equal(await run.getByRole('columnheader', { name: 'count' }).getAttribute('aria-sort'), 'ascending');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.field), 'count', 'the heading keeps the keyboard');
  await p.keyboard.press('Enter');
  assert.equal((await items())[0], 'Tea 20');
  await p.keyboard.press('Enter');
  assert.equal((await items())[0], 'Oat milk');

  // Enter keeps it and goes down, Tab goes across
  await cell('Oat milk', 'count').click();
  await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type('7'); await p.keyboard.press('Enter');
  await said.getByText('Oat milk has 7').waitFor();
  assert.deepEqual(await p.evaluate(() => [document.activeElement.getAttribute('aria-label'), document.activeElement.value]), ['count, Beans', '3']);
  await p.keyboard.type('5'); await p.keyboard.press('Tab');
  await said.getByText('Beans has 5').waitFor();
  assert.equal(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'due, Beans');
  await cell('Beans', 'supplier').selectOption('Dairy Co');
  await soon(); assert.equal(await cell('Beans', 'supplier').inputValue(), 'Dairy Co');
  // Escape puts it back, and a number box doesn't keep words
  await cell('Cups', 'count').fill('99'); await p.keyboard.press('Escape');
  assert.equal(await cell('Cups', 'count').inputValue(), '40');
  await cell('Cups', 'count').click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type('4e'); await p.keyboard.press('Enter');
  await run.getByText('This needs a number').waitFor();
  await shot(p, 'needs-a-number');
  await run.locator('.tbl-row', { hasText: 'Oat milk' }).locator('td').first().click();
  await said.getByText('chose Oat milk').waitFor();
  assert.equal(await cell('Cups', 'count').inputValue(), '40');

  // what's being typed stays when something else changes the table, and so does the place in a long one
  const last = cell('Tea 19', 'count');
  await last.scrollIntoViewIfNeeded(); await last.click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type('12');
  const top = await run.locator('.tbl-scroll').evaluate((x) => x.scrollTop);
  assert.ok(top > 0);
  const seen = await run.locator('.tbl-row', { hasText: 'Cups' }).locator('td').last().textContent();
  await p.waitForTimeout(1300);
  assert.notEqual(await run.locator('.tbl-row', { hasText: 'Cups' }).locator('td').last().textContent(), seen, 'it was drawn again');
  await p.keyboard.type('3'); await p.keyboard.press('Enter');
  await said.getByText('Tea 19 has 123').waitFor();
  assert.ok(Math.abs(await run.locator('.tbl-scroll').evaluate((x) => x.scrollTop) - top) < 90);

  await run.getByRole('searchbox').click(); await p.keyboard.type('dairy');
  await run.getByText('2 of 23').waitFor();
  assert.deepEqual(await items(), ['Oat milk', 'Beans']);
  await shot(p, 'search');
  await p.keyboard.type('zzz');
  await run.getByText('Nothing here has “dairyzzz”').waitFor();
  assert.deepEqual(p.errors, []);
});
