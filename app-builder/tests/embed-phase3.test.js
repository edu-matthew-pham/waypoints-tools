import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, addObject, checkProject } from '../src/core/project.js';
import { embedStarterHtml } from '../src/core/embed-bridge.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';

test('embedStarterHtml generates valid HTML for bridge, synth and canvas starters', () => {
  const b = embedStarterHtml({ sends: 'note', listens: 'wave', kind: 'bridge' });
  assert.match(b, /name: 'note'/);
  assert.match(b, /name === 'wave'/);

  const s = embedStarterHtml({ kind: 'synth' });
  assert.match(s, /AudioContext/);
  assert.match(s, /playNote/);

  const c = embedStarterHtml({ sends: 'pos', listens: 'colour', kind: 'canvas' });
  assert.match(c, /<canvas/);
  assert.match(c, /name: 'pos'/);
});

test('Embed showBox: false (headless) round-trips through Event Text', () => {
  const p = checkProject(newProject('HeadlessSynth'));
  const e = addObject(p.screens[0], 'embed').obj;
  e.name = 'Synth';
  e.instances[0].listens = 'playNote, wave';
  e.instances[0].showBox = false;

  const txt = eventText(p);
  assert.match(txt, /show box: no/);
  const back = readEventText(txt);
  assert.deepEqual(back.errors, []);
  assert.equal(back.project.screens[0].objects[0].instances[0].showBox, false);
  assert.equal(eventText(back.project), txt);
});
