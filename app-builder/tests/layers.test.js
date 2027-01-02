// Keeps the layers apart:
//   event-core/ (the shared event-sheet engine, top of waypoints-tools) imports only event-core/: no tool's catalog,
//               objects, editor or levels, so Site Builder can use it as App Builder does;
//   ../shared/  (small helpers more than one tool uses, top of waypoints-tools) imports only itself;
//   core/       (App Builder's own logic: its catalog, objects, project format) imports only core/, event-core/ and ../shared/;
//   the player  (player.js) only core/, event-core/, ../shared/, shared/ (components) and ui/ (the stage), never state.js, views, panels or edu/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
const EVENT_CORE = resolve(SRC, '../../event-core');
const TOOLS_SHARED = resolve(SRC, '../../shared');
const importsOf = (file) => [...readFileSync(file, 'utf8').matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)]
  .map((m) => resolve(dirname(file), m[1] ?? m[2]));
function reach(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const f of importsOf(file)) reach(f, seen);
  return seen;
}
// a path as the tests name it: core/x.js, ui/x.js, event-core/x.js, or tools-shared/x.js (the top-level shared/)
const rel = (f) => (f.startsWith(EVENT_CORE + '/') ? 'event-core/' + relative(EVENT_CORE, f)
  : f.startsWith(TOOLS_SHARED + '/') ? 'tools-shared/' + relative(TOOLS_SHARED, f) : relative(SRC, f)).replace(/\\/g, '/');
const jsIn = (dir) => readdirSync(dir).filter((n) => n.endsWith('.js'));

test('event-core/ imports nothing outside event-core/', () => {
  for (const name of jsIn(EVENT_CORE)) {
    for (const f of importsOf(join(EVENT_CORE, name))) assert.ok(rel(f).startsWith('event-core/'), `event-core/${name} imports ${rel(f)}`);
  }
});

test('the top-level shared/ imports nothing outside itself', () => {
  for (const name of jsIn(TOOLS_SHARED)) {
    for (const f of importsOf(join(TOOLS_SHARED, name))) assert.ok(rel(f).startsWith('tools-shared/'), `shared/${name} imports ${rel(f)}`);
  }
});

test('core/ imports nothing outside core/, event-core/ and the top-level shared/', () => {
  for (const name of readdirSync(join(SRC, 'core'))) {
    for (const f of importsOf(join(SRC, 'core', name))) assert.ok(/^(core|event-core|tools-shared)\//.test(rel(f)), `core/${name} imports ${rel(f)}`);
  }
});

test('the player needs only core/, event-core/, shared components and the stage (ui/), not the editor or levels', () => {
  const used = [...reach(join(SRC, 'player.js'))].map(rel).filter((f) => f !== 'player.js');
  for (const f of used) assert.ok(['code-runner.js', 'online-loader.js', 'web-data-loader.js', 'own-rows.js', 'supabase-client.js', 'row-photos.js', 'backup-files.js', 'media-store.js'].includes(f) || /^(core|event-core|tools-shared|ui|shared)\//.test(f), `player.js reaches ${f}`);
  assert.ok(used.includes('ui/stage.js') && used.includes('core/runtime.js') && used.includes('event-core/runtime.js'));
  assert.ok(!used.includes('ui/event-sheet.js'), 'the player should not pull in the event sheet editor');
});
