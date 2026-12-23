import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, addObject, newEvent, checkProject } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { resolve } from '../src/edu/features.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';

test('extensions are hidden by default at Level 4 and unlocked when enabled on the project', () => {
  const off = resolve({ level: 4 }, []);
  assert.equal(off.kinds.includes('chart'), false);
  assert.equal(off.act.has('playNote'), false);
  assert.equal(off.cond.has('onMidiNote'), false);

  const on = resolve({ level: 4 }, ['charts', 'synth', 'midi']);
  assert.equal(on.kinds.includes('chart'), true);
  assert.equal(on.act.has('playNote'), true);
  assert.equal(on.cond.has('onMidiNote'), true);
});

test('MIDI Instruments enables per-note playback without enabling Synth & Drums', () => {
  const { project, errors } = readEventText(`# App Two instruments
- extension instruments

# Screen Studio

## Screen starts
- Play instrument "Soft bells" note 60 for 0.4
- Play instrument "Harp" note 60 for 0.4
- Play instrument 127 note 0 for 0.1
- Hit MIDI drum 36 with kit "Electronic" at velocity 90
`);
  assert.deepEqual(errors, []);
  assert.ok(resolve({ level: 4 }, ['instruments']).act.has('playInstrument'));
  assert.ok(!resolve({ level: 4 }, ['synth']).act.has('playInstrument'));
  assert.ok(resolve({ level: 4 }, ['instruments']).act.has('playMidiDrum'));
  assert.ok(!resolve({ level: 4 }, ['synth']).act.has('playMidiDrum'));
  const heard = [];
  const rt = new Runtime(project, { hooks: { synth: (cmd, data) => heard.push([cmd, data]) } });
  rt.start();
  assert.deepEqual(heard, [
    ['playInstrument', { preset: 'Soft bells', note: 60, dur: 0.4 }],
    ['playInstrument', { program: 46, preset: 'Pluck', note: 60, dur: 0.4 }],
    ['playInstrument', { program: 127, preset: 'Pluck', note: 0, dur: 0.1 }],
    ['playMidiDrum', { note: 36, kit: 'electronic', velocity: 90 }],
  ]);
  assert.deepEqual(rt.errors, []);
});

test('Synth & MIDI extensions: MIDI note triggers synth playNote and updates MIDI.note/velocity', () => {
  const p = checkProject(newProject('MidiSynth'));
  p.extensions = ['synth', 'midi'];
  const s = p.screens[0];
  const msg = addObject(s, 'text').obj; msg.name = 'Msg';
  s.events.push(
    newEvent({
      conds: [{ type: 'onMidiNote' }],
      actions: [
        { type: 'setSynthWave', wave: '"sawtooth"' },
        { type: 'playNote', note: 'MIDI.note', seconds: '0.5' },
        { type: 'setText', target: 'Msg', value: '"Note {MIDI.note} vel {MIDI.velocity}"' },
      ],
    }),
    newEvent({
      conds: [{ type: 'onMidiNoteOff' }],
      actions: [{ type: 'stopNote', note: 'MIDI.note' }],
    }),
    newEvent({
      conds: [{ type: 'onMidiCC' }],
      actions: [{ type: 'playDrum', drum: '"kick"' }, { type: 'setText', target: 'Msg', value: '"CC {MIDI.cc}={MIDI.value}"' }],
    }),
  );

  const synthCalls = [];
  const rt = new Runtime(p, { hooks: { synth: (cmd, data) => synthCalls.push([cmd, data]) } });
  rt.start();

  rt.midiEvent({ kind: 'noteOn', note: 64, velocity: 110, channel: 1 });
  assert.equal(rt.instancesOf('Msg')[0].props.text, 'Note 64 vel 110');
  assert.deepEqual(synthCalls[0], ['setWave', { wave: 'sawtooth' }]);
  assert.deepEqual(synthCalls[1], ['playNote', { note: 64, dur: 0.5 }]);

  rt.midiEvent({ kind: 'noteOff', note: 64, channel: 1 });
  assert.deepEqual(synthCalls[2], ['stopNote', { note: 64 }]);

  rt.midiEvent({ kind: 'cc', cc: 64, value: 127, channel: 1 });
  assert.equal(rt.instancesOf('Msg')[0].props.text, 'CC 64=127');
  assert.deepEqual(synthCalls[3], ['playDrum', { drum: 'kick' }]);
  assert.deepEqual(rt.errors, []);
});

test('Extensions and Chart component round-trip through Event Text', () => {
  const p = checkProject(newProject('DataChart'));
  p.extensions = ['charts', 'synth'];
  p.variables.push({ name: 'Sales', table: { fields: [{ name: 'day', type: 'text' }, { name: 'total', type: 'number' }] }, value: [{ day: 'Mon', total: 12 }, { day: 'Tue', total: 19 }] });
  const s = p.screens[0];
  const ch = addObject(s, 'chart').obj; ch.name = 'Graph';
  ch.instances[0].source = 'Sales';
  ch.instances[0].chartType = 'line';
  ch.instances[0].xField = 'day';
  ch.instances[0].yField = 'total';
  s.events.push(newEvent({ conds: [{ type: 'onStart' }], actions: [{ type: 'playDrum', drum: '"hat"' }] }));

  const txt = eventText(p);
  assert.match(txt, /^- extension charts$/m);
  assert.match(txt, /^- extension synth$/m);
  assert.match(txt, /Graph: chart/);

  const back = readEventText(txt);
  assert.deepEqual(back.errors, []);
  assert.deepEqual(back.project.extensions, ['charts', 'synth']);
  assert.equal(eventText(back.project), txt);
});

test('linear graph is optional, round-trips and can use the slider event and action', () => {
  assert.equal(resolve({level: 4}, []).kinds.includes('lineargraph'), false);
  assert.equal(resolve({level: 4}, ['graphs']).kinds.includes('lineargraph'), true);
  const p = newProject('Graph demo'); p.extensions = ['graphs'];
  const s = p.screens[0];
  const g = addObject(s, 'lineargraph').obj; g.name = 'Graph';
  g.instances[0].value = -1; g.instances[0].intercept = 2;
  const t = addObject(s, 'text').obj; t.name = 'Msg';
  s.events.push(newEvent({ conds: [{ type: 'onStart' }], actions: [{ type: 'setSlider', target: 'Graph', value: '9' }] }),
    newEvent({ conds: [{ type: 'onSlid', target: 'Graph' }], actions: [{ type: 'setText', target: 'Msg', value: '"Slope {Graph.value}"' }] }));
  const parsed = readEventText(eventText(p));
  assert.deepEqual(parsed.errors, []);
  const rt = new Runtime(parsed.project, {}); rt.start();
  const line = rt.instancesOf('Graph')[0];
  assert.equal(line.props.value, 5);
  assert.equal(line.props.intercept, 2);
  rt.userChange(line.id, -2.5);
  assert.equal(rt.instancesOf('Msg')[0].props.text, 'Slope -2.5');
});

test('the extensions an app uses are the ones its template turns on; an AI app gets those and no others', async () => {
  const { usedExtensions, useExtensions, enabledExtensions } = await import('../src/core/extensions.js');
  const { TEMPLATES, buildTemplate } = await import('../src/templates.js');
  for (const t of TEMPLATES) { const p = buildTemplate(t.id); assert.deepEqual(usedExtensions(p).sort(), enabledExtensions(p).sort(), t.id); }
  const read = (...lines) => readEventText(['# App T', ...lines].join('\n')).project;
  const p = read('- extension midi', '- extension export', '# Screen Home', '- A: button "A"', '- B: text ""', '// Model.x and MIDI.y in a note are only words', '## A clicked', '- Play note 60 for 1', '- B.text = "{MIDI.note}"');
  assert.deepEqual(useExtensions(p), ['Synth & Drums', 'Web MIDI']); assert.deepEqual(p.extensions, ['synth', 'midi']);
  const q = read('- extension charts', '- extension export', '# Screen Home', '- A: button "A"', '// Model.x is only words here', '## A clicked', '- Toast "Hi"');
  assert.deepEqual(useExtensions(q, ['export']), []); assert.deepEqual(q.extensions, ['export'], 'one the open app has on stays');
  assert.deepEqual(useExtensions(q), []); assert.equal('extensions' in q, false);
});
