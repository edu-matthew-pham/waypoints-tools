// Matching a form's boxes to columns on Design, and making a table from a whole form (2.83.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);
const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const select = (p, name) => p.evaluate((n) => { const { S } = window.__app, sc = S.project.screens[0]; S.screenId = sc.id; S.selId = n && sc.objects.find((x) => x.name === n).instances[0].id; window.__app.setTab('design'); }, name);
const saves = (p, name) => p.evaluate((n) => window.__app.S.project.screens[0].objects.find((x) => x.name === n).instances[0].savesTo, name);
const shot = async (p, name) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name}.png` }); };

test('a box is offered its column, one that is missing is added, and missed ones are listed', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app(`# App Shop\n- size: phone\n- table customers: name, email\n\n# Screen New customer\n\n- NameInput: text input; label: "Name"; savesTo: "customers.name"; x: 24; y: 24; width: 342; height: 66\n- EmailInput: text input; label: "Email"; x: 24; y: 104; width: 342; height: 66\n- PhoneInput: text input; label: "Phone"; x: 24; y: 184; width: 342; height: 66\n- SearchInput: text input; label: "Search"; x: 24; y: 264; width: 342; height: 66\n- SaveButton: button "Save"; x: 24; y: 350; width: 342; height: 46\n  - behaviour SavesForm; table: customers; then: new\n`));
  const ab = (n) => p.locator(`[data-ab="${n}"]`);
  await select(p, null);
  await p.getByText('3 boxes aren’t saved anywhere').waitFor(); await shot(p, 'missed');
  assert.deepEqual(await p.locator('.design .w[data-saves]').evaluateAll((l) => l.map((w) => w.dataset.saves)), ['→ name', 'not saved', 'not saved', 'not saved']);
  await select(p, 'EmailInput');
  await ab('match-offer').getByText('looks like it belongs in').waitFor(); await shot(p, 'offer');
  await p.getByText('2 boxes aren’t saved anywhere').waitFor(); // the one that's selected is asked about once
  await ab('match-offer').locator('[data-ab="match:EmailInput"]').click();
  assert.equal(await saves(p, 'EmailInput'), 'customers.email'); assert.equal(await ab('prop:savesTo').inputValue(), 'customers.email');
  await ab('missed-boxes').locator('[data-ab="match:PhoneInput"]').click();
  assert.equal(await saves(p, 'PhoneInput'), 'customers.phone');
  await ab('missed-boxes').locator('[data-ab="match-none:SearchInput"]').click();
  assert.equal(await saves(p, 'SearchInput'), 'nothing'); assert.equal(await ab('missed-boxes').count(), 0);
  await select(p, 'SearchInput'); assert.equal(await ab('prop:savesTo').inputValue(), 'nothing'); assert.equal(await ab('match-offer').count(), 0);
});

test('a table is made from a whole form, and saving adds a row', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app(`# App Cafe\n- size: phone\n\n# Screen New booking\n\n- Input1: text input; label: "Name"; x: 24; y: 24; width: 342; height: 66\n- Input2: text input; label: "Guests"; takes: "number"; x: 24; y: 104; width: 342; height: 66\n- Input3: text input; label: "Search"; x: 24; y: 184; width: 342; height: 66\n- SaveButton: button "Save"; x: 24; y: 270; width: 342; height: 46\n`));
  const ab = (n) => p.locator(`[data-ab="${n}"]`);
  await select(p, null); await shot(p, 'loose'); await ab('make-table').click();
  assert.equal(await ab('make-table-table').inputValue(), 'bookings'); assert.equal(await ab('make-table-keep:2').isChecked(), false);
  await shot(p, 'table');
  await ab('make-table-name:0').fill('two words'); await ab('make-table-bad').waitFor(); assert.ok(await ab('make-table-go').isDisabled());
  await ab('make-table-name:0').fill('who'); await ab('make-table-go').click();
  assert.equal(await saves(p, 'Input1'), 'bookings.who'); assert.equal(await saves(p, 'Input3'), 'nothing');
  assert.equal(await ab('loose-form').count(), 0); assert.equal(await ab('missed-boxes').count(), 0); await shot(p, 'made');
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)'), box = run.getByLabel('Name');
  await box.fill('Mia'); await run.getByRole('button', { name: 'Save', exact: true }).click();
  for (let n = 0; n < 50 && await box.inputValue(); n++) await p.waitForTimeout(50);
  assert.equal(await box.inputValue(), '', 'ready for the next one'); assert.deepEqual(p.errors, []);
});
