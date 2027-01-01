// addWorkingDays (2.101.0), as someone would use it: typed in as a computed column, then followed in the running app as days off are added
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const APP = `# App Requests

- event text: 3
- size: phone
- table daysOff: date, why

  | date | why |
  |---|---|
  | 2027-01-26 | Australia Day |

- table requests: name, sent, days (number), due

  | name | sent | days | due |
  |---|---|---|---|
  | Lee | 2027-01-22 | 3 |  |
  | Sam |  | 3 |  |

# Screen Home

- Heading: text "Requests"; x: 20; y: 20; width: 300
- Requests: table; source: requests; x: 20; y: 60; width: 350; height: 160
- Said: text ""; x: 20; y: 240; width: 340; height: 60
- DayInput: text input; x: 20; y: 310; width: 340; height: 70; label: "Day closed"; takes: "date"
- AddButton: button "Add day closed"; x: 20; y: 400; width: 200; height: 46

## Every tick
- Said.text = "Reply to Lee by {asDate(addWorkingDays("2027-01-22", 3, daysOff, "date"))}"

## AddButton clicked
- Add row to daysOff: date = DayInput.text, why = "Closed"
`;
const ab = (p, name) => p.locator(`[data-ab='${name}']`);

for (const view of [[1300, 860], [390, 800]]) test(`a due date in working days at ${view[0]} wide`, async () => {
  const read = readEventText(APP), shots = process.env.SHOTS;
  assert.deepEqual(read.errors, []);
  const p = await page({ view }); p.setDefaultTimeout(6000);
  await openApp(p); await loadProject(p, read.project);
  await p.locator('.tbl-edit th .fld', { hasText: 'due' }).click(); await ab(p, 'menu:computed').click();
  await ab(p, 'computed-formula').fill('addWorkingDays(sent, days, daysOff, "date")');
  assert.match(await ab(p, 'computed-look').innerText(), /Lee:\s*2027-01-28.*Sam:\s*blank/s);
  if (shots) await p.screenshot({ path: `${shots}/${view[0]}-formula.png` });
  await ab(p, 'computed-save').click();

  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)');
  await run.getByText('2027-01-28').waitFor();
  await run.getByText('Reply to Lee by 28 January 2027').waitFor();
  await run.getByLabel('Day closed').fill('2027-01-27');
  await run.getByRole('button', { name: 'Add day closed' }).click();
  await run.getByText('2027-01-29').waitFor();
  await run.getByText('Reply to Lee by 29 January 2027').waitFor();
  if (shots) await p.screenshot({ path: `${shots}/${view[0]}-run.png` });
});
