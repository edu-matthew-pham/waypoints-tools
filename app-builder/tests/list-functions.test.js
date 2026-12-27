// max, min and average of a list or a table's field, round to decimal places (event-core/expr.js), and Show the steps
// (core/function-steps.js), which opens each one up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, parse, check, fmt, FUNCTION_HELP } from '../../event-core/expr.js';
import { stepsFor } from '../src/core/function-steps.js';
import { readEventText } from '../src/core/event-text-read.js';
import { nameProblem } from '../src/core/rename.js';
import { Runtime } from '../src/core/runtime.js';

const VARS = {
  Scores: [3, 8, 5], Cold: [-4, -9], None: [], Typed: ['3', 10, ' 7 '], Gaps: [4, '', 8], Words: ['cat', 'dog'], Mixed: [3, 'cat'],
  Trials: [{ name: 'a', time: 4 }, { name: 'b', time: 9.5 }], lives: 3,
};
const env = { getVar: (n) => VARS[n], getProp: () => undefined, random: () => 0 };
const val = (src) => evaluate(parse(src), env);
const says = (src, re) => assert.throws(() => val(src), (e) => e.name === 'ExprError' && re.test(e.message), src);

test('max, min and average of a list', () => {
  assert.deepEqual(['max(Scores)', 'min(Scores)', 'max(Cold)', 'min(Cold)'].map(val), [8, 3, -4, -9]);
  assert.equal(fmt(val('average(Scores)')), '5.333333');
  assert.equal(val('max([2, 6, 4])'), 6);
  assert.deepEqual(VARS.Scores, [3, 8, 5]); // the list is left alone
});

test('and of one field of a table, and of the rows filter() gives', () => {
  assert.deepEqual(['max(Trials, "time")', 'min(Trials, "time")', 'average(Trials, "time")'].map(val), [9.5, 4, 6.75]);
  assert.equal(val('average(filter(Trials, "name", "a"), "time")'), 4);
});

test('max and min of numbers work as they did', () => {
  assert.deepEqual(['max(3, 8)', 'min(3, 8)', 'max(lives - 1, 0)', 'max(3, 8, 5)'].map(val), [8, 3, 2, 8]);
  says('max(3, "8")', /Maths needs numbers/);
});

test('numbers typed as text count, and a blank item is skipped', () => {
  assert.deepEqual(['max(Typed)', 'min(Typed)', 'average(Gaps)'].map(val), [10, 3, 6]);
});

test('they never guess: each problem says what to do', () => {
  says('max(None)', /^None is empty, so it has no biggest number\. Check that count\(None\) > 0 first\.$/);
  says('average(None)', /^None is empty, so it has no average\. Check/);
  says('average(filter(Trials, "name", "z"), "time")', /^The list is empty, so it has no average\.$/);
  says('max(Words)', /max\(\) needs numbers, but Words has "cat" in it/);
  says('average(Mixed)', /Mixed has "cat" in it/);
  says('max(Trials)', /Trials is a table, so say which field to use/);
  says('max(Trials, "tiem")', /There's no field "tiem"\. The fields are name, time/);
  says('max(Scores, "time")', /Scores is a list, so it has no fields\. Use max\(Scores\)/);
  says('max(lives)', /max\(\) needs a list, like max\(Scores\)/);
  says('max()', /max\(\) needs a list/);
  says('average(3, 8)', /average\(\) needs a list/);
  says('max(Trials, "time", 3)', /takes one list/);
});

test('round keeps decimal places, and whole numbers as before', () => {
  assert.deepEqual(['round(2.6)', 'round(-2.5)', 'round(5.333, 1)', 'round(1.005, 2)', 'round(-1.256, 2)', 'round(2, 2)', 'round(2.6, 0)'].map(val), [3, -2, 5.3, 1.01, -1.26, 2, 3]);
  assert.equal(val('round(0.00000012, 7)'), 1e-7);
  says('round(2.5, 1.5)', /0 to 10 decimal places/);
  says('round(2.5, -1)', /0 to 10 decimal places/);
  says('round()', /round\(\) needs/);
  says('round(1, 2, 3)', /round\(\) needs/);
});

const run = (top, value) => {
  const { project, errors } = readEventText(`# App A\n- list Scores = [3, 8, 5]\n- list Cold = [-4, -9]\n${top}\n# Screen Home\n- Show: text ""\n\n## Screen starts\n- Show.text = ${value}\n`);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project); rt.start();
  assert.deepEqual(rt.errors, []);
  return rt.instancesOf('Show')[0].props.text;
};

test("an app's own function or variable called average is still the one it uses", () => {
  assert.equal(run('\n# Function average(numbers)\n- Return 99\n', '"{average(Scores)}"'), '99');
  assert.equal(run('- variable average = 7\n', '"{average} {average(Scores) > 0}"'.replace(' {average(Scores) > 0}', '')), '7');
  assert.equal(run('', '"{round(average(Scores), 2)}"'), '5.33');
  assert.match(nameProblem('average', []), /built-in word/); // but a new one can't be made
});

test('the editor accepts them', () => {
  const scope = { vars: new Set(['Scores']), objects: new Map() };
  for (const src of ['max(Scores)', 'average(Scores)', 'round(average(Scores), 2)']) assert.equal(check(src, scope), null, src);
});

test('Show the steps: each does the same job as its function', () => {
  for (const list of ['Scores', 'Cold']) for (const name of ['max', 'min', 'sum', 'average']) {
    const { vars, text } = stepsFor(name, { start: { Words: ['a'], [list]: VARS[list] }, lists: ['Words', list] });
    const fn = /# Function (\w+)/.exec(text)[1];
    assert.equal(run(`${vars.map(([n, v]) => `- variable ${n} = ${v}`).join('\n')}\n\n${text}\n`, `"{${fn}()}"`), run('', `"{${name}(${list})}"`), `${name}(${list})`);
  }
  const table = '- table Rain: day, mm (number)\n\n  | day | mm |\n  |---|---|\n  | a | -4 |\n  | b | -9 |\n';
  for (const name of ['max', 'min', 'sum', 'average']) { // no list of numbers, so it goes through the table
    const { vars, text } = stepsFor(name, { start: { Rain: [{ day: 'a', mm: -4 }] }, tables: ['Rain'] }), fn = /# Function (\w+)/.exec(text)[1];
    assert.match(text, /For each row in Rain/);
    assert.equal(run(`- variable ${vars[0][0]} = 0\n${table}\n${text}\n`, `"{${fn}()}"`), run(table, `"{${name}(Rain, "mm")}"`), name);
  }
  assert.equal(run(`\n${stepsFor('round').text}\n`, '"{RoundTo2(5.333)}"'), '5.33');
});

test('Show the steps uses names that are free, and only for functions with steps worth seeing', () => {
  const { vars, text, notes } = stepsFor('max', { taken: ['biggest', 'FindBiggest'] });
  assert.deepEqual(vars, [['biggest2', 0]]);
  assert.match(text, /# Function FindBiggest2\(\)\n- biggest2 = Scores\[0\]/);
  assert.ok(notes.some((n) => /your own list/.test(n)));
  assert.equal(stepsFor('upper'), null);
  for (const name of ['max', 'min', 'sum', 'average', 'round']) assert.ok(FUNCTION_HELP[name] && stepsFor(name), name);
});
