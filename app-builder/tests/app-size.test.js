// How tall a fitted app is (../../shared/app-size.js), and the fit setting in a project and in Event Text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SIZES, LINE, fittedSize, playSize, sizeFacts, fitOf, footOf } from '../../shared/app-size.js';
import { DEVICES, checkProject, sizeOf } from '../src/core/project.js';
import { CONDITIONS } from '../src/core/catalog.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';

const obj = (kind, ...instances) => ({ name: kind, kind, instanceVars: [], instances: instances.map((i, n) => ({ id: kind + n, x: 0, y: 0, w: 100, h: 40, ...i })) });
const app = (screens, extra = {}) => ({ version: 4, name: 'A', device: 'web', variables: [], fit: 16, screens: screens.map((objects, n) => ({ id: 's' + n, name: 'S' + n, objects, events: [] })), ...extra });

test('the sizes are the same ones App Builder offers', () => {
  assert.deepEqual(Object.keys(DEVICES), Object.keys(SIZES));
  for (const [k, v] of Object.entries(SIZES)) assert.deepEqual({ w: DEVICES[k].w, h: DEVICES[k].h }, v);
});

test('the height is where the lowest object ends, plus the space; hidden ones count', () => {
  assert.equal(fittedSize(app([[obj('button', { y: 100 })]])).h, 156);
  assert.equal(fittedSize(app([[obj('button', { y: 100 }, { y: 300, visible: false })]])).h, 356);
  // what's inside a box doesn't count, nor what takes no room
  assert.equal(fittedSize(app([[obj('container', { y: 100 }), obj('button', { y: 500, parent: 'container0' }), obj('sound', { y: 500, player: false }), obj('embed', { y: 500, showBox: false })]])).h, 156);
});

test('several screens share the tallest height, and it never makes an app taller', () => {
  const two = app([[obj('button', { y: 100 })], [obj('button', { y: 200 })]]);
  assert.equal(fittedSize(two).h, 256);
  assert.equal(fittedSize(two).tallest.name, 'S1');
  assert.equal(fittedSize(app([[obj('button', { y: 590 })]])).h, 600);
  assert.equal(fittedSize(app([[]])).h, 80, 'an empty app keeps a little height');
  const scrolls = app([[obj('button', { y: 900 })]]); scrolls.screens[0].height = 1200;
  assert.equal(fittedSize(scrolls).h, 600, 'a screen with its own Page height scrolls inside the usual size');
  assert.deepEqual(playSize(scrolls, scrolls.screens[0], sizeOf(scrolls, scrolls.screens[0])), sizeOf(scrolls, scrolls.screens[0]));
});

test('without the setting the player gets the size it always had', () => {
  const p = app([[obj('button', { y: 100 })]]); delete p.fit;
  const size = sizeOf(p, p.screens[0]);
  assert.equal(playSize(p, p.screens[0], size), size);
});

test('lines under the app have their own room: sound credits and the keyboard hint', () => {
  assert.equal(footOf(app([[]])), 0);
  assert.equal(footOf(app([[obj('sound', { player: false })]])), LINE);
  const keys = app([[]]); keys.allScreens = { events: [{ conds: [{ type: 'onKey', key: 'a' }], actions: [] }] };
  assert.equal(footOf(keys), LINE);
  const inner = app([[]]); inner.screens[0].events = [{ conds: [], actions: [], children: [{ conds: [{ type: 'keyHeld' }], actions: [] }] }];
  assert.equal(footOf(inner), LINE);
  // every keyed block in the catalog is one this file knows
  for (const [type, c] of Object.entries(CONDITIONS)) if (c.keyed || type === 'keyHeld') assert.equal(footOf({ screens: [{ events: [{ conds: [{ type }] }] }] }), LINE, type);
});

test('what a site keeps: the fitted shape, or how much empty space there is', () => {
  assert.deepEqual(sizeFacts(app([[obj('button', { y: 100 })]])), { fit: [800, 156] });
  assert.deepEqual(sizeFacts(app([[obj('button', { y: 100 }), obj('sound', { player: false })]])), { fit: [800, 156 + LINE] });
  const off = app([[obj('button', { y: 100 })]]); delete off.fit;
  assert.deepEqual(sizeFacts(off), { spare: 460 });
  assert.deepEqual(sizeFacts({ device: 'web', screens: [{ objects: [obj('button', { y: 520 })] }] }), {}, 'a little space isn’t worth a note');
  assert.deepEqual(sizeFacts({ device: 'web', screens: [{ objects: [] }] }), {});
});

test('a bad fit setting is dropped when a project is opened, and the rest opens', () => {
  for (const bad of [-1, 1.5, '16', null, true, NaN]) assert.equal('fit' in checkProject(app([[]], { fit: bad })), false, String(bad));
  assert.equal(checkProject(app([[]], { fit: 0 })).fit, 0);
  assert.equal(fitOf(9999), 400);
});

test('Event Text keeps the fit there and back, and says what is wrong with a bad one', () => {
  for (const space of [0, 16, 40]) {
    const { project, errors } = readEventText(`# App Strip\n- fit: ${space}\n# Screen Home\n- Go: button; text: "Go"\n`);
    assert.deepEqual(errors, []);
    assert.equal(project.fit, space);
    const text = eventText(project);
    assert.match(text, new RegExp(`^- fit: ${space}$`, 'm'));
    assert.equal(readEventText(text).project.fit, space);
  }
  assert.doesNotMatch(eventText(readEventText('# App Plain\n# Screen Home\n- Go: button; text: "Go"\n').project), /fit/);
  for (const bad of ['yes', '-4', '1.5', '']) assert.ok(readEventText(`# App A\n- fit: ${bad}\n# Screen Home\n`).errors.length, bad);
});
