// A form made from a table (core/table-form.js), used the way a person would.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject, newScreen } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { lookOver } from '../src/core/look-over.js';
import { boxFor, canHaveForm, formlessTable, makeForm, nextAsk, plainBox } from '../src/core/table-form.js';

const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const ROWS = [['Floor sander', 'Priya', 2, 'Out'], ['Ladder', 'Tom', 5, 'Back'], ['Hedge trimmer', 'Mei', 1, 'Out'], ['Ladder', 'Sam', 3, 'Out']];
const HIRE = (more = '', rows = ROWS) => app(`# App Tool hire\n- size: phone\n- table tools: name\n\n  | name |\n  |---|\n  | Floor sander |\n  | Ladder |\n\n- table hires: tool, hiredBy, days (number), dueBack, status\n\n  | tool | hiredBy | days | dueBack | status |\n  |---|---|---|---|---|\n${rows.map((r) => `  | ${r[0]} | ${r[1]} | ${r[2]} |  | ${r[3]} |`).join('\n')}\n\n# Screen Hires\n\n- HiresCards: cards; x: 24; y: 24; width: 342; height: 400; shows: hires\n${more}`);

test('a form for a table: a box for each column, and only what was a guess is asked', () => {
  const p = HIRE('- NewButton: button "New hire"; x: 24; y: 440; width: 160; height: 46\n'), home = p.screens[0];
  assert.equal(formlessTable(p, home).name, 'hires');
  const { screen, asks } = makeForm(p, 'hires', home);
  assert.equal(screen.name, 'Hire'); assert.equal(formlessTable(p, home), null); assert.equal(makeForm(p, 'hires', home), null);
  assert.deepEqual(screen.objects.map((o) => o.name), ['HireHeading', 'ToolPicker', 'HiredByInput', 'DaysInput', 'DueBackInput', 'StatusPicker', 'SaveButton', 'BackButton', 'RemoveButton']);
  assert.equal(p.screens[0].objects.length, 2, 'the New hire button that was there is used');
  const one = (n) => screen.objects.find((o) => o.name === n).instances[0];
  assert.equal(one('ToolPicker').source, 'tools'); assert.equal(one('DaysInput').takes, 'number'); assert.equal(one('StatusPicker').options, 'Out, Back');
  assert.deepEqual(asks.map((a) => a.why), ['date', 'list']);
  const ask = nextAsk(screen, asks); assert.equal(ask.label, 'Due back'); plainBox(screen, ask.o, ask.i); assert.equal(one('DueBackInput').takes, undefined);
  const next = nextAsk(screen, asks); assert.equal(next.label, 'Status'); const { savesTo } = next.i; plainBox(screen, next.o, next.i);
  assert.equal(one('StatusInput').label, 'Status'); assert.equal(one('StatusInput').savesTo, savesTo); assert.equal(nextAsk(screen, asks), null);
  const text = eventText(p), again = app(text); assert.equal(eventText(again), text); assert.deepEqual(lookOver(again).map((x) => x.message), []);
});

test('the form works: add, change, go back and remove', () => {
  const p = HIRE(), home = p.screens[0]; makeForm(p, 'hires', home);
  const rt = new Runtime(app(eventText(p)), { hooks: {} }); rt.start(); rt.tick();
  const one = (n) => rt.instancesOf(n)[0], click = (n) => { rt.click(one(n).id); rt.tick(); };
  click('NewHireButton'); assert.equal(rt.screen.name, 'Hire'); rt.typeInto(one('HiredByInput').id, 'Ana'); click('SaveButton');
  assert.equal(rt.screen.name, 'Hires'); assert.equal(rt.tableOf('hires').length, 5); assert.equal(rt.tableOf('hires')[4].hiredBy, 'Ana');
  rt.itemClick(one('HiresCards').id, 0); rt.tick(); assert.equal(one('HiredByInput').props.text, 'Priya'); assert.equal(one('StatusPicker').props.value, 'Out');
  click('RemoveButton'); assert.equal(rt.tableOf('hires').length, 4); assert.equal(rt.screen.name, 'Hires'); assert.deepEqual(rt.errors, []);
});

test('what each column becomes', () => {
  const p = app('# App A\n- table t: when, at, notes, status, size (number)\n\n  | when | at | notes | status | size |\n  |---|---|---|---|---|\n  | 2027-01-04 | 09:30 | A long story that goes on and on and on and on and on and on and on | a | 1 |\n\n# Screen Home\n'), t = p.variables[0];
  const box = (n) => boxFor(p, t, t.table.fields.find((f) => f.name === n));
  assert.deepEqual(['when', 'at', 'notes', 'size', 'status'].map((n) => box(n).set.takes || ''), ['date', 'time', 'long', 'number', '']); assert.equal(box('when').ask, undefined);
  t.value = []; assert.equal(box('when').ask, undefined); assert.equal(box('notes').set.takes, 'long');
});

test('an empty screen takes the form, and nothing is offered where it isn’t wanted', () => {
  const p = app('# App A\n- table songs: title, artist\n\n# Screen Home\n');
  assert.equal(formlessTable(p, p.screens[0]).name, 'songs');
  const { screen } = makeForm(p, 'songs', p.screens[0]); assert.equal(p.screens.length, 1); assert.equal(screen.name, 'Home'); assert.deepEqual(lookOver(app(eventText(p))).map((x) => x.message), []);
  const q = app('# App A\n- table songs: title\n\n# Screen Home\n\n- List: cards; shows: songs\n- AddButton: button "Add"\n\n## AddButton clicked\n- Add row to songs: title = "Hi"\n');
  assert.equal(formlessTable(q, q.screens[0]), null, 'events add its rows already');
  const two = app('# App A\n- table a: x\n- table b: y\n\n# Screen Home\n'); assert.equal(formlessTable(two, two.screens[0]), null); two.screens.push(newScreen('Next'));
  assert.ok(canHaveForm(two, two.variables[0])); assert.equal(makeForm(two, 'nope'), null);
});

test('many columns: the page gets taller, and a name that’s taken gets a number', () => {
  const p = app(`# App A\n- size: phone\n- table hires: ${'abcdefghijkl'.split('').join(', ')}\n\n# Screen Hire\n\n- C: cards; shows: hires\n  - behaviour Reorders\n`), { screen } = makeForm(p, 'hires', p.screens[0]);
  assert.equal(screen.name, 'Hire 2'); const low = Math.max(...screen.objects.map((o) => o.instances[0].y + o.instances[0].h)); assert.ok(screen.height >= low);
  assert.equal(new Set(screen.objects.map((o) => o.name)).size, screen.objects.length); assert.equal(eventText(app(eventText(p))), eventText(p));
});

test('a Dropdown’s label: written, read, and given room', () => {
  const p = app('# App A\n\n# Screen B\n\n- D: dropdown; label: "Your suburb"; options: "One, Two"\n'), i = p.screens[0].objects[0].instances[0];
  assert.equal(i.label, 'Your suburb'); assert.equal(i.h, 66); assert.deepEqual(readEventText(eventText(p)).notes, []); assert.equal(eventText(app(eventText(p))), eventText(p));
  assert.match(readEventText('# App A\n\n# Screen B\n\n- D: dropdown; label: "Your suburb"; height: 42\n').notes[0].message, /height 66/);
});
