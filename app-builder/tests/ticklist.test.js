// Tick list (Forms, step 3): options to tick, and .chosen, a list of the ones that are
import test from 'node:test';
import assert from 'node:assert/strict';
import { tickedFrom } from '../src/core/components.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { addObject, checkProject, newProject } from '../src/core/project.js';
import { renameVariable } from '../src/core/rename.js';
import { Runtime } from '../src/core/runtime.js';
import { tryApp } from '../src/core/try-app.js';
import { LEVELS } from '../src/edu/features.js';
import { parseTests, runTest } from '../src/edu/behaviour-tests.js';
import { stepFor } from '../src/edu/test-recorder.js';

const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const run = (p) => { const rt = new Runtime(structuredClone(p)); rt.start(); rt.tick(); return rt; };
const one = (rt, name) => rt.instancesOf(name)[0];

const CLUBS = `# App Clubs
- table people: name, clubs
- list clubs = ["Chess", "Art", "Band"]

# Screen Home
- ClubTicks: tick list; label: "Which clubs?"; options: "Chess, Art, Band"; x: 24; y: 20
- Same: tick list; shows: clubs; height: 102; x: 24; y: 180
- Note: text ""; x: 24; y: 300; width: 300
- SaveButton: button "Save"; x: 24; y: 340
- BackButton: button "Put back"; x: 24; y: 400

## ClubTicks changed
### ClubTicks.chosen contains "Chess"
- Note.text = "{count(ClubTicks.chosen)} with chess: {ClubTicks.chosen}"
### Else
- Note.text = "No chess"

## SaveButton clicked
- Add row to people: name = "Ava", clubs = ClubTicks.chosen
- ClubTicks.chosen = []

## BackButton clicked
- ClubTicks.chosen = people[0].clubs
`;

test('ticking: a list in the options’ own order, and events hear of it', () => {
  const rt = run(read(CLUBS)), ticks = one(rt, 'ClubTicks'), note = () => one(rt, 'Note').props.text, tick = (option, on = true) => { rt.userChange(ticks.id, { option, on }); rt.tick(); };
  tick('Band');
  assert.equal(note(), 'No chess');
  tick('Chess');
  assert.deepEqual([ticks.props.chosen, note()], [['Chess', 'Band'], '2 with chess: Chess, Band']);
  tick('Band', false);
  assert.deepEqual(ticks.props.chosen, ['Chess']);
  assert.deepEqual(rt.errors, []);
});

test('kept in a table, cleared, and put back', () => {
  const rt = run(read(CLUBS)), ticks = one(rt, 'ClubTicks'), press = (n) => { rt.click(one(rt, n).id); rt.tick(); };
  for (const option of ['Art', 'Chess']) rt.userChange(ticks.id, { option, on: true });
  press('SaveButton');
  assert.deepEqual(ticks.props.chosen, []);
  press('BackButton');
  assert.deepEqual(ticks.props.chosen, ['Chess', 'Art']);
  assert.deepEqual(rt.errors, []);
  assert.deepEqual(tickedFrom('Chess, Art', ['Art', 'Chess']), ['Art', 'Chess']);
  assert.deepEqual(tickedFrom('Food, wine', ['Food, wine', 'Art']), ['Food, wine'], 'an option with a comma in it');
  assert.deepEqual(tickedFrom(null, ['Art']), []);
});

test('options from a list follow it', () => {
  const p = read(CLUBS), rt = run(p), same = one(rt, 'Same');
  assert.deepEqual(rt.optionsOf(same), ['Chess', 'Art', 'Band']);
  rt.userChange(same.id, { option: 'Band', on: true });
  assert.deepEqual(same.props.chosen, ['Band']);
  renameVariable(p, 'clubs', 'groups');
  assert.match(eventText(p), /- Same: tick list;.*shows: groups/);
});

test('text: written and read back the same, starts ticked, and fits its options when no height is given', () => {
  const p = read(CLUBS.replace('options: "Chess, Art, Band"', 'options: "Chess, Art, Band"; chosen: ["Art"]')), text = eventText(p);
  assert.match(text, /ClubTicks: tick list; .*height: 128; label: "Which clubs\?"; options: "Chess, Art, Band"; chosen: \["Art"\]/);
  assert.equal(eventText(read(text)), text);
  assert.deepEqual(one(run(p), 'ClubTicks').props.chosen, ['Art']);
});

test('two new ones don’t share what’s ticked, and it’s offered from Level 3', () => {
  const p = newProject(), s = p.screens[0], [a, b] = [addObject(s, 'ticklist'), addObject(s, 'ticklist')].map((x) => x.obj.name), rt = run(p);
  rt.userChange(one(rt, a).id, { option: 'Option 1', on: true });
  assert.deepEqual([one(rt, a).props.chosen, one(rt, b).props.chosen], [['Option 1'], []]);
  assert.deepEqual(Object.keys(LEVELS).filter((n) => LEVELS[n].kinds.includes('ticklist')), ['3', '4']);
});

test('in a form, one has to be ticked', () => {
  const form = '\n# App F\n# Screen Home\n- T: tick list; label: "Clubs"; options: "A, B"\n  - behaviour MustBeFilledIn\n- U: tick list; label: "More"; options: "A, B"\n- Go: button "Go"\n  - behaviour ChecksForm; within: screen\n';
  const rt = run(read(form)), t = one(rt, 'T');
  assert.deepEqual([...rt.optionalBoxes()], [one(rt, 'U').id]);
  rt.click(one(rt, 'Go').id);
  assert.equal(t.problem, 'Tick at least one.');
  rt.userChange(t.id, { option: 'B', on: true });
  assert.equal(t.problem, '');
});

test('tests can tick, a recording writes it, and trying the app uses it', () => {
  const p = read(CLUBS);
  const { tests: [t], errors } = parseTests('Test: it counts\n- Tick "Chess" in ClubTicks\n- Tick "Art" in ClubTicks\n- Untick "Art" in ClubTicks\nExpect:\n- Note shows "1 with chess: Chess"');
  assert.deepEqual(errors, []);
  assert.equal(runTest(p, t).pass, true);
  const rt = run(p);
  assert.equal(stepFor(rt, 'change', one(rt, 'ClubTicks'), { option: 'Art', on: false }), 'Untick "Art" in ClubTicks');
  assert.deepEqual(tryApp(p).problems, []);
});
