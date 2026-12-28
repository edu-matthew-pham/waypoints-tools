// The Music extension: Synth & Drums, Web MIDI and MIDI Instruments in one (2.31.0), and apps made before they joined
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkProject, newProject } from '../src/core/project.js';
import { newEvent } from '../../event-core/events.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { Runtime } from '../src/core/runtime.js';
import { EXTENSIONS, enabledExtensions, listensToMidi } from '../src/core/extensions.js';
import { ACTIONS, JOINED, defaultParams } from '../src/core/catalog.js';
import { usesInstruments } from '../src/core/instruments.js';
import { fromParams, resolve } from '../src/edu/features.js';

const read = (...lines) => readEventText(['# App T', '# Screen Home', '- A: button "A"', ...lines].join('\n'));
const heard = (project) => {
  const out = [], rt = new Runtime(project, { hooks: { synth: (cmd, data) => out.push([cmd, data]) } });
  rt.start();
  return { out, errors: rt.errors.map((e) => e.message) };
};
const play = (...actions) => { const r = read('## Screen starts', ...actions.map((a) => '- ' + a)); assert.deepEqual(r.errors, []); return heard(r.project); };

test('the old extension names turn on Music, once, in a saved app and in event text', () => {
  const p = newProject('Old'); p.extensions = ['charts', 'synth', 'midi', 'instruments'];
  assert.deepEqual(enabledExtensions(p), ['charts', 'music']);
  assert.deepEqual(checkProject(p).extensions, ['charts', 'music']);
  for (const id of EXTENSIONS.music.was) {
    const r = readEventText(`# App T\n- extension ${id}\n\n# Screen Home`);
    assert.deepEqual(r.errors, []); assert.deepEqual(r.project.extensions, ['music']);
  }
  assert.match(readEventText('# App T\n- extension piano\n\n# Screen Home').errors[0].message, /Unknown extension "piano"/);
});

test('a saved app with the two joined actions plays exactly what it did, wherever they are', () => {
  const p = newProject('Old'); p.extensions = ['instruments'];
  const note = { type: 'playInstrument', instrument: '"Harp"', note: '64', seconds: '0.5' }, drum = { type: 'playMidiDrum', note: '42', kit: '"Acoustic"', velocity: '90' };
  const start = () => newEvent({ conds: [{ type: 'onStart' }], actions: [{ ...note }] });
  p.screens[0].events = [{ ...start(), children: [newEvent({ actions: [{ ...drum }] })] }];
  p.allScreens = { events: [start()] };
  p.functions = [{ id: 'f1', name: 'Tune', params: [], events: [newEvent({ actions: [{ ...drum }] })] }];
  checkProject(p);
  assert.ok(!/playInstrument|playMidiDrum/.test(JSON.stringify(p)));
  const n = ['playInstrument', { program: 46, preset: 'Pluck', note: 64, dur: 0.5 }], d = ['playMidiDrum', { note: 42, kit: 'acoustic', velocity: 90 }];
  assert.deepEqual(heard(p), { out: [n, n, d], errors: [] });
  assert.deepEqual(p.functions[0].events[0].actions, [{ type: 'playDrum', drum: '42', options: { kit: '"Acoustic"', velocity: '90' } }]);
  assert.equal(eventText(checkProject(readEventText(eventText(p)).project)), eventText(p));
});

test('Play note: the synth on its own, or with an instrument, which 0 seconds holds', () => {
  assert.deepEqual(play('Play note 60 for 0.4', 'Play note 60 for 0.4: instrument = "Piano"', 'Play note 60 for 0: instrument = "Organ"', 'Stop note 60'), { errors: [], out: [
    ['playNote', { note: 60, dur: 0.4 }],
    ['playInstrument', { program: 0, preset: 'Soft bells', note: 60, dur: 0.4 }],
    ['playInstrument', { preset: 'Organ', note: 60, dur: 0 }],
    ['stopNote', { note: 60 }]] });
  assert.match(play('Play note 60 for 1: instrument = "Kazoo"').errors[0], /Unknown instrument "Kazoo"/);
  assert.match(play('Play note 60 for -1: instrument = "Piano"').errors[0], /0 to hold/);
});

test('Play drum: a name or a number, and a kit and how hard if you say', () => {
  assert.deepEqual(play('Play drum "kick"', 'Play drum 36', 'Play drum "snare": kit = "Acoustic"', 'Play drum "Open hat": velocity = 50', 'Play drum 42: kit = "Electronic", velocity = 90'), { errors: [], out: [
    ['playDrum', { drum: 'kick' }],
    ['playMidiDrum', { note: 36, kit: 'electronic', velocity: 127 }],
    ['playMidiDrum', { note: 38, kit: 'acoustic', velocity: 127 }],
    ['playMidiDrum', { note: 46, kit: 'electronic', velocity: 50 }],
    ['playMidiDrum', { note: 42, kit: 'electronic', velocity: 90 }]] });
  assert.match(play('Play drum "gong": kit = "Acoustic"').errors[0], /Unknown drum "gong"/);
});

test('a setting left out is left out of the text, and a wrong one is named', () => {
  const lines = ['Play note 60 for 1', 'Play drum 36: velocity = 80'];
  const r = read('## A clicked', ...lines.map((l) => '- ' + l));
  for (const l of lines) assert.match(eventText(r.project), new RegExp(`^- ${l}$`, 'm'));
  assert.match(read('## A clicked', '- Play note 60 for 1: instrumnet = "Piano"').errors[0].message, /no setting called "instrumnet" here\. The one setting is instrument/);
  assert.match(read('## A clicked', '- Play drum 36: loud = 1').errors[0].message, /The settings are kit and velocity/);
});

test('the old lines still read, and are rewritten the new way', () => {
  for (const [old, now] of [
    ['Play instrument "Piano" note 60 for 0.4', 'Play note 60 for 0.4: instrument = "Piano"'],
    ['Play "Piano" note 60 for 0.4 seconds', 'Play note 60 for 0.4: instrument = "Piano"'],
    ['Hit MIDI drum 36 with kit "Acoustic" at velocity 100', 'Play drum 36: kit = "Acoustic", velocity = 100'],
    ['Hit MIDI.drum: note = 36, kit = "Acoustic", velocity = 100', 'Play drum 36: kit = "Acoustic", velocity = 100']]) {
    const r = read('## A clicked', '- ' + old);
    assert.deepEqual(r.errors, [], old); assert.ok(r.notes.some((n) => n.fix === '- ' + now), `${old}: ${JSON.stringify(r.notes)}`);
    assert.ok(eventText(r.project).includes('- ' + now), old);
  }
});

test('only an app that listens to a music keyboard connects to one, so the browser asks only then', () => {
  const app = (...lines) => readEventText(['# App T', '- extension music', '# Screen Home', '- A: button "A"', ...lines].join('\n')).project;
  assert.equal(listensToMidi(app('## A clicked', '- Play note 60 for 1')), false);
  assert.equal(listensToMidi(app('// MIDI.note in a comment', '## A clicked', '- Play note 60 for 1')), false);
  assert.equal(listensToMidi(app('## MIDI.note pressed', '- Play note 60 for 1')), true);
  assert.equal(listensToMidi(app('## A clicked', '- Play note MIDI.note for 1')), true);
  const off = app('## A clicked', '- Play note MIDI.note for 1'); delete off.extensions;
  assert.equal(listensToMidi(off), false);
});

test('the credit for the recorded instruments shows only for an app that can play them', () => {
  const uses = (line) => usesInstruments(read('## A clicked', '### After 1 seconds', '- ' + line).project);
  assert.deepEqual(['Play note 60 for 1', 'Play drum 36', 'Play note 60 for 1: instrument = "Piano"', 'Play drum 36: kit = "Acoustic"'].map(uses), [false, false, true, true]);
});

test('a lesson that allows one of the joined actions offers what it became', () => {
  const { allow } = fromParams('?allow=onClicked,playInstrument,playNote,playMidiDrum');
  assert.deepEqual(allow.act, ['playNote', 'playDrum']);
  assert.ok(resolve({ level: 1, allow: { act: ['playInstrument'] } }).act.has('playNote'));
  for (const id of Object.keys(JOINED)) assert.equal(id in ACTIONS, false);
  assert.deepEqual(defaultParams(ACTIONS.playNote, { objects: [], variables: [], screens: [] }).options, {});
});
