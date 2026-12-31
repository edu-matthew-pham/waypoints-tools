// What just happened (src/edu/history.js): one recording of a running app, and the list and trace table made from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readEventText } from '../src/core/event-text-read.js';
import { Runtime } from '../src/core/runtime.js';
import { History, traceTable, historyText, checkWords, plainSentence, fixGoal } from '../src/edu/history.js';
import { TEMPLATES, buildTemplate } from '../src/templates.js';

const read = (src) => { const r = readEventText(src); assert.deepEqual(r.errors, []); return r.project; };
const run = (project, history = new History()) => {
  const rt = new Runtime(structuredClone(project), { random: () => 0.4, clock: () => new Date(2027, 4, 6, 9), hooks: {} });
  history?.watch(rt); rt.start();
  return { rt, history, id: (n) => rt.instancesOf(n)[0].id };
};
const SENTENCES = ['Your app opened.', 'You chose Hedge trimmer. Then the Hire screen opened.',
  'You set Returned on to 4 May 2027. It now shows “Days late: 1” and “Late fee: $15.00”.',
  'You pressed Save. Hedge trimmer: returned on is now 4 May 2027, days late is now 1 and late fee is now 15. Then the Hires screen opened.'];
const texts = (m, kind) => m.lines.filter((l) => l.kind === kind).map((l) => l.text);

test('the tool hire app: a save is one moment, with why, what changed and what was worked out', () => {
  const { rt, history, id } = run(read(readFileSync(new URL('fixtures/tool-hire-computed.events.md', import.meta.url), 'utf8')));
  rt.itemClick(id('LateHiresCards'), 0);
  rt.typeInto(id('ReturnedOnInput'), '2027-05-04');
  rt.click(id('SaveButton'));
  const [opened, clicked, typed, saved] = history.moments;
  assert.equal(history.moments.length, 4);
  assert.equal(opened.title, 'The app opened');
  assert.equal(clicked.title, 'Hedge trimmer clicked in LateHiresCards');
  assert.equal(typed.title, 'ReturnedOnInput changed to "2027-05-04"');
  assert.deepEqual(texts(typed, 'gave'), ['DaysLate gave back 1 (dueBack was "2027-05-03", returnedOn was "2027-05-04")']); // asked twice, told once
  assert.equal(saved.title, 'SaveButton clicked');
  assert.deepEqual(texts(saved, 'data'), ['Hedge trimmer\'s returnedOn: blank → "2027-05-04"']);
  assert.deepEqual(texts(saved, 'went'), ['Went to Hires']);
  assert.ok(texts(saved, 'worked').includes("Hedge trimmer's lateFee: 45 → 15"));
  assert.equal(checkWords(saved.lines.find((l) => l.text === 'row.id == hireId')), 'yes for 1 of 2 rows');
  // the same moments as a trace table
  const t = traceTable(history.moments), col = (n) => t.columns.findIndex((c) => c.name === n);
  assert.deepEqual(t.rows.map((r) => r.moment.n), history.moments.map((m) => m.n));
  assert.deepEqual(t.rows.map((r) => r.cells[col('lateFee')].value), [45, 45, 45, 15]);
  assert.deepEqual(t.rows.map((r) => r.cells[col('lateFee')].changed), [true, false, false, true]);
  assert.equal(t.start[col('lateFee')], 0);
  assert.match(historyText(history.moments, 'Late hires'), /4\. SaveButton clicked/);
  // and in a sentence or two, with nothing from the event sheet in it
  assert.deepEqual(history.moments.map(plainSentence), SENTENCES);
  assert.match(fixGoal(history.moments, 'Late hires', 'a fee of $30'), /What I expected: a fee of \$30[\s\S]*4\. SaveButton clicked/);
});

test('typing is one moment; rows added, removed and sorted are told; a button nothing listens for says so', () => {
  const { rt, history, id } = run(read(`# App A

- event text: 3
- variable n = 0
- table songs: title, mins (number)

  | title | mins |
  |---|---|
  | Bee | 2 |
  | Ant | 3 |

# Screen Home

- Box: text input
- AddButton: button "Add"
- SortButton: button "Sort"
- CutButton: button "Cut"
- Help: button "Help"

## AddButton clicked
- Add row to songs: title = Box.text, mins = 4
- n = n + 1
- n = n * 10

## SortButton clicked
- Sort songs by title

## CutButton clicked
- Remove rows from songs where row.title == "Bee"
`));
  for (const t of ['C', 'Ca', 'Cat']) rt.typeInto(id('Box'), t);
  assert.deepEqual(history.moments.map((m) => m.title), ['Box changed to "Cat"']);
  rt.click(id('AddButton'));
  const add = history.moments.at(-1);
  assert.deepEqual(texts(add, 'data'), ['Added to songs: Cat (now 3 rows)', 'n: 0 → 1', 'n: 1 → 10']); // each step on the way
  assert.deepEqual([add.changes.get('v:n').from, add.changes.get('v:n').to], [0, 10]);              // and the whole of it
  rt.click(id('SortButton'));
  assert.deepEqual(texts(history.moments.at(-1), 'data'), ['The rows of songs are in a new order']);
  rt.click(id('CutButton'));
  assert.deepEqual(texts(history.moments.at(-1), 'data'), ['Removed from songs: Bee (now 2 rows)']);
  rt.click(id('Help'));
  assert.match(history.moments.at(-1).lines[0].text, /Nothing happened/);
  assert.equal(plainSentence(history.moments.at(-1)), 'You pressed Help. Nothing changed.');
});

test('watching an app changes nothing about how it runs: every template, with and without', () => {
  assert.ok(TEMPLATES.length > 3);
  for (const t of TEMPLATES) {
    const project = buildTemplate(t.id);
    assert.ok(project?.screens, `${t.name ?? t.id}: a project`);
    let told = 0;
    const ends = [null, new History({ onChange: () => { told++; } })].map((history) => {
      const { rt } = run(project, history);
      for (let round = 0; round < 3; round++) {
        for (const i of [...rt.allInstances]) {
          if (!rt.byId.has(i.id)) continue;
          if (i.kind === 'input') rt.typeInto(i.id, '7'); else { rt.click(i.id); rt.itemClick(i.id, 0); }
          rt.advance(400); if (rt.needsTick) rt.tick();
        }
      }
      // copies get fresh ids each run, so they are compared without them
      return JSON.stringify([rt.watch(), rt.errors, rt.allInstances.map((i) => [i.object, i.props.text, i.props.visible, i.props.x, i.props.y])]);
    });
    assert.equal(ends[1], ends[0], t.id);
    assert.ok(told, `${t.id}: something was recorded`);
  }
});

test('a mark on a PDF is told as what they did, not put down to an event', () => {
  const { rt, history, id } = run(buildTemplate('site-plan'));
  rt.userChange(id('PlanPdf'), { page: 1, markAdded: { page: 1, mark: 'pin:0.5000,0.5000', kind: 'pin' } });
  const m = history.moments.at(-1), added = m.lines.find((l) => /^Added to jobs/.test(l.text));
  assert.equal(m.title, 'Mark added in PlanPdf');
  assert.ok(added && !added.id, historyText(history.moments));
  assert.match(plainSentence(m), /^You put a mark on the PDF\. Added to jobs: a row \(now 3 rows\)\./);
});
