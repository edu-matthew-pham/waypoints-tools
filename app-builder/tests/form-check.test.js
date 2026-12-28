// Forms, step 2: MustBeFilledIn and ChecksForm (core/form-check.js, core/behaviours.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { problemWith } from '../src/core/form-check.js';
import { newBehaviour } from '../src/core/behaviours.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { checkProject } from '../src/core/project.js';
import { renameObject } from '../src/core/rename.js';
import { Runtime } from '../src/core/runtime.js';
import { tryApp } from '../src/core/try-app.js';
import { screenItems } from '../src/ui/screen-items.js';
import { parseTests, runTest } from '../src/edu/behaviour-tests.js';

const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const run = (p) => { const rt = new Runtime(structuredClone(p)); rt.start(); rt.tick(); return rt; };
const one = (rt, name, n = 0) => rt.instancesOf(name)[n];
const problems = (rt) => rt.allInstances.filter((i) => i.problem).map((i) => [i.object, i.problem]);

const SIGN_UP = `# App Sign up
- table signups: name, year (number)

# Screen Home
- NameInput: text input; label: "Your name"; x: 24; y: 20
  - behaviour MustBeFilledIn
- YearInput: text input; label: "Year level"; takes: "number"; from: 7; to: 12; x: 24; y: 100
  - behaviour MustBeFilledIn; message: "Which year are you in?"
- NoteInput: text input; label: "Anything else"; x: 24; y: 180
- ClubPicker: dropdown; options: "Chess, Art"; x: 24; y: 260
  - behaviour MustBeFilledIn
- Agree: toggle "I agree"; look: "tick"; x: 24; y: 320
  - behaviour MustBeFilledIn
- SendButton: button "Send"; x: 24; y: 380
  - behaviour ChecksForm; within: screen

## SendButton clicked
### SendButton.ChecksForm.passed == true
- Add row to signups: name = NameInput.text, year = YearInput.value
`;

test('a box says what is wrong in words that fit it', () => {
  const must = newBehaviour('mustBeFilledIn');
  const says = (kind, props, m) => problemWith(kind, props, m);
  assert.equal(says('input', { text: '  ' }, must), 'Fill this in.');
  assert.equal(says('input', { text: '' }, { ...must, message: 'Your name, please.' }), 'Your name, please.');
  assert.equal(says('input', { text: '' }, null), '', 'one that can be left empty is fine empty');
  assert.equal(says('dropdown', { value: '' }, must), 'Choose one.');
  assert.equal(says('toggle', { on: false, look: 'tick' }, must), 'Tick this to go on.');
  assert.equal(says('toggle', { on: true }, must), '');
  const limits = (takes, text, from, to) => says('input', { takes, text, from, to }, null);
  assert.equal(limits('number', '6', 7, 12), 'Use a number from 7 to 12.');
  assert.equal(limits('number', '10', 7, 12), '', 'compared as numbers, not words');
  assert.equal(limits('number', '-1', 0), 'Use a number: 0 or more.');
  assert.equal(limits('number', '9', undefined, 8), 'Use a number: 8 or less.');
  assert.equal(limits('date', '2027-01-01', '2027-02-13', '2027-03-01'), 'Choose a date from 13 February 2027 to 1 March 2027.');
  assert.equal(limits('date', '2027-01-01', '2027-02-13'), 'Choose a date: 13 February 2027 or later.');
  assert.equal(limits('time', '12:30', undefined, '12:00'), 'Choose a time: 12:00 pm or earlier.');
  assert.equal(limits('time', '08:00', '09:05', '15:30'), 'Choose a time from 9:05 am to 3:30 pm.');
  assert.equal(limits('', 'hello', 7, 12), '', 'words have no limits');
});

test('pressing it marks every box to fix, goes to the first, and passes once they are right', () => {
  const rt = run(read(SIGN_UP)), send = one(rt, 'SendButton'), rows = () => rt.globals.get('signups');
  assert.deepEqual(problems(rt), [], 'nothing is marked before it is pressed');
  assert.equal(one(rt, 'ClubPicker').props.value, '', 'nobody has chosen yet');
  rt.typeInto(one(rt, 'YearInput').id, '99');
  rt.click(send.id); rt.tick();
  assert.deepEqual(problems(rt), [['NameInput', 'Fill this in.'], ['YearInput', 'Use a number from 7 to 12.'], ['ClubPicker', 'Choose one.'], ['Agree', 'Tick this to go on.']]);
  assert.equal(rt.formFocus, one(rt, 'NameInput').id);
  assert.deepEqual(rows(), []);
  rt.typeInto(one(rt, 'YearInput').id, '');
  assert.equal(one(rt, 'YearInput').problem, 'Which year are you in?', 'the message follows what is wrong now');
  rt.typeInto(one(rt, 'YearInput').id, '8');
  rt.typeInto(one(rt, 'NameInput').id, 'Ava');
  assert.deepEqual(problems(rt).map(([n]) => n), ['ClubPicker', 'Agree'], 'each goes as soon as it is right');
  rt.userChange(one(rt, 'ClubPicker').id, 'Art'); rt.userChange(one(rt, 'Agree').id, true);
  rt.click(send.id); rt.tick();
  assert.deepEqual([problems(rt), rt.formFocus, rows().map((r) => [r.name, r.year])], [[], null, [['Ava', 8]]]);
  rt.typeInto(one(rt, 'NameInput').id, '');
  rt.click(send.id); rt.tick();
  assert.equal(rows().length, 1, 'passed is about this press, not the last one');
  assert.deepEqual(rt.errors, []);
});

test('hidden and turned off boxes are not checked, and events can switch either behaviour off', () => {
  const rt = run(read(SIGN_UP)), send = one(rt, 'SendButton'), names = () => { rt.click(send.id); rt.tick(); return problems(rt).map(([n]) => n); };
  rt.setProp(one(rt, 'NameInput'), 'visible', false); rt.setProp(one(rt, 'YearInput'), 'disabled', true);
  assert.deepEqual(names(), ['ClubPicker', 'Agree']);
  rt.switchBehaviour(one(rt, 'Agree'), 'mustBeFilledIn', false);
  assert.deepEqual(names(), ['ClubPicker']);
  rt.switchBehaviour(send, 'checksForm', false);
  rt.click(send.id); rt.tick();
  assert.equal(rt.behaviourValue(send, 'checksForm', 'passed'), true);
});

const BOXES = `# App Boxes
# Screen Home
- Row: container; x: 0; y: 0; width: 300; height: 200
  - copy; x: 0; y: 220
- Inner: container; in: Row; width: 200; height: 80
- Who: text input; in: Inner
  - behaviour MustBeFilledIn
- Other: text input; x: 400; y: 0
  - behaviour MustBeFilledIn
- Go: button "Go"; x: 400; y: 80
  - behaviour ChecksForm; within: Row
`;
test('within a container: what is in it, however deep, and nothing else', () => {
  const p = read(BOXES), rt = run(p);
  rt.click(one(rt, 'Go').id); rt.tick();
  assert.deepEqual(problems(rt).map(([n]) => n), ['Who']);
  assert.match(eventText(p), /- behaviour ChecksForm; within: Row/);
  renameObject(p.screens[0], 'Row', 'Card', p);
  assert.match(eventText(p), /- behaviour ChecksForm; within: Card/);
});

test('a button on a tab checks only that tab, and says (optional) only there', () => {
  const p = read(`# App Tabs
# Screen Home
- Nav: tabs; tabs: "Find, Add"; value: "Add"; x: 0; y: 0; width: 300; height: 400; layout: "column"
- FindInput: text input; label: "Find"; in: Nav
- NameInput: text input; label: "Name"; in: Nav; tab: "Add"
  - behaviour MustBeFilledIn
- NoteInput: text input; label: "Note"; in: Nav; tab: "Add"
- AddButton: button "Add"; in: Nav; tab: "Add"
  - behaviour ChecksForm; within: screen
`), rt = run(p);
  assert.deepEqual(screenItems(p, p.screens[0]).filter((i) => i.optional).map((i) => i.name), ['NoteInput']);
  rt.click(one(rt, 'AddButton').id); rt.tick();
  assert.deepEqual(problems(rt).map(([n]) => n), ['NameInput']);
});

test('text: written and read back the same, and slips say what to write', () => {
  const p = read(SIGN_UP), text = eventText(p);
  assert.match(text, /\n {2}- behaviour MustBeFilledIn\n/);
  assert.match(text, /- behaviour MustBeFilledIn; message: "Which year are you in\?"/);
  assert.equal(eventText(read(text)), text);
  const tricky = read(SIGN_UP.replace('Which year are you in?', 'Say \\"8\\"; not 8th'));
  assert.equal(tricky.screens[0].objects[1].behaviours[0].message, 'Say "8"; not 8th');
  assert.equal(eventText(read(eventText(tricky))), eventText(tricky));
  const slip = (from, to) => readEventText(SIGN_UP.replace(from, to)).errors[0]?.message;
  assert.match(slip('within: screen', 'within: NameInput'), /NameInput isn't a container to check\./);
  assert.match(slip('within: screen', 'within: Formm'), /There's no container called "Formm" on this screen to check\./);
  assert.match(slip('  - behaviour ChecksForm; within: screen\n', ''), /doesn't have the behaviour ChecksForm/);
});

test('(optional) goes on the labels of the rest, on the screen only', () => {
  const p = read(SIGN_UP), items = screenItems(p, p.screens[0]), rt = run(p);
  assert.deepEqual(items.filter((i) => i.optional).map((i) => i.name), ['NoteInput']);
  assert.deepEqual([...rt.optionalBoxes()], [one(rt, 'NoteInput').id]);
  assert.equal(one(rt, 'NoteInput').props.label, 'Anything else');
  const none = read(SIGN_UP.replace(/ {2}- behaviour MustBeFilledIn.*\n/g, ''));
  assert.deepEqual(screenItems(none, none.screens[0]).filter((i) => i.optional), [], 'a form with nothing needed says nothing');
});

test('a test can check the message, and trying the app gets through the form', () => {
  const p = read(SIGN_UP);
  const { tests: [t] } = parseTests('Test: it says what to fix\n- Click SendButton\nExpect:\n- The screen shows "Choose one."\n- NameInput shows "Fill this in."\n- SendButton.ChecksForm.passed == false');
  const r = runTest(p, t);
  assert.equal(r.pass, true, JSON.stringify(r.expect));
  assert.deepEqual(tryApp(p).problems, []);
});
