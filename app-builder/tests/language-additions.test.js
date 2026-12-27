// Tests for Wave 1 language additions: tableAddTo (+=), Backspace in KEYS,
// today()/time(), whole-event OR blocks, and mixed and/or + parentheses in if().
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { sheetText } from '../src/core/sheet-text.js';
import { validateSheet } from '../src/core/catalog.js';
import { Runtime } from '../src/core/runtime.js';
import { evaluate, parse, check } from '../../event-core/expr.js';

test('tableAddTo (+=) updates table number cells and round-trips through Event Text', () => {
  const src = `# App TableAdd
- table Totals: name, amount (number)

  | name | amount |
  |---|---|
  | Food | 10 |

# Screen Home
- Go: button "Add"

## Go clicked
- Totals[0].amount += 5.5
`;
  const parsed = readEventText(src);
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parsed.notes, []);
  const rt = new Runtime(parsed.project);
  rt.start();
  rt.click(rt.instancesOf('Go')[0].id);
  assert.equal(rt.globals.get('Totals')[0].amount, 15.5);
  assert.deepEqual(rt.errors, []);

  const printed = eventText(parsed.project);
  assert.match(printed, /Totals\[0\]\.amount \+= 5\.5/);
  assert.deepEqual(readEventText(printed).errors, []);
});

test('Backspace key triggers Key Backspace pressed and round-trips', () => {
  const src = `# App BackspaceApp
- variable count = 0

# Screen Home
- Msg: text ""

## Key Backspace pressed
- count += 1
- Msg.text = "Back {count}"
`;
  const parsed = readEventText(src);
  assert.deepEqual(parsed.errors, []);
  const rt = new Runtime(parsed.project);
  rt.start();
  rt.key('Backspace', true);
  assert.equal(rt.instancesOf('Msg')[0].props.text, 'Back 1');
  assert.deepEqual(rt.errors, []);
  assert.match(eventText(parsed.project), /## Key Backspace pressed/);
});

test('today() and time() use deterministic clock in Runtime and validate 0 args', () => {
  const src = `# App ClockApp
# Screen Home
- Out: text ""

## Screen starts
- Out.text = "{today()} {time()}"
`;
  const parsed = readEventText(src);
  assert.deepEqual(parsed.errors, []);
  const fixed = new Date(2026, 11, 16, 9, 5, 0); // local 2026-12-16 09:05
  const rt = new Runtime(parsed.project, { clock: () => fixed });
  rt.start();
  assert.equal(rt.instancesOf('Out')[0].props.text, '2026-12-16 09:05');
  assert.deepEqual(rt.errors, []);
  assert.throws(() => evaluate(parse('today(1)'), { now: () => fixed }), /takes no values/);
});

test('whole-event OR blocks: runtime, picking union, Event Text round-trip, and guardrails', () => {
  const src = `# App OrTest
- variable a = 0
- variable b = 5
- variable hit = 0

# Screen Home
- Go: button "Go"
- Tile: button "A"; x: 10; y: 10; width: 60; height: 40
  - variable state = 1
  - copy "B"; x: 80; y: 10; variable state: 2
  - copy "C"; x: 150; y: 10; variable state: 3

## Go clicked
### a == 1 or b == 5
- hit += 1
### Tile.state == 1 or Tile.state == 3
- Tile.text = "OK"
`;
  const parsed = readEventText(src);
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parsed.notes, []);

  const rt = new Runtime(parsed.project);
  rt.start();
  rt.click(rt.instancesOf('Go')[0].id);
  assert.equal(rt.globals.get('hit'), 1);
  assert.deepEqual(rt.instancesOf('Tile').map((t) => t.props.text), ['OK', 'B', 'OK']);
  assert.deepEqual(rt.errors, []);

  const printed = eventText(parsed.project);
  assert.match(printed, /### a == 1 or b == 5/);
  assert.match(printed, /### Tile\.state == 1 or Tile\.state == 3/);
  assert.match(sheetText(parsed.project), /when Variable a = 1 or when Variable b = 5/);
  assert.deepEqual(readEventText(printed).errors, []);

  // Mixing and + or in one heading is rejected
  const mixed = readEventText(`# App BadOr\n- variable a = 1\n- variable b = 2\n- variable c = 3\n# Screen Home\n## a == 1 and b == 2 or c == 3\n- a = 0\n`);
  assert.ok(mixed.errors.some((e) => /Don’t mix "and" and "or"/.test(e.message)));

  // validateSheet bans a loop that isn't first, and triggerOnce, in OR events. A trigger can go first
  const warns = validateSheet([
    { id: 'e1', or: true, conds: [{ type: 'onStart' }, { type: 'compareVar', var: 'a', op: '=', value: '1' }], actions: [], children: [] },
    { id: 'e2', or: true, conds: [{ type: 'compareVar', var: 'a', op: '=', value: '1' }, { type: 'repeat', count: '3' }], actions: [], children: [] },
  ]);
  assert.ok(!warns.some((w) => w.id === 'e1'));
  assert.ok(warns.some((w) => /In an OR event a loop .* has to come first/.test(w.message)));
});

test('any of the conditions under a trigger: where, then or, and it reads back the same', () => {
  const app = (head) => `# App Any\n- variable a = 1\n- variable b = 2\n# Screen Home\n## ${head}\n- a = 0\n`;
  const read = readEventText(app('Screen starts where a == 1 or b == 5'));
  assert.deepEqual(read.errors, []);
  const ev = read.project.screens[0].events[0];
  assert.deepEqual([ev.or, ev.conds.map((c) => c.type)], [true, ['onStart', 'compareVar', 'compareVar']]);
  assert.match(eventText(read.project), /^## Screen starts where a == 1 or b == 5$/m);
  assert.deepEqual(validateSheet([ev]), []);
  assert.match(sheetText(read.project), /where when Variable a = 1 or when Variable b = 5/);
  // or never joins the trigger itself
  assert.match(readEventText(app('Screen starts or a == 1')).errors[0].message, /A trigger can’t be joined with "or"/);
  // all of them is still and
  assert.match(eventText(readEventText(app('Screen starts and a == 1 and b == 5')).project), /^## Screen starts and a == 1 and b == 5$/m);
});

test('mixed and/or with parentheses inside if() expressions (precedence, grouping, short-circuit)', () => {
  const run = (expr, vars) => evaluate(parse(expr), { getVar: (n) => vars[n], getProp: () => 0, random: () => 0 });

  // and binds tighter than or: true or (false and false) -> true
  assert.equal(run('if(a == 1 or b == 2 and c == 3, "yes", "no")', { a: 1, b: 0, c: 0 }), 'yes');
  // parentheses override: (true or false) and false -> false
  assert.equal(run('if((a == 1 or b == 2) and c == 3, "yes", "no")', { a: 1, b: 0, c: 0 }), 'no');
  assert.equal(run('if((a == 1 or b == 2) and c == 3, "yes", "no")', { a: 1, b: 0, c: 3 }), 'yes');
  // arithmetic grouping on left of comparison still works
  assert.equal(run('if((a + 1) == 2 and b > 0, "yes", "no")', { a: 1, b: 5 }), 'yes');
  // short-circuit prevents division by zero
  assert.equal(run('if(x == 0 or 10 / x > 2, "safe", "no")', { x: 0 }), 'safe');
  // static checker validates variables inside complex conds
  const scope = { vars: new Set(['a', 'b', 'c']), objects: new Map() };
  assert.equal(check('if((a == 1 or b == 2) and c == 3, "yes", "no")', scope), null);
  assert.match(check('if(a == 1 or missing == 2, "yes", "no")', scope), /no variable called "missing"/);
});

test('sum() sums lists and table fields, and indexOf matches exact row objects on filtered views', () => {
  const rows = [
    { title: 'A', amount: 10 },
    { title: 'A', amount: 25 },
    { title: 'B', amount: 5 },
  ];
  const env = { getVar: (n) => (n === 'Rows' ? rows : n === 'Nums' ? [2, 4, 6] : rows[1]), getProp: () => 0, random: () => 0 };
  assert.equal(evaluate(parse('sum(Nums)'), env), 12);
  assert.equal(evaluate(parse('sum(Rows, "amount")'), env), 40);
  assert.equal(evaluate(parse('sum(filter(Rows, "title", "A"), "amount")'), env), 35);
  assert.equal(evaluate(parse('indexOf(Rows, TargetRow)'), env), 1);
  assert.throws(() => evaluate(parse('sum()'), env), /sum\(\) needs/);
});
