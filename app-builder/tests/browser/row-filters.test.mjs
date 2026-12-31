// Browser test for declarative filters on Cards and Tables (2.89.0):
// Design Filter + People can filter by, pill buttons, Dropdown with All, Cards search, Showing X of Y, and Clear all.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };

const HIRES = `# App Tool Hire
- size: web
- table hires: tool, type, customer, status

  | tool | type | customer | status |
  |---|---|---|---|
  | Extension ladder | Ladders | Priya | Out |
  | Floor sander | Power tools | Tom | Out |
  | Hedge trimmer | Garden | Sam | Out |
  | Step ladder | Ladders | Mei | Out |
  | Circular saw | Power tools | Mei | Returned |

# Screen Hires

- TypeButtons: tick list; x: 24; y: 20; width: 340; height: 70; label: "Type"; look: buttons; filters: "HiresCards.type"
- CustomerPicker: dropdown; x: 380; y: 20; width: 220; height: 66; label: "Customer"; filters: "HiresCards.customer"
- HiresCards: cards; x: 24; y: 110; width: 580; height: 340; lists: hires where row.status != "Returned"; search: yes
`;

test('Cards filters: maker where, pill buttons, dropdown, search, count, and Clear all work in Run and Design', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(HIRES));

  // Verify Design panel shows "Lists rows from table or list", Filter, and People can filter by
  await p.evaluate(() => {
    const { S } = window.__app;
    const cards = S.project.screens[0].objects.find((o) => o.name === 'HiresCards');
    S.selId = cards.instances[0].id;
    window.__app.setTab('events');
    window.__app.setTab('design');
  });
  await p.locator('[data-ab="maker-filter"]').waitFor();
  assert.match(await p.locator('[data-ab="maker-filter"]').textContent(), /4 of 5 rows belong here now/);
  assert.equal(await p.locator('[data-ab="filter-by:type"]').isChecked(), true);
  assert.equal(await p.locator('[data-ab="filter-by:customer"]').isChecked(), true);

  // Switch to Run and exercise pill buttons + dropdown + Cards search + Clear all
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)');
  const count = run.locator('.cards-bar .tbl-count');
  const clear = run.locator('.cards-bar .tbl-clear');
  const cards = run.locator('.card-item .card-title');

  await count.waitFor();
  assert.equal(await count.textContent(), 'Showing 4 of 4');
  assert.equal(await clear.isHidden(), true);
  assert.equal(await cards.count(), 4);

  // Click pill button "Ladders" -> 2 of 4
  const soon = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await run.locator('button.tl-pill', { hasText: 'Ladders' }).click();
  await soon();
  assert.equal(await count.textContent(), 'Showing 2 of 4');
  assert.equal(await clear.isVisible(), true);
  assert.deepEqual(await cards.allTextContents(), ['Extension ladder', 'Step ladder']);

  // Also click "Garden" -> OR inside Tick list -> 3 of 4
  await run.locator('button.tl-pill', { hasText: 'Garden' }).click();
  await soon();
  assert.equal(await count.textContent(), 'Showing 3 of 4');

  // Narrow by Customer dropdown "Priya" -> AND -> 1 of 4
  await run.locator('select.dd').selectOption('Priya');
  await soon();
  assert.equal(await count.textContent(), 'Showing 1 of 4');
  assert.deepEqual(await cards.allTextContents(), ['Extension ladder']);

  // Clear all resets everything back to 4 of 4
  await clear.click();
  await soon();
  assert.equal(await count.textContent(), 'Showing 4 of 4');
  assert.equal(await clear.isHidden(), true);
  assert.equal(await run.locator('select.dd').inputValue(), '');

  // Search box on Cards filters live
  await run.locator('.cards-bar .tbl-find').fill('sander');
  await soon();
  assert.equal(await count.textContent(), 'Showing 1 of 4');
  assert.deepEqual(await cards.allTextContents(), ['Floor sander']);
});
