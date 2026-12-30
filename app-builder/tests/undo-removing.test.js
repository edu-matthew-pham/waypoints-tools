// Undo after removing: what one tap took out, and everything else it changed (2.82.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { checkProject } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';

const TEXT = `# App Jobs
- undo after removing: on
- variable total = 0
- list notes = ["a", "b"]
- table jobs: job, place

  | job | place |
  |---|---|
  | Fence | Glebe |
  | Gate | Ryde |
  | Roof | Epping |

- table finished: job

# Screen Home

- JobTable: table; x: 16; y: 20; width: 340; height: 200; shows: jobs
  - behaviour OpensForm; screen: JobPanel
- FinishButton: button "Finish"; x: 16; y: 240; width: 150; height: 44
- ClearButton: button "Clear"; x: 16; y: 300; width: 150; height: 44
- AddButton: button "Add"; x: 16; y: 360; width: 150; height: 44
- NoteButton: button "Note"; x: 200; y: 360; width: 150; height: 44
- JobPanel: container "Job"; width: 320; popup: yes
- JobBox: text input; height: 42; in: JobPanel; savesTo: "jobs.job"
- RemoveButton: button "Remove"; height: 44; in: JobPanel
  - behaviour RemovesRow; table: jobs

## FinishButton clicked
- Add row to finished: job = jobs[0].job
- Remove jobs[0]
- total += 1

## ClearButton clicked
- Clear jobs
- Toast "All cleared"

## AddButton clicked
- Add row to jobs: job = "New"

## NoteButton clicked
- Remove notes[0]
`;
const read = (text = TEXT) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
function start(text) {
  const offers = [], said = [], rt = new Runtime(read(text), { hooks: { offerUndo: (w) => offers.push(w), toast: (w) => said.push(w) } }); rt.start();
  const one = (n) => rt.instancesOf(n)[0], g = (n) => rt.globals.get(n);
  return { rt, offers, said, g, one, click: (n) => rt.click(one(n).id), jobs: () => g('jobs').map((r) => r.job).join() };
}

test('it’s a line of the app, off unless it’s there', () => {
  assert.equal(read().undo, true); assert.match(eventText(read()), /- undo after removing: on/);
  const a = start(TEXT.replace('- undo after removing: on\n', '')); a.click('ClearButton');
  assert.deepEqual(a.offers, []); assert.equal(a.rt.undoRemoving(), false); assert.equal(a.jobs(), '');
});
test('Undo puts back the row in its place, and everything else the tap changed', () => {
  const a = start(); a.click('FinishButton');
  assert.deepEqual([a.jobs(), a.g('finished').length, a.g('total'), a.offers.at(-1)], ['Gate,Roof', 1, 1, 'Done']);
  assert.equal(a.rt.undoRemoving(), true);
  assert.deepEqual([a.jobs(), a.g('finished').length, a.g('total')], ['Fence,Gate,Roof', 0, 0]);
  assert.deepEqual([a.offers.at(-1), a.said.at(-1)], [null, 'Put back']); assert.equal(a.rt.undoRemoving(), false, 'once');
});
test('Remove on a form, a list, and the app’s own words', () => {
  const a = start(); a.rt.itemClick(a.one('JobTable').id, 1); a.click('RemoveButton');
  assert.deepEqual([a.jobs(), a.offers.at(-1), a.one('JobPanel').props.visible], ['Fence,Roof', 'Removed', false]);
  a.rt.undoRemoving(); assert.equal(a.jobs(), 'Fence,Gate,Roof');
  a.click('NoteButton'); a.rt.undoRemoving(); assert.deepEqual(a.g('notes'), ['a', 'b']);
  a.click('ClearButton'); assert.equal(a.offers.at(-1), 'All cleared');
});
test('it’s taken away once something else changes what it would put back', () => {
  const a = start(); a.click('ClearButton'); a.click('NoteButton'); a.rt.undoRemoving();
  assert.deepEqual([a.g('notes').length, a.jobs()], [2, ''], 'only the last tap');
  const b = start(); b.click('ClearButton'); b.click('AddButton'); assert.equal(b.offers.at(-1), null); assert.equal(b.jobs(), 'New');
  const c = start(); c.click('ClearButton'); c.rt.tableChange('jobs', (t) => t.push({ job: 'Late', place: '' }));
  assert.equal(c.rt.undoRemoving(), false); assert.match(c.said.at(-1), /changed since/); assert.equal(c.jobs(), 'Late');
});
test('adding isn’t offered, and neither is what a timer or a screen starting removes', () => {
  const a = start(); a.click('AddButton'); assert.deepEqual(a.offers, []);
  const b = start(TEXT.replace('## FinishButton clicked', '## Screen starts\n- Remove jobs[0]\n\n## FinishButton clicked')); assert.equal(b.jobs(), 'Gate,Roof'); assert.deepEqual(b.offers, []);
});
