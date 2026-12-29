import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';
import { renameField, renameFunction, renameVariable } from '../src/core/rename.js';
import { checkProject, pasteRows } from '../src/core/project.js';
import { computedIn } from '../../event-core/computed.js';
import { functionUsers } from '../src/core/functions.js';

const TEXT = `# App Tool hire

- event text: 3
- variable countUpTo = "2026-12-29"
- variable feePerDay = 15
- table hires: tool, dueBack, returnedOn, daysLate (computed), lateFee (computed), charged (computed)
  - computed lateFee = daysLate * feePerDay
  - computed charged = Rounded(lateFee)

  | tool | dueBack | returnedOn |
  |---|---|---|
  | Saw | 2026-12-26 |  |
  | Drill | 2026-12-20 | 2026-12-19 |

- computed totalLateFees = sum(hires, "lateFee")
- computed mood

---

# Computed hires.daysLate

- until = returnedOn

## returnedOn == ""
- until = countUpTo

## Always
// never below 0
- days = daysBetween(dueBack, until)

## days < 0
- Return 0

## Else if days > 100

### returnedOn == ""
- Return 100

### Else
- Return days

## Else
- Return days

---

# Computed mood

## totalLateFees > 0
- Return "Chase {count(filter(hires, "returnedOn", "x"))}"

## Else
- Return "All in"

---

# Function Rounded(x)

- Return round(x / 10) * 10

---

# Screen Home

- FeeText: text ""; x: 24; y: 24; width: 200; height: 40
- HireCards: cards; x: 24; y: 80; width: 300; height: 300; shows: hires; layout: "stack"
- Line: text "{row.tool}: {row.lateFee}"; x: 0; y: 0; width: 200; height: 40; in: HireCards
- BackButton: button "Back"; x: 24; y: 400; width: 100; height: 40

## Every tick
- FeeText.text = "{asMoney(totalLateFees)}"

## BackButton clicked
- hires[0].returnedOn = "2026-12-27"
- Add row to hires: tool = "Mower", dueBack = "2026-12-28", returnedOn = ""
`;
const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors.map((e) => `${e.line}: ${e.message}`), []); return r.project; };
const wrong = (from, to) => readEventText(TEXT.replace(from, to)).errors.map((e) => `${e.line}: ${e.message}`);
const start = (p) => { const rt = new Runtime(p); rt.start(); return rt; };

test('computed values read, and are written the same way again', () => {
  const p = read(TEXT), once = eventText(p);
  assert.ok(once.startsWith(TEXT.slice(0, TEXT.indexOf('# Function')).trimEnd()), once);
  assert.equal(eventText(read(once)), once);
  const saved = checkProject(JSON.parse(JSON.stringify(p)));
  assert.equal(eventText(saved), once, 'and a saved file keeps them');
  assert.deepEqual(p.variables[2].table.fields.map((f) => f.type), ['text', 'text', 'text', 'number', 'number', 'number']);
});

test('they work in a running app, on cards too', () => {
  const rt = start(read(TEXT));
  const lines = () => rt.instancesOf('Line').map((i) => rt.shownText?.(i) ?? i.props.text);
  assert.deepEqual(rt.tableOf('hires').map((r) => [r.daysLate, r.lateFee, r.charged]), [[3, 45, 50], [0, 0, 0]]);
  assert.equal(rt.getVar('mood'), 'Chase 0');
  assert.equal(rt.instancesOf('FeeText').length, 1);
  rt.tick();
  assert.equal(rt.instancesOf('FeeText')[0].props.text, '$45.00');
  assert.deepEqual(lines(), ['Saw: 45', 'Drill: 0']);
  rt.click(rt.instancesOf('BackButton')[0].id); rt.tick();
  assert.equal(rt.instancesOf('FeeText')[0].props.text, '$30.00');
  assert.deepEqual(lines(), ['Saw: 15', 'Drill: 0', 'Mower: 15']);
  rt.setVar('feePerDay', 2); rt.tick();
  assert.deepEqual(lines(), ['Saw: 2', 'Drill: 0', 'Mower: 2'], 'a variable they use changes every card');
  assert.deepEqual(rt.errors, []);
});

test('mistakes are said at the line they\'re on', () => {
  assert.deepEqual(wrong('daysLate * feePerDay', 'daysLate * feePerDy'), ['7: There\'s no column or variable called "feePerDy". Did you mean feePerDay?']);
  assert.match(wrong('  - computed lateFee = daysLate * feePerDay\n', '')[0], /^6: Nothing says how lateFee is worked out/);
  assert.match(wrong('- days = daysBetween(dueBack, until)', '- days = daysBetween(dueBack, untl)')[0], /^29: .*"untl"\. Did you mean until\?/);
  assert.match(wrong('- until = countUpTo', '- Go to Home')[0], /^25: A step is a name for a value/);
  assert.match(wrong('daysLate * feePerDay', 'daysLate * totalLateFees').join('\n'), /lateFee uses totalLateFees, and totalLateFees uses lateFee/);
  assert.match(wrong('- hires[0].returnedOn = "2026-12-27"', '- hires[0].lateFee = 3')[0], /lateFee is computed, so events can't change it/);
  assert.match(wrong('returnedOn = ""\n', 'returnedOn = "", lateFee = 3\n')[0], /lateFee is computed/);
  assert.match(wrong('- FeeText.text = ', '- totalLateFees = 3\n- FeeText.text = ')[0], /totalLateFees is computed/);
  assert.match(wrong('# Computed mood', '# Computed hire.mood').join('\n'), /no table called "hire"/);
});

test('other ways an AI may write them read too', () => {
  const p = read(TEXT.replace(', daysLate (computed), lateFee (computed), charged (computed)', ', lateFee (number, computed)').replace('| tool | dueBack | returnedOn |', '| tool | dueBack | returnedOn | lateFee |').replace('2026-12-26 |  |', '2026-12-26 |  | 99 |'));
  assert.deepEqual(p.variables[2].table.fields.map((f) => f.name), ['tool', 'dueBack', 'returnedOn', 'lateFee', 'charged', 'daysLate']);
  assert.equal(start(p).tableOf('hires')[0].lateFee, 45, 'a cell given for one is not used');
});

test('renaming follows into formulas and steps', () => {
  const p = read(TEXT);
  renameVariable(p, 'countUpTo', 'upTo'); renameVariable(p, 'hires', 'loans');
  renameField(p, 'loans', 'lateFee', 'fine'); renameField(p, 'loans', 'returnedOn', 'back'); renameFunction(p, 'Rounded', 'Tens');
  const text = eventText(p);
  for (const line of ['  - computed fine = daysLate * feePerDay', '  - computed charged = Tens(fine)', '- computed totalLateFees = sum(loans, "fine")', '- until = upTo', '## back == ""', '# Computed loans.daysLate', 'filter(loans, "back", "x")', '{row.fine}']) assert.ok(text.includes(line), line + '\n' + text);
  assert.equal(start(read(text)).getVar('totalLateFees'), 45);
  assert.deepEqual(functionUsers(p, 'Tens'), ['loans.charged']);
});

test('pasted rows skip a computed column', () => {
  const p = read(TEXT), t = p.variables[2];
  assert.equal(pasteRows(t, 'Axe\t2026-12-01\t2026-12-02', { row: 3 }).rows, 1);
  assert.equal(start(p).tableOf('hires')[2].daysLate, 1);
  assert.equal(computedIn(p).length, 5);
});
