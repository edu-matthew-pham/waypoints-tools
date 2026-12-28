import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newProject, checkProject } from '../src/core/project.js';
import { READY_MADE, partFiles, loadFilesUsed, settingsUsing, addPicked, readyMadeSource, separateSettings, keepReadyMade, partOf, filesUsed } from '../src/core/ready-made.js';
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
// the big ones are fetched when they're used, from beside App Builder
partFiles.base = 'test:'; const web = globalThis.fetch;
let asked = [];
globalThis.fetch = async (url, ...more) => {
  if (!String(url).startsWith('test:')) return web(url, ...more);
  asked.push(url);
  try { return new Response(readFileSync(new URL('../' + String(url).slice(5), import.meta.url), 'utf8')); } catch { return new Response('', { status: 404 }); }
};
const addressOf = async (src) => src.src ?? await src.later;
const html = async (src) => (await (await fetch(src)).text());

test('the module matches the pinned files', () => {
  assert.equal(readFileSync(new URL('../src/core/ready-made-files.js', import.meta.url), 'utf8'), readyMadeModule());
  assert.deepEqual(READY_MADE.map((c) => c.title), ['Number line', 'Probability trials', 'Timeline', 'Slope explorer', 'Spreadsheet', 'Reading evidence', 'Image labelling', 'Before and after', 'Image hotspots', 'Text identification', '3D viewer']);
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
    assert.equal(!!src.later, !!c.file); assert.equal(embedSource(p, inst.page).key, src.key);
    assert.equal(await addressOf(embedSource(p, inst.page)), await addressOf(src), 'the same address, so it is not loaded again');
    assert.ok(!(await html(await addressOf(src))).includes(c.face.marker));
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

// ---- pictures, 3D files, and the big ones (0.11.0) ----
const PNG = 'data:image/png;base64,iVBORw0KGgo=', GLB = 'data:model/gltf-binary;base64,Z2xURg==';
test('big ones stay out of the module, are fetched once, and an exported app carries them', async () => {
  for (const c of READY_MADE) assert.ok(c.file ? !c.html : c.html.length < 50_000, c.id);
  assert.deepEqual(READY_MADE.filter((c) => c.file).map((c) => c.id), ['reading-analysis', 'image-dropzone', 'compare-image', 'identify-hotspots', 'viewer-3d']);
  assert.ok(asked.length && new Set(asked).size === asked.length, 'each is fetched once');
  const { p } = app('ready:viewer-3d');
  await loadFilesUsed(p);
  assert.match(filesUsed(p)['viewer-3d']['0.11.0'].html, /__WP_VIEWER_3D_CONFIG__/);
  const shell = readFileSync(new URL('../player-shell.html', import.meta.url), 'utf8'), out = buildStandaloneHtml(p, shell);
  assert.ok(out.includes('__WP_VIEWER_3D_CONFIG__')); assert.equal((out.match(/<script/gi) || []).length, 1);
  assert.deepEqual(extractProjectFromHtml(out).pages, p.pages);
});
test('its pictures and 3D files are the app’s own, by name', async () => {
  const { p, inst, page } = app('ready:compare-image');
  p.assets = [{ name: 'old', data: PNG }];
  Object.assign(page.settings, { before: 'old', after: 'star' });
  assert.equal(canShareByLink(p), false);
  const text = await html(await embedSource(p, inst.page).later);
  assert.ok(text.includes(`"before":"${PNG}"`)); assert.match(text, /"after":"data:image\/svg\+xml;base64,/);
  assert.deepEqual([settingsUsing(p, 'picture', 'old'), settingsUsing(p, 'picture', 'heart'), settingsUsing(p, 'model', 'old')], [['compare1'], [], []]);
  page.settings.before = 'gone';
  assert.match(embedSource(p, inst.page).why, /no picture called “gone”/);
  const v = app('ready:viewer-3d');
  v.page.settings.model = 'chair';
  assert.match(embedSource(v.p, v.inst.page).why, /no 3D file called “chair”/);
  v.p.pages.push({ name: 'chair', kind: 'model', data: GLB });
  assert.ok((await html(await embedSource(v.p, v.inst.page).later)).includes(`"model":"${GLB}"`));
  assert.deepEqual(checkProject(structuredClone(v.p)).pages, v.p.pages);
  assert.equal(embedSource(v.p, 'chair').kind, 'none'); assert.equal(canShareByLink(v.p), false);
  const words = eventText(v.p);
  assert.match(words, /- uploaded 3D file chair\n/); assert.match(buildAppSpec(v.p), /3D file \(\.glb\):\*\* `chair`/);
  const back = readEventText(words);
  assert.deepEqual([back.errors, back.uploads], [[], [{ kind: '3D file', name: 'chair' }]]);
  assert.equal(back.project.pages[0].settings.model, 'chair');
});
test('every one’s settings come back the same from the app’s text', () => {
  const p = newProject('All'); p.device = 'web';
  for (const c of READY_MADE) addPicked(p, p.screens[0], 'ready:' + c.id);
  const { project, errors, notes } = readEventText(eventText(p));
  assert.deepEqual([errors, notes], [[], []]);
  assert.deepEqual(project.pages, p.pages);
});
test('a 3D model can be written by hand, with only what matters', () => {
  const { project, errors } = read('- Cart: 3D viewer; title: "A cart"\n  - part "Tray"; colour: Red; width: 4; up: 1\n  - part "Wheel"; shape: cylinder; tilt: 90\n\n## Cart sends param part\n- Send to Cart: param colour_part = "Tray = green"');
  assert.deepEqual(errors, []);
  const { parts } = project.pages[0].settings;
  assert.deepEqual([parts[0].colour, parts[0].shape, parts[0].width, parts[1].shape, parts[1].tilt], ['#dc2626', 'box', 4, 'cylinder', 90]);
  assert.match(eventText(project), /- part "Tray"; shape: "box"; width: 4; height: 1; depth: 1; across: 0; up: 1; forward: 0; colour: "#dc2626"\n/);
  const said = (body) => read(body).errors.map((e) => `${e.line} ${e.message}`);
  assert.deepEqual(said('- A: 3D viewer\n  - part "B"; shape: "blob"'), ['8 Shape can be box, ball, cylinder or cone']);
  assert.deepEqual(said('- A: reading evidence\n  - sentence "One."\n  - sentence "Two."'), ['7 Sentences: tick Best evidence for one sentence']);
});
test('the native Linear graph keeps its own name', () => {
  const { project, errors } = read('- Line: linear graph');
  assert.deepEqual([errors.length, project.screens[0].objects[0]?.kind], [0, 'lineargraph']);
});
