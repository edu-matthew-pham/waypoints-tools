import test from 'node:test';
import assert from 'node:assert/strict';
import { EventRuntime } from '../runtime.js';
import { ExprError, evaluate, parse } from '../expr.js';
import { computedIn, computedProblems, hardToRead, planComputed, settleComputed, splitIntoSteps, usesOf, writeFormula, answerOf } from '../computed.js';

const expr = (name) => ({ name, type: 'expr' });
const catalog = {
  conditions: {
    onStart: { trigger: 'start', params: [] },
    is: { params: [expr('a'), expr('b')], test: (rt, ctx, c) => rt.evalExpr(c.a, ctx) === rt.evalExpr(c.b, ctx) },
  },
  actions: {
    setVar: { params: [{ name: 'var', type: 'variable' }, expr('value')], run: (rt, ctx, a) => rt.setVar(a.var, rt.evalExpr(a.value, ctx)) },
    setReturn: { params: [expr('value')], run: (rt, ctx, a) => rt.setReturn(ctx, rt.evalExpr(a.value, ctx)) },
  },
};
const LATE = [
  { set: 'until', to: 'returnedOn' },
  { if: 'returnedOn == ""', then: [{ set: 'until', to: 'countUpTo' }] },
  { set: 'days', to: 'daysBetween(dueBack, until)' },
  { if: 'days < 0', then: [{ return: '0' }] },
  { return: 'days' },
];
const hire = () => settleComputed({
  screens: [{ id: 's', name: 'Home', objects: [], events: [] }], allScreens: { events: [] }, functions: [],
  variables: [
    { name: 'countUpTo', value: '2026-12-29' }, { name: 'fee', value: 15 },
    { name: 'total', value: 0, computed: { f: 'sum(hires, "lateFee")' } },
    { name: 'hires', table: { fields: [{ name: 'item', type: 'text' }, { name: 'dueBack', type: 'text' }, { name: 'returnedOn', type: 'text' },
      { name: 'share', computed: { f: 'if(total == 0, 0, lateFee / total)' } }, { name: 'lateFee', computed: { f: 'daysLate * fee' } }, { name: 'daysLate', computed: { steps: LATE } }] },
      value: [{ item: 'Saw', dueBack: '2026-12-26', returnedOn: '' }, { item: 'Drill', dueBack: '2026-12-20', returnedOn: '2026-12-19' }, { item: 'Ladder', dueBack: '2026-12-01', returnedOn: '2026-12-02' }] },
  ],
});
const run = (project, extra = {}) => { const rt = new EventRuntime(project, { catalog, ...extra }); rt.start(); return rt; };
const col = (rt, name) => rt.tableOf('hires').map((r) => r[name]);
const scope = (p) => ({ vars: new Set(p.variables.map((v) => v.name)), objects: new Map([['DueInput', new Set(['text'])]]), functions: new Map(p.functions.map((f) => [f.name, f.params])), start: { vars: Object.fromEntries(p.variables.map((v) => [v.name, v.value])) } });

test('columns and variables are worked out from the start, in the order they need', () => {
  const rt = run(hire());
  assert.deepEqual(col(rt, 'daysLate'), [3, 0, 1]);
  assert.deepEqual(col(rt, 'lateFee'), [45, 0, 15]);
  assert.equal(rt.getVar('total'), 60);
  assert.deepEqual(col(rt, 'share'), [0.75, 0, 0.25], 'a share of the total uses the total, which uses another column: not a circle');
  assert.deepEqual(Object.keys(rt.tableOf('hires')[0]), ['item', 'dueBack', 'returnedOn', 'share', 'lateFee', 'daysLate'], 'in the table\'s own order');
  assert.deepEqual(rt.errors, []);
});

test('they follow every change: a variable, a cell, a new row, a row taken out', () => {
  const rt = run(hire());
  const row = rt.tableOf('hires')[0];
  rt.setVar('fee', 20);
  assert.equal(rt.getVar('total'), 80);
  assert.equal(rt.tableOf('hires')[0], row, 'the same row, so a card for it stays as it is');
  rt.tableChange('hires', (t) => { t[0] = { ...t[0], returnedOn: '2026-12-27' }; });
  assert.deepEqual(col(rt, 'lateFee'), [20, 0, 20]);
  rt.tableChange('hires', (t) => t.push({ item: 'Mower', dueBack: '2026-12-19', returnedOn: '' }));
  assert.equal(rt.getVar('total'), 240);
  rt.tableChange('hires', (t) => t.splice(3, 1));
  assert.equal(rt.getVar('total'), 40);
  rt.tableChange('hires', (t) => { t.length = 0; });
  assert.equal(rt.getVar('total'), 0);
});

test('only the rows that changed are worked out again', () => {
  const p = hire(), rt = run(p);
  col(rt, 'daysLate');
  let asked = 0;
  const item = rt.computed.order.find((i) => i.name === 'daysLate'), was = item.computed;
  item.computed = { steps: new Proxy(was.steps, { get: (t, k) => { if (k === Symbol.iterator) asked++; return Reflect.get(t, k); } }) };
  rt.tableChange('hires', (t) => { t[1] = { ...t[1], item: 'Big drill' }; });
  col(rt, 'daysLate');
  assert.equal(asked, 1);
});

test('events can\'t change one, and Reset variables leaves it alone', () => {
  const rt = run(hire());
  assert.throws(() => rt.setVar('total', 3), /total is computed, so events can't change it/);
  assert.throws(() => rt.toField('hires', 'lateFee', 3), /lateFee is computed/);
  rt.setVar('fee', 1); rt.resetVariables();
  assert.equal(rt.getVar('total'), 60);
});

test('two that use each other get a plain message and stay blank', () => {
  const p = hire();
  p.variables.find((v) => v.name === 'hires').table.fields.find((f) => f.name === 'lateFee').computed = { f: 'total * 2' };
  const said = computedProblems(p, scope(p)).map((x) => x.message);
  assert.ok(said.some((m) => /^(total uses lateFee, and lateFee uses total|lateFee uses total, and total uses lateFee)\. Change one/.test(m)), said.join('\n'));
  const rt = run(p);
  assert.equal(rt.getVar('total'), null);
  assert.equal(rt.errors.length, 2);
  p.variables.find((v) => v.name === 'total').computed = { f: 'total + 1' };
  assert.match(computedProblems(p, scope(p))[0].message, /total uses itself/);
});

test('a mistake in one row leaves a blank and is said once', () => {
  const p = hire(), t = p.variables.find((v) => v.name === 'hires');
  t.value[1].dueBack = 'soon';
  const rt = run(p);
  assert.deepEqual(col(rt, 'daysLate'), [3, null, 1]);
  rt.setVar('fee', 2); rt.getVar('total'); rt.setVar('fee', 3); rt.getVar('total');
  assert.equal(rt.errors.length, 1);
  assert.equal(rt.errors[0].count, 1);
  assert.match(rt.errors[0].message, /^hires\.daysLate, row 1: daysBetween\(\) needs a YYYY-MM-DD date/);
});

test('today\'s date is followed as the day changes', () => {
  const p = hire();
  p.variables.push({ name: 'due', value: '', computed: { f: 'addDays(today(), 7)' } });
  let day = new Date(2026, 11, 29);
  const rt = run(p, { clock: () => day });
  assert.equal(rt.getVar('due'), '2027-01-05');
  day = new Date(2026, 11, 30);
  assert.equal(rt.getVar('due'), '2027-01-06');
});

test('a function can give the answer, but one that does more is refused', () => {
  const p = hire();
  p.functions.push({ id: 'f', name: 'Fee', params: ['days'], events: [{ id: 'e', conds: [{ type: 'is', a: 'days', b: '0' }], actions: [{ type: 'setReturn', value: '0' }], children: [] }, { id: 'e2', conds: [], actions: [{ type: 'setReturn', value: '5 + days * fee' }], children: [] }] });
  const lateFee = p.variables.find((v) => v.name === 'hires').table.fields.find((f) => f.name === 'lateFee');
  lateFee.computed = { f: 'Fee(daysLate)' };
  const item = computedIn(p).find((i) => i.name === 'lateFee');
  assert.deepEqual([...usesOf(p, item).outer], ['var:fee'], 'what the function uses counts too');
  const rt = run(p);
  assert.deepEqual(col(rt, 'lateFee'), [50, 0, 20]);
  rt.setVar('fee', 1);
  assert.deepEqual(col(rt, 'lateFee'), [8, 0, 6]);
  assert.equal(settleComputed(p) && lateFee.type, 'number');
  p.functions[0].events[1].actions.unshift({ type: 'setVar', var: 'fee', value: '9' });
  assert.match(computedProblems(p, scope(p))[0].message, /Fee does more than give an answer/);
  assert.equal(run(p).getVar('fee'), 15, 'and it changes nothing if it runs anyway');
});

test('what\'s wrong is said in words', () => {
  const say = (f, on = 'lateFee') => { const p = hire(); computedIn(p).find((i) => i.name === on)[on === 'total' ? 'variable' : 'field'].computed = typeof f === 'string' ? { f } : { steps: f }; return computedProblems(p, scope(p))[0]?.message ?? ''; };
  assert.equal(say('daysLate * fee'), '');
  assert.equal(say('row.daysLate * fee'), '');
  assert.match(say('dayLate * fee'), /no column or variable called "dayLate"\. Did you mean daysLate\?/);
  assert.match(say('DueInput.text'), /can't read the screen, so it can't use DueInput\.text/);
  assert.match(say('random(6)'), /can't be random/);
  assert.match(say('index + 1'), /index is only for loops/);
  assert.match(say('row'), /Say which column/);
  assert.match(say(''), /Type a formula/);
  assert.match(say('daysLate', 'total'), /no variable called "daysLate"/);
  assert.match(say([{ set: 'fee', to: '1' }, { return: 'fee' }]), /already a variable called fee/);
  assert.match(say([{ set: 'item', to: '1' }, { return: 'item' }]), /already a column called item/);
  assert.match(say([{ if: 'daysLate > 1', then: [{ return: '1' }] }]), /can finish without an answer/);
  assert.equal(say([{ if: 'daysLate > 1', then: [{ return: '1' }], else: [{ return: '2' }] }]), '');
  assert.match(say([{ set: 'x', to: 'y' }, { return: 'x' }]), /called "y"/);
});

test('the kind of answer is worked out, and answers are never kept in the app', () => {
  const p = hire(), t = p.variables.find((v) => v.name === 'hires');
  t.table.fields.push({ name: 'says', computed: { f: 'if(daysLate > 0, "Late", "Fine")' } }, { name: 'day', computed: { f: 'dueBack' } });
  t.value[0].says = 'old';
  settleComputed(p);
  assert.deepEqual(t.table.fields.slice(3).map((f) => f.type), ['number', 'number', 'number', 'text', 'text']);
  assert.ok(!('says' in t.value[0]));
  assert.equal(run(p).tableOf('hires')[0].says, 'Late');
});

test('one long line splits into steps with the same answers', () => {
  const long = 'max(0, daysBetween(dueBack, if(returnedOn == "", countUpTo, returnedOn)))';
  assert.ok(hardToRead(long));
  for (const f of ['daysLate * fee', 'max(0, daysBetween(dueBack, today()))', 'if(total == 0, 0, lateFee / total)', 'sum(hires, "lateFee")']) assert.ok(!hardToRead(f), f);
  assert.equal(writeFormula(parse(long)), long);
  for (const f of ['"Hi {item}, {a + 1}"', '(1 + 2) * 3', '1 - (2 - 3)', '-(1 + 2)', 'if((a == 1 or b == 2) and c == 3, "x", "y")', 'hires[0].item']) assert.equal(writeFormula(parse(f)), f);
  const steps = splitIntoSteps(long);
  assert.deepEqual(steps, [
    { if: 'returnedOn == ""', then: [{ set: 'picked', to: 'countUpTo' }], else: [{ set: 'picked', to: 'returnedOn' }] },
    { set: 'days', to: 'daysBetween(dueBack, picked)' }, { return: 'max(0, days)' }]);
  const p = hire(), item = computedIn(p).find((i) => i.name === 'daysLate'), env = run(p).exprEnv({ picked: new Map(), loop: [] });
  for (const row of p.variables.at(-1).value) assert.equal(answerOf({ ...item, computed: { steps } }, env, row), answerOf({ ...item, computed: { f: long } }, env, row));
  assert.deepEqual(splitIntoSteps('if(a > 1, max(1, min(a, 2)), 0) + 1'), [{ if: 'a > 1', then: [{ set: 'least', to: 'min(a, 2)' }, { set: 'picked', to: 'max(1, least)' }], else: [{ set: 'picked', to: '0' }] }, { return: 'picked + 1' }]);
});

test('an app with none of these runs as it did', () => {
  const rt = new EventRuntime({ screens: [{ id: 's', name: 'Home', objects: [], events: [] }], variables: [{ name: 'a', value: 1 }] }, { catalog });
  rt.start();
  assert.equal(rt.computed, null);
  assert.deepEqual([...rt.globals], [['a', 1]]);
});
