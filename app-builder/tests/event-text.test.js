// Event text (core/event-text.js, README › Event text): a whole app as Markdown. The printer only, for now.
// When the parser lands, the round-trip test below stops being a todo: every app here must come back unchanged
// (ids aside). If the v1 snapshot changes on purpose, check the wording with Matthew first: lessons will depend on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { eventText, eventLines, screenEventText, lineText } from '../src/core/event-text.js';
import { CONDITIONS, ACTIONS } from '../src/core/catalog.js';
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

// Every block in its short form, as agreed (Project doc claude/event-text-concise-syntax.md, 13 Dec 2026, Matthew).
// A new catalog entry needs a line here: the reference guide and the parser are built from the same templates.
const screens = [{ id: 's1', name: 'Home' }];
const FORMS = {
  cond: [
    [{ type: 'onStart' }, 'Screen starts'],
    [{ type: 'onClicked', target: 'SaveButton' }, 'SaveButton clicked'],
    [{ type: 'onChanged', target: 'Name' }, 'Name.text changes'],
    [{ type: 'onPressed', target: 'Pad' }, 'Pad pressed'],
    [{ type: 'onReleased', target: 'Pad' }, 'Pad released'],
    [{ type: 'onToggled', target: 'BedJob' }, 'BedJob switched'],
    [{ type: 'onSlid', target: 'Volume' }, 'Volume moved'],
    [{ type: 'onSubmitted', target: 'Name' }, 'Enter in Name'],
    [{ type: 'onDrawn', target: 'Pad' }, 'Pad drawn on'],
    [{ type: 'onPhotoTaken', target: 'Cam' }, 'Cam photo taken'],
    [{ type: 'onRecorded', target: 'Mic' }, 'Mic recording finished'],
    [{ type: 'onEmbedSends', target: 'Sim', message: 'period' }, 'Sim sends period'],
    [{ type: 'onKey', key: 'Space' }, 'Key Space pressed'],
    [{ type: 'onKeyUp', key: 'ArrowUp' }, 'Key ArrowUp released'],
    [{ type: 'keyHeld', key: 'any' }, 'Key Any held'],
    [{ type: 'onEnded', target: 'Cheer' }, 'Cheer finished'],
    [{ type: 'onEvery', seconds: '2' }, 'Every 2 seconds'],
    [{ type: 'onAfter', seconds: '2' }, 'After 2 seconds'],
    [{ type: 'onItemClicked', target: 'Results' }, 'Results item clicked'],
    [{ type: 'everyTick' }, 'Every tick'],
    [{ type: 'triggerOnce' }, 'Once while true'],
    [{ type: 'forEachRow', table: 'Songs' }, 'For each row in Songs'],
    [{ type: 'forEach', list: 'Journal' }, 'For each item in Journal'],
    [{ type: 'repeat', count: '3' }, 'Repeat 3 times'],
    [{ type: 'listHas', list: 'Journal', value: '"x"' }, 'Journal contains "x"'],
    [{ type: 'compareVar', var: 'Minutes', op: '≥', value: 'Goal' }, 'Minutes >= Goal'],
    [{ type: 'compareText', target: 'Msg', op: '=', value: '""' }, 'Msg.text == ""'],
    [{ type: 'compareInst', target: 'Chore', var: 'done', op: '≠', value: '1' }, 'Chore.done != 1'],
    [{ type: 'isOn', target: 'BedJob', state: 'on' }, 'BedJob.on == true'],
    [{ type: 'isOn', target: 'BedJob', state: 'off' }, 'BedJob.on == false'],
    [{ type: 'isPlaying', target: 'Cheer' }, 'Cheer.playing == true'],
    [{ type: 'compareValues', left: '5', op: '>', right: 'Total' }, '5 > Total'],
  ],
  act: [
    [{ type: 'setVar', var: 'Dark', value: 'true' }, 'Dark = true'],
    [{ type: 'addTo', var: 'Minutes', value: '10' }, 'Minutes += 10'],
    [{ type: 'subtractFrom', var: 'Minutes', value: '1' }, 'Minutes -= 1'],
    [{ type: 'setText', target: 'Msg', value: '"Hi {Name.text}"' }, 'Msg.text = "Hi {Name.text}"'],
    [{ type: 'setInst', target: 'Chore', var: 'done', value: '1' }, 'Chore.done = 1'],
    [{ type: 'addToInst', target: 'Chore', var: 'done', value: '1' }, 'Chore.done += 1'],
    [{ type: 'setSize', target: 'Card', prop: 'w', value: '50' }, 'Card.width = 50'],
    [{ type: 'setSize', target: 'Card', prop: 'y', value: 'y + 10' }, 'Card.y = y + 10'],
    [{ type: 'setColour', target: 'Card', value: '"red"' }, 'Card.colour = "red"'],
    [{ type: 'setBackground', value: '"white"' }, 'Screen.background = "white"'],
    [{ type: 'setOn', target: 'BedJob', state: 'off' }, 'BedJob.on = false'],
    [{ type: 'setSlider', target: 'Volume', value: '50' }, 'Volume.value = 50'],
    [{ type: 'setImage', target: 'Pic', image: 'heart' }, 'Pic.picture = Pictures.heart'],
    [{ type: 'setImage', target: 'Pic', image: 'my dog' }, 'Pic.picture = Pictures["my dog"]'],
    [{ type: 'setImageFrom', target: 'Pic', value: 'Pad.picture' }, 'Pic.picture = Pad.picture'],
    [{ type: 'setSound', target: 'Cheer', sound: 'win' }, 'Cheer.sound = Sounds.win'],
    [{ type: 'setSoundNamed', target: 'Cheer', name: 'Sounds[Choice]' }, 'Cheer.sound = Sounds[Choice]'],
    [{ type: 'setVideo', target: 'Clip', link: '"https://x.org/a.webm"' }, 'Clip.link = "https://x.org/a.webm"'],
    [{ type: 'setPenColour', target: 'Pad', value: '"red"' }, 'Pad.penColour = "red"'],
    [{ type: 'setPenSize', target: 'Pad', value: '6' }, 'Pad.penSize = 6'],
    [{ type: 'setDrawingBackground', target: 'Pad', value: 'Cam.picture' }, 'Pad.background = Cam.picture'],
    [{ type: 'setVisible', visible: 'show', target: 'Pic' }, 'Show Pic'],
    [{ type: 'setVisible', visible: 'hide', target: 'Pic' }, 'Hide Pic'],
    [{ type: 'playSound', target: 'Cheer' }, 'Play Cheer'],
    [{ type: 'stopSound', target: 'Cheer' }, 'Stop Cheer'],
    [{ type: 'clearDrawing', target: 'Pad' }, 'Clear Pad'],
    [{ type: 'undoDrawing', target: 'Pad' }, 'Undo Pad'],
    [{ type: 'takePhoto', target: 'Cam' }, 'Take photo with Cam'],
    [{ type: 'sendToEmbed', target: 'Sim', message: 'period', value: '2' }, 'Send period = 2 to Sim'],
    [{ type: 'openLink', link: '"https://x.org"' }, 'Open "https://x.org"'],
    [{ type: 'goToScreen', screen: 's1' }, 'Go to Home'],
    [{ type: 'listAdd', list: 'Journal', value: '"x"' }, 'Add "x" to Journal'],
    [{ type: 'listRemoveAt', list: 'Journal', index: '2' }, 'Remove Journal[2]'],
    [{ type: 'listRemoveValue', list: 'Journal', value: '"x"' }, 'Remove "x" from Journal'],
    [{ type: 'listSet', list: 'Journal', index: '2', value: '"x"' }, 'Journal[2] = "x"'],
    [{ type: 'listClear', list: 'Journal' }, 'Clear Journal'],
    [{ type: 'tableAdd', table: 'Songs', values: { title: '"x"', length: '3', artist: '' } }, 'Add row to Songs: title = "x", length = 3'],
    [{ type: 'tableAdd', table: 'Songs', values: {} }, 'Add row to Songs'],
    [{ type: 'tableSet', table: 'Songs', index: '2', field: 'title', value: '"x"' }, 'Songs[2].title = "x"'],
    [{ type: 'tableRemove', table: 'Songs', index: 'Results.clickedIndex' }, 'Remove Songs[Results.clickedIndex]'],
    [{ type: 'tableClear', table: 'Songs' }, 'Clear Songs'],
    [{ type: 'tableSort', table: 'Songs', field: 'length', dir: 'up' }, 'Sort Songs by length'],
    [{ type: 'tableSort', table: 'Songs', field: 'length', dir: 'down' }, 'Sort Songs by length, biggest first'],
    [{ type: 'callFunction', fn: 'SaveEntry', args: { text: 'Name.text' } }, 'SaveEntry(text = Name.text)'],
    [{ type: 'callFunction', fn: 'Refresh', args: {} }, 'Refresh()'],
    [{ type: 'setReturn', value: 'Total * 2' }, 'Return Total * 2'],
  ],
};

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
