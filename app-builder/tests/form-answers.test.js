// Import form answers (2.62.0): which of a Google Form's answers are new, and a card that grows for a long one
import test from 'node:test';
import assert from 'node:assert/strict';
import { formProblem, newAnswers, readCsv } from '../src/core/form-answers.js';
import { growCard } from '../src/ui/grow-cards.js';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { buildSyntaxReference } from '../src/core/ai-prompt.js';
import { usedExtensions } from '../src/core/extensions.js';
import { tryApp } from '../src/core/try-app.js';

const FIELDS = [{ name: 'timestamp', type: 'text' }, { name: 'yourName', type: 'text' }, { name: 'howManyPeople', type: 'number' }, { name: 'days', type: 'list' }, { name: 'notes', type: 'text' }, { name: 'done', type: 'text' }];
const HEAD = 'Timestamp,Your name,How many people?,Which days?,Days\n';
const get = (text, more = {}) => newAnswers({ text, fields: FIELDS, rows: [], ...more });

test('a CSV file with quotes, commas and new lines in it', () => {
  assert.deepEqual(readCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n\r\n'), [['a', 'b'], ['x, "y"', '1\n2']]);
});

test('questions find their columns, and nothing anyone wrote goes missing', () => {
  const got = get(HEAD + '1/1/2027 9:00:00,Sam,3,Sat,"Mon, Tue"\n1/1/2027 9:05:00,Jo,about 6,,\n', { extra: 'notes' });
  assert.deepEqual(got.add, [
    { timestamp: '1/1/2027 9:00:00', yourName: 'Sam', howManyPeople: 3, days: ['Mon', 'Tue'], notes: 'Which days? Sat' },
    { timestamp: '1/1/2027 9:05:00', yourName: 'Jo', notes: 'How many people? about 6' }]);
  assert.deepEqual(got.left, []);
  assert.deepEqual(get(HEAD + '1/1/2027 9:00:00,Sam,lots,Sat,\n').left, ['How many people?', 'Which days?'], 'without extra, it says what had nowhere to go');
  // a question someone deleted from the form keeps its old column
  assert.equal(get('Timestamp,Your name,Your name\n1/1/2027 9:00:00,,Sam\n1/1/2027 9:01:00,Jo,\n').add.map((r) => r.yourName).join(), 'Sam,Jo');
});

test('each answer comes in once', () => {
  const text = HEAD + '1/1/2027 9:00:00,Sam,,,\n1/1/2027 9:00:00,Jo,,,\n,typed in by hand,,,\n', first = get(text);
  assert.equal(first.add.length, 2, 'two in the same second'); assert.deepEqual(first.seen, { '1/1/2027 9:00:00': 2 });
  assert.equal(get(text, { rows: first.add }).add.length, 0);
  assert.equal(get(text, { rows: first.add.slice(0, 1) }).add.length, 1);
  assert.deepEqual(get(text, { rows: first.add.slice(1) }).add.map((r) => r.yourName), ['Sam'], 'and it’s the right one of the two');
  assert.equal(get(text, { seen: first.seen }).add.length, 0, 'the owner deleted them, so they stay gone');
  assert.deepEqual(get(text + '1/1/2027 9:02:00,Ali,,,\n', { rows: first.add.slice(0, 1), seen: first.seen }).add.map((r) => r.yourName), ['Ali']);
});

test('sheets that aren’t a form’s, and forms in another language', () => {
  assert.match(get('').problem, /empty/);
  assert.match(get('Item,Price\nCup,3\n').problem, /no Timestamp/);
  assert.match(get('Timestamp,Colour\n1/1/2027 9:00:00,Red\n').problem, /asks “Colour”, and the app has yourName/);
  assert.equal(get('Timestamp,Colour\n1/1/2027 9:00:00,Red\n', { extra: 'notes' }).add[0].notes, 'Colour Red');
  assert.equal(get('Zeitstempel,Your name\n01.01.2027 09:00:00,Sam\n').add[0].timestamp, '01.01.2027 09:00:00');
  assert.deepEqual(get(HEAD).add, []);
  assert.match(formProblem('messages', FIELDS.slice(1)), /needs a text column called timestamp/);
  assert.match(formProblem('messages', FIELDS, 'more'), /no column called "more"/); assert.match(formProblem('messages', FIELDS, 'days'), /needs a text column/);
  assert.equal(formProblem('messages', FIELDS, 'notes'), '');
});

const APP = (columns = 'timestamp, yourName, notes') => `# App Messages

- event text: 3
- extension formanswers
- table messages: ${columns} (remembered)

# Screen Home

- GetButton: button "Get new messages"; x: 24; y: 24; width: 200; height: 48
- Note: text "None yet"; x: 24; y: 90; width: 300; height: 40

## GetButton clicked
- Import form answers to messages: extra = "notes"

## messages imported
- Note.text = "{count(messages)} messages"
`;
test('an app with a button for it: text, running it, and what the AI is told', () => {
  const { project, errors } = readEventText(APP());
  assert.deepEqual(errors, []);
  assert.match(eventText(project), /- Import form answers to messages: extra = "notes"/);
  assert.ok(usedExtensions(project).includes('formanswers'));
  assert.deepEqual(tryApp(project).problems, []);
  assert.match(tryApp(readEventText(APP('yourName, notes')).project).problems[0].message, /timestamp/, 'the AI window says so before the app is used');
  const kept = {}, asked = [];
  const rt = new Runtime(project, { store: { load: (n) => kept[n], save: (n, v) => { kept[n] = v; } }, hooks: { formAnswers: (a) => asked.push(a) } });
  rt.start(); rt.click(rt.instancesOf('GetButton')[0].id);
  assert.deepEqual(asked, [{ table: 'messages', extra: 'notes' }]);
  const text = 'Timestamp,Your name,Anything else?\n1/1/2027 9:00:00,Sam,Hello\n', got = rt.putAnswers('messages', { text, extra: 'notes', seen: {} });
  assert.equal(got.add.length, 1); assert.equal(rt.instancesOf('Note')[0].props.text, '1 messages'); assert.equal(kept.messages[0].notes, 'Anything else? Hello');
  assert.equal(rt.putAnswers('messages', { text, extra: 'notes', seen: got.seen }).add.length, 0);
  assert.match(buildSyntaxReference({ extensions: ['formanswers'] }), /Import form answers to messages: extra/);
  assert.doesNotMatch(buildSyntaxReference({ extensions: [] }), /Import form answers/);
});

test('a card grows for long words, and only then', () => {
  const box = { x: 0, y: 0, w: 300, h: 120, needs: 0 }, words = { x: 10, y: 30, w: 200, h: 30, needs: 30 }, side = { x: 220, y: 30, w: 60, h: 30, needs: 0 }, under = { x: 10, y: 70, w: 100, h: 40, needs: 0 };
  const same = growCard([box, words, side, under]);
  assert.equal(same.more, 0); assert.deepEqual(same.parts, [box, words, side, under].map(({ y, h }) => ({ y, h })));
  const long = growCard([box, { ...words, needs: 90 }, side, { ...under, needs: 60 }]);
  assert.deepEqual(long.parts, [{ y: 0, h: 200 }, { y: 30, h: 90 }, { y: 30, h: 30 }, { y: 130, h: 60 }]); assert.equal(long.more, 80);
});
