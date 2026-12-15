import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';

const JAMPAD_V2 = readFileSync(new URL('../jampad-v2.events.md', import.meta.url), 'utf8');

test('Jam Pad v2 (full studio clone): parses cleanly, round-trips, and runs sequencer, 4x8 dynamic grid, Learn-a-Song gold guide, piano, drums & MIDI', () => {
  const r = readEventText(JAMPAD_V2);
  assert.deepEqual(r.errors, []);
  const printed = eventText(r.project);
  assert.deepEqual(readEventText(printed).errors, []);

  const played = [];
  const rt = new Runtime(r.project, {
    hooks: { synth: (cmd, data) => played.push([cmd, data]) },
  });
  rt.start();

  // 1. Screen starts spawned 32 visible Cell copies (plus 1 hidden template = 33)
  const cells = rt.instancesOf('Cell');
  assert.equal(cells.length, 33);
  const spawned = cells.filter((c) => c.props.visible);
  assert.equal(spawned.length, 32);

  // 2. Clicking a spawned grid cell (row 0, col 1: starts 0) toggles Grid[0][1] to 1 and turns it purple
  const c01 = spawned.find((c) => c.vars.row === 0 && c.vars.col === 1);
  assert.equal(c01.vars.on, 0);
  rt.click(c01.id);
  assert.equal(c01.vars.on, 1);
  assert.equal(rt.listOf('Grid')[0][1], 1);
  assert.equal(c01.props.color, '#8b6cff');

  // 3. Learn a Song: pick "Ode to Joy" -> first note is idx 2 (E4), so Key2 lights up gold!
  rt.userChange(rt.instancesOf('SongPick')[0].id, 'Ode to Joy');
  assert.equal(rt.getVar('learnMode'), 1);
  assert.equal(rt.getVar('targetIdx'), 2);
  assert.equal(rt.instancesOf('Key2')[0].props.color, '#ffd43b');
  assert.equal(rt.instancesOf('Key0')[0].props.color, '#fbfaff');

  // Playing 'D' (idx 2 = E4) matches targetIdx -> Streak becomes 1, Judge says "★ Nice!", next target is still idx 2
  rt.key('d', true);
  assert.equal(rt.getVar('streak'), 1);
  assert.equal(rt.instancesOf('Judge')[0].props.text, '★ Nice!');

  // Playing 'A' (idx 0 = C4) is wrong -> Streak resets to 0
  rt.key('a', true);
  assert.equal(rt.getVar('streak'), 0);
  assert.match(rt.instancesOf('Judge')[0].props.text, /Try E4/);

  // 4. DrumPads group trigger plays snare
  rt.click(rt.instancesOf('SnareBtn')[0].id);
  assert.ok(played.some(([c, d]) => c === 'playDrum' && d.drum === 'snare'));

  // 5. Play button starts sequencer, moves Playhead, plays melody + kick at step 0
  played.length = 0;
  rt.click(rt.instancesOf('PlayBtn')[0].id);
  assert.equal(rt.getVar('playing'), 1);
  rt.advance(220);
  assert.equal(rt.instancesOf('Playhead')[0].props.x, 110);
  assert.ok(played.some(([c, d]) => c === 'playNote' && d.note === 67));
  assert.ok(played.some(([c, d]) => c === 'playDrum' && d.drum === 'kick'));

  // 6. Scale switch updates ScaleNotes via find() + list field
  rt.userChange(rt.instancesOf('ScalePick')[0].id, 'A Minor');
  assert.equal(rt.listOf('ScaleNotes')[0], 57);

  // 7. Clear button resets Grid and all cells to off
  rt.click(rt.instancesOf('ClearBtn')[0].id);
  assert.equal(rt.listOf('Grid')[0][0], 0);
  assert.equal(c01.vars.on, 0);

  // 8. MIDI note triggers synth
  rt.midiEvent({ kind: 'noteOn', note: 72, velocity: 100, channel: 1 });
  assert.ok(played.some(([c, d]) => c === 'playNote' && d.note === 72));
  assert.deepEqual(rt.errors, []);
});
