// Print in a real browser: the invoice opens in its own window, waits for the logo, then prints (2.57.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);

test('Print opens the invoice with its logo and prints it once', async () => {
  const r = readEventText(['# App T', '- event text: 3', '- extension export', '- table lines: what, cost (number)', '', '  | what | cost |', '  |---|---|', '  | Labour | 330 |', '', '# Screen Home',
    '- Rows: table; shows: lines; x: 20; y: 20', '- Go: button "Print"; x: 20; y: 300',
    '## Go clicked', '- Print Rows: title = "Tax invoice 7", from = "Sparky\\nABN 00", logo = Pictures.star, money = "cost", totals = "Total: {asMoney(330)}"'].join('\n'));
  assert.deepEqual(r.errors, []);
  const p = await page(); await openApp(p);
  await p.context().addInitScript(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
  await loadProject(p, checkProject(r.project));
  await p.evaluate(() => window.__app.setTab('run'));
  const [paper] = await Promise.all([p.context().waitForEvent('page'), p.locator('.stage:not(.design) [data-ab="widget:Go"]').click()]);
  await paper.getByRole('heading', { name: 'Tax invoice 7' }).waitFor({ timeout: 5000 });
  await paper.waitForFunction(() => window.__prints === 1, null, { timeout: 8000 });
  assert.equal(await paper.title(), 'Tax invoice 7');
  assert.ok(await paper.locator('.logo').evaluate((i) => i.naturalWidth > 0));
  assert.match(await paper.locator('body').innerText(), /Sparky\s+ABN 00[^]*Labour\s+\$330\.00[^]*Total\s+\$330\.00/);
  assert.deepEqual(p.errors, []);
});
