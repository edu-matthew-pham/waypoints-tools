// Sums with dates, removing every row that matches, and a true or false value in if(...) (2.68.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { renameField } from '../src/core/rename.js';
import { evaluate, parse, check } from '../../event-core/expr.js';

const ROWS = '  | job | status | due | back | cost |\n  | --- | --- | --- | --- | --- |\n  | Fence | done | 2027-01-05 | 2027-01-09 | 40 |\n  | Gate | open | 2027-02-01 | 2027-01-30 | 60 |\n  | Shed | done |  |  | 90 |\n  | Deck | open | 2027-01-02 | 2027-01-02 |  |';
const APP = (lines) => `# App Jobs\n\n- event text: 3\n- size: phone\n- variable open = true\n- variable word = ""\n- table jobs: job, status, due, back, cost (number)\n${ROWS}\n\n---\n\n# Screen Home\n\n- GoButton: button "Go"; x: 16; y: 100; width: 200; height: 46\n\n## GoButton clicked\n${lines}\n`;
function run(lines) {
  const read = readEventText(APP(lines)), problems = [];
  assert.deepEqual(read.errors, []);
  const rt = new Runtime(read.project, { clock: () => new Date(2027, 0, 20, 9), hooks: { onError: (p) => problems.push(p.message ?? p) } });
  rt.start(); rt.tick(); rt.click(rt.instancesOf('GoButton')[0].id); rt.tick();
  return { rt, problems, project: read.project, left: rt.globals.get('jobs').map((r) => r.job).join(' ') };
}
const work = (src, vars = {}, more = {}) => evaluate(parse(src), { getVar: (n) => vars[n], random: () => 0, now: () => new Date(2027, 0, 20, 9), ...more });

test('days between two dates go by the calendar', () => {
  assert.equal(work('daysBetween("2027-01-05", "2027-01-12")'), 7);
  assert.equal(work('daysBetween("2027-01-12", "2027-01-05")'), -7);
  assert.equal(work('daysBetween("2028-02-28", "2028-03-01")'), 2); // a leap year
  assert.equal(work('daysBetween("2027-04-03", "2027-04-05")'), 2); // Sydney's clocks change on the 4th
  assert.equal(work('daysBetween("2027-01-18", today())'), 2);
  assert.equal(work('daysBetween("", today())'), null);
  assert.equal(work('max(0, daysBetween("", today()))'), 0);
  assert.throws(() => work('daysBetween("5/1/2027", today())'), /YYYY-MM-DD date.*"5\/1\/2027"/);
  assert.throws(() => work('daysBetween("2027-02-30", today())'), /YYYY-MM-DD/);
  assert.throws(() => work('daysBetween(today())'), /two dates, the start first/);
});

test('adding days to a date', () => {
  assert.equal(work('addDays("2027-01-25", 14)'), '2027-02-08');
  assert.equal(work('addDays("2027-01-05", -7)'), '2026-12-29');
  assert.equal(work('addDays("2027-10-02", 1)'), '2027-10-03');
  assert.equal(work('addDays("", 3)'), '');
  assert.throws(() => work('addDays(today(), 1.5)'), /whole number of days/);
  assert.throws(() => work('addDays(today(), 99999999)'), /can't go as far/);
});

test('an app\u2019s own function with one of the new names is still the one it uses', () => {
  const own = { hasFunction: () => true, call: (name, values) => `${name}:${values.join('/')}` };
  assert.equal(work('daysBetween("a", "b")', {}, own), 'daysBetween:a/b');
  assert.equal(work('addDays("a", 1)', {}, own), 'addDays:a/1');
  const read = readEventText(APP('- word = daysBetween(3)') + '\n---\n\n# Function daysBetween(n)\n\n- Return n + 1\n');
  assert.deepEqual(read.errors, []);
});

test('if() takes something that is itself true or false', () => {
  assert.equal(work('if(open, "Yes", "No")', { open: true }), 'Yes');
  assert.equal(work('if(open, "Yes", "No")', { open: false }), 'No');
  assert.equal(work('if((open and n > 2) or contains("cat", "x"), 1, 0)', { open: true, n: 3 }), 1);
  for (const wrong of ['if(5, 1, 2)', 'if("a", 1, 2)', 'if(n + 1, 1, 2)', 'if(count(n), 1, 2)']) assert.throws(() => work(wrong, { n: 1 }), /needs a test first/, wrong);
  // what can't be known until it runs is said then, never taken as false
  assert.throws(() => work('if(n, 1, 2)', { n: 0 }), /true or false, but this is 0\. Compare it/);
  assert.throws(() => work('if(n, 1, 2)', { n: 'no' }), /but this is "no"/);
  assert.throws(() => work('if(n, 1, 2)', { n: null }), /blank/);
  assert.throws(() => work('if(not open, 1, 2)', { open: true }), /== false/);
  assert.match(check('if(opne, 1, 2)', { vars: new Set(['open']), objects: new Map() }), /no variable called "opne"/);
  assert.match(readEventText(APP('- open = if(word, true, false)')).errors[0].message, /needs a test first, and word doesn't start as true or false/);
  const { rt, problems } = run('- word = "{if(open, "Open", "Closed")}"');
  assert.equal(rt.globals.get('word'), 'Open'); assert.deepEqual(problems, []);
});

test('every row that matches goes at once, and the rest stay in order', () => {
  assert.equal(run('- Remove rows from jobs where row.status == "done"').left, 'Gate Deck');
  assert.equal(run('- Remove rows from jobs where row.status != "done"').left, 'Fence Shed');
  assert.equal(run('- Remove rows from jobs where row.back > row.due').left, 'Gate Shed Deck');
  assert.equal(run('- Remove rows from jobs where row.job == "Nobody"').left, 'Fence Gate Shed Deck');
  assert.equal(run('### Repeat 2 times\n- Remove rows from jobs where row.job == "Gate"').left, 'Fence Shed Deck');
});

test('a blank is never less or more, so rows with no date stay', () => {
  assert.equal(run('- Remove rows from jobs where row.due < today()').left, 'Gate Shed');
  assert.equal(run('- Remove rows from jobs where row.cost < 50').left, 'Gate Shed Deck');
  assert.equal(run('- Remove rows from jobs where row.due < word').left, 'Fence Gate Shed Deck');
  assert.equal(run('- Remove rows from jobs where row.due == ""').left, 'Fence Gate Deck');
});

test('a mistake part-way removes nothing', () => {
  const { left, problems } = run('- Remove rows from jobs where row.cost > row.job');
  assert.equal(left, 'Fence Gate Shed Deck'); assert.equal(problems.length > 0, true);
});

test('the line reads back the same, follows a renamed column, and says what to do with two conditions', () => {
  const { project } = run('- Remove rows from jobs where row.due < addDays(today(), -30)');
  const text = eventText(project);
  assert.match(text, /- Remove rows from jobs where row\.due < addDays\(today\(\), -30\)/);
  assert.equal(eventText(readEventText(text).project), text);
  renameField(project, 'jobs', 'due', 'dueBack');
  assert.match(eventText(project), /where row\.dueBack < addDays/);
  assert.match(readEventText(APP('- Remove rows from jobs where row.status == "done" and row.cost > 5')).errors.map((e) => e.message ?? e).join(), /one condition.*For each row in jobs where/i);
  assert.match(readEventText(APP('- Remove rows from jobs where row.stats == "done"')).errors.map((e) => e.message ?? e).join(), /no field called "stats"/);
  assert.match(readEventText(APP('- Remove rows from jobs where status == "done"')).errors.map((e) => e.message ?? e).join(), /where row\.column == value/);
});

test('for two conditions, a loop that removes as it goes misses none', () => {
  assert.equal(run('### For each row in jobs where row.status == "done" or row.cost > 50\n- Remove jobs[index]').left, 'Deck');
});
