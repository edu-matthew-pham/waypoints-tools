// Gentle 💡 hints on the event sheet (core/sheet-hints.js; issue log 17 and 22). They show only where the code is
// likely not what the student meant, so every lesson project and template stays quiet about Always.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { alwaysHint, nestHint, nestLevels, ADDS_UP } from '../src/core/sheet-hints.js';
import { ACTIONS } from '../src/core/catalog.js';
import { TEMPLATES, buildTemplate } from '../src/templates.js';

const ev = (conds, actions, extra = {}) => ({ id: 'e', conds, actions, children: [], ...extra });
const addOne = { type: 'addTo', var: 'Score', value: '1' };
const setText = { type: 'setText', target: 'Label', value: '"Hi"' };

test('Always hint: only for a top-level event with no conditions that adds up or repeats, naming the action', () => {
  const msg = alwaysHint(ev([], [setText, addOne]), 0, 'screen');
  assert.match(msg, /^This runs all the time, so “Add 1 to variable Score” happens many times a second\. Add a condition, or use Every tick\.$/);
  assert.equal(alwaysHint(ev([], [setText]), 0, 'screen'), '', 'setting a value gives the same result each tick');
  assert.equal(alwaysHint(ev([], []), 0, 'screen'), '', 'a new event has no hint');
  assert.equal(alwaysHint(ev([{ type: 'everyTick' }], [addOne]), 0, 'screen'), '', 'Every tick says it on purpose');
  assert.equal(alwaysHint(ev([], [addOne]), 1, 'screen'), '', 'a sub-event runs only when its parent does');
  assert.equal(alwaysHint(ev([], [addOne], { else: true }), 0, 'screen'), '', 'Else');
  assert.equal(alwaysHint(ev([], [addOne]), 0, 'function'), '', 'a function runs when called');
  assert.notEqual(alwaysHint(ev([], [addOne]), 0, 'all'), '', 'All screens events tick too');
});

test('every action that adds up or repeats is a real action', () => {
  for (const t of ADDS_UP) assert.ok(ACTIONS[t], t);
});

test('nesting hint: once, on the first event at the fourth level', () => {
  const list = [{ comment: 'note' }, ev([], []), ev([], [])];
  assert.equal(nestHint(list, 1, 3), 'Lots of nesting: could a function or an Else if make this simpler?');
  assert.equal(nestHint(list, 2, 3), '');
  assert.equal(nestHint(list, 1, 2), '');
  assert.equal(nestHint(list, 1, 4), '', 'not again further down the same chain');
});

test('nestLevels counts the deepest chain', () => {
  const deep = (n) => (n ? [ev([], [], { children: deep(n - 1) })] : []);
  assert.equal(nestLevels([]), 0);
  assert.equal(nestLevels(deep(1)), 1);
  assert.equal(nestLevels([{ comment: 'x' }, ...deep(6)]), 6);
});

// "// region: name" then one JSON line (the tutorials' app.json files)
const fixtures = new URL('./fixtures/lessons/', import.meta.url);
const lessonApps = () => readdirSync(fixtures).filter((f) => f.endsWith('.json')).flatMap((f) =>
  readFileSync(new URL(f, fixtures), 'utf8').split(/^\/\/ region: /m).slice(1).map((part) =>
    [`${f} › ${part.slice(0, part.indexOf('\n')).trim()}`, JSON.parse(part.slice(part.indexOf('\n') + 1).split(/^\/\/ endregion/m)[0].trim())]));

test('no lesson project or template gets the Always hint', () => {
  const apps = [...lessonApps(), ...TEMPLATES.filter((t) => !t.pageUrl).map((t) => [t.id, buildTemplate(t.id)])];
  assert.ok(apps.length > 100);
  for (const [name, app] of apps) {
    for (const s of app.screens) for (const e of s.events) assert.equal(alwaysHint(e, 0, 'screen'), '', name);
    for (const e of app.allScreens?.events || []) assert.equal(alwaysHint(e, 0, 'all'), '', name);
  }
});
