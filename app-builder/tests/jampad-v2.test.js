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
  assert.equal(r.project.screens[0].height, 1356);
  const printed = eventText(r.project);
  assert.match(printed, /- size: wide/);
  assert.match(printed, /- height: 1356/);
  assert.match(printed, /valign: bottom/);
  assert.deepEqual(readEventText(printed).errors, []);

  const played = [];
  const rt = new Runtime(r.project, {
    hooks: { synth: (cmd, data) => played.push([cmd, data]) },
  });
  rt.start();

  const seq = rt.instancesOf('SeqGrid')[0];

  // Clicking a SeqGrid cell toggles 0 <-> colour automatically
  assert.equal(rt.listOf('Grid')[0][1], 0);
  rt.gridClick(seq.id, 0, 1);
  assert.equal(rt.listOf('Grid')[0][1], '#8b6cff');
  rt.gridClick(seq.id, 0, 1);
  assert.equal(rt.listOf('Grid')[0][1], 0);

  // Learn a Song: Ode to Joy starts on E4 (semi 4 = W2)
  rt.userChange(rt.instancesOf('SongPick')[0].id, 'Ode to Joy');
  assert.equal(rt.instancesOf('W2')[0].props.color, '#ffd43b');

  // Playing W2 (or key D) advances song and increments streak
  rt.key('d', true);
  assert.equal(rt.getVar('streak'), 1);
  assert.equal(rt.instancesOf('Judge')[0].props.text, '★ Nice!');

  // Pretend player + 4x4 PicoPad grid click
  rt.click(rt.instancesOf('AddPretendBtn')[0].id);
  const pretend = rt.instancesOf('PicoPad').find(pad => pad.vars.slot === 0);
  assert.equal(rt.gridRows(pretend)[0][0], 'C4');
  assert.equal(rt.gridRows(pretend)[3][3], 'D6');
  rt.gridClick(pretend.id, 0, 0);
  assert.equal(pretend.selected, '0:0');
  assert.equal(rt.tableOf('Players').length, 1);
  assert.equal(rt.tableOf('Players')[0].name, 'Pretend 1');

  // Actual Pico MIDI with MIDI.device creates a distinct Player card automatically
  rt.midiEvent({ kind: 'noteOn', note: 64, velocity: 110, channel: 1, device: 'Pico Synth' });
  const pico = rt.instancesOf('PicoPad').find(pad => pad.vars.slot === 1);
  assert.equal(rt.tableOf('Players').length, 2);
  assert.equal(rt.tableOf('Players')[1].name, 'Pico Synth');
  assert.equal(rt.tableOf('Players')[1].lastNote, 'MIDI 64');
  assert.equal(pico.selected, '0:2');
  assert.equal(rt.gridRows(pico)[0][2], 'E4');
  assert.equal(pretend.selected, '0:0');
  rt.click(rt.instancesOf('OctUp')[0].id);
  assert.equal(rt.gridRows(pretend)[0][0], 'C5');
  assert.equal(rt.gridRows(pico)[0][0], 'C4');
  rt.click(rt.instancesOf('OctDown')[0].id);
  assert.equal(rt.listOf('Grid')[0][1], 0);
  rt.advance(250);
  assert.equal(pico.selected, null);

  const padLayout = rt.instancesOf('PadLayoutPick').find(pick => pick.vars.slot === 1);
  rt.userChange(padLayout.id, 'Every note');
  rt.midiEvent({ kind: 'noteOn', note: 64, velocity: 110, channel: 1, device: 'Pico Synth' });
  assert.equal(pico.selected, '1:0');
  rt.midiEvent({ kind: 'cc', cc: 22, value: 2, channel: 1, device: 'Pico Synth' });
  assert.equal(rt.tableOf('Players').length, 2);
  assert.equal(padLayout.props.value, 'Drums');
  assert.equal(rt.gridRows(pico)[3][0], 'Kick');
  rt.midiEvent({ kind: 'noteOn', note: 36, velocity: 110, channel: 10, device: 'Pico Synth' });
  assert.equal(pico.selected, '3:0');
  assert.deepEqual(played.at(-1), ['playMidiDrum', { note: 36, kit: 'acoustic', velocity: 110 }]);
  rt.userChange(rt.instancesOf('DrumKitPick')[0].id, 'Electronic');
  rt.midiEvent({ kind: 'noteOn', note: 46, velocity: 85, channel: 10, device: 'Pico Synth' });
  assert.equal(pico.selected, '2:2');
  assert.deepEqual(played.at(-1), ['playMidiDrum', { note: 46, kit: 'electronic', velocity: 85 }]);
  assert.deepEqual(rt.gridRows(pretend)[0], ['C4', 'D4', 'E4', 'F4']);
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
  assert.ok(played.some(([c, d]) => c === 'playMidiDrum' && d.note === 36 && d.kit === 'electronic'));
  assert.ok(played.some(([c, d]) => c === 'playMidiDrum' && d.note === 42 && d.kit === 'electronic'));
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
  const note = (input) => rt.midiEvent({ kind: 'noteOn', note: 60, velocity: 100, channel: 1, device: 'Pico', input });
  note('pico-one');
  note('pico-two');
  assert.deepEqual(rt.tableOf('Players').map(player => player.name), ['Pico', 'Pico · 2']);
  const sounds = rt.instancesOf('PlayerSound');
  rt.userChange(sounds.find(sound => sound.vars.slot === 0).id, 'Soft bells');
  rt.userChange(sounds.find(sound => sound.vars.slot === 1).id, 'Piano');
  heard.length = 0;
  note('pico-one');
  note('pico-two');
  assert.deepEqual(rt.tableOf('Players').map(player => player.instrument), ['Soft bells', 'Piano']);
  assert.deepEqual(heard, [
    ['playInstrument', { preset: 'Soft bells', note: 60, dur: 0.4 }],
    ['playInstrument', { program: 0, preset: 'Soft bells', note: 60, dur: 0.4 }],
  ]);
  const [first, second] = rt.instancesOf('PlayerTabs').filter(tab => tab.props.parent !== rt.instancesOf('PlayerCard')[0].id);
  rt.userChange(first.id, 'Piano');
  assert.equal(first.props.value, 'Piano');
  assert.equal(second.props.value, 'Pad');
  const pianoKey = rt.instancesOf('PlayerKey0').find(key => key.vars.slot === 0);
  assert.equal(pianoKey.props.parent, first.id);
  assert.equal(pianoKey.props.tab, 'Piano');
  rt.click(pianoKey.id);
  assert.deepEqual(heard.at(-1), ['playInstrument', { preset: 'Soft bells', note: 60, dur: 0.35 }]);
  assert.equal(pianoKey.props.color, '#ffd43b');
  rt.advance(300);
  assert.equal(pianoKey.props.color, '#fbfaff');
  rt.midiEvent({ kind: 'cc', cc: 32, value: 72, input: 'pico-one', channel: 1, device: 'Pico' });
  assert.equal(rt.gridRows(rt.instancesOf('PicoPad').find(pad => pad.vars.slot === 0))[0][0], 'C5');
  assert.equal(rt.gridRows(rt.instancesOf('PicoPad').find(pad => pad.vars.slot === 1))[0][0], 'C4');
  rt.click(rt.instancesOf('ClearPlayersBtn')[0].id);
  assert.equal(rt.instancesOf('PlayerCard').length, 1);
  assert.equal(rt.instancesOf('PlayerKey0').length, 1);
  note('pico-two');
  assert.equal(rt.instancesOf('PlayerCard').length, 2);
  assert.deepEqual(rt.errors, []);
});

test('Jam Pad Pure follows all 32 reported pad notes and routes the two halves of Split', () => {
  const { project, errors } = readEventText(PURE);
  assert.deepEqual(errors, []);
  const heard = [];
  const rt = new Runtime(project, { hooks: { synth: (cmd, data) => heard.push([cmd, data]) } });
  rt.start();
  const input = { input: 'pico', device: 'Pico' };
  const control = (cc, value) => rt.midiEvent({ kind: 'cc', channel: 1, cc, value, ...input });
  const note = (channel, note) => rt.midiEvent({ kind: 'noteOn', channel, note, velocity: 100, ...input });
  control(22, 3);
  const pad = rt.instancesOf('PicoPad').find(grid => grid.vars.slot === 0);
  assert.deepEqual(rt.gridRows(pad)[3].slice(0, 4), ['Kick', 'Snare', 'Closed hat', 'Pedal hat']);

  // A custom melodic pad can have the same MIDI note number as a drum.
  control(60, 36);
  assert.equal(rt.gridRows(pad)[3][4], 'C2');
  note(1, 36);
  assert.equal(pad.selected, '3:4');
  assert.deepEqual(heard.at(-1), ['playInstrument', { preset: 'Pluck', note: 36, dur: 0.4 }]);
  note(10, 36);
  assert.equal(pad.selected, '3:0');
  assert.deepEqual(heard.at(-1), ['playMidiDrum', { note: 36, kit: 'acoustic', velocity: 100 }]);
  rt.gridClick(pad.id, 3, 0);
  assert.deepEqual(heard.at(-1), ['playMidiDrum', { note: 36, kit: 'acoustic', velocity: 100 }]);

  control(22, 2);
  assert.deepEqual(rt.gridRows(pad)[3], ['Kick', 'Snare', 'Closed hat', '–']);
  control(32, 64);
  assert.equal(rt.gridRows(pad)[0][0], 'Low conga');
  rt.gridClick(pad.id, 0, 0);
  assert.deepEqual(heard.at(-1), ['playMidiDrum', { note: 64, kit: 'acoustic', velocity: 100 }]);

  // For the scale and Every note layouts, an 8×4 Pico uses the same mode ID as a 4×4.
  control(22, 1);
  control(32, 62);
  control(63, 0);
  assert.equal(rt.gridRows(pad)[0].length, 8);
  assert.equal(rt.gridRows(pad)[0][0], 'D4');
  assert.equal(rt.gridRows(pad)[3][7], '–');
  assert.deepEqual(rt.errors, []);
});
