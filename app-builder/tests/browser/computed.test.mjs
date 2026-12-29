// Computed values on the Data side: a column from a common sum, the hint and its steps, how an answer got there, and typing it in instead.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const APP = `# App Late hires

- event text: 3
- variable countUpTo = "2027-05-06"
- variable feePerDay = 15
- table hires: tool, dueBack, returnedOn, daysLate (number), lateFee (number)

  | tool | dueBack | returnedOn | daysLate | lateFee |
  |---|---|---|---|---|
  | Saw | 2027-05-03 |  | 7 |  |
  | Drill | 2027-05-10 |  |  |  |

# Screen Home

- Total: text "Fees {totalFees}"
`;
const setup = async (view) => {
  const read = readEventText(APP);
  assert.deepEqual(read.errors.filter((e) => !/totalFees/.test(e)), []);
  const p = await page({ view }); p.setDefaultTimeout(6000);
  await openApp(p);
  await loadProject(p, read.project);
  return p;
};
const ab = (p, name) => p.locator(`[data-ab='${name}']`);
const project = (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.__app.S.project)));

for (const view of [[1300, 860], [390, 800]]) test(`computed columns and values at ${view[0]} wide`, async () => {
  const p = await setup(view), shots = process.env.SHOTS, shot = (n) => shots && p.screenshot({ path: `${shots}/${view[0]}-${n}.png` });
  const menu = async (field) => { await p.locator('.tbl-edit th .fld', { hasText: field }).click(); await ab(p, 'menu:computed').click(); };
  await menu('lateFee');
  await ab(p, 'start:times').click();
  await ab(p, 'start-blank-0').selectOption('daysLate');
  await ab(p, 'start-blank-1').selectOption('feePerDay');
  assert.equal(await ab(p, 'computed-formula').inputValue(), 'daysLate * feePerDay');
  assert.match(await ab(p, 'computed-look').innerText(), /Saw:\s*105/);
  await shot('start');
  await ab(p, 'computed-save').click();
  assert.equal((await ab(p, 'cell:hires:1:lateFee').innerText()).trim(), '105');

  await menu('daysLate');
  assert.match(await ab(p, 'computed-typed').innerText(), /take the place/);
  assert.equal(await ab(p, 'computed-hint').isVisible(), false);
  await ab(p, 'computed-formula').fill('max(0, daysBetween(dueBack, if(returnedOn == "", countUpTo, returnedOn)))');
  await shot('hint');
  await ab(p, 'computed-split').click();
  assert.match(await ab(p, 'computed-look').innerText(), /Saw:\s*3.*Drill:\s*0/s);
  await shot('steps');
  // the If is picked from lists, and only the value is typed
  const first = 'computed-step-0';
  assert.deepEqual([await ab(p, first).inputValue(), await ab(p, first + '-how').inputValue(), await ab(p, first + '-with').count()], ['returnedOn', 'empty', 0]);
  await ab(p, first + '-how').selectOption({ label: 'is less than' });
  assert.match(await ab(p, 'computed-problem').innerText(), /Type what the If compares with/);
  assert.equal(await ab(p, 'computed-save').isDisabled(), true);
  await ab(p, first + '-with').fill('"2027-01-01"');
  assert.match(await ab(p, 'computed-look').innerText(), /Drill/);
  await ab(p, first + '-add-check').click();
  assert.match(await ab(p, 'computed-problem').innerText(), /Pick what the If checks/);
  await ab(p, first + '-check-1').selectOption('countUpTo');
  await ab(p, first + '-join').selectOption('or');
  await shot('two');
  await ab(p, first + '-check-1-remove').click(); // only that condition goes
  assert.deepEqual([await ab(p, first).inputValue(), await ab(p, first + '-check-1').count()], ['returnedOn', 0]);
  await ab(p, first + '-add-check').click();
  await ab(p, first + '-check-1').selectOption('countUpTo');
  await ab(p, first + '-join').selectOption('or');
  await ab(p, first).selectOption({ label: 'Write my own\u2026' });
  assert.equal(await ab(p, first + '-own').inputValue(), 'returnedOn < "2027-01-01" or countUpTo == ""');
  await ab(p, first + '-own').fill('returnedOn == ""');
  await ab(p, first + '-lists').click();
  await ab(p, 'computed-step-add-if').click(); // one more, with a name the steps made
  await ab(p, 'computed-step-2').or(ab(p, 'computed-step-1')).first().waitFor();
  const added = p.locator('.step-cond select').filter({ hasText: 'Pick what to check' });
  await added.selectOption('days');
  await p.locator('.step-cond').last().locator('[data-ab$="-remove"]').click();
  await ab(p, 'computed-save').click();
  assert.match(await ab(p, 'formula:hires.daysLate').innerText(), /\d steps/);
  assert.equal((await ab(p, 'cell:hires:1:lateFee').innerText()).trim(), '45');
  await shot('table');

  await ab(p, 'cell:hires:1:daysLate').click();
  assert.equal(await ab(p, 'how-answer').innerText(), '3');
  assert.match(await ab(p, 'how').innerText(), /returnedOn\s+is empty/);
  assert.ok(await p.locator('.steps-sheet .ev.skipped').count() > 0);
  await shot('how');
  await p.getByRole('button', { name: 'Close', exact: true }).click();

  await ab(p, 'add-computed').click();
  await ab(p, 'computed-name').fill('totalFees');
  await ab(p, 'start:sum').click();
  await ab(p, 'start-blank-0').selectOption('hires, "lateFee"');
  await shot('value');
  await ab(p, 'computed-save').click();
  assert.equal(await ab(p, 'answer:totalFees').innerText(), '45');

  // a slip is said, and can't be saved; two that need each other are named
  await ab(p, 'formula:hires.lateFee').click();
  await ab(p, 'computed-formula').fill('daysLate * totalFees');
  assert.match(await ab(p, 'computed-problem').innerText(), /uses totalFees, and totalFees uses/);
  assert.equal(await ab(p, 'computed-save').isDisabled(), true);
  await p.getByRole('button', { name: 'Cancel', exact: true }).click();

  await ab(p, 'formula:hires.daysLate').click();
  await ab(p, 'computed-type-in').click();
  const hires = (await project(p)).variables.find((v) => v.name === 'hires');
  assert.deepEqual([hires.table.fields[3].computed, hires.value.map((r) => r.daysLate), 'lateFee' in hires.value[0]], [undefined, [3, 0], false]);
  assert.deepEqual(p.errors, []);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await p.context().close();
});
