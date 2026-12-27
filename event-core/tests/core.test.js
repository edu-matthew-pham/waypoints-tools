// event-core's own tests: the engine with a tiny made-up catalog (tiny-catalog.js), so they prove it depends on neither
// App Builder nor Site Builder.  Run: node --test event-core/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LampRuntime, CATALOG, ev, project, lamp } from './tiny-catalog.js';
import { EventRuntime } from '../runtime.js';
import { validateSheet, CALL, RETURN } from '../events.js';
import { sharedEventsFor } from '../shared.js';
import { missingObjectNotes, givesValue } from '../functions.js';
import { fillTemplate, eventLines, compile, fits } from '../event-text.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const CORE = resolve(HERE, '..');

test('event-core imports only itself (no tool, no DOM)', () => {
  for (const name of readdirSync(CORE).filter((f) => f.endsWith('.js'))) {
    const src = readFileSync(join(CORE, name), 'utf8');
    for (const m of src.matchAll(/from\s*['"]([^'"]+)['"]/g)) assert.match(m[1], /^\.\/[\w-]+\.js$/, `${name} imports ${m[1]}`);
    assert.doesNotMatch(src, /\b(document|window)\./, `${name} touches the DOM`);
  }
});

test('the engine needs a catalog', () => {
  assert.throws(() => new EventRuntime(project()), /needs a catalog/);
});

test('start, a click trigger picking its copy, variables and formulas', () => {
  const p = project({
    variables: [{ name: 'count', value: 0 }],
    objects: [lamp('Lamp', 2), lamp('Switch')],
    events: [
      ev([{ type: 'starts' }], [{ type: 'set', var: 'count', value: '10' }]),
      ev([{ type: 'flipped', target: 'Lamp' }], [{ type: 'light', target: 'Lamp' }, { type: 'set', var: 'count', value: 'count + 1' }]),
    ],
  });
  const rt = new LampRuntime(p);
  rt.start();
  assert.equal(rt.getVar('count'), 10);
  rt.click('Lamp1');
  assert.deepEqual(rt.instancesOf('Lamp').map((i) => i.props.on), [false, true], 'only the clicked copy is picked');
  assert.equal(rt.getVar('count'), 11);
  assert.equal(p.variables[0].value, 0, 'a run never changes the project');
});

test('Else, Or, sub-events and picking conditions', () => {
  const p = project({
    variables: [{ name: 'n', value: 0 }, { name: 'out', value: '' }],
    objects: [lamp('Lamp', 3)],
    events: [
      ev([{ type: 'compare', left: 'n', op: '>', right: '5' }], [{ type: 'set', var: 'out', value: '"big"' }]),
      ev([], [{ type: 'set', var: 'out', value: '"small"' }], { else: true }),
      ev([{ type: 'compare', left: 'n', op: '=', right: '1' }, { type: 'compare', left: 'n', op: '=', right: '2' }], [{ type: 'label', target: 'Lamp', value: '"or ran"' }], { or: true }),
    ],
  });
  const rt = new LampRuntime(p);
  rt.start(); rt.tick();
  assert.equal(rt.getVar('out'), 'small');
  rt.setVar('n', 9); rt.tick();
  assert.equal(rt.getVar('out'), 'big');
  rt.setVar('n', 2); rt.tick();
  assert.deepEqual(rt.instancesOf('Lamp').map((i) => i.props.label), ['or ran', 'or ran', 'or ran']);

  // a picking condition: only the lamps that are on get labelled, in a sub-event
  const q = project({ objects: [lamp('Lamp', 3)], events: [ev([{ type: 'starts' }], [], { children: [ev([{ type: 'isOn', target: 'Lamp' }], [{ type: 'label', target: 'Lamp', value: '"on"' }])] })] });
  q.screens[0].objects[0].instances[1].on = true;
  const r2 = new LampRuntime(q);
  r2.start();
  assert.deepEqual(r2.instancesOf('Lamp').map((i) => i.props.label), ['', 'on', '']);
});

test('loops give item and index; Trigger once; keys; timers on app time', () => {
  const p = project({
    variables: [{ name: 'L', value: ['a', 'b'] }, { name: 'out', value: '' }, { name: 'ticks', value: 0 }, { name: 'k', value: 0 }],
    events: [
      ev([{ type: 'starts' }], [], { children: [ev([{ type: 'forEach', list: 'L' }], [{ type: 'set', var: 'out', value: 'out & index & item' }])] }),
      ev([{ type: 'repeat', count: '3' }, { type: 'once' }], [{ type: 'set', var: 'ticks', value: 'ticks + 1' }]),
      ev([{ type: 'keyDown', key: 'A' }], [{ type: 'set', var: 'k', value: 'k + 1' }]),
      ev([{ type: 'every', seconds: '1' }], [{ type: 'add', value: '"t"', list: 'L' }]),
    ],
  });
  const rt = new LampRuntime(p);
  rt.start();
  assert.equal(rt.getVar('out'), '0a1b');
  rt.tick(); rt.tick();
  assert.equal(rt.getVar('ticks'), 1, 'Trigger once: once while true, per event');
  rt.key('a', true); rt.key('a', true); rt.key('a', false);
  assert.equal(rt.getVar('k'), 1, '"a" and "A" are one key; holding fires once');
  rt.advance(2500);
  assert.deepEqual(rt.getVar('L'), ['a', 'b', 't', 't']);
});

test('functions: parameters, return values, objects matched by name', () => {
  const p = project({
    variables: [{ name: 'total', value: 0 }],
    functions: [{ id: 'f1', name: 'Double', params: ['x'], events: [ev([], [{ type: RETURN, value: 'x * 2' }])] }],
    events: [ev([{ type: 'starts' }], [{ type: 'set', var: 'total', value: 'Double(21)' }])],
  });
  const rt = new LampRuntime(p);
  rt.start();
  assert.equal(rt.getVar('total'), 42);
  assert.ok(givesValue(p.functions[0]));
  // a function mentioning an object the calling screen lacks: noted, and skipped quietly when run
  p.functions.push({ id: 'f2', name: 'Glow', params: [], events: [ev([], [{ type: 'light', target: 'Lamp' }])] });
  p.screens[0].events.push(ev([{ type: 'starts' }], [{ type: CALL, fn: 'Glow', args: {} }]));
  p.screens.push({ id: 's2', name: 'Other', objects: [lamp('Lamp')], events: [] });
  const notes = missingObjectNotes(CATALOG, p, p.functions[1]);
  assert.match(notes[0].message, /Home has no Lamp/);
  const r2 = new LampRuntime(p); r2.start();
  assert.deepEqual(r2.errors, []);
});

test('the All screens sheet runs where its objects are', () => {
  const shared = ev([{ type: 'flipped', target: 'Lamp' }], [{ type: 'light', target: 'Lamp' }]);
  const p = project({ allScreens: [shared], screens: [{ id: 'a', name: 'A', objects: [lamp('Lamp')], events: [] }, { id: 'b', name: 'B', objects: [], events: [] }] });
  assert.equal(sharedEventsFor(CATALOG, p, p.screens[0]).length, 1);
  assert.equal(sharedEventsFor(CATALOG, p, p.screens[1]).length, 0);
  const rt = new LampRuntime(p); rt.start(); rt.click('Lamp0');
  assert.equal(rt.instancesOf('Lamp')[0].props.on, true);
});

test('problems are reported, not thrown, and "Did you mean" helps', () => {
  const p = project({ variables: [{ name: 'Minutes', value: 0 }], events: [ev([{ type: 'starts' }], [{ type: 'set', var: 'Minutes', value: 'Minuts + 1' }, { type: 'nope' }])] });
  const rt = new LampRuntime(p); rt.start();
  assert.deepEqual(rt.errors.map((e) => e.message), ['There\'s no variable called "Minuts". Did you mean Minutes?', 'Unknown action "nope"']);
});

test('sheet checks: triggers, Else, Or and Return in the right places', () => {
  const msgs = validateSheet(CATALOG, [
    ev([{ type: 'starts' }]),
    ev([], [], { else: true }),
    ev([{ type: 'compare', left: '1', op: '=', right: '1' }], [{ type: RETURN, value: '1' }], { children: [ev([{ type: 'starts' }])] }),
  ]).map((m) => m.message);
  assert.ok(msgs.includes('Else needs a normal (non-trigger) event right above it.'));
  assert.ok(msgs.includes('Set return value only works inside a function.'));
  assert.ok(msgs.includes("Triggers can't go in sub-events. Only After can."));
});

test('After under an event waits from there, with the copies it had', () => {
  const after = (secs, actions, extra) => ev([{ type: 'after', seconds: String(secs) }], actions, extra);
  const set = (v, value) => ({ type: 'set', var: v, value }), more = set('N', 'N + 1');
  const run = (events, extra = {}) => { const rt = new LampRuntime(project({ objects: [lamp('Lamp', 3)], variables: [{ name: 'N', value: 0 }, { name: 'M', value: 0 }, { name: 'L', value: [] }], events, ...extra })); rt.start(); return rt; };
  const flip = (children, acts = []) => ev([{ type: 'flipped', target: 'Lamp' }], acts, { children });
  const on = (rt) => rt.instancesOf('Lamp').map((i) => i.props.on);

  // each click has its own wait, for its own copy, and nothing above it pauses
  let rt = run([flip([after(2, [{ type: 'light', target: 'Lamp' }]), ev([], [more])])]);
  rt.advance(5000); rt.click('Lamp1'); assert.equal(rt.getVar('N'), 1, 'what comes after it runs straight away');
  rt.advance(1000); rt.click('Lamp2');
  rt.advance(900); assert.deepEqual(on(rt), [false, false, false]);
  rt.advance(100); assert.deepEqual(on(rt), [false, true, false]);
  rt.advance(1000); assert.deepEqual(on(rt), [false, true, true]);
  assert.equal(rt.hasTimers, false, 'finished waits are dropped');

  // values and checks are read when the time is up; Else never follows a wait
  rt = run([flip([ev([{ type: 'after', seconds: '1' }, { type: 'compare', left: 'M', op: '=', right: '5' }], [more]), ev([], [set('M', '99')], { else: true })])]);
  rt.click('Lamp0'); rt.setVar('M', 5); rt.advance(1000); assert.deepEqual([rt.getVar('N'), rt.getVar('M')], [1, 5]);

  // side by side they both count from the click; one inside another counts from it, even in one big step
  const log = (x) => ({ type: 'add', list: 'L', value: x });
  rt = run([flip([after(2, [log('"b"')], { children: [after(1, [log('"d"')])] }), after(1, [log('"a"')]), after(2.5, [log('"c"')])])]);
  rt.click('Lamp0'); rt.advance(10000); assert.deepEqual(rt.getVar('L'), ['a', 'b', 'c', 'd']);

  // a loop's rounds keep their item, and the first can wait 0 seconds
  rt = run([ev([{ type: 'starts' }], [], { children: [ev([{ type: 'repeat', count: '3' }], [], { children: [after('index', [log('index')])] })] })]);
  rt.advance(1000); assert.deepEqual(rt.getVar('L'), [0, 1]); rt.advance(1000); assert.deepEqual(rt.getVar('L'), [0, 1, 2]);

  // a copy that has gone is skipped, and changing screen drops the waits
  rt = run([flip([after(1, [{ type: 'light', target: 'Lamp' }, more])])]);
  rt.click('Lamp0'); rt.destroy({ picked: new Map([['Lamp', [rt.byId.get('Lamp0')]]]) }, 'Lamp'); rt.advance(1000);
  assert.deepEqual([on(rt), rt.getVar('N'), rt.errors], [[false, false], 1, []]);
  rt.click('Lamp1'); rt.goTo('s1'); rt.key('x', true); rt.advance(5000); assert.equal(rt.getVar('N'), 1);

  // once for each stretch under Once while; refused under a check that's looked at every tick
  const check = [{ type: 'compare', left: 'M', op: '=', right: '1' }];
  rt = run([ev([...check, { type: 'once' }], [], { children: [after(1, [more])] })]);
  rt.setVar('M', 1); for (let i = 0; i < 9; i++) { rt.advance(500); rt.tick(); } assert.equal(rt.getVar('N'), 1);
  const bad = [ev(check, [], { children: [after(1, [more])] })];
  rt = run(bad); rt.setVar('M', 1); rt.tick(); rt.tick(); rt.advance(5000);
  assert.equal(rt.getVar('N'), 0); assert.match(rt.errors[0].message, /new wait many times a second/);
  const says = (events, ...more) => validateSheet(CATALOG, events, ...more).map((x) => x.message).join();
  assert.match(says(bad), /new wait many times a second/);
  assert.equal(says([flip([after(1, [], { children: [after(1, [])] })]), ev([...check, { type: 'once' }], [], { children: [ev([], [], { children: [after(1, [])] })] })]), '');
  assert.match(says([flip([ev([{ type: 'every', seconds: '1' }])])]), /Every can't go in a sub-event/);
  assert.match(says([after(1, [])], 0, [], false, true), /A function can't wait/);
  assert.match(says([flip([after(1, []), ev([], [], { else: true })])]), /Else needs/);
});

test('event text: a line from its template, read back by the same template, and sheets as headings', () => {
  const item = { type: 'label', target: 'Lamp', value: '"hi"' };
  const line = fillTemplate(CATALOG.actions.label, item, (prm, v) => String(v));
  assert.equal(line, 'Lamp.label = "hi"');
  const back = fits(compile(CATALOG.actions.label.text), 'Lamp.label="hi"', () => true);
  assert.ok(back.some((f) => f.target === 'Lamp' && f.value === '"hi"'), 'spaces next to signs are optional');
  const text = (kind, it) => fillTemplate(CATALOG[kind === 'cond' ? 'conditions' : 'actions'][it.type], it, (prm, v) => String(v));
  const lines = eventLines([ev([{ type: 'flipped', target: 'Lamp' }], [item], { children: [ev([{ type: 'isOn', target: 'Lamp' }]), ev([], [], { else: true })] })], text);
  assert.deepEqual(lines, ['## Lamp flipped', '- Lamp.label = "hi"', '### Lamp.on', '### Else']);
});

test('rows from outside: loadRows replaces a table, fires for that table only, and leaves the same rows alone', () => {
  const table = (name) => ({ name, table: { fields: [{ name: 'n', type: 'number' }] }, value: [{ n: 0 }] });
  const p = project({ variables: [table('Tides'), table('Other'), { name: 'Times', value: 0 }],
    events: [ev([{ type: 'arrived', table: 'Tides' }], [{ type: 'set', var: 'Times', value: 'Times + 1' }])] });
  const rt = new LampRuntime(p); rt.start();
  const rows = [{ n: 2 }, { n: 1 }];
  assert.equal(rt.loadRows('Tides', rows), true);
  assert.deepEqual(rt.globals.get('Tides'), rows);
  assert.equal(rt.globals.get('Times'), 1);
  rt.tableChange('Tides', (t) => t.reverse()); // a sort
  assert.deepEqual(rows, [{ n: 2 }, { n: 1 }], 'the rows given are copied');
  const version = rt.version;
  assert.equal(rt.loadRows('Tides', rows), false);
  assert.deepEqual(rt.globals.get('Tides'), [{ n: 1 }, { n: 2 }], 'the same rows again: still sorted');
  assert.equal(rt.globals.get('Times'), 2, 'but it did load');
  assert.equal(rt.version, version + 1, 'only the event changed anything');
  rt.loadRows('Other', [{ n: 5 }]);
  assert.equal(rt.globals.get('Times'), 2);
  assert.throws(() => rt.loadRows('Times', []), /no table called/);
  assert.deepEqual(p.variables[0].value, [{ n: 0 }], 'the project is untouched');
  rt.start();
  assert.equal(rt.loadRows('Tides', rows), true, 'a restart begins again');
});

test('not keeps the copies that don\'t match, alone, after another check and with or', () => {
  const on = { type: 'isOn', target: 'Lamp' }, off = { ...on, not: true };
  const run = (conds, extra) => {
    const p = project({ variables: [{ name: 'n', value: 1 }], objects: [lamp('Lamp', 3)], events: [ev(conds, [{ type: 'label', target: 'Lamp', value: '"hit"' }], extra)] });
    p.screens[0].objects[0].instances[1].on = true;
    const rt = new LampRuntime(p); rt.start(); rt.tick();
    assert.deepEqual(rt.errors, []);
    return rt.instancesOf('Lamp').map((i) => (i.props.label ? 1 : 0)).join('');
  };
  const n = (right, not) => ({ type: 'compare', left: 'n', op: '=', right, ...(not ? { not } : {}) });
  assert.equal(run([on]), '010');
  assert.equal(run([off]), '101');
  assert.equal(run([n('2', true), off]), '101');
  assert.equal(run([n('1', true), off]), '000');
  assert.equal(run([on, off]), '000', 'nothing is both');
  assert.equal(run([on, off], { or: true }), '111');
});

test('or after a trigger: the trigger has to happen, and any one of the rest is enough', () => {
  const run = (a, b, flipped = true) => {
    const is = (right) => ({ type: 'compare', left: 'n', op: '=', right });
    const p = project({ variables: [{ name: 'n', value: 1 }, { name: 'hits', value: 0 }], objects: [lamp('Lamp')],
      events: [ev([{ type: 'flipped', target: 'Lamp' }, is(a), is(b)], [{ type: 'set', var: 'hits', value: 'hits + 1' }], { or: true })] });
    const rt = new LampRuntime(p); rt.start(); rt.tick();
    if (flipped) rt.click('Lamp0');
    rt.tick();
    assert.deepEqual(rt.errors, []);
    return rt.getVar('hits');
  };
  assert.equal(run('1', '2'), 1);
  assert.equal(run('2', '1'), 1);
  assert.equal(run('2', '3'), 0, 'none of them is true');
  assert.equal(run('1', '1', false), 0, 'the trigger never happened');
});

test('not: a formula that fails is still an error, and a trigger can\'t have it', () => {
  const p = project({ variables: [{ name: 'n', value: 1 }], events: [ev([{ type: 'compare', left: 'gone', op: '=', right: '1', not: true }], [{ type: 'set', var: 'n', value: '2' }])] });
  const rt = new LampRuntime(p); rt.start(); rt.tick();
  assert.deepEqual([rt.getVar('n'), rt.errors.length], [1, 1]);
  assert.match(validateSheet(CATALOG, [ev([{ type: 'starts', not: true }])])[0].message, /not can only go in front of a plain condition/);
});
