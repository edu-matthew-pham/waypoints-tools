import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';

const PURE = readFileSync(new URL('../jampad-pure.events.md', import.meta.url), 'utf8');
const EMBED = readFileSync(new URL('../jampad-embed.events.md', import.meta.url), 'utf8');

test('Jam Pad Pure (widescreen scrollable, 0 Embeds): parses, round-trips, and runs piano, Pico MIDI, pretend pad, Learn-a-Song & 4x16 loop', () => {
  const r = readEventText(PURE);
  assert.deepEqual(r.errors, []);
  assert.equal(r.project.device, 'wide');
  assert.equal(r.project.screens[0].height, 1260);
  const printed = eventText(r.project);
  assert.match(printed, /- size: wide/);
  assert.match(printed, /- height: 1260/);
  assert.match(printed, /valign: bottom/);
  assert.deepEqual(readEventText(printed).errors, []);

  const played = [];
  const rt = new Runtime(r.project, {
    hooks: { synth: (cmd, data) => played.push([cmd, data]) },
  });
  rt.start();

  // 128 spawned 8x16 grid cells + 16 spawned 4x4 pretend Pico pads with real note names (C4..D6)
  assert.equal(rt.instancesOf('Cell').filter((c) => c.props.visible).length, 128);
  const pads = rt.instancesOf('Pad').filter((p) => p.props.visible);
  assert.equal(pads.length, 16);
  assert.equal(pads.find((p) => p.vars.idx === 0).props.text, 'C4');
  assert.equal(pads.find((p) => p.vars.idx === 15).props.text, 'D6');

  // Switch Pad layout to Drums -> labels update to drum names
  rt.userChange(rt.instancesOf('PadLayoutPick')[0].id, 'Drums');
  assert.equal(pads.find((p) => p.vars.idx === 12).props.text, 'kick');
  rt.userChange(rt.instancesOf('PadLayoutPick')[0].id, 'Scale');

  // Learn a Song: Ode to Joy starts on E4 (semi 4 = W2)
  rt.userChange(rt.instancesOf('SongPick')[0].id, 'Ode to Joy');
  assert.equal(rt.instancesOf('W2')[0].props.color, '#ffd43b');

  // Playing W2 (or key D) advances song and increments streak
  rt.key('d', true);
  assert.equal(rt.getVar('streak'), 1);
  assert.equal(rt.instancesOf('Judge')[0].props.text, '★ Nice!');

  // Pretend player + 4x4 Pico pad
  rt.click(rt.instancesOf('AddPretendBtn')[0].id);
  const pad0 = pads.find((p) => p.vars.idx === 0);
  rt.click(pad0.id);
  assert.equal(rt.tableOf('Players').length, 1);
  assert.equal(rt.tableOf('Players')[0].name, 'Pretend 1');

  // Actual Pico MIDI with MIDI.device creates a distinct Player card automatically
  rt.midiEvent({ kind: 'noteOn', note: 64, velocity: 110, channel: 1, device: 'Pico Synth' });
  assert.equal(rt.tableOf('Players').length, 2);
  assert.equal(rt.tableOf('Players')[1].name, 'Pico Synth (Ch 1)');
  assert.equal(rt.tableOf('Players')[1].lastNote, 'MIDI 64');

  // Loops toggle hides and shows the LoopPanel group
  rt.userChange(rt.instancesOf('LoopsToggle')[0].id, false);
  assert.equal(rt.instancesOf('PlayBtn')[0].props.visible, false);
  rt.userChange(rt.instancesOf('LoopsToggle')[0].id, true);
  assert.equal(rt.instancesOf('PlayBtn')[0].props.visible, true);

  // Live Tempo slider updates label and timer plays melody + kick/hat on step 0
  rt.userChange(rt.instancesOf('TempoSlider')[0].id, 150);
  assert.equal(rt.instancesOf('TempoLabel')[0].props.text, '150 BPM');
  played.length = 0;
  rt.click(rt.instancesOf('PlayBtn')[0].id);
  rt.advance(300);
  assert.ok(played.some(([c, d]) => c === 'playNote'));
  assert.ok(played.some(([c, d]) => c === 'playDrum' && d.drum === 'kick'));
  assert.ok(played.some(([c, d]) => c === 'playDrum' && d.drum === 'hat'));
  assert.deepEqual(rt.errors, []);
});

test('Jam Pad + Piano-Roll Embed: parses cleanly and sends song + pos messages to Roll embed', () => {
  const r = readEventText(EMBED);
  assert.deepEqual(r.errors, []);
  const sent = [];
  const rt = new Runtime(r.project, {
    hooks: {
      synth: () => {},
      sendToEmbed: (_id, name, value) => sent.push([name, value]),
    },
  });
  rt.start();
  rt.userChange(rt.instancesOf('SongPick')[0].id, 'Ode to Joy');
  assert.ok(sent.some(([n, v]) => n === 'song' && String(v).startsWith('4,4,5,7')));
  assert.ok(sent.some(([n, v]) => n === 'pos' && v === 0));
  assert.deepEqual(rt.errors, []);
});
