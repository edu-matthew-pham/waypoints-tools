// A Table people can sort, search and change (core/table-view.js, 2.79.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { found, nextSort } from '../src/core/table-view.js';
import { lookOver } from '../src/core/look-over.js';
import { renameField } from '../src/core/rename.js';
import { parseTests, runTest } from '../src/edu/behaviour-tests.js';
import { stepFor } from '../src/edu/test-recorder.js';
import { tryApp } from '../src/core/try-app.js';

const STOCK = `# App Stock
- table suppliers: name

  | name |
  |---|
  | Beanery |
  | Dairy Co |

- table stock: item, count (number), due, supplier (links to suppliers), low (computed), photo (picture)
  - computed low = if(count < 5, "low", "ok")

  | item | count | due | supplier |
  |---|---|---|---|
  | Oat milk | 12 | 2027-02-03 | Dairy Co |
  | beans | 3 | 2027-01-20 | Beanery |
  | Cups | | | |

- variable said = ""

# Screen Home

- StockTable: table; x: 24; y: 24; width: 600; height: 300; shows: stock; columns: "item, count, due, supplier"; sorts: yes; search: yes; edits: "item, count, due, supplier"

## StockTable edited
- said = "{StockTable.clickedItem.item} {StockTable.clickedItem.count} {StockTable.clickedIndex}"

# Screen Other

- BackText: text "Other"; x: 24; y: 24
`;
const read = (text = STOCK) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
function run(text) {
  const rt = new Runtime(read(text)); rt.start(); rt.tick();
  const table = () => rt.instancesOf('StockTable')[0];
  return { rt, table, use: (v) => { rt.userChange(table().id, v); rt.tick(); }, items: () => rt.viewItems(table()).map((r) => r.item), rows: () => rt.tableOf('stock') };
}

test('event text has the settings, and writes them back', () => {
  const p = read(), i = p.screens[0].objects[0].instances[0];
  assert.deepEqual([i.sorts, i.search, i.edits], [true, true, 'item, count, due, supplier']);
  const text = eventText(p);
  assert.match(text, /sorts: yes; search: yes; edits: "item, count, due, supplier"/);
  assert.match(text, /## StockTable edited/);
  assert.doesNotMatch(eventText(read(STOCK.replace('; sorts: yes; search: yes; edits: "item, count, due, supplier"', ''))), /sorts|search:|edits/);
});

test('a heading sorts up, down, then back, and the table keeps its own order', () => {
  const a = run();
  a.use({ sort: 'item' }); assert.deepEqual(a.items(), ['beans', 'Cups', 'Oat milk']);
  a.use({ sort: 'item' }); assert.deepEqual(a.items(), ['Oat milk', 'Cups', 'beans']);
  a.use({ sort: 'item' }); assert.deepEqual(a.items(), ['Oat milk', 'beans', 'Cups']);
  a.use({ sort: 'count' }); assert.deepEqual(a.items(), ['beans', 'Oat milk', 'Cups'], 'by size, with the blank last');
  assert.deepEqual(a.rows().map((r) => r.item), ['Oat milk', 'beans', 'Cups']);
  assert.equal(nextSort({ field: 'a', dir: 'down' }, 'b').dir, 'up');
});

test('a search looks for every word, in the columns showing, and stays after another screen', () => {
  const a = run();
  a.use({ find: 'DAIRY oat' }); assert.deepEqual(a.items(), ['Oat milk']);
  a.use({ find: 'ok' }); assert.deepEqual(a.items(), [], 'low isn’t showing');
  a.use({ find: 'be' }); assert.deepEqual(a.items(), ['beans']);
  a.rt.goTo(a.rt.project.screens[1].id); a.rt.tick(); a.rt.goBack(); a.rt.tick();
  assert.deepEqual(a.items(), ['beans']);
  a.use({ find: '  ' }); assert.equal(a.items().length, 3);
  assert.deepEqual(found([{ a: 1 }], '', ['a']), [{ a: 1 }]);
});

test('the chosen row is still the chosen one after a sort, and isn’t when it’s searched away', () => {
  const a = run();
  a.rt.itemClick(a.table().id, 1); a.rt.tick();
  a.use({ sort: 'item' }); assert.equal(a.table().selected, 0);
  a.use({ find: 'oat' }); assert.equal(a.table().selected, null);
});

test('changing a cell changes the right row, works out the computed column, and runs edited', () => {
  const a = run();
  a.use({ sort: 'item' });
  a.use({ edit: { row: 2, field: 'count', text: '4' } });
  assert.equal(a.rows()[0].count, 4); assert.equal(a.rows()[0].low, 'low');
  assert.equal(a.rt.globals.get('said'), 'Oat milk 4 2');
  a.use({ edit: { row: 0, field: 'count', text: '' } }); assert.equal(a.rows()[1].count, null);
  const gone = a.rows()[2]; a.rt.tableChange('stock', (t) => t.pop());
  a.use({ edit: { row: gone, field: 'item', text: 'x' } });
  assert.match(a.rt.lastToast, /isn’t there any more/);
  a.rt.globals.set('said', ''); a.use({ edit: { row: 0, field: 'item', text: a.items()[0] } });
  assert.equal(a.rt.globals.get('said'), '', 'nothing changed, so nothing runs');
});

test('only the columns named can be changed, each with its own kind of box', () => {
  const a = run(), boxes = a.rt.editBoxesOf(a.table());
  assert.deepEqual(boxes, { item: { box: 'words' }, count: { box: 'number' }, due: { box: 'date' }, supplier: { box: 'pick', options: ['Beanery', 'Dairy Co'] } });
  const b = run(STOCK.replace('edits: "item, count, due, supplier"', 'edits: "count"'));
  b.use({ edit: { row: 0, field: 'item', text: 'No' } }); assert.equal(b.rows()[0].item, 'Oat milk');
  const plain = run(STOCK.replace('; sorts: yes; search: yes; edits: "item, count, due, supplier"', ''));
  plain.use({ sort: 'item' }); plain.use({ find: 'be' }); plain.use({ edit: { row: 0, field: 'count', text: '1' } });
  assert.deepEqual([plain.items(), plain.rows()[0].count], [['Oat milk', 'beans', 'Cups'], 12]);
});

test('what’s wrong is said before it runs', () => {
  const said = (edits, columns = 'item, count') => lookOver(read(STOCK.replace(/columns: "[^"]*"/, `columns: "${columns}"`).replace(/edits: "[^"]*"/, `edits: "${edits}"`))).map((x) => x.message).join('\n');
  assert.match(said('cuont'), /no column called "cuont"/);
  assert.match(said('low', 'item, low'), /low is computed/);
  assert.match(said('photo', 'item, photo'), /can’t be typed in/);
  assert.match(said('due'), /doesn’t show it/);
  assert.equal(said('count'), '');
});

test('renaming a column renames it in edits', () => {
  const p = read(); renameField(p, 'stock', 'count', 'amount');
  assert.equal(p.screens[0].objects[0].instances[0].edits, 'item, amount, due, supplier');
});

test('tests can search and change a cell, recording writes the same steps, and Try the app uses them', () => {
  const p = read(), { tests, errors } = parseTests('Test: count\n- Type "beans" in StockTable\n- Type "9" in StockTable row 0 count\nExpect:\n- stock[1].count == 9');
  assert.deepEqual(errors, []);
  const r = runTest(p, tests[0]); assert.equal(r.pass, true, JSON.stringify(r));
  const bad = parseTests('Test: no\n- Type "9" in StockTable row 0 low\nExpect:\n- 1 == 1').tests[0];
  assert.match(JSON.stringify(runTest(p, bad)), /People can't change low/);
  const a = run(), inst = a.table();
  assert.equal(stepFor(a.rt, 'change', inst, { edit: { row: a.rows()[1], field: 'count', text: '9' } }), 'Type "9" in StockTable row 1 count');
  assert.equal(stepFor(a.rt, 'change', inst, { find: 'oat' }), 'Type "oat" in StockTable');
  const broken = read(STOCK.replace('- said = "{StockTable.clickedItem.item} {StockTable.clickedItem.count} {StockTable.clickedIndex}"', '- said = stock[99].item'));
  assert.ok(tryApp(broken).problems.length, 'an event that breaks after a change is found');
});
