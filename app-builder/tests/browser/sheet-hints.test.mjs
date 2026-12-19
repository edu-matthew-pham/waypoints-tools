// Gentle 💡 hints on the event sheet (issue log 17 and 22): "runs all the time" on an Always event that adds up,
// the nesting hint at the fourth level, and the Text view's note past five levels.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';

after(close);

const ev = (id, conds, actions, children = []) => ({ id, else: false, conds, actions, children });
const check = (n) => [{ type: 'compareVar', var: 'Score', op: '>', value: String(n) }];
const chain = (n, at = 1) => (at > n ? [] : [ev('d' + at, check(at), [], chain(n, at + 1))]);
const app = (events) => ({ version: 1, name: 'Hints', device: 'phone', features: { level: 4 }, variables: [{ name: 'Score', value: 0 }],
  screens: [{ id: 'main', name: 'Home', objects: [{ name: 'Out', kind: 'text', instanceVars: [], instances: [{ id: 'o', x: 20, y: 20, w: 200, h: 32, text: '', visible: true, vars: {} }] }], events }] });

test('Always hint names the action that adds up; a display-only Always stays quiet', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app([ev('a', [], [{ type: 'setText', target: 'Out', value: '"{Score}"' }]), ev('b', [], [{ type: 'addTo', var: 'Score', value: '1' }])]));
  await p.click("[data-ab='tab:events']");
  const hints = p.locator("[data-ab='hint']");
  assert.equal(await hints.count(), 1);
  assert.match(await hints.textContent(), /This runs all the time, so “Add 1 to variable Score” happens many times a second\./);
  assert.equal(await p.locator(".ev[data-id='b'] > [data-ab='hint']").count(), 1);
  // adding a condition makes it go
  await loadProject(p, app([ev('b', [{ type: 'everyTick' }], [{ type: 'addTo', var: 'Score', value: '1' }])]));
  assert.equal(await p.locator("[data-ab='hint']").count(), 0);
  assert.deepEqual(p.errors, []);
});

test('nesting hint once at the fourth level; Text view notes nesting past five', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, app([ev('top', [{ type: 'onStart' }], [], chain(3))]));
  await p.click("[data-ab='tab:events']");
  assert.equal(await p.locator("[data-ab='hint']").count(), 1);
  assert.equal(await p.locator(".ev[data-id='d3'] > [data-ab='hint']").textContent(), '💡 Lots of nesting: could a function or an Else if make this simpler?');
  await p.click("[data-ab='view:text']");
  assert.doesNotMatch(await p.textContent('.hint'), /nested more than 5/);
  await loadProject(p, app([ev('top', [{ type: 'onStart' }], [], chain(5))]));
  await p.click("[data-ab='tab:events']");
  assert.match(await p.textContent('#tab-events .hint, .hint'), /nested more than 5 levels deep/);
  assert.deepEqual(p.errors, []);
});
