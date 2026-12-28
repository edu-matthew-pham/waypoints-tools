import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { lookOver } from '../src/core/look-over.js';
import { tryApp } from '../src/core/try-app.js';

const APP = `# App Jobs

- event text: 3
- table tasks: title, done, place (number)

  | title | done | place |
  |---|---|---|
  | A |  | 1 |
  | B | yes | 2 |
  | C |  | 3 |
  | D |  | 4 |
- list names = ["x", "y", "x", "z"]

# Screen Home

- Find: button "Not done"; x: 24; y: 16
- TaskCards: cards; x: 24; y: 80; width: 340; height: 300; shows: tasks; layout: "stack"
  - behaviour Reorders
- Name: text "{row.title}"; in: TaskCards
- NameList: list; x: 400; y: 80; shows: names
  - behaviour Reorders

## Find clicked
- Filter TaskCards by "title" != "B"

## TaskCards reordered
### For each row in tasks
- tasks[index].place = index + 1
`;
const open = (text = APP) => { const r = readEventText(text); assert.deepEqual([r.errors, r.notes], [[], []]); const rt = new Runtime(r.project, {}); rt.start(); return rt; };
const titles = (rt) => rt.globals.get('tasks').map((t) => t.title).join(''), id = (rt, n) => rt.instancesOf(n)[0].id;

test('a row goes where it was put, its card goes with it, and the event runs after', () => {
  const rt = open(), a = rt.instancesOf('Name')[0];
  rt.reorder(id(rt, 'TaskCards'), 0, 2);
  assert.equal(titles(rt), 'BCAD');
  assert.deepEqual(rt.globals.get('tasks').map((t) => t.place), [1, 2, 3, 4]);
  assert.equal(rt.instancesOf('Name')[2], a);
  rt.reorder(id(rt, 'TaskCards'), 3, 0);
  assert.equal(titles(rt), 'DBCA');
  assert.deepEqual(rt.errors, []);
});
test('with some filtered out, it goes beside the one it was put next to', () => {
  const rt = open();
  rt.click(id(rt, 'Find')); // A C D showing
  rt.reorder(id(rt, 'TaskCards'), 0, 1);
  assert.equal(titles(rt), 'BCAD');
  rt.reorder(id(rt, 'TaskCards'), 2, 0); // D before C
  assert.equal(titles(rt), 'BDCA');
});
test('a list with the same thing twice moves the right one, and places that aren’t there do nothing', () => {
  const rt = open(), list = id(rt, 'NameList');
  rt.reorder(list, 2, 3); assert.deepEqual(rt.globals.get('names'), ['x', 'y', 'z', 'x']);
  rt.reorder(list, 0, 9); rt.reorder(list, -1, 0); assert.deepEqual(rt.globals.get('names'), ['x', 'y', 'z', 'x']);
  rt.switchBehaviour(rt.instancesOf('NameList')[0], 'reorders', false);
  assert.equal(rt.canReorder(rt.instancesOf('NameList')[0]), false);
  rt.reorder(list, 0, 1); assert.deepEqual(rt.globals.get('names'), ['x', 'y', 'z', 'x']);
});
test('the text comes back the same, and an app with nothing to put in order says so', () => {
  const p = readEventText(APP).project;
  assert.equal(eventText(readEventText(eventText(p)).project), eventText(p));
  assert.deepEqual(tryApp(p).problems, []);
  p.screens[0].objects.find((o) => o.name === 'NameList').instances[0].source = '';
  assert.match(lookOver(p)[0].message, /doesn't show a list or table yet/);
});
