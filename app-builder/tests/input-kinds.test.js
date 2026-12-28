// Text input: labels, what people type, limits and .value (2.38.0, Forms step 1)
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkProject, exprScopeFor } from '../src/core/project.js';
import { heldText, limitOf, changeKind, changeLabel } from '../src/core/input-kinds.js';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { sheetText } from '../src/core/sheet-text.js';
import { tryApp } from '../src/core/try-app.js';
import { resolve } from '../src/edu/features.js';

const APP = `# App Club

- table people: name, year (number), start

# Screen Home

- NameInput: text input; label: "Your name"
- YearInput: text input; label: "Year level"; takes: "number"; from: 7; to: 12
- StartInput: text input; label: "Start date"; takes: "date"; from: "2027-01-01"
- TimeInput: text input; takes: "time"
- WhyInput: text input; label: "Why?"; takes: "long"
- Note: text ""
- Join: button "Join"
- Clear: button "Clear"

## Join clicked
### YearInput.value < 7 or YearInput.value > 12
- Note.text = "Use a year from 7 to 12"
### Else
- Add row to people: name = NameInput.text, year = YearInput.value, start = StartInput.text
- Note.text = "In {12 - YearInput.value} years you finish"

## Clear clicked
- YearInput.text = ""
`;
const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r; };
const line = (rest) => readEventText(`# App A\n\n# Screen Home\n\n- Box: text input; ${rest}\n`);

test('an app made from text has every kind, and reads back the same', () => {
  const p = checkProject(read(APP).project), text = eventText(p);
  assert.match(text, /YearInput: text input; x: \d+; y: \d+; width: 220; height: 66; label: "Year level"; takes: "number"; from: 7; to: 12\n/);
  assert.match(text, /WhyInput: .*height: 144; label: "Why\?"; takes: "long"\n/);
  assert.equal(eventText(checkProject(read(text).project)), text);
  assert.match(sheetText(p), /object YearInput \(text input\).* label .*Year level.* takes .*number.* from 7 to 12/);
});

test('a number box gives a number, and an empty one is a blank, as in a table', () => {
  const rt = new Runtime(checkProject(read(APP).project), {});
  rt.start();
  const one = (n) => rt.instancesOf(n)[0], type = (n, v) => rt.typeInto(one(n).id, v), press = (n) => rt.click(one(n).id);
  press('Join');
  assert.equal(one('Note').props.text, 'Use a year from 7 to 12', 'empty: a blank is 0 beside a number, with no error');
  type('YearInput', 'nine'); assert.equal(one('YearInput').props.text, '', 'the browser’s number box holds no words');
  type('NameInput', 'Sam'); type('YearInput', '9'); type('StartInput', '2027-02-13'); press('Join');
  assert.equal(one('Note').props.text, 'In 3 years you finish');
  assert.deepEqual(rt.globals.get('people'), [{ name: 'Sam', year: 9, start: '2027-02-13' }]);
  press('Clear'); assert.equal(one('YearInput').props.text, '');
  assert.deepEqual(rt.errors, []);
});

test('only a number box offers .value; setting one by its value means its text', () => {
  const p = checkProject(read(APP).project), scope = exprScopeFor(p, p.screens[0]);
  assert.ok(scope.objects.get('YearInput').has('value'));
  assert.ok(!scope.objects.get('NameInput').has('value'));
  assert.match(eventText(read(APP + '- YearInput.value = 8\n').project), /YearInput\.text = 8/);
});

test('what fits each kind', () => {
  for (const [takes, text, held] of [['number', ' 7.5 ', '7.5'], ['number', '-2', '-2'], ['number', '7 apples', ''], ['date', '2028-02-29', '2028-02-29'], ['date', '2027-02-29', ''], ['date', '13/2/2027', ''], ['time', '9:30', '09:30'], ['time', '25:00', ''], ['long', 'a\nb', 'a\nb'], [undefined, ' x ', ' x ']]) assert.equal(heldText(takes, text), held, `${takes} ${text}`);
  assert.equal(limitOf('number', '7'), 7);
  assert.equal(limitOf('', '7'), undefined);
});

test('slips in the text say what to write', () => {
  assert.match(line('takes: "email"').errors[0].message, /can't take "email".*takes: "number"/);
  assert.match(line('from: 7').errors[0].message, /only works in a box that takes a number, a date or a time/);
  assert.match(line('takes: "date"; to: 7').errors[0].message, /to is a date, such as/);
  assert.match(line('label: "Name"; height: 42').notes[0].message, /height 66/);
  assert.deepEqual(line('to: 12; from: 7; takes: "number"').errors, [], 'in any order');
});

test('changing the kind or the label keeps the box, and makes room', () => {
  const box = { text: 'hello', h: 42 };
  changeLabel(box, 'Name'); assert.deepEqual(box, { text: 'hello', h: 66, label: 'Name' });
  changeKind(box, 'long'); assert.equal(box.h, 144);
  changeKind(box, 'number'); assert.deepEqual(box, { text: '', h: 66, label: 'Name', takes: 'number' });
  box.from = 7; changeKind(box, ''); assert.deepEqual(box, { text: '', h: 66, label: 'Name' }, 'limits go with the kind');
  changeLabel(box, ''); assert.deepEqual(box, { text: '', h: 42 });
});

test('an older app is untouched, and a bad setting in a file is dropped', () => {
  const p = read('# App Old\n\n# Screen Home\n\n- Box: text input "Hi"\n').project, before = JSON.stringify(p.screens[0].objects);
  assert.equal(JSON.stringify(checkProject(p).screens[0].objects), before);
  Object.assign(p.screens[0].objects[0].instances[0], { takes: 'toString', from: 1, label: ' ' });
  assert.equal(JSON.stringify(checkProject(p).screens[0].objects), before);
});

test('from Level 3, or sooner if a lesson says so', () => {
  assert.deepEqual([1, 2, 3, 4].map((level) => resolve({ level }).inputKinds), [false, false, true, true]);
  assert.equal(resolve({ level: 2, ui: { inputKinds: true } }).inputKinds, true);
});

test('the checker tries a number box with a number it can hold', () => {
  const r = tryApp(checkProject(read(APP).project));
  assert.deepEqual(r.problems, []);
});
