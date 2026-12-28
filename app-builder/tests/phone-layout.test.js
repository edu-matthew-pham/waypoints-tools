// "Rearrange on phones" (src/core/phone-layout.js): the order, the sizes, which screens keep their own arrangement, and
// the setting in a project and in Event Text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, keepsItsPlace, linesOf, rearranges } from '../src/core/phone-layout.js';
import { checkProject } from '../src/core/project.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';

const box = (id, kind, x, y, w, h, more = {}) => ({ id, kind, x, y, w, h, text: id, ...more });
const ids = (lines) => lines.map((l) => l.map((b) => b.id).join('+'));
const lay = (boxes, more) => arrange(boxes, { width: 366, measure: (b) => b.h, ...more });

test('it reads down the screen, and one column before the next', () => {
  assert.deepEqual(ids(linesOf([
    box('Save', 'button', 420, 300, 150, 46), box('Title', 'text', 20, 10, 700, 40), box('List', 'list', 20, 60, 380, 500),
    box('Name', 'input', 420, 70, 300, 42), box('Email', 'input', 420, 130, 300, 42),
  ])), ['Title', 'List', 'Name', 'Email', 'Save']);
});

test('a label stays beside its box, and small buttons stay side by side while they fit', () => {
  assert.deepEqual(ids(linesOf([box('Box', 'input', 140, 20, 220, 42), box('Label', 'text', 20, 24, 100, 32)])), ['Label+Box']);
  const { places } = lay([1, 2, 3, 4].map((n) => box('B' + n, 'button', n * 190, 20, 180, 46)));
  assert.equal(new Set(places.map((p) => p.y)).size, 1);
  assert.equal(new Set(places.map((p) => p.w)).size, 1, 'they share the room evenly');
});

test('everything is inside the width, and nothing is on top of anything else', () => {
  const kinds = ['button', 'text', 'input', 'table', 'image', 'shape', 'dropdown'];
  const boxes = Array.from({ length: 40 }, (_, n) => box('o' + n, kinds[n % 7], (n % 5) * 230, Math.floor(n / 5) * 70, 200 + (n % 3) * 9, 60));
  for (const width of [280, 366, 560]) {
    const { places, height } = lay(boxes, { width });
    assert.equal(places.length, 40);
    for (const p of places) assert.ok(p.x >= 12 && p.x + p.w <= width - 11 && p.y + p.h <= height, JSON.stringify(p));
    for (const a of places) for (const b of places) if (a !== b) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.id} is over ${b.id}`);
  }
});

test('a coloured box stays behind what’s on it, and a window over the screen comes before what it covers', () => {
  const { places } = lay([box('Panel', 'shape', 20, 20, 700, 200), box('In', 'text', 40, 40, 300, 30), box('Under', 'text', 20, 300, 300, 30)]);
  const [panel, inside, under] = places;
  assert.ok(inside.y > panel.y && inside.y + inside.h < panel.y + panel.h && inside.x > panel.x);
  assert.ok(under.y >= panel.y + panel.h);
  assert.deepEqual(ids(linesOf([box('Title', 'text', 20, 10, 300, 30), box('List', 'list', 20, 60, 760, 480), box('Window', 'container', 200, 100, 400, 300)])), ['Title', 'Window', 'List']);
});

const app = (objects, more = {}) => ({ version: 4, name: 'A', device: 'web', variables: [], phones: true, screens: [{ id: 's', name: 'Home', objects, events: [], ...more }] });
const obj = (name, kind, at, more = {}) => ({ name, kind, instanceVars: [], instances: [{ id: name, x: 0, y: 0, w: 100, h: 40, text: '', visible: true, ...at }], ...more });

test('a screen where places matter keeps its own arrangement, and says why', () => {
  const why = (p) => keepsItsPlace(p, p.screens[0]);
  assert.equal(why(app([obj('Go', 'button')])), '');
  assert.equal(why(app([obj('Tile', 'shape', {}, { behaviours: [{ id: 'draggable' }] })])), 'Tile has Draggable');
  const move = (target, prop) => ({ events: [{ conds: [], actions: [], children: [{ conds: [], actions: [{ type: 'setSize', target, prop, value: '1' }] }] }] });
  assert.equal(why(app([obj('Ball', 'shape')], move('Ball', 'x'))), 'events move Ball');
  assert.equal(why(app([obj('Bar', 'shape')], move('Bar', 'w'))), '', 'a bar that grows is fine');
  assert.equal(why(app([obj('Plan', 'image', { w: 400, h: 300 }), obj('Pin', 'button', { x: 50, y: 50, w: 40 })])), 'Pin sits on Plan');
  assert.equal(why(app([obj('Plan', 'image', { w: 400, h: 300 }), obj('Pin', 'button', { x: 50, y: 50, w: 40, visible: false })])), '');
});

test('it’s off unless it was turned on, and never for an app made for a phone', () => {
  const p = app([obj('Go', 'button')]);
  assert.equal(rearranges(p, p.screens[0]), true);
  assert.equal(rearranges({ ...p, phones: undefined }, p.screens[0]), false);
  assert.equal(rearranges({ ...p, device: 'phone' }, p.screens[0]), false);
});

test('the setting is kept in a project and in Event Text, and a bad one is dropped', () => {
  assert.equal(checkProject(app([])).phones, true);
  assert.equal('phones' in checkProject({ ...app([]), phones: 'yes' }), false);
  const text = eventText(checkProject(app([obj('Go', 'button')])));
  assert.match(text, /^- rearrange on phones: on$/m);
  assert.equal(readEventText(text).project.phones, true);
  const off = app([obj('Go', 'button')]); delete off.phones;
  assert.doesNotMatch(eventText(checkProject(off)), /phones/);
});
