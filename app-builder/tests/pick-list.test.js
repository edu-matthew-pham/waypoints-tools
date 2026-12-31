// A Dropdown people type in to find a choice: its rules, its event text, and what it holds (2.80.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { choicesOf, matching, settled } from '../src/core/pick-list.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { lookOver } from '../src/core/look-over.js';
import { renameField } from '../src/core/rename.js';
import { stepFor } from '../src/edu/test-recorder.js';
import { parseTests, runTest } from '../src/edu/behaviour-tests.js';
import { dropdownChoice } from '../src/core/components.js';

const ROWS = [{ name: 'Mary Chen', suburb: 'Glebe' }, { name: 'José Alvarez', suburb: 'Newtown' }, { name: 'Alma Reid', suburb: 'Glebe' }, { name: 'Rosemary Hall', suburb: 'Balmain' }, { name: 'Mary Chen', suburb: 'Ryde' }];
const all = choicesOf({ source: 'customers', field: 'name', also: 'suburb' }, ROWS, ['name', 'suburb']);
const names = (list) => list.map((c) => c.value);

test('each choice is offered once, with what goes beside it', () => {
  assert.deepEqual(names(all), ['Mary Chen', 'José Alvarez', 'Alma Reid', 'Rosemary Hall']);
  assert.equal(all[0].note, 'Glebe');
  assert.deepEqual(choicesOf({ options: 'Red, Blue' }), [{ value: 'Red', note: '' }, { value: 'Blue', note: '' }]);
});
test('what begins with the words comes first, and accents and capitals don’t matter', () => {
  assert.deepEqual(names(matching(all, 'mary')), ['Mary Chen', 'Rosemary Hall']);
  assert.deepEqual(names(matching(all, 'al')), ['Alma Reid', 'José Alvarez', 'Rosemary Hall']);
  assert.deepEqual(names(matching(all, 'jose')), ['José Alvarez']);
  assert.deepEqual(names(matching(all, 'glebe al')), ['Alma Reid']);
  assert.deepEqual(names(matching(all, '  ')), names(all));
  assert.deepEqual(matching(all, 'zed'), []);
});
test('leaving the box: a whole choice is chosen, nothing is nothing, and half a name isn’t a choice', () => {
  assert.equal(settled(all, 'mary chen '), 'Mary Chen');
  assert.equal(settled(all, ''), '');
  assert.equal(settled(all, 'mar'), null);
});
test('it starts with nothing chosen, and an ordinary Dropdown still starts on its first', () => {
  assert.equal(dropdownChoice({ value: 'Option 1', search: true }, names(all)), '');
  assert.equal(dropdownChoice({ value: 'Option 1' }, names(all)), 'Mary Chen');
});

const TEXT = `# App Hires
- table customers: name, suburb

  | name | suburb |
  |---|---|
  | Mary Chen | Glebe |
  | Alma Reid | Ryde |

# Screen Home

- CustomerPicker: dropdown; x: 24; y: 24; width: 300; height: 42; shows: customers; field: "name"; search: yes; also: "suburb"
- WhoText: text "Nobody"; x: 24; y: 90; width: 300; height: 30

## CustomerPicker changed
- WhoText.text = "For {CustomerPicker.value}"
`;
const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
test('its settings are read, and written again', () => {
  const p = read(TEXT), i = p.screens[0].objects[0].instances[0];
  assert.equal(i.search, true); assert.equal(i.also, 'suburb');
  assert.match(eventText(p), /search: yes/); assert.match(eventText(p), /also: "?suburb/);
  assert.doesNotMatch(eventText(read(TEXT.replace('; search: yes; also: "suburb"', ''))), /search:|also:/);
  renameField(p, 'customers', 'suburb', 'town'); assert.equal(i.also, 'town');
  renameField(p, 'customers', 'name', 'person'); assert.equal(i.field, 'person', 'the column it shows is still the same one');
});
test('a column that isn’t there is pointed out', () => {
  assert.ok(lookOver(read(TEXT.replace('also: "suburb"', 'also: "subrub"'))).some((x) => /subrub/.test(x.message)));
});
test('a recording says what was chosen', () => {
  const rt = { instancesOf: () => [{}] }, inst = { object: 'CustomerPicker', kind: 'dropdown', props: {} };
  assert.equal(stepFor(rt, 'change', inst, 'Alma Reid'), 'Choose "Alma Reid" in CustomerPicker');
  assert.ok(stepFor(rt, 'change', inst, '').skip);
});
test('a test can choose one, and the event runs', () => {
  const { tests } = parseTests('Test: pick\n- Choose "Alma Reid" in CustomerPicker\nExpect:\n- WhoText.text == "For Alma Reid"');
  const r = runTest(read(TEXT), tests[0]); assert.equal(r.pass, true, JSON.stringify(r));
});
