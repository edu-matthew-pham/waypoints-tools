// max, min and average of a list or a table's field, round to decimal places (event-core/expr.js), and Show the steps
// (core/function-steps.js), which opens each one up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, parse, check, fmt, FUNCTION_HELP } from '../../event-core/expr.js';
import { stepsFor } from '../src/core/function-steps.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { tableToCsv } from '../src/core/export.js';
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

// ---------- blanks (2.25.0): a number cell nobody has filled in ----------
const GAPS = '- table Rain: day, mm (number)\n\n  | day | mm |\n  |---|---|\n  | Mon |  |\n  | Tue | 4 |\n  | Wed | 0 |\n  | Thu | 8 |\n';
const MINUS = GAPS.replace('| 4 |', '| -4 |').replace('| 0 |', '| -2 |').replace('| 8 |', '| -8 |');

test('a blank is left out of max, min and average, and a 0 someone typed counts', () => {
  assert.equal(run(GAPS, '"{average(Rain, "mm")} {min(Rain, "mm")} {max(Rain, "mm")}"'), '4 0 8');
  assert.equal(run(MINUS, '"{max(Rain, "mm")}"'), '-2'); // not the blank
  assert.equal(run(GAPS, '"{sum(Rain, "mm")} {count(Rain)}"'), '12 4'); // as before
});

test('only blanks: it says so', () => {
  VARS.Blank = [{ mm: null }]; VARS.Empty = ['', null];
  says('average(Blank, "mm")', /^Blank has only blanks in mm, so it has no average\.$/);
  says('max(Empty)', /^Empty has only blanks, so it has no biggest number\.$/);
});

test('elsewhere a blank works as it does in a spreadsheet: 0 in a sum, nothing in words', () => {
  assert.equal(run(GAPS, '"[{Rain[0].mm}] {Rain[0].mm + 1} {round(Rain[0].mm)} {len(Rain[0].mm)}"'), '[] 1 0 0');
  assert.equal(run(GAPS, 'if(Rain[0].mm == 0, "same as 0", "no")'), 'same as 0');
  assert.equal(run(GAPS, 'if(Rain[0].mm == "", "blank", "no")'), 'blank');
  assert.equal(run(GAPS, 'if(Rain[2].mm == "", "blank", "a 0")'), 'a 0');
  assert.equal(run(GAPS, 'if(Rain[0].mm < 1, "under 1", "no")'), 'under 1');
});

const after = (top, actions) => {
  const { project, errors } = readEventText(`# App A\n- variable n = 5\n${top}\n# Screen Home\n- Box: text input ""\n\n## Screen starts\n${actions}\n`);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project); rt.start(); assert.deepEqual(rt.errors, []);
  return rt;
};
test('actions: an empty box is a blank, a field left out is 0, a variable is never blank, and += starts from 0', () => {
  const rt = after(GAPS, '- Add row to Rain: day = "Fri", mm = Box.text\n- Add row to Rain: day = "Sat"\n- n = Rain[0].mm\n- Rain[0].mm += 3\n- Rain[1].mm = ""');
  assert.deepEqual(rt.globals.get('Rain').map((r) => r.mm), [3, null, 0, 8, null, 0]);
  assert.equal(rt.globals.get('n'), 0);
});
test('sorting puts blanks last, either way', () => {
  assert.deepEqual(after(GAPS, '- Sort Rain by mm').globals.get('Rain').map((r) => r.mm), [0, 4, 8, null]);
  assert.deepEqual(after(GAPS, '- Sort Rain by mm: order = "down"').globals.get('Rain').map((r) => r.mm), [8, 4, 0, null]);
});
test('a blank is still a blank in event text, a CSV file and a saved project', () => {
  const { project } = readEventText(`# App A\n${GAPS}\n# Screen Home\n`), rows = (p) => p.variables[0].value;
  assert.deepEqual(rows(readEventText(eventText(project)).project), rows(project));
  assert.deepEqual(rows(JSON.parse(JSON.stringify(project))), rows(project));
  assert.equal(tableToCsv(['day', 'mm'], rows(project)), 'day,mm\r\nMon,\r\nTue,4\r\nWed,0\r\nThu,8\r\n');
});
test('Show the steps leaves blanks out too, when the table has some', () => {
  for (const top of [GAPS, MINUS]) for (const name of ['max', 'min', 'sum', 'average']) {
    const rows = readEventText(`# App A\n${top}\n# Screen Home\n`).project.variables[0].value;
    const { vars, text } = stepsFor(name, { start: { Rain: rows }, tables: ['Rain'] }), fn = /# Function (\w+)/.exec(text)[1];
    assert.equal(/ where row\.mm != ""/.test(text), name !== 'sum');
    assert.equal(run(`${vars.map(([n, v]) => `- variable ${n} = ${v}`).join('\n')}\n${top}\n${text}\n`, `"{${fn}()}"`), run(top, `"{${name}(Rain, "mm")}"`), name);
  }
});
