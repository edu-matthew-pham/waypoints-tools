// What went wrong when five small business apps were made from text alone (29 Dec 2026)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { tryApp } from '../src/core/try-app.js';
import { buildCreatePrompt } from '../src/core/ai-prompt.js';
import { wordsFrom } from '../src/core/cards.js';

const read = (...lines) => readEventText(['# App T', '- event text: 3', ...lines].join('\n'));
const app = (...lines) => { const r = read(...lines); assert.deepEqual(r.errors, []); return r.project; };
const run = (project) => { const rt = new Runtime(project); rt.start(); rt.tick(); return rt; };
const press = (rt, name) => { rt.click(rt.instancesOf(name)[0].id); rt.tick(); assert.deepEqual(rt.errors, []); };
const words = (rt, name) => rt.instancesOf(name)[0].props.text;

test('a dropdown with no starting choice gives events the choice people see', () => {
  const rt = run(app('- table people: name', '', '  | name |', '  |---|', '  | Ann |', '  | Bob |', '', '- list towns = ["Ayr", "Bega"]', '- list later = []', '- list none = []', '# Screen Home',
    '- A: dropdown; options: "Red, Blue"', '- B: dropdown; shows: people; field: "name"', '- C: dropdown; shows: towns', '- D: dropdown; shows: later', '- E: dropdown; shows: none', '- F: dropdown; options: "Red, Blue"; value: "Blue"', '- G: dropdown; options: "Red, Blue"; value: ""',
    '- Early: text ""', '- Out: text ""', '- Go: button "Go"',
    '## Screen starts', '- Add "Zed" to later', '- Early.text = D.value', '## Go clicked', '- Out.text = "{A.value},{B.value},{C.value},{D.value},{E.value},{F.value},{G.value}"'));
  assert.equal(words(rt, 'Early'), 'Zed', 'straight after its list changes');
  press(rt, 'Go');
  assert.equal(words(rt, 'Out'), 'Red,Ann,Ayr,Zed,,Blue,');
  rt.userChange(rt.instancesOf('A')[0].id, 'Blue'); press(rt, 'Go');
  assert.match(words(rt, 'Out'), /^Blue,/);
});

test('a choice that has gone from the list counts as the first, or as none when one is needed', () => {
  const rt = run(app('- list towns = ["Ayr", "Bega"]', '# Screen Home', '- A: dropdown; shows: towns', '- B: dropdown; shows: towns', '  - behaviour MustBeFilledIn', '- Out: text ""', '- Cut: button "Cut"', '- Save: button "Save"', '  - behaviour ChecksForm; within: screen',
    '## Cut clicked', '- Remove towns[1]', '## Save clicked', '- Out.text = "{A.value},{B.value},{Save.ChecksForm.passed}"'));
  for (const n of ['A', 'B']) rt.userChange(rt.instancesOf(n)[0].id, 'Bega');
  press(rt, 'Save'); assert.equal(words(rt, 'Out'), 'Bega,Bega,true');
  press(rt, 'Cut'); press(rt, 'Save'); assert.equal(words(rt, 'Out'), 'Ayr,,false');
});

test('a card’s words can have quotes and { } inside { }, as an event’s can', () => {
  assert.equal(wordsFrom('a {if(x == "}", "b", "c {d}")} {{e}} {', (src) => `<${src}>`), 'a <if(x == "}", "b", "c {d}")> {e} {');
  const project = app('- table staff: name, started', '', '  | name | started |', '  |---|---|', '  | Ava | |', '  | Ben | 09:00 |', '', '# Screen Home', '- StaffCards: cards; shows: staff', '- StateText: text "{if(row.started == "", "Not working", "Since {row.started}")}"; in: StaffCards');
  assert.deepEqual(run(project).instancesOf('StateText').map((i) => i.props.text), ['Not working', 'Since 09:00']);
});

test('the check finds a formula people would see as it’s written', () => {
  const says = (...lines) => tryApp(app('- variable n = 1', '# Screen Home', ...lines)).problems.map((p) => p.message).join('\n');
  assert.equal(says('- Out: text "Score: {n}"'), '', 'a Text works it out (2.85.0)');
  assert.match(says('- Out: button "Score: {n}"'), /People would see "Score: \{n\}" as it's written.*Out\.text = /);
  assert.match(says('- NameInput: text input; label: "Name {n}"'), /a label can't have \{ \} in it/);
  assert.equal(says('- Out: text "Score: {n}"', '## Screen starts', '- Out.text = "Score: {n}"'), '', 'an event sets it');
  assert.equal(says('- Out: text "Write it as {name}, with { } round it, or {{n}}"'), '', 'not a formula this app has');
});

test('names without quotes, and named values in a formula, say what to write', () => {
  const errors = (...lines) => read('- table songs: name', '- variable n = 1', '# Screen Home', '- Go: button "Go"', ...lines, '# Function Twice(x)', '- Return x * 2').errors.map((e) => e.message);
  assert.deepEqual(errors('## Go clicked', '- Confirm clear: message = "Sure?"', '## Dialog clear confirmed', '- n = 2'), ['Put quote marks round it: "clear"', 'Put quote marks round it: "clear"']);
  assert.deepEqual(errors('## Go clicked', '- Export Excel songs, songs'), ['Put quote marks round it: "songs, songs"']);
  assert.match(errors('## Go clicked', '- n = Twice(x = 3)')[0], /in order, without their names: Twice\(value\)/);
  assert.deepEqual(errors('## Go clicked', '- n = Twice(3)', '- Confirm "clear": message = "Sure?"', '## Dialog "clear" confirmed', '- n = 2'), []);
});

test('the prompt shows the quotes, and warns about what caught us out', () => {
  const prompt = buildCreatePrompt({ goal: 'x', extensions: ['export'] });
  for (const line of ['- Confirm "clear": message = "Clear the list?"', '- Dialog "clear" confirmed', '- Export Excel "songs, scores"']) assert.ok(prompt.includes(line), line);
  for (const said of [/values in order and no names/, /starts that screen again/, /never the name/, /one browser on one device/, /keeps nobody out/, /only worked out inside Cards/]) assert.match(prompt, said);
  assert.doesNotMatch(prompt, /\{(tag|tables|message)\}/);
});
