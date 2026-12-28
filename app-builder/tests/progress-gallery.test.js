import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { progressOf } from '../src/core/components.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { tryApp } from '../src/core/try-app.js';

const APP = `# App Trips

- event text: 3
- size: phone
- variable chosen = ""
- table trips: place, photo (picture)

  | place | photo |
  |---|---|
  | Beach | star |
  | Hills | heart |

# Screen Home

- DoneBar: progress bar; x: 24; y: 20; width: 300; height: 44; value: 3; max: 8; says: "count"; colour: "green"
- Steps: progress bar; x: 24; y: 80; width: 300; height: 44; steps: "Basket, Address, Pay"
- Next: button "Next"; x: 24; y: 140; width: 150; height: 46
- Photos: photo gallery; x: 24; y: 200; width: 340; height: 300; shows: trips; pictureField: "photo"; titleField: "place"; cols: 2; opens: no

## Next clicked
- Steps.value = Steps.value + 1
- DoneBar.value = DoneBar.max * 2

## Photos.item clicked
- chosen = Photos.clickedItem.place
`;
const read = () => { const r = readEventText(APP); assert.deepEqual([r.errors, r.notes], [[], []]); return r.project; };

test('how far along, in words and as a part', () => {
  assert.deepEqual(progressOf({ value: 3, max: 8, says: 'count' }), { part: 3 / 8, words: '3 of 8' });
  assert.equal(progressOf({ value: 99.6, max: 100, says: 'percent' }).words, '99%'); // never 100% before it's done
  assert.deepEqual(progressOf({ value: 12, max: 8, says: 'nothing' }), { part: 1, words: '' });
  assert.deepEqual(progressOf({ value: -1, max: 0 }), { part: 0, words: '0%' });
  assert.deepEqual(progressOf({ value: 1, steps: 'A, B, C' }).steps.map((s) => s.is), ['done', 'now', 'next']);
  assert.equal(progressOf({ value: 3, steps: 'A, B, C' }).words, 'All steps done');
});
test('events set a bar and steps, and neither goes past its end', () => {
  const rt = new Runtime(read(), {}); rt.start();
  const at = (n) => rt.instancesOf(n)[0];
  for (let i = 0; i < 5; i++) rt.click(at('Next').id);
  assert.equal(at('Steps').props.value, 3); assert.equal(at('DoneBar').props.value, 8);
  rt.itemClick(at('Photos').id, 1);
  assert.equal(rt.globals.get('chosen'), 'Hills');
  assert.deepEqual(rt.errors, []);
});
test('the text comes back the same, and trying the app finds nothing wrong', () => {
  const p = read();
  assert.equal(eventText(readEventText(eventText(p)).project), eventText(p));
  assert.deepEqual(tryApp(p).errors ?? [], []);
});
