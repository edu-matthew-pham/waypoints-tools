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

// ---- Piano (2.32.0) ----
const PIANO = ['# App P', '- extension music', '# Screen Home', '- Piano: piano; x: 20; y: 20; width: 342; height: 150', '- Message: text ""'];
const run = (...lines) => {
  const r = readEventText([...PIANO, ...lines].join('\n')); assert.deepEqual(r.errors, []);
  const out = [], rt = new Runtime(r.project, { hooks: { synth: (cmd, data) => out.push([cmd, data]) } }); rt.start();
  return { rt, out, piano: rt.instancesOf('Piano')[0], says: () => rt.instancesOf('Message')[0].props.text, project: r.project };
};

test('Piano: a key sounds while it is held, and going down runs its event with the note and its name', () => {
  const { rt, out, piano, says } = run('## Piano played', '- Message.text = "{Piano.noteName} {Piano.note}"');
  rt.userChange(piano.id, { down: 66 }); assert.equal(says(), 'F# 66'); assert.deepEqual(piano.props.keysDown, [66]);
  rt.userChange(piano.id, { down: 66 }); rt.userChange(piano.id, { down: 60 }); rt.userChange(piano.id, { up: 66 }); rt.userChange(piano.id, { up: 60 });
  assert.equal(says(), 'C 60'); assert.deepEqual(piano.props.keysDown, []);
  assert.deepEqual(out.map(([c, d]) => [c, d.note, d.dur]), [['playInstrument', 66, 0], ['playInstrument', 60, 0], ['stopNote', 66, undefined], ['stopNote', 60, undefined]]);
  for (const bad of ['x', 60.5, -1, 200, { down: null, up: 'x' }]) rt.userChange(piano.id, bad);
  assert.equal(out.length, 4); assert.deepEqual(rt.errors, []);
});

test('Piano: its highlights are set and cleared by events, and a key it does not have is explained', () => {
  const { rt, piano } = run('## Screen starts', '- Highlight Piano: note = 60', '- Highlight Piano: note = 64', '- Highlight Piano: note = 60', '## Piano played', '- Clear Piano', '- Highlight Piano: note = 40', '- Highlight Piano: note = Piano.noteName');
  assert.deepEqual(piano.props.marked, [60, 64]);
  rt.userChange(piano.id, 62); assert.deepEqual(piano.props.marked, []);
  assert.match(rt.errors[0].message, /keys 60 to 83, so there's no key 40/); assert.match(rt.errors[1].message, /needs a note's number, not "D"/);
});

test('Piano: events can change its instrument, and a wrong one is explained', () => {
  const { rt, out, piano, project } = run('## Piano played', '- Piano.instrument = "Violin"', '- Piano.instrument = "Kazoo"');
  rt.userChange(piano.id, 60); rt.userChange(piano.id, 60);
  assert.deepEqual(out.filter(([c]) => c === 'playInstrument').map(([, d]) => d.program), [0, 40]);
  assert.match(rt.errors[0].message, /Unknown instrument "Kazoo"/);
  assert.equal(project.screens[0].events[0].actions[0].type, 'setPianoInstrument');
  assert.match(eventText(project), /- Piano\.instrument = "Violin"/);
});

test('Piano: a plugged-in keyboard plays it only if it is set to, and only then is MIDI asked for', () => {
  const off = run(), on = readEventText([...PIANO.slice(0, 3), '- Piano: piano; midiKeyboard: yes; instrument: "Organ"', '- Other: piano'].join('\n')).project;
  assert.equal(listensToMidi(off.project), false); assert.equal(listensToMidi(on), true);
  off.rt.midiEvent({ kind: 'noteOn', note: 60, velocity: 9 }); assert.deepEqual(off.out, []);
  const out = [], rt = new Runtime(on, { hooks: { synth: (cmd, data) => out.push([cmd, data]) } }); rt.start();
  rt.midiEvent({ kind: 'noteOn', note: 48, velocity: 9 }); rt.midiEvent({ kind: 'cc', cc: 1, value: 2 }); rt.midiEvent({ kind: 'noteOff', note: 48 });
  assert.deepEqual(out, [['playInstrument', { preset: 'Organ', note: 48, dur: 0 }], ['stopNote', { note: 48 }]]);
});

test('Piano: leaving the screen lets go of keys still held', () => {
  const { rt, out, piano } = run('## Piano played', '- Go to Next', '# Screen Next', '- T: text "Hi"');
  rt.userChange(piano.id, { down: 60 }); rt.tick();
  assert.deepEqual(out.map(([c]) => c), ['playInstrument', 'stopNote']);
});

test('Piano: comes with Music, keeps its settings in event text, and says an instrument it does not know', () => {
  assert.ok(resolve({ level: 4 }, ['music']).kinds.includes('piano')); assert.ok(!resolve({ level: 4 }, []).kinds.includes('piano'));
  const text = [...PIANO.slice(0, 3), '- Piano: piano; instrument: "harp"; noteNames: no; midiKeyboard: yes'].join('\n');
  const p = readEventText(text).project, i = p.screens[0].objects[0].instances[0];
  assert.deepEqual([i.instrument, i.noteNames, i.midiKeyboard], ['Harp', false, true]);
  assert.match(eventText(p), /instrument: "Harp"; noteNames: no; midiKeyboard: yes/);
  assert.equal(eventText(readEventText(eventText(p)).project), eventText(p));
  assert.match(readEventText(text.replace('harp', 'kazoo')).errors[0].message, /no instrument called "kazoo"/);
  i.instrument = 'Nope'; assert.equal(checkProject(p).screens[0].objects[0].instances[0].instrument, 'Piano');
  assert.ok(usesInstruments(p)); i.instrument = 'Organ'; assert.ok(!usesInstruments(p));
});
