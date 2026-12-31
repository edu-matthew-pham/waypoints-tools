// How a table's rows are shown: the looks, the grid of columns, and a screen made for a form's rows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { lookOver } from '../src/core/look-over.js';
import { renameField } from '../src/core/rename.js';
import { Runtime } from '../src/core/runtime.js';
import { addRowsScreen, firstRows, gridOf, lookOf, lookStops, unshownTable, useGrid, useLook } from '../src/core/show-rows.js';
import { headingsOf, headingText, shownAs, summaryValue } from '../src/core/table-view.js';

const app = (text) => { const { project, errors } = readEventText(text); assert.deepEqual(errors, []); return checkProject(project); };
const TABLE = `- table hires: tool, who, days (number), dueBack, cost (number, computed)\n\n  | tool | who | days | dueBack |\n  |---|---|---|---|\n  | Saw | Ana | 2 | 2027-01-04 |\n  | Drill | Tom | 5 | 2027-01-09 |\n`;
const APP = (list, more = '') => app(`# App Hire\n- size: phone\n${TABLE.replace(', cost (number, computed)', '')}\n# Screen Hires\n\n- ${list}; x: 24; y: 24; width: 342; height: 300; shows: hires\n${more}`);
const at = (p, n = 0) => { const s = p.screens[0], obj = s.objects[n]; return [p, s, obj, obj.instances[0]]; };
const words = (p, s, inst) => s.objects.filter((o) => o.instances[0].parent === inst.id).map((o) => o.instances[0].text);

test('a look is ordinary cards: text for each column, read back as it was made', () => {
  const p = APP('HireCards: cards'), [, s, o, i] = at(p);
  assert.equal(lookOf(s, o, i), 'grid');
  assert.deepEqual(gridOf(p, s, o, i).filter((r) => r.on).map((r) => r.name), ['tool', 'who'], 'the plain card shows two');
  useGrid(p, s, o, i, firstRows(p, p.variables[0]), 'stack');
  assert.deepEqual(words(p, s, i), ['{row.tool}', '{row.who}', 'Days: {row.days}', 'Due back: {asDate(row.dueBack)}']);
  assert.equal(lookOf(s, o, i), 'stack');
  const again = app(eventText(p)); assert.equal(eventText(again), eventText(p)); assert.deepEqual(lookOver(again).filter((x) => /Card/.test(x.message)), []);
  assert.deepEqual(gridOf(...at(again)).map((r) => [r.name, r.label, r.on]), [['tool', '', true], ['who', '', true], ['days', 'Days:', true], ['dueBack', 'Due back:', true]]);
});

test('changing a line keeps the parts that stay, with what was done to them', () => {
  const p = APP('HireCards: cards'), [, s, o, i] = at(p);
  useGrid(p, s, o, i, firstRows(p, p.variables[0]), 'stack');
  const who = s.objects.find((x) => x.instances[0].text === '{row.who}'); who.instances[0].color = '#ff0000'; who.instances[0].h = 40;
  const rows = gridOf(p, s, o, i); rows[2].on = false; rows[1].label = 'Hired by'; rows.unshift(rows.splice(1, 1)[0]);
  useGrid(p, s, o, i, rows);
  assert.deepEqual(words(p, s, i).sort(), ['Due back: {asDate(row.dueBack)}', 'Hired by {row.who}', '{row.tool}']);
  assert.equal(who.instances[0].color, '#ff0000'); assert.equal(who.instances[0].y, 12);
  assert.deepEqual(gridOf(p, s, o, i).map((r) => r.name), ['who', 'tool', 'dueBack', 'days']);
});

test('the short list, the table and back', () => {
  const p = APP('HireCards: cards'), [, s, o, i] = at(p);
  o.behaviours = [{ id: 'opensForm', screen: '' }];
  useLook(p, s, o, i, 'stack'); useLook(p, s, o, i, 'short');
  assert.equal(lookOf(s, o, i), 'short'); assert.deepEqual(words(p, s, i), ['{row.tool} · {row.who}']);
  useLook(p, s, o, i, 'table');
  assert.equal(o.kind, 'table'); assert.equal(o.name, 'HireTable'); assert.equal(o.behaviours.length, 1); assert.equal(s.objects.length, 1);
  assert.equal(i.columns, 'tool, who'); assert.match(i.headings, /tool: Tool, who: Who, days: Days, dueBack: Due back/); assert.equal(i.dates, 'words');
  const again = app(eventText(p)); assert.equal(eventText(again), eventText(p));
  useLook(p, s, o, i, 'grid'); assert.equal(o.kind, 'repeater'); assert.equal(o.name, 'HireCards'); assert.equal(i.headings, undefined);
});

test('a design of your own is seen as one, and nothing events use is taken away', () => {
  const p = APP('HireCards: cards', '- DoneButton: button "Done"; in: HireCards; x: 12; y: 12; width: 90; height: 40\n\n## DoneButton clicked\n- Toast "Done"\n');
  const [, s, o, i] = at(p);
  assert.equal(lookOf(s, o, i), 'own'); assert.match(lookStops(p, s, o, i, 'table'), /DoneButton/); assert.equal(useLook(p, s, o, i, 'stack'), null); assert.equal(s.objects.length, 2);
  const q = APP('HireTable: table', '\n## HireTable.item clicked\n- Toast "Hi"\n');
  assert.match(lookStops(...at(q), 'stack'), /HireTable/); assert.equal(lookStops(...at(q), 'table'), '');
});

test('headings and dates of a Table: written, read, renamed, and wrong ones said', () => {
  const p = APP('HireTable: table; headings: "who: Hired by, dueBack: Due back"; dates: "words"'), [, , , i] = at(p);
  assert.deepEqual(headingsOf(i), { who: 'Hired by', dueBack: 'Due back' }); assert.equal(shownAs(i, '2027-01-04'), '4 January 2027'); assert.equal(shownAs(i, 'soon'), 'soon'); assert.equal(shownAs({}, '2027-01-04'), '2027-01-04');
  assert.equal(headingText([['a', 'One, two'], ['b', 'b'], ['c', '']]), 'a: One two');
  renameField(p, 'hires', 'who', 'person'); assert.equal(at(p)[3].headings, 'person: Hired by, dueBack: Due back');
  const bad = APP('HireTable: table; headings: "wo: Hired by"'); assert.ok(lookOver(bad).some((x) => /no column called "wo"/.test(x.message)));
  assert.match(readEventText('# App A\n\n# Screen B\n\n- T: table; headings: "Hired by"\n').errors[0].message ?? JSON.stringify(readEventText('# App A\n\n# Screen B\n\n- T: table; headings: "Hired by"\n').errors[0]), /Write headings/);
  // people see 4 January, so a search finds it
  const rt = new Runtime(APP('HireTable: table; search: yes; dates: "words"'), { hooks: {} }); rt.start(); rt.tick();
  const t = rt.instancesOf('HireTable')[0]; rt.views.set(t.id, { find: '4 january' }); assert.equal(rt.viewItems(t).length, 1); rt.views.set(t.id, { find: '2027-01-04' }); assert.equal(rt.viewItems(t).length, 1);
});

const FORM = `# App Hire\n- size: phone\n- table hires: tool, days (number), dueBack\n\n# Screen Hire\n\n- ToolInput: text input; label: "Tool"; savesTo: "hires.tool"; x: 24; y: 24; width: 342; height: 66\n- DaysInput: text input; label: "Days"; takes: "number"; savesTo: "hires.days"; x: 24; y: 104; width: 342; height: 66\n- DueInput: text input; label: "Due"; takes: "date"; savesTo: "hires.dueBack"; x: 24; y: 184; width: 342; height: 66\n- SaveButton: button "Save"; x: 24; y: 264; width: 342; height: 46\n  - behaviour SavesForm; table: hires; then: new\n`;
for (const look of ['stack', 'table']) test(`a screen for a form’s rows (${look}): add, change, go back and remove`, () => {
  const p = app(FORM), form = p.screens[0];
  assert.equal(unshownTable(p, form), 'hires');
  addRowsScreen(p, form, 'hires', look);
  assert.equal(unshownTable(p, form), ''); assert.deepEqual(p.screens.map((s) => s.name), ['Hires', 'Hire']);
  const text = eventText(p), again = app(text); assert.equal(eventText(again), text);
  assert.deepEqual(lookOver(again).map((x) => x.message), []);
  const rt = new Runtime(again, { hooks: {} }); rt.start(); rt.tick();
  const one = (n) => rt.instancesOf(n)[0], click = (n) => { rt.click(one(n).id); rt.tick(); }, list = look === 'table' ? 'HiresTable' : 'HiresCards';
  click('NewHireButton'); assert.equal(rt.screen.name, 'Hire');
  rt.typeInto(one('ToolInput').id, 'Saw'); rt.typeInto(one('DueInput').id, '2027-01-04'); click('SaveButton');
  assert.equal(rt.screen.name, 'Hires'); assert.equal(rt.tableOf('hires').length, 1);
  rt.itemClick(one(list).id, 0); rt.tick(); assert.equal(one('ToolInput').props.text, 'Saw');
  rt.typeInto(one('ToolInput').id, 'Nope'); click('BackButton'); assert.equal(rt.tableOf('hires')[0].tool, 'Saw'); assert.equal(rt.screen.name, 'Hires');
  rt.itemClick(one(list).id, 0); rt.tick(); click('RemoveButton'); assert.equal(rt.tableOf('hires').length, 0); assert.equal(rt.screen.name, 'Hires');
  assert.deepEqual(rt.errors, []);
});

test('a summary row: for the rows showing, with blanks left out, and wrong ones said', () => {
  const rows = [{ days: 2, tool: 'Saw' }, { days: 5, tool: '' }, { days: null, tool: 'Drill' }];
  assert.deepEqual(['Total', 'Average', 'Count', 'Biggest', 'Smallest'].map((k) => summaryValue(k, rows, 'days')), ['7', '3.5', '2', '5', '2']); assert.equal(summaryValue('Total', [rows[2]], 'days'), '–'); assert.equal(summaryValue('Count', rows, 'tool'), '2');
  const p = APP('HireTable: table; summary: "days: total, tool: Count"'), [, s, o, i] = at(p);
  assert.equal(i.summary, 'days: Total, tool: Count'); assert.equal(eventText(app(eventText(p))), eventText(p)); assert.deepEqual(lookOver(p).filter((x) => /summary/.test(x.message)), []);
  const grid = gridOf(p, s, o, i); assert.equal(grid.find((r) => r.name === 'days').sum, 'Total');
  grid.find((r) => r.name === 'tool').on = false; useGrid(p, s, o, i, grid); assert.equal(i.summary, 'days: Total');
  renameField(p, 'hires', 'days', 'length'); assert.equal(i.summary, 'length: Total');
  assert.match(lookOver(APP('HireTable: table; summary: "who: Total"')).map((x) => x.message).join(), /who isn’t a number column/);
  assert.match(JSON.stringify(readEventText('# App A\n\n# Screen B\n\n- T: table; summary: "days: Sum"\n').errors), /Total, Average, Count/);
});
