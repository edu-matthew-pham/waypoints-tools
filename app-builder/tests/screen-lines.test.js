// A screen as a list (core/screen-lines.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { checkProject } from '../src/core/project.js';
import { addBox, boxKind, canSet, linesOf, optionsNeeded, ownFields, read, setBoxKind, write } from '../src/core/screen-lines.js';

const app = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return checkProject(r.project); };
const HIRE = () => app('# App Hire\n- size: phone\n- table hires: tool, days (number)\n\n# Screen Hire\n\n- SaveButton: button "Save"; x: 24; y: 184; width: 342; height: 46\n  - behaviour SavesForm; table: hires; then: new\n- Panel: container; x: 24; y: 260; width: 342; height: 120\n- Inside: text "In it"; in: Panel; width: 100; height: 24\n- ToolInput: text input; label: "Tool"; savesTo: "hires.tool"; x: 24; y: 24; width: 342; height: 66\n- DaysInput: text input; x: 24; y: 104; width: 342; height: 42\n\n## SaveButton clicked\n- ToolInput.text = "{ToolInput.text}!"\n');
const at = (s, n) => { const o = s.objects.find((x) => x.name === n); return [o, o.instances[0]]; };

test('lines go down the screen, with what’s inside something under it', () => {
  const [s] = HIRE().screens;
  assert.deepEqual(linesOf(s).map((l) => [l.o.name, l.deep]), [['ToolInput', 0], ['DaysInput', 0], ['SaveButton', 0], ['Panel', 0], ['Inside', 1]]);
  assert.equal(canSet(s, ...at(s, 'Inside'), 'x'), false); assert.equal(canSet(s, ...at(s, 'Inside'), 'width'), true);
  assert.deepEqual(ownFields('input').map((f) => f.key), ['label', 'takes', 'must', 'savesTo']); assert.deepEqual(ownFields('button').map((f) => f.key), ['words', 'colour']); assert.deepEqual(ownFields('image'), []);
});

test('settings read and change the object’s own, and what’s below makes way', () => {
  const p = HIRE(), [s] = p.screens, [o, i] = at(s, 'DaysInput');
  write(p, s, o, i, 'label', 'Days'); assert.deepEqual([i.label, i.h, at(s, 'SaveButton')[1].y, at(s, 'Panel')[1].y], ['Days', 66, 184, 260]);
  write(p, s, o, i, 'takes', 'long'); assert.equal(at(s, 'SaveButton')[1].y, i.y + i.h + 14); assert.equal(at(s, 'Panel')[1].y, at(s, 'SaveButton')[1].y + 76);
  write(p, s, o, i, 'must', true); write(p, s, o, i, 'must', true); assert.equal(o.behaviours.length, 1); assert.equal(read(o, i, 'must'), true); write(p, s, o, i, 'must', false); assert.equal(o.behaviours.length, 0);
  write(p, s, o, i, 'width', ''); write(p, s, o, i, 'width', 'x'); assert.equal(i.w, 342); write(p, s, o, i, 'width', '200.4'); assert.equal(i.w, 200); write(p, s, o, i, 'visible', false); assert.equal(i.visible, false);
});

test('a box’s kind changes, and events that use it follow', () => {
  const p = HIRE(), [s] = p.screens, [, { id, y }] = at(s, 'ToolInput');
  setBoxKind(p, s, ...at(s, 'ToolInput'), 'dropdown'); let [o, i] = at(s, 'ToolInput');
  assert.deepEqual([o.kind, i.id, i.y, i.label, i.savesTo, boxKind(o, i), optionsNeeded(o, i)], ['dropdown', id, y, 'Tool', 'hires.tool', 'dropdown', true]);
  assert.deepEqual(s.events[0].actions[0], { type: 'setChoice', target: 'ToolInput', value: '"{ToolInput.value}!"' });
  write(p, s, o, i, 'options', 'Saw, Ladder'); assert.equal(optionsNeeded(o, i), false);
  setBoxKind(p, s, o, i, 'date'); [o, i] = at(s, 'ToolInput'); assert.deepEqual([o.kind, i.takes, i.label, s.events[0].actions[0].type], ['input', 'date', 'Tool', 'setText']);
});

test('+ Add a box: under the picked one, or the last, and on an empty screen', () => {
  const p = HIRE(), [s] = p.screens, id = addBox(p, s, at(s, 'ToolInput')[1].id);
  assert.deepEqual(linesOf(s).slice(0, 4).map((l) => l.o.name), ['ToolInput', 'Input1', 'DaysInput', 'SaveButton']); assert.equal(at(s, 'Input1')[1].id, id);
  addBox(p, s, null); assert.deepEqual(linesOf(s).map((l) => l.o.name).slice(2, 5), ['DaysInput', 'Input2', 'SaveButton']);
  const q = app('# App A\n- size: phone\n\n# Screen B\n'), [e] = q.screens; assert.ok(addBox(q, e, null)); assert.deepEqual([e.objects[0].instances[0].y, 'savesTo' in e.objects[0].instances[0]], [24, false]);
});
