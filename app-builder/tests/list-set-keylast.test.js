import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, addObject, newEvent, checkProject } from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';

test('listSetAll with list literal and split(), plus Key.last and indexOf()', () => {
  const p = checkProject(newProject('ListAndKey'));
  p.variables.push({ name: 'Notes', value: [] }, { name: 'Keys', value: ['A', 'S', 'D', 'F'] }, { name: 'Idx', value: -1 });
  const s = p.screens[0];
  const msg = addObject(s, 'text').obj; msg.name = 'Msg';
  const btn = addObject(s, 'button').obj; btn.name = 'LoadBtn';
  const btn2 = addObject(s, 'button').obj; btn2.name = 'SplitBtn';
  s.events.push(
    newEvent({ conds: [{ type: 'onClicked', target: 'LoadBtn' }], actions: [{ type: 'listSetAll', list: 'Notes', value: '[0, 0, 4, 4, 5, 5, 4]' }] }),
    newEvent({ conds: [{ type: 'onClicked', target: 'SplitBtn' }], actions: [{ type: 'listSetAll', list: 'Notes', value: 'split("2, 2, 3, 4", ",")' }] }),
    newEvent({
      conds: [{ type: 'onKey', key: 'any' }],
      actions: [
        { type: 'setVar', var: 'Idx', value: 'indexOf(Keys, Key.last)' },
        { type: 'setText', target: 'Msg', value: '"Key {Key.last} -> {Idx}"' },
      ],
    }),
  );

  const rt = new Runtime(p, {});
  rt.start();
  rt.click(rt.instancesOf('LoadBtn')[0].id);
  assert.deepEqual(rt.listOf('Notes'), [0, 0, 4, 4, 5, 5, 4]);

  rt.click(rt.instancesOf('SplitBtn')[0].id);
  assert.deepEqual(rt.listOf('Notes'), ['2', '2', '3', '4']);

  rt.key('d', true);
  assert.equal(rt.getVar('Idx'), 2);
  assert.equal(rt.instancesOf('Msg')[0].props.text, 'Key D -> 2');

  rt.key('z', true);
  assert.equal(rt.getVar('Idx'), -1);
  assert.equal(rt.instancesOf('Msg')[0].props.text, 'Key Z -> -1');
  assert.deepEqual(rt.errors, []);

  // Round-trip through Event Text
  const txt = eventText(p);
  assert.match(txt, /- Notes = \[0, 0, 4, 4, 5, 5, 4\]/);
  const back = readEventText(txt);
  assert.deepEqual(back.errors, []);
  assert.equal(eventText(back.project), txt);
});

test('find(Table, field, value) looks up a matching row and allows reading its fields', () => {
  const p = checkProject(newProject('FindTest'));
  p.variables.push(
    { name: 'Songs', table: { fields: [{ name: 'title', type: 'text' }, { name: 'notes', type: 'text' }] }, value: [{ title: 'Twinkle', notes: '0,0,4,4' }, { title: 'Ode', notes: '2,2,3,4' }] },
    { name: 'Cur', value: [] },
  );
  const s = p.screens[0];
  const btn = addObject(s, 'button').obj; btn.name = 'PickOde';
  const msg = addObject(s, 'text').obj; msg.name = 'Msg';
  s.events.push(newEvent({
    conds: [{ type: 'onClicked', target: 'PickOde' }],
    actions: [
      { type: 'listSetAll', list: 'Cur', value: 'split(find(Songs, "title", "Ode").notes, ",")' },
      { type: 'setText', target: 'Msg', value: 'find(Songs, "title", "Twinkle").notes' },
    ],
  }));

  const rt = new Runtime(p, {});
  rt.start();
  rt.click(rt.instancesOf('PickOde')[0].id);
  assert.deepEqual(rt.listOf('Cur'), ['2', '2', '3', '4']);
  assert.equal(rt.instancesOf('Msg')[0].props.text, '0,0,4,4');
  assert.deepEqual(rt.errors, []);
});

test('2D List: Grid[row][col] reads, writes via listSet2D, and round-trips in Event Text', () => {
  const src = `# App Grid 2D
- list Grid = [[0, 0, 0], [0, 0, 0]]
- variable cell = 0

# Screen Main
- Toggle: button "Toggle"

## Toggle clicked
- Grid[1][2] = 1
- cell = Grid[1][2]
`;
  const r = readEventText(src);
  assert.deepEqual(r.errors, []);
  const printed = eventText(r.project);
  assert.match(printed, /Grid\[1\]\[2\] = 1/);
  assert.deepEqual(readEventText(printed).errors, []);

  const rt = new Runtime(r.project);
  rt.start();
  rt.click(rt.instancesOf('Toggle')[0].id);
  assert.equal(rt.getVar('cell'), 1);
  assert.deepEqual(rt.listOf('Grid'), [[0, 0, 0], [0, 0, 1]]);
});
