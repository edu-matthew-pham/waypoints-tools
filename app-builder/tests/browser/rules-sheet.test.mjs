// Browser test for Stage 2: Rules section above Events, cross-links, Show the events, Remove this rule, and How it works tab.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };

const HIRE_APP = `# App Tool Hire
- size: web
- variable feePerDay = 15
- table hires: tool, status, daysLate (number), lateFee (number, computed)
  - computed lateFee = daysLate * feePerDay

  | tool | status | daysLate |
  |---|---|---|
  | Extension ladder | Out | 3 |
  | Circular saw | Returned | 0 |

# Screen Hires
- HiresCards: cards; x: 16; y: 16; width: 340; height: 260; lists: hires where row.status != "Returned"
- SaveButton: button "Save"; x: 16; y: 300; width: 140; height: 44
  - behaviour SavesForm; table: hires; then: Hires; adds: yes

## SaveButton clicked
- Toast "Saved!"
`;

test('Rules section above Events, cross-link to event, Remove this rule, and How it works tab work end to end', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, app(HIRE_APP));
  await p.evaluate(() => window.__app.setTab('events'));

  const pane = p.locator('[data-ab="rules-pane"]');
  await pane.waitFor();
  assert.match(await pane.textContent(), /HiresCards lists rows from the table hires where the column status is not “Returned”/);

  // Quiet cross-link appears for SaveButton because it has both SavesForm and a custom clicked event
  const xref = pane.locator('.rules-xref', { hasText: 'Also has 1 event ↓' });
  await xref.waitFor();
  await xref.click();

  // Expand the where rule to inspect Its text and Show the events, then remove it
  const whereMore = pane.locator('[data-ab^="rule-more:where:"]');
  await whereMore.click();
  await pane.locator('[data-ab="rule-details"]').waitFor();
  assert.match(await pane.locator('[data-ab="rule-details"]').textContent(), /lists: hires where row\.status != "Returned"/);
  await pane.locator('[data-ab^="rule-remove:where:"]').click();
  assert.equal(await pane.locator('[data-ab^="rule-more:where:"]').count(), 0);

  // Switch to the "How it works" tab beside Blocks and Text
  await p.locator('[data-ab="view:how"]').click();
  const how = p.locator('[data-ab="how-pane"]');
  await how.waitFor();
  const txt = await how.textContent();
  assert.match(txt, /Rules/);
  assert.match(txt, /Events/);
  assert.match(txt, /When SaveButton is tapped/);
  assert.equal(await how.locator('[data-ab="how-copy"]').isVisible(), true);
});
