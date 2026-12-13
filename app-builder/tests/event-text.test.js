// Event text (core/event-text.js, README › Event text): a whole app as Markdown. The printer only, for now.
// When the parser lands, the round-trip test below stops being a todo: every app here must come back unchanged
// (ids aside). If the v1 snapshot changes on purpose, check the wording with Matthew first: lessons will depend on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { eventText, eventLines, screenEventText, lineText } from '../src/core/event-text.js';
import { CONDITIONS, ACTIONS } from '../src/core/catalog.js';
import { EXAMPLES, EXAMPLE_SCREENS } from '../src/core/block-examples.js';
import { checkProject } from '../src/core/project.js';
import { SAMPLES } from '../src/samples.js';
import { allScreensEvents } from '../src/core/shared.js';

const fixtures = new URL('./fixtures/', import.meta.url);
const v1 = () => checkProject(JSON.parse(readFileSync(new URL('v1-project.json', fixtures), 'utf8')));

// every region of every lesson fixture (tests/fixtures/<lesson>/app.json: "// region: name" then one JSON line)
function lessonApps() {
  const out = [];
  for (const dir of readdirSync(fixtures)) {
    const f = new URL(`${dir}/app.json`, fixtures);
    if (!existsSync(f)) continue;
    for (const part of readFileSync(f, 'utf8').split(/^\/\/ region: /m).slice(1)) {
      const name = part.slice(0, part.indexOf('\n')).trim();
      const body = part.slice(part.indexOf('\n') + 1).split(/^\/\/ endregion/m)[0].trim();
      out.push([`${dir} › ${name}`, JSON.parse(body)]);
    }
  }
  return out;
}
const allApps = () => [['v1 fixture', v1()], ...Object.entries(SAMPLES).map(([n, make]) => [n, make()]), ...lessonApps()];

function* events(list) { for (const ev of list || []) { yield ev; yield* events(ev.children); } }
const sheetsOf = (p) => [allScreensEvents(p), ...(p.functions || []).map((f) => f.events), ...p.screens.map((s) => s.events)];

test('the v1 app prints as the same event text (the wording is a promise once lessons use it)', () => {
  const want = readFileSync(new URL('v1-project.events.md', fixtures), 'utf8');
  assert.equal(eventText(v1()), want);
});

test('every sample and lesson app prints: one line per block, nothing unknown', () => {
  const apps = allApps();
  assert.ok(apps.length > 20, `found ${apps.length} apps`);
  for (const [name, p] of apps) {
    const text = eventText(p);
    assert.ok(!text.includes('(unknown'), `${name}: an unknown block`);
    assert.match(text, /^# App /, name);
    for (const s of p.screens) assert.ok(text.includes(`\n# Screen ${s.name}\n`), `${name}: screen ${s.name}`);
    // each sheet: a heading per event and a "- " line per action, in order
    for (const sheet of sheetsOf(p)) {
      const lines = eventLines(sheet, p.screens);
      const evs = [...events(sheet)];
      assert.equal(lines.filter((l) => /^#{2,6} /.test(l)).length, evs.length, `${name}: headings`);
      assert.equal(lines.filter((l) => l.startsWith('- ')).length, evs.reduce((n, ev) => n + (ev.actions || []).length, 0), `${name}: actions`);
    }
  }
});

test('sub-events are one more # per level; Else and Always read as words', () => {
  const lines = eventLines([
    { conds: [{ type: 'onClicked', target: 'Add' }], actions: [], children: [
      { conds: [{ type: 'compareVar', var: 'n', op: '≥', value: '3' }], actions: [], children: [{ conds: [], actions: [], children: [] }] },
      { else: true, conds: [], actions: [], children: [] },
      { else: true, conds: [{ type: 'compareVar', var: 'n', op: '=', value: '0' }], actions: [], children: [] },
    ] },
  ], []);
  assert.deepEqual(lines, ['## Add clicked', '### n >= 3', '#### Always', '### Else', '### Else if n == 0']);
});

test('objects: place always printed; defaults left out; copies and object variables underneath', () => {
  const p = SAMPLES['Daily chores (copies)']();
  const text = eventText(p);
  assert.match(text, /^- \w+: \w[\w ]*.*; x: \d+; y: \d+; width: \d+; height: \d+/m);
  const o = p.screens.flatMap((s) => s.objects).find((x) => x.instances.length > 1);
  assert.ok(o, 'the sample has an object with copies');
  assert.equal(text.split('\n').filter((l) => l.startsWith('  - copy')).length >= o.instances.length - 1, true);
});

test("one screen's events, for the Events tab", () => {
  const p = SAMPLES['Practice tracker']();
  assert.match(screenEventText(p, p.screens[0]), /^# Screen \w+\n\n## /);
});

const screens = EXAMPLE_SCREENS;
const FORMS = EXAMPLES;

test('every block has its short form, as agreed (all 71)', () => {
  const covered = { cond: new Set(), act: new Set() };
  for (const kind of ['cond', 'act']) {
    for (const [item, want] of FORMS[kind]) {
      assert.equal(lineText(kind, item, screens), want, `${item.type}`);
      covered[kind].add(item.type);
    }
  }
  const missing = [...Object.keys(CONDITIONS).filter((t) => !covered.cond.has(t)), ...Object.keys(ACTIONS).filter((t) => !covered.act.has(t))];
  assert.deepEqual(missing, [], 'blocks with no line here');
  for (const e of [...Object.values(CONDITIONS), ...Object.values(ACTIONS)]) {
    assert.ok(e.text, `${e.label}: no text template`);
    for (const [, name] of e.text.matchAll(/\{(\w+)\}/g)) assert.ok(e.params.some((p) => p.name === name), `${e.text}: no param ${name}`);
  }
  assert.equal(Object.keys(CONDITIONS).length + Object.keys(ACTIONS).length, 71);
});

test('objects: pictures and sounds by name, from the app-wide collections', () => {
  const p = checkProject({ name: 'x', screens: [{ id: 's', name: 'Home', events: [], objects: [
    { id: 'a', name: 'Pic', kind: 'image', instances: [{ id: 'i', x: 0, y: 0, w: 10, h: 10, text: '', image: 'my dog' }] },
    { id: 'b', name: 'Cheer', kind: 'sound', instances: [{ id: 'j', x: 0, y: 0, w: 10, h: 10, text: '', sound: 'win' }] },
  ] }] });
  const text = eventText(p);
  assert.match(text, /- Pic: image; .*; picture: Pictures\["my dog"\]/);
  assert.match(text, /- Cheer: sound; .*; sound: Sounds\.win/);
});

test.todo('round trip: every app here → text → app gives the same app (needs the parser)');
