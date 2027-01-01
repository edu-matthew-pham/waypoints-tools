// Due dates that skip weekends and the dates in a table (2.101.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { renameField, renameVariable } from '../src/core/rename.js';
import { lookOver } from '../src/core/look-over.js';
import { addWorkingDays, check, evaluate, parse } from '../../event-core/expr.js';
import { computedIn, usesOf } from '../../event-core/computed.js';

const OFF = [{ date: '2027-01-26', why: 'Australia Day' }, { date: '', why: 'not known yet' }, { date: '2027-03-26', why: 'Good Friday' }, { date: '2027-03-29', why: 'Easter Monday' }];
const work = (src, vars = { daysOff: OFF }, more = {}) => evaluate(parse(src), { getVar: (n) => vars[n], random: () => 0, now: () => new Date(2027, 0, 20, 9), ...more });

test('working days skip weekends', () => {
  assert.equal(work('addWorkingDays("2027-01-22", 1)'), '2027-01-25'); // Friday to Monday
  assert.equal(work('addWorkingDays("2027-01-22", 3)'), '2027-01-27'); // the example in LANGUAGE.md
  assert.equal(work('addWorkingDays("2027-01-25", 5)'), '2027-02-01');
  assert.equal(work('addWorkingDays("2027-01-23", 1)'), '2027-01-25'); // from a Saturday
  assert.equal(work('addWorkingDays("2027-01-24", 1)'), '2027-01-25'); // from a Sunday
  assert.equal(work('addWorkingDays("2027-01-25", -1)'), '2027-01-22');
  assert.equal(work('addWorkingDays("2027-01-23", 0)'), '2027-01-23');
  assert.equal(work('addWorkingDays(today(), 10)'), '2027-02-03');
  assert.equal(work('addWorkingDays("2027-04-02", 1)'), '2027-04-05'); // over the day Sydney's clocks change
  assert.equal(work('addWorkingDays("1969-12-26", 1)'), '1969-12-29'); // before 1970, a Friday
});

test('and the dates in a table or a list', () => {
  assert.equal(work('addWorkingDays("2027-01-22", 3, daysOff, "date")'), '2027-01-28');
  assert.equal(work('addWorkingDays("2027-01-27", -1, daysOff, "date")'), '2027-01-25');
  assert.equal(work('addWorkingDays("2027-03-25", 1, daysOff, "date")'), '2027-03-30'); // all of Easter
  assert.equal(work('addWorkingDays("2027-01-25", 1, filter(daysOff, "why", "Good Friday"), "date")'), '2027-01-26');
  assert.equal(work('addWorkingDays("2027-01-25", 1, ["2027-01-26", "2027-01-26", "2027-01-30"])'), '2027-01-27');
  assert.equal(work('addWorkingDays("2027-01-25", 1, daysOff, "date")', { daysOff: [] }), '2027-01-26');
});

// Checked against the calendar itself, a day at a time, over four years
test('every answer is a working day, with the right number of them on the way', () => {
  const off = new Set(OFF.map((r) => r.date)), iso = (t) => new Date(t).toISOString().slice(0, 10), open = (t) => ![0, 6].includes(new Date(t).getUTCDay()) && !off.has(iso(t));
  for (let start = Date.UTC(2026, 0, 1); start < Date.UTC(2030, 0, 1); start += 86400000 * 3) for (const n of [1, 4, 5, 10, 23]) {
    for (const way of [1, -1]) {
      const end = Date.parse(addWorkingDays(iso(start), n * way, OFF, 'date'));
      let count = 0;
      for (let t = start; t !== end;) { t += 86400000 * way; if (open(t)) count++; }
      assert.ok(open(end) && count === n, `${iso(start)}, ${n * way}: ${iso(end)}`);
    }
  }
});

test('blanks give a blank, and mistakes say what to do', () => {
  assert.equal(work('addWorkingDays("", 5, daysOff, "date")'), '');
  for (const [src, says] of [
    ['addWorkingDays(today())', /needs a date and how many days/],
    ['addWorkingDays("5/1/2027", 1)', /YYYY-MM-DD date.*"5\/1\/2027"/],
    ['addWorkingDays(today(), 1.5)', /whole number of days/],
    ['addWorkingDays(today(), 99999999)', /counts up to 10000 days/],
    ['addWorkingDays(today(), 5, daysOff)', /say which column.*"date"/],
    ['addWorkingDays(today(), 5, daysOff, "why")', /YYYY-MM-DD date.*"Australia Day"/],
    ['addWorkingDays(today(), 5, "2027-01-26")', /are a list, or a table/],
  ]) assert.throws(() => work(src), says, src);
});

test('an app\u2019s own function called addWorkingDays is still the one it uses', () => {
  assert.equal(work('addWorkingDays("a", 1)', {}, { hasFunction: () => true, call: (name, values) => `${name}:${values.join('/')}` }), 'addWorkingDays:a/1');
});

const APP = (f = 'addWorkingDays(sent, days, daysOff, "date")') => `# App Requests

- event text: 3
- size: phone
- variable answer = ""
- table daysOff: date, why

  | date | why |
  | --- | --- |
  | 2027-01-26 | Australia Day |

- table requests: name, sent, days (number), due (computed)
  - computed due = ${f}

  | name | sent | days |
  | --- | --- | --- |
  | Lee | 2027-01-22 | 3 |
  | Sam |  | 3 |

---

# Screen Home

- GoButton: button "Go"; x: 16; y: 100; width: 200; height: 46

## GoButton clicked
- answer = addWorkingDays("2027-01-22", 1, daysOff, "date")
- Add row to daysOff: date = "2027-01-28", why = "Closed"
`;
const open = (f) => { const read = readEventText(APP(f)); assert.deepEqual(read.errors, []); return read.project; };
const dueOf = (project) => computedIn(project).find((i) => i.name === 'due');

test('in a column, it follows the table of dates', () => {
  const project = open(), problems = [], rt = new Runtime(project, { clock: () => new Date(2027, 0, 20, 9), hooks: { onError: (p) => problems.push(p.message ?? p) } });
  const due = () => rt.globals.get('requests').map((r) => r.due);
  rt.start(); rt.tick();
  assert.deepEqual(due(), ['2027-01-28', '']);
  rt.click(rt.instancesOf('GoButton')[0].id); rt.tick();
  assert.equal(rt.globals.get('answer'), '2027-01-25');
  assert.deepEqual(due(), ['2027-01-29', '']); // a new day off moves it
  assert.deepEqual(problems, []);
  assert.deepEqual([...usesOf(project, dueOf(project)).outer].sort(), ['col:daysOff.date', 'rows:daysOff']);
  assert.match(eventText(project), /addWorkingDays\(sent, days, daysOff, "date"\)/);
});

test('renaming the table or its column keeps it working', () => {
  for (const f of ['addWorkingDays(sent, days, daysOff, "date")', 'addWorkingDays(sent, max(days, 1), filter(daysOff, "why", "Australia Day"), "date")']) {
    const project = open(f);
    renameField(project, 'daysOff', 'date', 'day'); renameVariable(project, 'daysOff', 'closed');
    assert.ok(JSON.stringify(dueOf(project).computed).includes(JSON.stringify(f.replace('"date"', '"day"').replace('daysOff', 'closed')).slice(1, -1)), JSON.stringify(dueOf(project).computed));
  }
});

test('a column that isn\u2019t there is pointed out', () => {
  assert.equal(check('addWorkingDays(today(), 5)', { vars: new Set(), objects: new Map() }), null);
  const found = lookOver(readEventText(APP().replace('1, daysOff, "date"', '1, daysOff, "dtae"')).project);
  assert.ok(found.some((f) => /dtae/.test(f.message)), JSON.stringify(found));
});
