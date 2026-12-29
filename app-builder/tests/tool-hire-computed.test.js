// The saved tool hire app (an AI's, tests/evals/plans/replies/sonnet-2.70.0) beside the same app with computed values:
// every use of it has to give the same words and the same lists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readEventText } from '../src/core/event-text-read.js';
import { Runtime } from '../src/core/runtime.js';

const file = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const before = file('./evals/plans/replies/sonnet-2.70.0/tool-hire-late.app.md').split('```markdown\n')[1].split('```')[0], after = file('./fixtures/tool-hire-computed.events.md');

function app(text) {
  const { project, errors } = readEventText(text);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project, { random: () => 0, now: () => new Date('2027-05-08T10:00:00').getTime() });
  rt.start?.(); rt.tick();
  const one = (name) => rt.instancesOf(name)[0];
  return { rt, one, click: (n) => { rt.click(one(n).id); rt.tick(); }, type: (n, v) => { rt.typeInto(one(n).id, v); rt.tick(); },
    seen: () => ({ home: ['LateTodayText', 'TotalLateFeesText', 'DaysLateText', 'LateFeeText'].map((n) => one(n)?.props.text), rows: rt.tableOf('hires').map((r) => ({ ...r })),
      errors: rt.errors, screen: rt.screen?.name }) };
}

test('the tool hire app gives the same answers with computed values', () => {
  const a = app(before), b = app(after);
  const both = (what, fn) => { fn(a); fn(b); assert.deepEqual(b.seen(), a.seen(), what); return b.seen(); };
  both('at the start', () => {});
  const day = both('another day to count up to', (x) => x.type('CountUpToInput', '2027-05-12'));
  assert.deepEqual(day.home.slice(0, 2), ['Late today: 2', 'Total late fees: $165.00']);
  both('a new hire', (x) => x.click('NewHireButton'));
  for (const [n, v] of [['ToolInput', 'Ladder'], ['WhoInput', 'Ana'], ['DueBackInput', '2027-05-01'], ['ReturnedOnInput', '2027-05-04']]) both(`${n} typed`, (x) => x.type(n, v));
  assert.deepEqual(b.seen().home.slice(2), ['Days late: 3', 'Late fee: $45.00']);
  const saved = both('saved', (x) => x.click('SaveButton'));
  assert.deepEqual([saved.rows[2].status, saved.home[1]], ['returnedLate', 'Total late fees: $210.00']);
  both('cleared, so today again', (x) => x.type('CountUpToInput', ''));
});

test('fewer lines of events, though the formulas are lines too', () => {
  // headings and actions, without notes, objects or data: [in events and functions, in computed values]
  const lines = (text) => { let on = ''; const n = [0, 0]; for (const l of text.split('\n')) { if (/^# /.test(l)) on = /^# Computed/.test(l) ? 'c' : /^# Function/.test(l) ? 'e' : ''; else if (/^##/.test(l) && !on) on = 'e'; if (/^\s*- computed /.test(l)) n[1]++; else if (on && /^(#|- )/.test(l)) n[on === 'c' ? 1 : 0]++; } return n; };
  assert.deepEqual([lines(before), lines(after)], [[81, 0], [70, 18]]);
});

test('what the AI instructions show for computed values reads and works', () => {
  const { project, errors } = readEventText(`# App Jobs

- event text: 3
- variable countUpTo = "2027-05-12"
- variable feePerDay = 15
- table hires: tool, dueBack, returnedOn, daysLate (computed), lateFee (computed)
  - computed lateFee = daysLate * feePerDay

  | tool | dueBack | returnedOn |
  |---|---|---|
  | Saw | 2027-05-10 |  |

- table jobs: id (number), title
- computed totalFees = sum(hires, "lateFee")
- computed nextId

# Computed hires.daysLate
- until = returnedOn
## returnedOn == ""
- until = countUpTo
## Always
- days = daysBetween(dueBack, until)
- Return max(0, days)

# Computed nextId
## count(jobs) == 0
- Return 1
## Else
- Return max(jobs, "id") + 1

# Screen Home

- AddButton: button "Add"

## AddButton clicked
- Add row to jobs: id = nextId, title = "New"
`);
  assert.deepEqual(errors, []);
  const rt = new Runtime(project, { random: () => 0 });
  rt.start(); rt.tick();
  assert.equal(rt.getVar('totalFees'), 30);
  for (let i = 0; i < 3; i++) { rt.click(rt.instancesOf('AddButton')[0].id); rt.tick(); }
  assert.deepEqual(rt.tableOf('jobs').map((r) => r.id), [1, 2, 3]);
});
