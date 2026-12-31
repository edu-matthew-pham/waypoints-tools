// Money columns in a Table (2.94.0): 1450 is shown as $1,450.00, and is still 1450 to events
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { lookOver } from '../src/core/look-over.js';
import { renameField } from '../src/core/rename.js';
import { Runtime } from '../src/core/runtime.js';
import { gridOf, useGrid } from '../src/core/show-rows.js';
import { found, shownAs, summaryValue } from '../src/core/table-view.js';

const app = (set, more = '') => { const { project, errors } = readEventText(`# App Jobs\n\n- table jobs: job, hours (number), cost (number), due\n\n  | job | hours | cost | due |\n  |---|---|---|---|\n  | Fence | 2 | 1450 | 2027-01-04 |\n  | Gate | 5 | 89.5 | 2027-01-09 |\n\n# Screen Jobs\n\n- JobTable: table; x: 24; y: 24; width: 342; height: 300; lists: jobs; ${set}\n- PrintButton: button "Print"; x: 24; y: 340; width: 342; height: 46\n\n## PrintButton clicked\n- ${more || 'Print JobTable'}\n`); assert.deepEqual(errors, []); return checkProject(project); };
const at = (p) => [p, p.screens[0], p.screens[0].objects[0], p.screens[0].objects[0].instances[0]];

test('only money columns are shown as money, and only when there’s a number', () => {
  const p = { money: 'cost, paid', dates: 'words' };
  assert.deepEqual([1450, 89.5, 0, -20, '1450', '', null, 'free', true].map((v) => shownAs(p, v, 'cost')), ['$1,450.00', '$89.50', '$0.00', '-$20.00', '$1,450.00', '', '', 'free', shownAs({}, true)]);
  assert.equal(shownAs(p, 1450, 'hours'), '1450'); assert.equal(shownAs({}, 1450, 'cost'), '1450'); assert.equal(shownAs(p, '2027-01-04', 'due'), '4 January 2027');
});

test('the summary row is money too, except a Count', () => {
  const rows = [{ cost: 1450 }, { cost: 89.5 }], p = { money: 'cost' };
  assert.deepEqual(['Total', 'Average', 'Count', 'Smallest'].map((k) => summaryValue(k, rows, 'cost', p)), ['$1,539.50', '$769.75', '2', '$89.50']); assert.equal(summaryValue('Total', [], 'cost', p), '–');
});

test('a search finds it either way', () => {
  const rows = [{ cost: 1450 }, { cost: 89.5 }], find = (w) => found(rows, w, ['cost'], { money: 'cost' }).length;
  assert.deepEqual(['1450', '$1,450', '89.50', '7'].map(find), [1, 1, 1, 0]);
});

test('event text, the grid in Properties and renaming keep it', () => {
  const p = app('money: "cost"'), [, s, o, i] = at(p);
  assert.equal(i.money, 'cost'); const again = readEventText(eventText(p)); assert.deepEqual(again.errors, []); assert.equal(eventText(checkProject(again.project)), eventText(p));
  const grid = gridOf(p, s, o, i); assert.deepEqual(grid.filter((r) => r.money).map((r) => r.name), ['cost']);
  grid.find((r) => r.name === 'hours').money = true; useGrid(p, s, o, i, grid); assert.equal(i.money, 'hours, cost');
  renameField(p, 'jobs', 'cost', 'price'); assert.equal(i.money, 'hours, price');
  useGrid(p, s, o, i, gridOf(p, s, o, i).map((r) => ({ ...r, money: false }))); assert.equal('money' in i, false);
});

test('a column that isn’t there, or isn’t numbers, is said before it runs', () => {
  const said = (set) => lookOver(app(set)).map((x) => x.message).join('\n');
  assert.match(said('money: "cots"'), /no column called "cots"/); assert.match(said('money: "job"'), /JobTable has job in money, but job isn’t a number column/); assert.doesNotMatch(said('money: "cost"'), /money|cost/);
});

test('printing the Table prints its money columns as money, and the rows are unchanged', () => {
  const print = (p) => { const rt = new Runtime(p, { hooks: {} }); rt.start(); rt.click(rt.instancesOf('PrintButton')[0].id); rt.tick(); assert.deepEqual(rt.errors, []); return [rt.lastPrint.html, rt.tableOf('jobs')[0].cost]; };
  const [html, cost] = print(app('money: "cost"')); assert.match(html, /\$1,450\.00/); assert.doesNotMatch(html, /\$2\.00/); assert.equal(cost, 1450);
  assert.doesNotMatch(print(app('sorts: yes'))[0], /\$/);
  assert.match(print(app('money: "cost"', 'Print JobTable: money = "hours"'))[0], /\$2\.00/);
});
