import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, addObject, newEvent, checkProject } from '../src/core/project.js';
import { dropdownOptions } from '../src/core/components.js';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';

test('Table-bound Dropdown reads options from a chosen table column', () => {
  const rows = [{ title: 'Twinkle', notes: '0,0,4,4' }, { title: 'Ode', notes: '2,2,3,4' }];
  assert.deepEqual(dropdownOptions({ source: 'Songs', field: 'title' }, rows, ['title', 'notes']), ['Twinkle', 'Ode']);
  assert.deepEqual(dropdownOptions({ source: 'Songs', field: 'notes' }, rows, ['title', 'notes']), ['0,0,4,4', '2,2,3,4']);
  assert.deepEqual(dropdownOptions({ source: 'Songs', field: '' }, rows, ['title', 'notes']), ['Twinkle', 'Ode']);
});

test('Create copy spawns a visible picked instance with fresh vars, and Destroy removes picked copies', () => {
  const p = checkProject(newProject('GridSpawn'));
  const s = p.screens[0];
  const cell = addObject(s, 'button').obj;
  cell.name = 'Cell';
  cell.instanceVars.push({ name: 'num', value: -1 });
  cell.instances[0].visible = false; // hidden template
  s.events.push(
    newEvent({
      conds: [{ type: 'onStart' }],
      children: [
        newEvent({
          conds: [{ type: 'repeat', count: '4' }],
          actions: [
            { type: 'createCopy', target: 'Cell', x: '20 + index * 60', y: '40' },
            { type: 'setInst', target: 'Cell', var: 'num', value: 'index' },
            { type: 'setText', target: 'Cell', value: '"#{index}"' },
          ],
        }),
      ],
    }),
    newEvent({
      conds: [{ type: 'onClicked', target: 'Cell' }],
      actions: [{ type: 'destroy', target: 'Cell' }],
    }),
  );

  const rt = new Runtime(p, {});
  rt.start();
  const copies = rt.instancesOf('Cell');
  assert.equal(copies.length, 5); // 1 hidden template + 4 spawned copies
  const spawned = copies.slice(1);
  assert.deepEqual(spawned.map((c) => c.props.visible), [true, true, true, true]);
  assert.deepEqual(spawned.map((c) => c.props.x), [20, 80, 140, 200]);
  assert.deepEqual(spawned.map((c) => c.vars.num), [0, 1, 2, 3]);
  assert.deepEqual(spawned.map((c) => c.props.text), ['#0', '#1', '#2', '#3']);

  // Clicking spawned copy #1 destroys only that copy
  rt.click(spawned[1].id);
  assert.equal(rt.instancesOf('Cell').length, 4);
  assert.deepEqual(rt.instancesOf('Cell').slice(1).map((c) => c.vars.num), [0, 2, 3]);
  assert.deepEqual(rt.errors, []);

  // Round-trip through Event Text
  const txt = eventText(p);
  assert.match(txt, /- Create Cell at 20 \+ index \* 60, 40/);
  assert.match(txt, /- Destroy Cell/);
  const back = readEventText(txt);
  assert.deepEqual(back.errors, []);
  assert.equal(eventText(back.project), txt);
});
