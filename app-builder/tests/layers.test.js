// Keeps the layers apart:
//   event-core/ (the shared event-sheet engine, top of waypoints-tools) imports only event-core/: no tool's catalog,
//               objects, editor or levels, so Site Builder can use it as App Builder does;
//   core/       (App Builder's own logic: its catalog, objects, project format) imports only core/ and event-core/;
//   the player  (player.js) only core/, event-core/, shared/ and ui/ (the stage), never state.js, views, panels or edu/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
const EVENT_CORE = resolve(SRC, '../../event-core');
const importsOf = (file) => [...readFileSync(file, 'utf8').matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)]
  .map((m) => resolve(dirname(file), m[1] ?? m[2]));
function reach(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const f of importsOf(file)) reach(f, seen);
  return seen;
}
// a path as the tests name it: core/x.js, ui/x.js, or event-core/x.js
const rel = (f) => (f.startsWith(EVENT_CORE + '/') ? 'event-core/' + relative(EVENT_CORE, f) : relative(SRC, f)).replace(/\\/g, '/');
const jsIn = (dir) => readdirSync(dir).filter((n) => n.endsWith('.js'));

test('event-core/ imports nothing outside event-core/', () => {
  for (const name of jsIn(EVENT_CORE)) {
    for (const f of importsOf(join(EVENT_CORE, name))) assert.ok(rel(f).startsWith('event-core/'), `event-core/${name} imports ${rel(f)}`);
  }
});

test('core/ imports nothing outside core/ and event-core/', () => {
  for (const name of readdirSync(join(SRC, 'core'))) {
    for (const f of importsOf(join(SRC, 'core', name))) assert.ok(/^(core|event-core)\//.test(rel(f)), `core/${name} imports ${rel(f)}`);
  }
});

test('the player needs only core/, event-core/, shared components and the stage (ui/), not the editor or levels', () => {
  const used = [...reach(join(SRC, 'player.js'))].map(rel).filter((f) => f !== 'player.js');
  for (const f of used) assert.ok(/^(core|event-core|ui|shared)\//.test(f), `player.js reaches ${f}`);
  assert.ok(used.includes('ui/stage.js') && used.includes('core/runtime.js') && used.includes('event-core/runtime.js'));
  assert.ok(!used.includes('ui/event-sheet.js'), 'the player should not pull in the event sheet editor');
});
