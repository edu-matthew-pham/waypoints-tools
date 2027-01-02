// Must be filled in, only when something else is so (core/needed-when.js, and MustBeFilledIn's when in core/behaviours.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { checkProject } from '../src/core/project.js';
import { lookOver } from '../src/core/look-over.js';
import { kindChanged, renameField, renameObject, renameVariable } from '../src/core/rename.js';
import { rulesFor } from '../src/core/sheet-rules.js';
import { Runtime } from '../src/core/runtime.js';
import { readWhen, thingsToAsk, writeWhen } from '../src/core/needed-when.js';

const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const run = (p) => {
  const rt = new Runtime(structuredClone(p)); rt.start(); rt.tick();
  const one = (n) => rt.instancesOf(n)[0];
  return { rt, one, type: (n, v) => { rt.userChange(one(n).id, v); rt.tick(); }, click: (n) => { rt.click(one(n).id); rt.tick(); }, tap: (n, i) => { rt.itemClick(one(n).id, i); rt.tick(); }, rows: (t) => rt.tableOf(t).map((r) => ({ ...r })) };
};
// a mark that's saved already needs a reason to change
const MARKS = (when = 'MarkInput.changed == true') => `# App Marks
- variable strict = false
- table marks: name, mark (number), status, reason

  | name | mark | status | reason |
  |---|---|---|---|
  | Ash | 12 | Draft |  |
  | Kim | 15 | Final |  |

# Screen Home
- List: cards; x: 0; y: 0; width: 300; height: 200; shows: marks
  - behaviour OpensForm; screen: Form
- New: button "New"; x: 0; y: 220
  - behaviour OpensForm; screen: Form

# Screen Form
- NameInput: text input; label: "Name"; x: 0; y: 0; savesTo: "marks.name"
  - behaviour MustBeFilledIn
- MarkInput: text input; label: "Mark"; takes: "number"; x: 0; y: 70; savesTo: "marks.mark"
- StatusPicker: dropdown; label: "Status"; options: "Draft, Final"; value: "Draft"; x: 0; y: 140; savesTo: "marks.status"
- ReasonInput: text input; label: "Why?"; x: 0; y: 210; savesTo: "marks.reason"
  - behaviour MustBeFilledIn; when: ${when}
- Save: button "Save"; x: 0; y: 280
  - behaviour ChecksForm; within: screen
  - behaviour SavesForm; table: marks; then: Home; adds: yes
`;

test('a saved mark can’t be changed without a reason, and the rest of the form is left alone', () => {
  const a = run(read(MARKS()));
  a.tap('List', 0);
  const needed = () => !!a.rt.neededNow(a.one('ReasonInput')), optional = () => a.rt.optionalBoxes().has(a.one('ReasonInput').id);
  assert.deepEqual([needed(), optional()], [false, true]);
  a.type('NameInput', 'Ashley');
  assert.equal(needed(), false, 'another box changing isn’t the mark changing');
  a.type('MarkInput', '14');
  assert.deepEqual([needed(), optional()], [true, false]);
  a.click('Save');
  assert.deepEqual([a.rt.screen.name, a.one('ReasonInput').problem, a.rows('marks')[0].mark], ['Form', 'Fill this in.', 12]);
  assert.equal(a.rt.formFocus, a.one('ReasonInput').id);
  a.type('MarkInput', '12');
  assert.equal(a.one('ReasonInput').problem, '', 'putting the mark back takes the message away');
  a.type('MarkInput', '12.0');
  assert.equal(needed(), false, 'the same number, written another way');
  a.type('MarkInput', '14'); a.type('ReasonInput', 'Added up wrongly'); a.click('Save');
  assert.deepEqual(a.rows('marks')[0], { name: 'Ashley', mark: 14, status: 'Draft', reason: 'Added up wrongly' });
  a.click('New'); a.type('NameInput', 'Lee'); a.type('MarkInput', '9');
  assert.equal(needed(), false, 'a new row has nothing saved to change');
  a.click('Save');
  assert.equal(a.rows('marks').length, 3);
  assert.deepEqual(a.rt.errors, []);
});

test('changed works for each kind of box, and says so when there’s nothing to compare with', () => {
  const a = run(read(`# App A
- table t: word, day, pick, clubs (list), ok, size (number)

  | word | day | pick | clubs | ok | size |
  |---|---|---|---|---|---|
  | Hi | 2027-02-01 | B | ["Art"] | true | 4 |

# Screen Home
- L: cards; x: 0; y: 0; width: 200; height: 200; shows: t
  - behaviour OpensForm; screen: here
- Word: text input; label: "W"; x: 0; y: 200; savesTo: "t.word"
- Day: text input; label: "D"; takes: "date"; x: 0; y: 260; savesTo: "t.day"
- Pick: dropdown; options: "A, B"; x: 0; y: 320; savesTo: "t.pick"
- Clubs: tick list; label: "C"; options: "Art, Chess"; x: 0; y: 380; savesTo: "t.clubs"
- Ok: toggle "OK"; x: 0; y: 500; savesTo: "t.ok"
- Size: slider; min: 0; max: 10; x: 0; y: 540; savesTo: "t.size"
- Loose: text input; label: "L"; x: 0; y: 600
`));
  const names = ['Word', 'Day', 'Pick', 'Clubs', 'Ok', 'Size'], now = () => names.filter((n) => a.rt.evalExpr(`if(${n}.changed, true, false)`, { picked: new Map(), loop: [] }));
  assert.deepEqual(now(), []);
  a.tap('L', 0);
  assert.deepEqual(now(), [], 'just opened');
  for (const [n, v] of [['Word', 'Ho'], ['Day', '2027-02-02'], ['Pick', 'A'], ['Clubs', { option: 'Chess', on: true }], ['Ok', false], ['Size', 5]]) { a.type(n, v); assert.equal(now().at(-1), n); }
  assert.deepEqual(now(), names);
  assert.throws(() => a.rt.evalExpr('Loose.changed', { picked: new Map(), loop: [] }), /needs a saved value to compare with/);
});

test('any formula works: other boxes, variables, and, or, and events that change them', () => {
  const a = run(read(MARKS('StatusPicker.value == "Final" and MarkInput.value < 10 or strict == true'))), needed = () => !!a.rt.neededNow(a.one('ReasonInput'));
  a.click('New');
  assert.equal(needed(), false);
  a.type('StatusPicker', 'Final'); a.type('MarkInput', '8');
  assert.equal(needed(), true);
  a.type('MarkInput', '11');
  assert.equal(needed(), false);
  a.rt.setVar('strict', true);
  assert.equal(needed(), true);
  a.click('Save');
  assert.equal(a.one('ReasonInput').problem, 'Fill this in.');
  a.rt.setVar('strict', false); a.rt.tick();
  assert.equal(a.one('ReasonInput').problem, '');
  a.rt.setVar('strict', true);
  a.rt.switchBehaviour(a.one('ReasonInput'), 'mustBeFilledIn', false);
  assert.equal(needed(), false, 'an event can still switch it off');
});

test('a formula that fails while the app runs is said, and nothing is saved without the box', () => {
  const p = read(MARKS());
  p.screens[1].objects.find((o) => o.name === 'ReasonInput').behaviours[0].when = 'marks[9].mark > 1';
  const a = run(p);
  a.click('New'); a.type('NameInput', 'Lee'); a.click('Save');
  assert.equal(a.rows('marks').length, 2);
  assert.equal(a.rt.errors.length, 1);
  assert.match(a.rt.errors[0].message, /^ReasonInput, when it must be filled in: /);
});

test('on cards, each card asks about its own row and its own boxes', () => {
  const a = run(read(`# App A
- table jobs: what, late (number)

  | what | late |
  |---|---|
  | Tap | 0 |
  | Roof | 3 |

# Screen Home
- Jobs: cards; x: 0; y: 0; width: 300; height: 400; shows: jobs
- Urgent: toggle "Urgent"; x: 8; y: 8; in: Jobs
- Why: text input; label: "Why?"; x: 8; y: 50; in: Jobs
  - behaviour MustBeFilledIn; when: row.late > 2 or Urgent.on == true
`)), needed = () => a.rt.instancesOf('Why').map((i) => !!a.rt.neededNow(i));
  assert.deepEqual(needed(), [false, true]);
  a.rt.userChange(a.rt.instancesOf('Urgent')[0].id, true); a.rt.tick();
  assert.deepEqual(needed(), [true, true]);
  assert.deepEqual(a.rt.errors, []);
});

test('it’s written in event text, read back the same, and left out when it’s always needed', () => {
  for (const when of ['MarkInput.changed == true', 'StatusPicker.value == "a; b" or MarkInput.value > 3', 'MarkInput.changed']) {
    const text = eventText(read(MARKS(when)));
    assert.ok(text.includes(`\n  - behaviour MustBeFilledIn; when: ${when}\n`), text);
    assert.equal(eventText(read(text)), text);
  }
  assert.ok(eventText(read(MARKS())).includes('\n  - behaviour MustBeFilledIn\n'));
  const quoted = read(MARKS('"StatusPicker.value == \\"Final\\""; message: "Say why."')).screens[1].objects.find((o) => o.name === 'ReasonInput').behaviours[0];
  assert.deepEqual(quoted, { id: 'mustBeFilledIn', when: 'StatusPicker.value == "Final"', message: 'Say why.' });
});

test('a mistake in one is found before the app runs', () => {
  const wrong = (when) => readEventText(MARKS(when)).errors.map((e) => e.message ?? e.text ?? String(e)).join('\n');
  assert.match(wrong('MrkInput.changed == true'), /ReasonInput must be filled in only when.*no object called "MrkInput"/);
  assert.match(wrong('MarkInput.value >'), /ReasonInput/);
  assert.match(wrong('row.mark > 1'), /only work for a box on a card/);
  assert.match(wrong(''), /leave when out/);
  const p = read(MARKS());
  assert.deepEqual(lookOver(p).filter((x) => /ReasonInput/.test(x.message)), []);
  p.screens[1].objects = p.screens[1].objects.filter((o) => o.name !== 'MarkInput');
  assert.equal(lookOver(p).filter((x) => /ReasonInput must be filled in only when/.test(x.message)).length, 1, 'the box it asks about was deleted');
});

test('renaming a box, a variable or a column, or changing a box’s kind, goes through it', () => {
  const p = read(MARKS('MarkInput.changed == true and strict == false and marks[0].mark > 1 and NameInput.text == "MarkInput"')), form = p.screens[1];
  const when = () => form.objects.find((o) => o.name === 'ReasonInput').behaviours[0].when;
  renameObject(form, 'MarkInput', 'ScoreInput', p); renameVariable(p, 'strict', 'careful'); renameVariable(p, 'marks', 'results'); renameField(p, 'results', 'mark', 'score');
  kindChanged(p, form, 'NameInput', 'input', 'dropdown');
  assert.equal(when(), 'ScoreInput.changed == true and careful == false and results[0].score > 1 and NameInput.value == "MarkInput"');
});

test('the everyday ones are picks from lists, and the same formula comes back', () => {
  const p = read(MARKS()), form = p.screens[1], things = thingsToAsk(p, form, form.objects.find((o) => o.name === 'ReasonInput'));
  assert.deepEqual(things.map((t) => t.label), ['Name', 'Mark', 'Status', 'strict']);
  for (const t of things) for (const [how] of t.hows) {
    const all = { join: 'or', picks: [{ id: t.id, how, value: t.type === 'number' ? '4' : 'a {b}; c' }, { id: 'var:strict', how: 'true', value: '' }] }, src = writeWhen(all, things), back = readWhen(src, things);
    assert.deepEqual(back?.picks.map((x) => [x.id, x.how]), all.picks.map((x) => [x.id, x.how]), src);
    assert.equal(writeWhen(back, things), src);
    assert.deepEqual(read(MARKS(src)).screens[1].objects.find((o) => o.name === 'ReasonInput').behaviours[0].when, src);
  }
  for (const own of ['MarkInput.value > 3 * 2', 'marks[0].mark > 2', 'MarkInput.changed', '']) assert.equal(readWhen(own, things), null, own);
  const says = (when) => rulesFor(read(MARKS(when)), null).find((r) => r.title === 'ReasonInput').sentence;
  assert.equal(says('MarkInput.changed == true'), 'ReasonInput must be filled in when MarkInput has been changed');
  assert.match(says('MarkInput.value > 3 * 2'), /^ReasonInput must be filled in when what’s in MarkInput is greater than/);
});

test('an app saved before this has no when, and is always needed', () => {
  const p = read(MARKS()), box = p.screens[1].objects.find((o) => o.name === 'ReasonInput');
  box.behaviours = [{ id: 'mustBeFilledIn', message: '' }];
  const a = run(checkProject(p));
  a.click('New');
  assert.ok(a.rt.neededNow(a.one('ReasonInput')));
});

test('a reason with blanks: they only have to be filled in when it’s needed', () => {
  const text = MARKS().replace('ReasonInput: text input;', 'ReasonInput: text input "Changed because [why].";').replace('when: MarkInput.changed == true', 'when: MarkInput.changed == true\n  - behaviour HasBlanks; canChange: yes');
  const a = run(read(text)), why = () => a.one('ReasonInput');
  a.click('New'); a.type('NameInput', 'Lee'); a.click('Save');
  assert.equal(a.rows('marks').length, 3, 'nothing to explain yet');
  a.tap('List', 0); a.type('ReasonInput', 'Changed because [why].'); a.type('MarkInput', '14'); a.click('Save');
  assert.deepEqual([a.rt.screen.name, why().problem], ['Form', 'Fill in the blank: why.']);
  a.type('ReasonInput', 'Changed because of a slip.'); a.click('Save');
  assert.equal(a.rows('marks')[0].reason, 'Changed because of a slip.');
});

test('a reason saved before doesn’t count for the next change: the box empties and asks again', () => {
  const a = run(read(MARKS())), why = () => a.one('ReasonInput').props.text, change = (mark, reason) => { a.tap('List', 0); a.type('MarkInput', mark); if (reason) a.type('ReasonInput', reason); a.click('Save'); };
  change('14', 'Added up wrongly');
  a.tap('List', 0);
  assert.equal(why(), 'Added up wrongly', 'it’s there to read, until the mark changes');
  a.type('NameInput', 'Ashley'); assert.equal(why(), 'Added up wrongly');
  a.type('MarkInput', '16'); assert.equal(why(), '');
  a.click('Save'); assert.deepEqual([a.rt.screen.name, a.one('ReasonInput').problem, a.rows('marks')[0].mark], ['Form', 'Fill this in.', 14]);
  a.type('MarkInput', '14'); assert.deepEqual([why(), a.one('ReasonInput').problem], ['Added up wrongly', ''], 'the mark is put back, and so is its reason');
  a.click('Save'); assert.deepEqual([a.rows('marks')[0].name, a.rows('marks')[0].reason], ['Ashley', 'Added up wrongly'], 'saving something else keeps it');
  change('16', 'Added up wrongly'); assert.deepEqual([a.rt.screen.name, a.rows('marks')[0].mark, a.rows('marks')[0].reason], ['Home', 16, 'Added up wrongly'], 'the same words are fine, typed again');
  // a reason typed before the mark is changed is a new one, and one typed since stays if the mark goes back
  a.tap('List', 0); a.type('ReasonInput', 'Late work'); a.type('MarkInput', '17'); assert.equal(why(), 'Late work');
  a.type('MarkInput', '16'); assert.equal(why(), 'Late work');
  a.click('Save'); a.click('New'); a.type('MarkInput', '3'); assert.deepEqual(a.rt.errors, []);
});

test('it asks again only because of the change, and only where the form can ask', () => {
  const late = (when, more = '') => { const a = run(read(MARKS(when).replace('| Ash | 12 | Draft |  |', '| Ash | 12 | Draft | Old one |') + more)); a.tap('List', 0); return a; }, why = (a) => a.one('ReasonInput').props.text;
  let a = late('MarkInput.value > 11'); a.type('MarkInput', '14'); assert.equal(why(a), 'Old one', 'nothing about being changed');
  a = late('StatusPicker.value == "Final" and MarkInput.changed == true'); a.type('MarkInput', '14'); assert.equal(why(a), 'Old one'); a.type('StatusPicker', 'Final'); assert.equal(why(a), '');
  a = late('MarkInput.changed == true or StatusPicker.value == "Final"'); a.type('StatusPicker', 'Final'); assert.equal(why(a), 'Old one', 'needed, but not for a change');
  a = late('NameInput.text == "MarkInput.changed"'); a.type('NameInput', 'MarkInput.changed'); assert.equal(why(a), 'Old one');
  a = late('MarkInput.changed == true'); a.rt.setProp(a.one('ReasonInput'), 'visible', false); a.type('MarkInput', '14'); a.click('Save'); assert.equal(a.rows('marks')[0].reason, 'Old one', 'hidden, so nobody was asked');
  a = run(read(MARKS().replace('| Ash | 12 | Draft |  |', '| Ash | 12 | Draft | Old one |').replace('  - behaviour ChecksForm; within: screen\n', ''))); a.tap('List', 0); a.type('MarkInput', '14'); a.click('Save'); assert.equal(a.rows('marks')[0].reason, 'Old one', 'no check, so it isn’t lost');
  a = late('MarkInput.changed == true'); a.type('MarkInput', '14'); a.type('ReasonInput', 'x'); a.click('Save'); a.tap('List', 1); assert.equal(why(a), '');
  assert.deepEqual(a.rt.errors, []);
});

test('a picked reason, ticks, and a reason with blanks are asked for again too', () => {
  const a = run(read(MARKS().replace('ReasonInput: text input; label: "Why?";', 'ReasonInput: dropdown; label: "Why?"; options: "Late, Slip"; value: "Late";').replace('| Ash | 12 | Draft |  |', '| Ash | 12 | Draft | Slip |')));
  a.tap('List', 0); assert.equal(a.rt.choiceOf(a.one('ReasonInput')), 'Slip'); a.type('MarkInput', '14'); a.click('Save'); assert.equal(a.one('ReasonInput').problem, 'Choose one.');
  a.type('ReasonInput', 'Slip'); a.click('Save'); assert.deepEqual([a.rows('marks')[0].mark, a.rows('marks')[0].reason], [14, 'Slip']);
  const text = MARKS().replace('ReasonInput: text input;', 'ReasonInput: text input "Changed because [why].";').replace('when: MarkInput.changed == true', 'when: MarkInput.changed == true\n  - behaviour HasBlanks; canChange: yes').replace('| Ash | 12 | Draft |  |', '| Ash | 12 | Draft | Changed because of a slip. |');
  const b = run(read(text)); b.tap('List', 0); b.type('MarkInput', '14'); assert.equal(b.one('ReasonInput').props.text, 'Changed because [why].');
  b.click('Save'); assert.equal(b.one('ReasonInput').problem, 'Fill in the blank: why.'); assert.deepEqual([...a.rt.errors, ...b.rt.errors], []);
});

test('every change can be kept: the event runs before the form saves, so the old mark is still in the table', () => {
  const a = run(read(MARKS().replace('# Screen Home', '- table changes: name, was (number), now (number), why, on\n\n  | name | was | now | why | on |\n  |---|---|---|---|---|\n\n# Screen Home') + `
## Save clicked
### Save.ChecksForm.passed == true and MarkInput.changed == true
- Add row to changes: name = NameInput.text, was = marks[Save.SavesForm.place].mark, now = MarkInput.value, why = ReasonInput.text, on = today()
`));
  for (const [mark, why] of [['14', 'Added up wrongly'], ['', ''], ['13', 'Late work']]) { a.tap('List', 0); if (mark) { a.type('MarkInput', mark); a.click('Save'); a.type('ReasonInput', why); } a.click('Save'); }
  assert.deepEqual(a.rows('changes').map((r) => [r.name, r.was, r.now, r.why]), [['Ash', 12, 14, 'Added up wrongly'], ['Ash', 14, 13, 'Late work']]); assert.deepEqual(a.rt.errors, []);
});
