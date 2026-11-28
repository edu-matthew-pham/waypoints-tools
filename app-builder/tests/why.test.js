// "Why didn't it run?" (29 Nov 2026): while the app handles a click or key, the runtime reports each condition that
// turned out false (the event sheet marks it) and a button click that no event listens for (a note under the app).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { checkProject } from '../src/core/project.js';

const W = (name, kind, extra = {}) => ({ name, kind, instances: [{ id: name + '1', x: 0, y: 0, ...extra }] });
const app = () => checkProject({ version: 1, name: 'Why', device: 'web', features: { level: 2 }, variables: [{ name: 'Minutes', value: 0 }],
  screens: [{ id: 'main', name: 'Home', objects: [W('Save', 'button'), W('Help', 'button'), W('Title', 'text')],
    events: [
      { id: 'e1', else: false, conds: [{ type: 'onClicked', target: 'Save' }, { type: 'compareVar', var: 'Minutes', op: '>', value: '5' }], actions: [{ type: 'setVar', var: 'Minutes', value: '0' }], children: [] },
      { id: 'e2', else: false, conds: [{ type: 'compareVar', var: 'Minutes', op: '>', value: '100' }], actions: [], children: [] }, // every tick
    ] }] });

test('a click whose event stops at a false condition says which one; tick events stay quiet', () => {
  const falses = [], unheard = [];
  const rt = new Runtime(app(), { hooks: { onCondFalse: (id, i) => falses.push([id, i]), onUnheard: (o) => unheard.push(o.object) } });
  rt.start();
  for (let i = 0; i < 5; i++) rt.tick();
  assert.deepEqual(falses, [], 'Every tick events are not reported');
  rt.click('Save1');
  assert.deepEqual(falses, [['e1', 1]], 'the second condition (Minutes > 5) was false');
  assert.deepEqual(unheard, [], 'an event listens for Save');
  rt.setVar('Minutes', 10); falses.length = 0;
  rt.click('Save1');
  assert.deepEqual(falses, [], 'it ran this time');
});

test('a button nobody listens for is reported; a text isn’t', () => {
  const unheard = [];
  const rt = new Runtime(app(), { hooks: { onUnheard: (o) => unheard.push(o.object) } });
  rt.start();
  rt.click('Help1');
  rt.click('Title1');
  assert.deepEqual(unheard, ['Help']);
});
