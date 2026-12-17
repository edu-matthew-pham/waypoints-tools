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

  // 8x16 SeqGrid + 4x4 PicoPad are native Grid components (zero Create copy / Repeat spawning!)
  const seq = rt.instancesOf('SeqGrid')[0];
  const pico = rt.instancesOf('PicoPad')[0];
  assert.equal(rt.listOf('PadGrid')[0][0], 'C4');
  assert.equal(rt.listOf('PadGrid')[3][3], 'D6');

  // Clicking a SeqGrid cell toggles 0 <-> colour automatically
  assert.equal(rt.listOf('Grid')[0][1], 0);
  rt.gridClick(seq.id, 0, 1);
  assert.equal(rt.listOf('Grid')[0][1], '#8b6cff');
  rt.gridClick(seq.id, 0, 1);
  assert.equal(rt.listOf('Grid')[0][1], 0);

  // Switch Pad layout to Drums -> PadGrid updates to drum names
  rt.userChange(rt.instancesOf('PadLayoutPick')[0].id, 'Drums');
  assert.equal(rt.listOf('PadGrid')[3][0], 'kick');
  rt.userChange(rt.instancesOf('PadLayoutPick')[0].id, 'Scale');

  // Learn a Song: Ode to Joy starts on E4 (semi 4 = W2)
  rt.userChange(rt.instancesOf('SongPick')[0].id, 'Ode to Joy');
  assert.equal(rt.instancesOf('W2')[0].props.color, '#ffd43b');

  // Playing W2 (or key D) advances song and increments streak
  rt.key('d', true);
  assert.equal(rt.getVar('streak'), 1);
  assert.equal(rt.instancesOf('Judge')[0].props.text, '★ Nice!');

  // Pretend player + 4x4 PicoPad grid click
  rt.click(rt.instancesOf('AddPretendBtn')[0].id);
  rt.gridClick(pico.id, 0, 0);
  assert.equal(pico.selected, '0:0');
  assert.equal(rt.tableOf('Players').length, 1);
  assert.equal(rt.tableOf('Players')[0].name, 'Pretend 1');

  // Actual Pico MIDI with MIDI.device creates a distinct Player card automatically
  rt.midiEvent({ kind: 'noteOn', note: 64, velocity: 110, channel: 1, device: 'Pico Synth' });
  assert.equal(rt.tableOf('Players').length, 2);
  assert.equal(rt.tableOf('Players')[1].name, 'Pico Synth (Ch 1)');
  assert.equal(rt.tableOf('Players')[1].lastNote, 'MIDI 64');
  assert.equal(pico.selected, '0:2');
  assert.equal(rt.listOf('PadGrid')[0][2], 'E4');
  assert.equal(rt.listOf('Grid')[0][1], 0);
  rt.advance(250);
  assert.equal(pico.selected, null);

  const padLayout = rt.instancesOf('PadLayoutPick')[0];
  rt.userChange(padLayout.id, 'Every note');
  rt.midiEvent({ kind: 'noteOn', note: 64, velocity: 110, channel: 1, device: 'Pico Synth' });
  assert.equal(pico.selected, '1:0');
  rt.userChange(padLayout.id, 'Drums');
  rt.midiEvent({ kind: 'noteOn', note: 36, velocity: 110, channel: 10, device: 'Pico Synth' });
  assert.equal(pico.selected, '3:0');
  rt.userChange(padLayout.id, 'Scale');
  rt.midiEvent({ kind: 'noteOn', note: 61, velocity: 110, channel: 1, device: 'Pico Synth' });
  assert.equal(pico.selected, null);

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

test('Jam Pad Pure keeps distinct sounds for USB inputs with the same device name', () => {
  const { project } = readEventText(PURE);
  const heard = [];
  const rt = new Runtime(project, { hooks: { synth: (cmd, data) => heard.push([cmd, data]) } });
  rt.start();
  const cards = rt.instancesOf('PlayerCards')[0];
  const sound = rt.instancesOf('PlayerSound')[0];
  const note = (input) => rt.midiEvent({ kind: 'noteOn', note: 60, velocity: 100, channel: 1, device: 'Pico', input });
  note('pico-one');
  note('pico-two');
  assert.deepEqual(rt.tableOf('Players').map(player => player.name), ['Pico (Ch 1)', 'Pico (Ch 1) · 2']);
  rt.itemClick(cards.id, 0);
  rt.userChange(sound.id, 'Soft bells');
  rt.itemClick(cards.id, 1);
  rt.userChange(sound.id, 'Piano');
  heard.length = 0;
  note('pico-one');
  note('pico-two');
  assert.deepEqual(rt.tableOf('Players').map(player => player.instrument), ['Soft bells', 'Piano']);
  assert.deepEqual(heard, [
    ['playInstrument', { preset: 'Soft bells', note: 60, dur: 0.4 }],
    ['playInstrument', { program: 0, preset: 'Soft bells', note: 60, dur: 0.4 }],
  ]);
  assert.deepEqual(rt.errors, []);
});
