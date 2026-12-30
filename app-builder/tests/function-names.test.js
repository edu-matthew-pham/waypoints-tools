// Values a function names for itself (LANGUAGE.md › Values a function names).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readEventText, readSheetEventText } from '../src/core/event-text-read.js';
import { eventText, sheetEventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';
import { scopeFor, exprScopeFor } from '../src/core/project.js';
import { localNotes, renameLocal } from '../src/core/rename.js';
import { localNames, paramNames } from '../src/core/functions.js';

const app = (body, more = '') => `# App Hire\n\n- variable score = 0\n${more}\n# Function LateDays(dueBack, returnedOn)\n\n${body}\n\n# Screen Home\n\n- Show: text ""\n`;
const read = (body, more) => readEventText(app(body, more));
const why = (body, more) => read(body, more).errors.map((e) => e.message);
const call = (project, ...values) => { const rt = new Runtime(project); rt.start(); rt.tick(); return { value: rt.callFunction('LateDays', values, { picked: new Map(), loop: [] }, true), rt }; };
const doc = readFileSync(new URL('../../event-core/LANGUAGE.md', import.meta.url), 'utf8');
const example = doc.slice(doc.indexOf('## Values a function names')).match(/```text\n# Function [^\n]*\n([\s\S]*?)```/)[1].trim();

test('the example in LANGUAGE.md reads, works, and comes back the same', () => {
  const { project, errors } = read(example);
  assert.deepEqual(errors, []);
  assert.equal(call(project, '2027-05-03', '2027-05-06').value, 3);
  assert.equal(call(project, '2027-05-03', '2027-05-01').value, 0);
  const again = readEventText(eventText(project));
  assert.deepEqual(again.errors, []);
  assert.equal(eventText(again.project), eventText(project));
  assert.deepEqual(project.variables.map((v) => v.name), ['score'], 'none of them is a variable of the app');
});

test('they start again at each call, and one call inside another has its own', () => {
  const { project, errors } = readEventText(`# App A\n- variable out = ""\n# Function Add(n)\n- total = n\n## n > 0\n- below = Add(n - 1)\n- total += below\n## Always\n- Return total\n# Function Once(n)\n## n > 0\n- found = n\n## Always\n- Return found\n# Screen Home\n- Show: text ""\n`);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project), ctx = { picked: new Map(), loop: [] }; rt.start(); rt.tick();
  assert.equal(rt.callFunction('Add', [4], ctx, true), 10);
  assert.equal(rt.callFunction('Once', [4], ctx, true), 4);
  assert.throws(() => rt.callFunction('Once', [0], ctx, true));
  assert.match(rt.errors.map((e) => e.message).join(), /Once: found has no value yet: the line that names it hasn't run/);
});

test('+= changes one, as in a computed value', () => {
  const { project, errors } = read('- days = 1\n- days += score * 2\n- Return days');
  assert.deepEqual(errors, []);
  assert.match(eventText(project), /- days = days \+ \(score \* 2\)/);
});

test('a slip in a variable\'s name is still caught', () => {
  assert.deepEqual(why('- scoer = 5\n- Return 1'), ['There\'s no variable called "scoer". Did you mean score?']);
  assert.deepEqual(why('- total = 5\n- Return 1'), ['There\'s no variable called "total". Nothing else in LateDays uses it either.']);
  assert.match(why('- total = total + 1\n- Return 1')[0], /no variable called "total"/);
  assert.match(why('- Return late\n- late = 3')[0], /no variable called "late"/);
  assert.match(why('- dueBack = 5\n- Return 1')[0], /dueBack is given to LateDays when it's called/);
  assert.match(why('- Show = 5\n- Return Show')[0], /Show is an object/);
  assert.match(why('- days = 5 +\n- Return 1')[0], /stops too early/);
  assert.match(readEventText('# App A\n# Screen Home\n- Show: text ""\n## Screen starts\n- days = 3\n- Show.text = "{days}"\n').errors[0].message, /no variable called "days"/, 'only in a function');
  const set = read('- score = 5\n- Return score');
  assert.equal(set.project.functions[0].events[0].actions[0].type, 'setVar', 'a variable is still a variable');
});

test('only the function sees them, and a variable can\'t take their names', () => {
  const { project } = read(example), fn = project.functions[0], home = project.screens[0];
  assert.deepEqual([...localNames(fn)], ['until', 'days']);
  assert.deepEqual(scopeFor(project, home, fn).locals, ['until', 'days']);
  assert.ok(exprScopeFor(project, home, fn).vars.has('days') && !exprScopeFor(project, home).vars.has('days'));
  assert.deepEqual(paramNames(project), ['dueBack', 'returnedOn', 'until', 'days']);
});

test('renaming one, and what the sheet says about them', () => {
  const { project } = read(example), fn = project.functions[0], notes = () => localNotes(scopeFor(project, null, fn), fn.events).map((n) => n.message);
  renameLocal(fn.events, 'until', 'lastDay');
  assert.match(eventText(project), /- lastDay = returnedOn[\s\S]*- lastDay = today\(\)[\s\S]*daysBetween\(dueBack, lastDay\)/);
  assert.deepEqual(notes(), []);
  fn.events.at(-1).actions.unshift({ type: 'nameValue', name: 'spare', value: '1' }, { type: 'nameValue', name: 'score', value: '1' }, { type: 'nameValue', name: '', value: '1' });
  assert.deepEqual(notes(), ['spare is named here, but nothing in LateDays uses it.', 'score is already a variable of the app. Pick another name, or use Set variable to change it.', 'Give this value a name.']);
});

test('the function\'s own text view reads them afresh', () => {
  const { project } = read(example), fn = project.functions[0];
  const same = readSheetEventText(project, { fn }, sheetEventText(project, { fn }));
  assert.deepEqual(same.errors, []);
  assert.match(readSheetEventText(project, { fn }, '# Function LateDays()\n- Return days').errors[0].message, /no variable called "days"/);
});

test('a computed value can use such a function, and knows what kind of answer it gives', () => {
  const { project, errors } = read(example, '- table hires: tool, dueBack, returnedOn, late (computed)\n  - computed late = LateDays(dueBack, returnedOn)\n\n  | tool | dueBack | returnedOn |\n  |---|---|---|\n  | Saw | 2027-05-03 | 2027-05-06 |\n');
  assert.deepEqual(errors, []);
  assert.equal(project.variables.find((v) => v.name === 'hires').table.fields.at(-1).type, 'number');
  const rt = new Runtime(project); rt.start(); rt.tick();
  assert.equal(rt.globals.get('hires')[0].late, 3);
});
