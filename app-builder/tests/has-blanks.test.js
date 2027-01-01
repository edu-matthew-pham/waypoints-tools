// Has blanks: [square brackets] in a Text input are boxes to fill in (core/blanks.js, core/behaviours.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { asAnswer, blanksIn, blanksProblem, filledIn, partsOf } from '../src/core/blanks.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { checkProject } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { buildTemplate } from '../src/templates.js';

const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const run = (p) => { const rt = new Runtime(structuredClone(p)); rt.start(); rt.tick(); return rt; };
const one = (rt, name) => rt.instancesOf(name)[0];
const APP = (set = 'canChange: yes') => `# App Reply
- table replies: topic, words

  | topic | words |
  |---|---|
  | Late | Sorry, [the job] is late. |

# Screen Home
- Note: text input "Send [what] by [date]. Thanks for [what]."; label: "Note"; takes: "long"; x: 24; y: 20; height: 160
  - behaviour HasBlanks; ${set}
- Left: text "{Note.HasBlanks.blanksLeft} left"; x: 24; y: 200
- Save: button "Save"; x: 24; y: 240
  - behaviour ChecksForm; within: screen
- Pick: button "Pick"; x: 24; y: 300
- Off: button "Off"; x: 24; y: 360

## Pick clicked
- Note.text = find(replies, "topic", "Late").words

## Off clicked
- Note.HasBlanks.enabled = false
`;

test('the blanks in some words, and the words with some filled in', () => {
  assert.deepEqual(partsOf('Send [what] by [ date ].'), [{ text: 'Send ' }, { blank: 'what' }, { text: ' by ' }, { blank: 'date' }, { text: '.' }]);
  assert.deepEqual(blanksIn('[a] [b] [a]'), ['a', 'b'], 'the same one twice is one blank');
  for (const none of ['', null, 'No blanks', '[ ] a box to tick', '[]', 'a [half', '[two\nlines]']) assert.deepEqual(blanksIn(none), [], String(none));
  assert.deepEqual(blanksIn('[[x]]'), ['x']);
  assert.equal(filledIn('[a] and [b], so [a]', new Map([['a', '$5 & up'], ['b', ' ']])), '$5 & up and [b], so $5 & up', 'spaces alone don’t fill one in');
  assert.equal(asAnswer('see [1]'), 'see (1)');
  assert.equal(blanksProblem('By [date]'), 'Fill in the blank: date.');
  assert.equal(blanksProblem('[a] [b]'), 'Fill in the 2 blanks that are left.');
});

test('it’s written in event text, and read back the same', () => {
  for (const set of ['canChange: yes', 'canChange: no']) {
    const text = eventText(read(APP(set)));
    assert.ok(text.includes(`\n  - behaviour HasBlanks; ${set}\n`));
    assert.equal(eventText(read(text)), text);
  }
});

test('a form waits for its blanks, an event can change the words, and it can be switched off', () => {
  const rt = run(read(APP())), note = one(rt, 'Note'), save = one(rt, 'Save'), passed = () => rt.behaviourValue(save, 'checksForm', 'passed');
  const press = (n) => { rt.click(one(rt, n).id); rt.tick(); };
  assert.equal(one(rt, 'Left').props.text, '2 left');
  press('Save');
  assert.deepEqual([passed(), note.problem], [false, 'Fill in the 2 blanks that are left.']);
  rt.userChange(note.id, 'Send a drawing by [date]. Thanks for a drawing.'); rt.tick();
  assert.deepEqual([one(rt, 'Left').props.text, note.problem], ['1 left', 'Fill in the blank: date.'], 'it says what’s left as they go');
  rt.userChange(note.id, 'Send a drawing by Friday. Thanks for a drawing.'); rt.tick();
  assert.equal(note.problem, '');
  press('Save'); assert.equal(passed(), true);
  press('Pick'); assert.equal(one(rt, 'Left').props.text, '1 left');
  press('Save'); assert.equal(passed(), false);
  press('Off'); press('Save'); assert.equal(passed(), true, 'switched off, brackets are only brackets');
  assert.deepEqual(rt.errors, []);
});

for (const [id, table, saved] of [['write-a-reply', 'replies', 'sent'], ['write-feedback', 'comments', 'feedback']]) {
  test(`${id}: nothing is saved until the blanks are filled in`, () => {
    const rt = run(buildTemplate(id)), words = one(rt, 'WordsInput'), save = () => { rt.click(one(rt, 'SaveButton').id); rt.tick(); };
    rt.typeInto(one(rt, 'WhoInput').id, 'Sam');
    save(); assert.equal(rt.tableOf(saved).length, 1, 'only the example');
    const whole = filledIn(words.props.text, new Map(blanksIn(words.props.text).map((b) => [b, 'this'])));
    rt.typeInto(words.id, whole);
    save(); assert.equal(rt.tableOf(saved).at(-1).words, whole);
    for (const row of rt.tableOf(table)) assert.ok(blanksIn(row.words).length, row.topic);
    rt.typeInto(one(rt, 'WhoInput').id, 'Ash'); rt.typeInto(words.id, 'Half [done]');
    rt.click(one(rt, 'SavedButton').id); rt.tick(); rt.click(one(rt, 'SavedBack').id); rt.tick();
    assert.deepEqual([one(rt, 'WhoInput').props.text, one(rt, 'WordsInput').props.text], ['Ash', 'Half [done]'], 'what was being written comes back');
    assert.deepEqual(rt.errors, []);
  });
}
