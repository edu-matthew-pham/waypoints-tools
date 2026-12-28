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

// ---- in event text ----
const textOf = (body) => `# App Lines\n\n- event text: 3\n\n# Screen Home\n\n${body}\n`;
const read = (body) => readEventText(textOf(body));
test('its settings are in the app’s text, and come back the same', () => {
  const { p } = app('ready:number-line');
  for (const id of ['timeline', 'probability-trials']) addPicked(p, p.screens[0], 'ready:' + id);
  const text = eventText(p);
  assert.match(text, /- Line1: number line; .*smallest number: -6; largest number: 4;.*\n {2}- point "A"; at: -4\n/);
  assert.match(text, /\n {2}- outcome "2"; in event A: yes\n/);
  assert.doesNotMatch(text, /embed|uploaded page|sends:|version:/);
  const { project, errors, notes } = readEventText(text);
  assert.deepEqual([errors, notes], [[], []]);
  assert.deepEqual(project.pages, p.pages);
  assert.deepEqual(project.screens[0].objects.map((o) => o.instances.map(({ id, ...i }) => i)), p.screens[0].objects.map((o) => o.instances.map(({ id, ...i }) => i)));
});
test('words with quotes, semicolons and new lines are kept', () => {
  const { p, page } = app('ready:timeline');
  page.settings.events[0].detail = 'She said "go"; then\nleft: early';
  assert.deepEqual(readEventText(eventText(p)).project.pages, p.pages);
});
test('copies and duplicates share settings, or have their own', () => {
  const { p, obj, inst } = app();
  obj.instances.push({ ...structuredClone(inst), id: 'b', x: 1 }, { ...structuredClone(inst), id: 'c', x: 2 });
  const own = separateSettings(p, obj.instances[2]);
  Object.assign(own.settings, { min: -99, points: [] });
  p.screens[0].objects.push({ ...structuredClone(obj), name: 'Same', instances: [{ ...structuredClone(inst), id: 'd' }] });
  p.screens.push({ id: 's2', name: 'My quiz', objects: [{ ...structuredClone(obj), name: 'Far', instances: [{ ...structuredClone(inst), id: 'e' }] }], events: [] });
  const text = eventText(p);
  assert.match(text, /settings from: Line1\n/); assert.match(text, /settings from: "Home"\.Line1\n/); assert.match(text, /fixed points: none/);
  const { project, errors } = readEventText(text);
  assert.deepEqual(errors, []);
  assert.deepEqual(project.pages, p.pages);
  const pages = (q) => q.screens.flatMap((s) => s.objects.flatMap((o) => o.instances.map((i) => i.page)));
  assert.deepEqual(pages(project), pages(p));
  assert.equal(eventText(project), text);
});
test('one written by hand needs only its name, and gets the usual settings and size', () => {
  const { project, errors, notes } = read('- Line: number line\n\n## Line sends param value\n- Send to Line: param set_value = 2');
  assert.deepEqual([errors, notes], [[], []]);
  assert.deepEqual(project.pages[0].settings, { min: -10, max: 10, step: 1, value: 0, label: 'P', points: [] });
  assert.deepEqual([project.screens[0].objects[0].instances[0].w, project.screens[0].objects[0].instances[0].h], [366, 240]);
  assert.equal(embedSource(project, 'line').kind, 'page');
});
test('a setting that can’t work is pointed out on its line, in words', () => {
  const said = (body) => read(body).errors.map((e) => `${e.line} ${e.message}`);
  assert.deepEqual(said('- A: number line; smallest number: 9; largest number: 1'), ['7 Largest number must be more than Smallest number']);
  assert.deepEqual(said('- A: number line\n  - point "Q"; at: far'), ['8 At needs a number']);
  assert.deepEqual(said('- A: number line\n  - point "Q"; ot: 3'), ['8 A point has "at: …" after its name']);
  assert.match(said('- A: number line\n  - pint "Q"')[0], /^8 Under a number line, write "point …"/);
  assert.match(said('- A: number line; fixed points: 3')[0], /^7 Write each point on its own line/);
  assert.match(said('- A: number line; version: 0.1.0')[0], /Leave version out/);
  assert.match(said('- A: timelin')[0], /Did you mean timeline/);
  assert.match(said('- A: number line; settings from: B')[0], /no number line called B/);
  assert.match(read('- A: number line; colour: "red"; wobble: 3').notes[0].message, /doesn't use "wobble"/);
});
test('an uploaded page of the same name keeps it, and older text still reads', () => {
  const { project } = readEventText('# App A\n\n- event text: 3\n- uploaded page line\n\n# Screen Home\n\n- Line: number line\n- Box: embed; page: "line"');
  assert.equal(project.pages[0].name, 'line_2');
  const { p, page } = app();
  const old = readEventText('# App A\n\n- event text: 3\n- uploaded page line1\n\n# Screen Home\n\n- Line1: embed; page: "line1"; sends: "value"; listens: "set_value"');
  keepReadyMade(old.project, p, old.uploads);
  assert.deepEqual(old.project.pages, [page]);
});
