// Matching a form's boxes to a table's columns: what's suggested, what's called missed, and a table from a whole form.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { addColumn, looseForm, makeTable, matchFor, missedBoxes, planProblem, tablePlan, useMatch } from '../src/core/form-match.js';
import { lookOver } from '../src/core/look-over.js';
import { checkProject } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';

const app = (text) => { const { project, errors } = readEventText(text); assert.deepEqual(errors, []); return project; };
const FORM = (boxes, more = '', tables = '- table customers: name, email, age (number)\n') => app(`# App Shop\n${tables}\n# Screen New booking\n\n${boxes.map((b, n) => `- ${b}; x: 24; y: ${20 + n * 80}`).join('\n')}\n- SaveButton: button "Save"; x: 24; y: 600\n${more}`);
const at = (p, name, s = p.screens[0]) => { const o = s.objects.find((x) => x.name === name); return [p, s, o, o.instances[0]]; };

test('a box is matched by its name, or by its label when App Builder named it', () => {
  const p = FORM(['NameInput: text input; savesTo: "customers.name"', 'EmailBox: text input', 'Input1: text input; label: "Age"', 'Input2: text input', 'PhoneInput: text input; label: "Mobile"']);
  assert.deepEqual(matchFor(...at(p, 'EmailBox')), { table: 'customers', column: 'email' });
  assert.deepEqual(matchFor(...at(p, 'Input1')), { table: 'customers', column: 'age' });
  assert.equal(matchFor(...at(p, 'Input2')), null, 'nothing to go by');
  assert.deepEqual(matchFor(...at(p, 'PhoneInput')), { table: 'customers', add: 'phone' });
  assert.equal(matchFor(...at(p, 'NameInput')), null, 'saved already');
});

test('CustomerName is the name of a customer, and a column two boxes want goes to one', () => {
  const p = FORM(['CustomerName: text input', 'Age: slider; savesTo: "customers.age"', 'AgeInput: text input']);
  assert.deepEqual(matchFor(...at(p, 'CustomerName')), { table: 'customers', column: 'name' });
  assert.deepEqual(matchFor(...at(p, 'AgeInput')), { table: 'customers', add: 'age2' });
});

test('a box on its own is only matched when one table fits', () => {
  const two = '- table customers: name, email\n- table staff: name\n';
  const p = FORM(['EmailInput: text input', 'NameInput: text input', 'ColourInput: text input'], '', two);
  assert.deepEqual(matchFor(...at(p, 'EmailInput')), { table: 'customers', column: 'email' });
  assert.equal(matchFor(...at(p, 'NameInput')), null);
  assert.equal(matchFor(...at(p, 'ColourInput')), null, 'no column is offered before the form has a table');
});

test('yes adds the column with its kind, and the rows there already have it empty', () => {
  const p = FORM(['NameInput: text input; savesTo: "customers.name"', 'VisitsInput: text input; takes: "number"']);
  p.variables[0].value.push({ name: 'Mia', email: '', age: 9 });
  const [, s, o, i] = at(p, 'VisitsInput');
  assert.ok(useMatch(p, o, i, matchFor(p, s, o, i)));
  assert.equal(i.savesTo, 'customers.visits');
  assert.deepEqual(p.variables[0].table.fields.at(-1), { name: 'visits', type: 'number' });
  assert.equal(p.variables[0].value[0].visits, null);
  assert.equal(addColumn(p, 'nobody', 'x'), false);
  // renaming the box afterwards changes nothing
  o.name = 'Other'; assert.equal(i.savesTo, 'customers.visits');
});

test('a box nothing saves is missed, unless an event reads it, it is on another form, or somebody said so', () => {
  const p = FORM(['NameInput: text input; savesTo: "customers.name"', 'PhoneInput: text input', 'SearchInput: text input; savesTo: "nothing"', 'NoteInput: text input'], '\n## SaveButton clicked\n- Toast NoteInput.text\n');
  assert.deepEqual(missedBoxes(p).map((m) => [m.o.name, m.table]), [['PhoneInput', 'customers']]);
  const said = lookOver(p).map((x) => x.message).filter((m) => /isn't saved/.test(m));
  assert.equal(said.length, 1); assert.match(said[0], /savesTo: "customers\.phone" and add that column to customers, or savesTo: "nothing"/);
  assert.deepEqual(missedBoxes(FORM(['A: text input', 'B: text input'])), [], 'not a form that saves');
});

test('a pop-up panel is a form of its own', () => {
  const p = app(`# App Shop\n- table hires: tool\n\n# Screen Hires\n\n- FilterInput: text input; x: 24; y: 24\n- HirePanel: container; popup: yes; x: 24; y: 90; width: 340; height: 300\n- ToolBox: text input; in: HirePanel; savesTo: "hires.tool"\n- WhoBox: text input; in: HirePanel\n`);
  assert.deepEqual(missedBoxes(p).map((m) => m.o.name), ['WhoBox']);
});

test('"nothing" is written, read back and kept when the app is saved, and saves nothing', () => {
  const p = FORM(['NameInput: text input; savesTo: "customers.name"', 'SearchInput: text input; savesTo: "nothing"']);
  p.screens[0].objects.at(-1).behaviours = [{ id: 'savesForm', table: 'customers', then: '', adds: true }];
  const text = eventText(p); assert.match(text, /SearchInput: .*savesTo: "nothing"/);
  assert.equal(eventText(app(text)), text);
  const kept = checkProject(structuredClone(p)); assert.equal(at(kept, 'SearchInput')[3].savesTo, 'nothing');
  const rt = new Runtime(kept, { hooks: {} }); rt.start(); rt.tick();
  const id = (n) => rt.instancesOf(n)[0].id;
  rt.typeInto(id('NameInput'), 'Mia'); rt.typeInto(id('SearchInput'), 'x'); rt.click(id('SaveButton')); rt.tick();
  assert.deepEqual(rt.tableOf('customers').map(({ name }) => name), ['Mia']); assert.deepEqual(rt.errors, []);
});

test('a table from a whole form, with the Save button set up', () => {
  const p = FORM(['Input1: text input; label: "Customer name"', 'GuestsSlider: slider; label: "Guests"', 'Dropdown1: dropdown; label: "Which table?"', 'Toggle1: toggle "Birthday"', 'SearchInput: text input; label: "Search"'], '', '');
  assert.equal(looseForm(p, p.screens[0]).length, 5);
  const plan = tablePlan(p, p.screens[0]);
  assert.equal(plan.name, 'bookings'); assert.equal(plan.button.name, 'SaveButton');
  assert.deepEqual(plan.columns.map((c) => [c.name, c.type, c.keep]), [['customerName', 'text', true], ['guests', 'number', true], ['whichTable', 'text', true], ['birthday', 'text', true], ['search', 'text', false]]);
  assert.equal(planProblem(p, plan), '');
  makeTable(p, plan);
  assert.deepEqual(looseForm(p, p.screens[0]), []); assert.deepEqual(missedBoxes(p), []);
  const again = app(eventText(p)), rt = new Runtime(again, { hooks: {} }); rt.start(); rt.tick();
  const id = (n) => rt.instancesOf(n)[0].id;
  rt.typeInto(id('Input1'), 'Mia'); rt.click(id('SaveButton')); rt.tick();
  assert.equal(rt.tableOf('bookings').length, 1); assert.equal(rt.tableOf('bookings')[0].customerName, 'Mia');
  assert.equal(rt.instancesOf('Input1')[0].props.text, '', 'ready for the next one');
});

test('a table that would clash is refused, and a form that isn’t one is left alone', () => {
  const p = FORM(['A: text input', 'B: text input']), plan = tablePlan(p, p.screens[0]);
  assert.match(planProblem(p, { ...plan, name: 'customers' }), /^customers: /);
  assert.match(planProblem(p, { ...plan, columns: plan.columns.map((c) => ({ ...c, name: 'same' })) }), /^same: /);
  assert.match(planProblem(p, { ...plan, columns: plan.columns.map((c) => ({ ...c, keep: false })) }), /Tick at least one/);
  assert.deepEqual(looseForm(FORM(['A: text input']), FORM(['A: text input']).screens[0]), []);
});

test('the apps already here: nothing in their forms is called missed', () => {
  const dir = new URL('./fixtures/forms/', import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    const { project } = readEventText(readFileSync(new URL(f, dir), 'utf8'));
    assert.deepEqual(missedBoxes(project).map((m) => m.o.name), [], f);
  }
});
