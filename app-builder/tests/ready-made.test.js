import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newProject, checkProject } from '../src/core/project.js';
import { READY_MADE, addPicked, readyMadeSource, separateSettings, keepReadyMade, partOf, filesUsed } from '../src/core/ready-made.js';
import { READY_MADE_FILES } from '../src/core/ready-made-files.js';
import { readyMadeModule } from '../tools/ready-made-files.mjs';
import { embedSource } from '../src/core/assets.js';
import { messageNames } from '../src/core/embed-bridge.js';
import { canShareByLink, encodeApp, decodeApp } from '../src/core/share-link.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { buildStandaloneHtml, extractProjectFromHtml } from '../src/standalone-export.js';
import { buildAppSpec } from '../src/core/spec-export.js';
import { Runtime } from '../src/core/runtime.js';

const app = (pick = 'ready:number-line', device = 'web') => { const p = newProject('Lines'); p.device = device; return { p, ...addPicked(p, p.screens[0], pick) }; };
const html = async (src) => (await (await fetch(src)).text());

test('the module matches the pinned files', () => {
  assert.equal(readFileSync(new URL('../src/core/ready-made-files.js', import.meta.url), 'utf8'), readyMadeModule());
  assert.deepEqual(READY_MADE.map((c) => c.title), ['Number line', 'Probability trials', 'Timeline']);
});
test('each one is added as an Embed that lists its messages, and fits every screen size', async () => {
  for (const c of READY_MADE) for (const device of ['web', 'wide', 'phone']) {
    const { p, obj, inst, page } = app('ready:' + c.id, device);
    assert.equal(obj.kind, 'embed'); assert.equal(obj.name, c.face.objectName + '1');
    assert.deepEqual(messageNames(inst.sends), c.face.sends.map((m) => m.name));
    assert.deepEqual(messageNames(inst.listens), c.face.actions.map((m) => m.name));
    assert.ok(inst.x >= 8 && inst.y >= 8, device);
    assert.deepEqual(Object.keys(page), ['name', 'component', 'version', 'settings']);
    const src = embedSource(p, inst.page);
    assert.equal(src.kind, 'page'); assert.equal(src.title, c.title);
    assert.equal(embedSource(p, inst.page).src, src.src, 'the same address, so it is not loaded again');
    assert.ok(!(await html(src.src)).includes(c.face.marker));
  }
  const { p, obj } = app('button');
  assert.equal(obj.kind, 'button'); assert.equal(p.pages, undefined);
});
test('it can be shared by link, and settings come back as they were', async () => {
  const { p, page } = app();
  page.settings.label = '</script>é';
  assert.equal(canShareByLink(p), true);
  const back = checkProject(await decodeApp(await encodeApp(p)));
  assert.deepEqual(back.pages, p.pages);
  p.pages.push({ name: 'mine', data: 'data:text/html,hi' });
  assert.equal(canShareByLink(p), false);
});
test('a link can’t bring its own HTML in as a component, or settings that don’t work', () => {
  const { p, page, inst } = app();
  Object.assign(page, { data: 'data:text/html,<b>x', html: '<b>x' });
  assert.deepEqual(Object.keys(checkProject(p).pages[0]), ['name', 'component', 'version', 'settings']);
  p.pages[0].settings = { min: 9, max: 1 };
  assert.match(embedSource(p, inst.page).why, /Largest number must be more than Smallest number/);
  for (const [component, version] of [['toString', '0.10.0'], ['number-line', '9.9.9'], ['number-line', 'constructor']]) {
    assert.equal(readyMadeSource({ name: 'x', component, version, settings: {} }).kind, 'none');
  }
});
test('objects that share settings can be separated', () => {
  const { p, inst, page } = app();
  const own = separateSettings(p, inst);
  own.settings.min = -99;
  assert.equal(inst.page, 'line1_2'); assert.notEqual(page.settings.min, -99);
});
test('making an app again from its text keeps the settings', () => {
  const { p, page } = app();
  page.settings.label = 'Q';
  const { project, errors, uploads } = readEventText(eventText(p));
  assert.deepEqual(errors, []);
  keepReadyMade(project, p, uploads);
  assert.deepEqual(project.pages, p.pages);
  keepReadyMade(project, null, uploads);
  assert.equal(project.pages.length, 1);
});
test('an exported app carries only the components it uses, and opens again', () => {
  const shell = readFileSync(new URL('../player-shell.html', import.meta.url), 'utf8');
  const marker = READY_MADE_FILES.timeline['0.10.0'].face.marker;
  assert.ok(!shell.includes(marker));
  const { p } = app(), out = buildStandaloneHtml(p, shell);
  assert.ok(out.includes('__WP_NUMBER_LINE_CONFIG__')); assert.ok(!out.includes(marker));
  assert.equal((out.match(/<script/gi) || []).length, 1);
  assert.deepEqual(extractProjectFromHtml(out).pages, p.pages);
  assert.equal(filesUsed(newProject()), null);
});
test('the Spec says which component and settings, and the messages work in events', () => {
  const { p, obj } = app();
  assert.match(buildAppSpec(p), /Number line 0\.10\.0.*waypoints-components/);
  p.variables.push({ name: 'at', value: 0 });
  p.screens[0].events = [{ id: 'e', else: false, conds: [{ type: 'onEmbedSends', target: obj.name, message: 'value' }], actions: [{ type: 'setVar', var: 'at', value: `${obj.name}.value` }], children: [] }];
  const rt = new Runtime(p, {}); rt.start?.();
  rt.embedMessage(obj.instances[0].id, 'value', 3); rt.advance(50);
  assert.deepEqual(rt.errors, []); assert.equal(rt.globals.get('at'), 3);
  assert.ok(partOf(p.pages[0]));
});
