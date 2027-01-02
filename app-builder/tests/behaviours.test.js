// Behaviours (core/behaviours.js): the list itself, Draggable while an app runs, its blocks, and its text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BEHAVIOURS, BEHAVIOUR_LIST, behaviourText, newBehaviour } from '../src/core/behaviours.js';
import { COMPONENTS, READABLE_PROPS } from '../src/core/components.js';
import { ACTIONS, CONDITIONS, defaultParams } from '../src/core/catalog.js';
import { buildSyntaxReference } from '../src/core/ai-prompt.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { checkProject, scopeFor } from '../src/core/project.js';
import { renameGroup, renameObject } from '../src/core/rename.js';
import { Runtime } from '../src/core/runtime.js';
import { tryApp } from '../src/core/try-app.js';
import { LEVELS, resolve } from '../src/edu/features.js';
import { parseTests, runTest } from '../src/edu/behaviour-tests.js';

const SORT = readFileSync(new URL('fixtures/sort-the-animals.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };
const run = (p) => { const rt = new Runtime(p); rt.start(); rt.tick(); return rt; };
const app = (objects, events = '', top = '') => read(`# App A\n- size: phone\n- variable log = ""\n${top}\n# Screen Home\n${objects}\n\n${events}\n`);
const at = (i) => [i.props.x, i.props.y];

test('every behaviour is complete, and the AI hears of all of it', () => {
  const ai = buildSyntaxReference({});
  for (const b of BEHAVIOUR_LIST) {
    for (const k of ['name', 'hint', 'help']) assert.ok(b[k], `${b.id}.${k}`);
    for (const kind of b.suits) assert.ok(COMPONENTS[kind], kind);
    for (const id of b.blocks.cond) assert.ok(CONDITIONS[id], id);
    for (const id of b.blocks.act) assert.ok(ACTIONS[id], id);
    for (const s of b.settings) assert.ok(s.label && s.default !== undefined && ai.includes(s.name), s.name);
    assert.match(ai, new RegExp(`\\n- ${b.name}: `));
    assert.ok(b.title && b.forAi && ai.includes(b.forAi), b.id);
    assert.ok(ai.includes(`\`  - ${behaviourText({ ...newBehaviour(b.id), ...(b.id === 'draggable' ? { dropOn: 'Bin' } : b.example) })}\``), b.id);
  }
});

test('Behaviours are offered from Level 3, or where a lesson allows one of their blocks', () => {
  assert.deepEqual(Object.keys(LEVELS).filter((n) => resolve({ level: +n }).behaviours), ['3', '4']);
  assert.equal(resolve({ level: 1, allow: { cond: ['onDroppedOn'] } }).behaviours, true);
});

test('the sorting app: right locks and scores, wrong says so, a miss goes back', () => {
  const rt = run(read(SORT)), [frog, spider] = rt.instancesOf('Card'), [backbone, none] = rt.instancesOf('Bin'), says = () => rt.instancesOf('Message')[0].props.text;
  assert.equal(rt.dropOnto(frog.id, none.id), true);
  assert.deepEqual([says(), rt.globals.get('score'), frog.props.parent], ['Not that box. Try the other one.', 0, none.id]);
  rt.dropOnto(frog.id, backbone.id);
  assert.deepEqual([says(), rt.globals.get('score'), frog.props.parent, frog.props.text], ['Yes! 1 of 6 sorted.', 1, backbone.id, '✓ Frog']);
  assert.equal(rt.dragMode(frog), null);
  assert.equal(rt.dropOnto(frog.id, none.id), false); // it's locked
  const home = at(spider);
  rt.pickUp(spider.id, { x: 142, y: 160 }); rt.dragTo(spider.id, { x: 10, y: 500 }); rt.letGo(spider.id, {});
  assert.deepEqual([at(spider), spider.props.parent], [home, undefined]);
  for (const c of rt.instancesOf('Card').slice(1)) rt.dropOnto(c.id, (c.vars.group === 'none' ? none : backbone).id);
  rt.tick();
  assert.equal(says(), 'All sorted. Well done!');
  assert.deepEqual(rt.errors, []);
});

test('missing: goes back into its container, or stays; anywhere always stays', () => {
  for (const [set, stays] of [['dropOn: Bin; missed: "back"', false], ['dropOn: Bin; missed: "stay"', true], ['dropOn: anywhere', true]]) {
    const rt = run(app(`- Tray: container; x: 10; y: 10; width: 200; height: 100\n- Card: box; width: 40; height: 40; in: Tray\n  - behaviour Draggable; ${set}\n- Bin: box; x: 10; y: 300; width: 100; height: 100`));
    const card = rt.instancesOf('Card')[0], tray = rt.instancesOf('Tray')[0];
    assert.equal(rt.dropsAnywhere(card.id), stays, set);
    rt.pickUp(card.id, { x: 20, y: 20 });
    assert.equal(card.props.parent, undefined, 'out of its container while it is held');
    rt.dragTo(card.id, { x: 150, y: 200 }); rt.letGo(card.id, {});
    assert.deepEqual([card.props.parent, ...(stays ? at(card) : [])], stays ? [undefined, 150, 200] : [tray.id], set);
    rt.pickUp(card.id, { x: 5, y: 5 }); rt.dragTo(card.id, { x: 50, y: 60 }); rt.cancelDrag(card.id);
    assert.equal(card.props.parent, stays ? undefined : tray.id);
    if (stays) assert.deepEqual(at(card), [150, 200]);
  }
});

test('lining up: free places in turn, a gap is used again, and one place is the middle', () => {
  const rt = run(app('- Card: box; x: 0; y: 0; width: 40; height: 40\n  - behaviour Draggable; dropOn: Bin\n  - copy; x: 50; y: 0\n  - copy; x: 100; y: 0\n- Bin: box; x: 100; y: 200; width: 104; height: 104'));
  const [a, b, c] = rt.instancesOf('Card'), bin = rt.instancesOf('Bin')[0];
  rt.dropOnto(a.id, bin.id); rt.dropOnto(b.id, bin.id);
  assert.deepEqual([at(a), at(b)], [[108, 208], [156, 208]]);
  rt.pickUp(a.id, { x: 108, y: 208 }); rt.dragTo(a.id, { x: 0, y: 0 }); rt.letGo(a.id, {}); // goes back, and keeps its place
  rt.dropOnto(c.id, bin.id);
  assert.deepEqual([at(a), at(c)], [[108, 208], [108, 256]]);
  const one = run(app('- Card: box; x: 0; y: 0; width: 40; height: 40\n  - behaviour Draggable; dropOn: Slot\n- Slot: box; x: 100; y: 100; width: 60; height: 60'));
  one.dropOnto(one.instancesOf('Card')[0].id, one.instancesOf('Slot')[0].id);
  assert.deepEqual(at(one.instancesOf('Card')[0]), [110, 110]);
});

test('nothing goes inside itself, and hidden things take no drops', () => {
  const rt = run(app('- Box: container; x: 0; y: 0; width: 200; height: 200\n  - behaviour Draggable; dropOn: Holders\n- Inner: container; width: 50; height: 50; in: Box\n- Other: container; x: 0; y: 300\n- Gone: container; x: 0; y: 400; hidden: yes', '', '- group Holders = [Box, Inner, Other, Gone]'));
  assert.deepEqual(rt.dropTargets(rt.instancesOf('Box')[0].id).map((i) => i.object), ['Other']);
});

test('dropped on: only the two that met are picked, for a group as well', () => {
  const objects = '- Card: box; x: 0; y: 0; width: 20; height: 20\n  - behaviour Draggable; dropOn: Places\n  - variable n = 1\n  - copy; variable n: 2\n- Shelf: box; x: 0; y: 100; width: 90; height: 90\n  - variable n = 5\n  - copy; variable n: 6\n- Table: box; x: 0; y: 300; width: 90; height: 90\n  - variable n = 7';
  const rt = run(app(objects, '## Card dropped on Places\n- log = "{log}{Card.n}{Places.n} "\n\n## Card dropped on Shelf\n- log = "{log}shelf {Shelf.n} "\n\n## Card dropped\n- log = "{log}. "', '- group Places = [Shelf, Table]'));
  rt.dropOnto(rt.instancesOf('Card')[1].id, rt.instancesOf('Shelf')[1].id);
  assert.equal(rt.globals.get('log'), '26 shelf 6 . ');
  rt.dropOnto(rt.instancesOf('Card')[0].id, rt.instancesOf('Table')[0].id);
  assert.equal(rt.globals.get('log'), '26 shelf 6 . 17 . ');
  assert.deepEqual(rt.errors, []);
});

test('a card can be dropped on another card', () => {
  const rt = run(app('- Card: box; x: 0; y: 0; width: 20; height: 20\n  - behaviour Draggable; dropOn: Card\n  - variable n = 1\n  - copy; x: 90; variable n: 2', '## Card dropped on Card\n- log = "{log}{Card.n}"'));
  const [a, b] = rt.instancesOf('Card');
  assert.deepEqual(rt.dropTargets(a.id), [b]);
  rt.dropOnto(a.id, b.id);
  assert.equal(rt.globals.get('log'), '1');
});

test('the basic blocks work without the behaviour: the events do the moving', () => {
  const rt = run(app('- Card: box; x: 0; y: 0; width: 20; height: 20\n- Bin: box; x: 0; y: 200; width: 90; height: 90', '## Card dragged\n- Card.x = Pointer.x\n- Card.y = Pointer.y - 5\n\n## Card dropped on Bin\n- log = "in"'));
  const card = rt.instancesOf('Card')[0];
  assert.equal(rt.dragMode(card), 'tell');
  rt.pickUp(card.id); rt.pointAt(30.4, 215); rt.dragTo(card.id);
  assert.deepEqual(at(card), [30, 210]);
  rt.letGo(card.id, { onto: rt.instancesOf('Bin')[0].id });
  assert.deepEqual([rt.globals.get('log'), ...at(card)], ['in', 30, 210]);
  assert.equal(rt.dragMode(rt.instancesOf('Bin')[0]), null);
});

test('Card.Draggable.enabled switches one copy off and on, reads, and leaves the behaviour attached', () => {
  const rt = run(app('- Card: box; x: 0; y: 0\n  - behaviour Draggable\n  - copy\n- Go: button "Go"', '## Card clicked\n- Card.Draggable.enabled = false\n- log = "{Card.Draggable.enabled}"'));
  const [a, b] = rt.instancesOf('Card');
  rt.click(b.id);
  assert.deepEqual([rt.dragMode(a), rt.dragMode(b), rt.globals.get('log')], ['move', null, 'false']);
  rt.switchBehaviour(b, 'draggable', true);
  assert.equal(rt.dragMode(b), 'move');
  const slip = (v) => readEventText(`# App A\n# Screen Home\n- Card: box\n  - behaviour Draggable\n- T: text "x"\n\n## Card clicked\n- T.text = ${v}\n`).errors.map((e) => e.message)[0];
  assert.equal(slip('Card.Draggable.enabled'), undefined);
  assert.match(slip('Card.Draggable.speed'), /Card\.Draggable has no "speed"\. It has: enabled/);
  assert.match(slip('Card.Draggable'), /is a behaviour: use one of its values, like Card\.Draggable\.enabled/);
  assert.match(slip('Card.draggable'), /Use Card\.Draggable, not Card\.draggable/);
});

test('a screen change or a destroyed card in the middle of a drag breaks nothing', () => {
  const rt = run(app('- Card: box; x: 0; y: 0\n  - behaviour Draggable', '## Card dragged\n- Destroy Card'));
  const id = rt.instancesOf('Card')[0].id;
  rt.pickUp(id, { x: 0, y: 0 }); rt.dragTo(id, { x: 9, y: 9 }); rt.dragTo(id, { x: 10, y: 9 }); rt.letGo(id, {}); rt.cancelDrag(id);
  assert.deepEqual([rt.byId.has(id), rt.errors], [false, []]);
});

test('text: written and read back the same, and slips say what to write', () => {
  assert.equal(eventText(read(SORT)).includes('  - behaviour Draggable; dropOn: Bin; missed: "back"; lineUp: yes\n'), true);
  assert.equal(eventText(read(eventText(read(SORT)))), eventText(read(SORT)));
  assert.match(eventText(app('- Card: box\n  - behavior draggable; dropon: Anywhere')), /\n {2}- behaviour Draggable; dropOn: anywhere\n/);
  const slip = (lines) => readEventText(`# App A\n# Screen Home\n- Bin: box\n${lines}\n`).errors.map((e) => `${e.line}: ${e.message}`);
  const card = (line) => slip(`- Card: box\n  - behaviour ${line}`);
  assert.match(card('Fader')[0], /^5: There's no behaviour called "Fader"\. App Builder has Draggable, CountsDown, OneChosen, MovesWithKeys, StaysInside, SnapsToGrid, Flips, Reorders, MustBeFilledIn, HasBlanks, ChecksForm, OpensForm, SavesForm, RemovesRow or PrintedPage\./);
  assert.match(card('Draggable; speed: 3')[0], /^5: Draggable has no setting "speed"\. It has dropOn, missed or lineUp/);
  assert.match(card('Draggable; dropOn: Bim')[0], /^5: There's no object called "Bim" on this screen to drop it on\. .*Bin/);
  assert.match(card('Draggable; dropOn: Bin; missed: "away"')[0], /missed is "back" or "stay"/);
  assert.match(card('Draggable; lineUp: maybe')[0], /yes or no/);
  assert.match(slip('- S: slider\n  - behaviour Draggable')[0], /Slider can't have Draggable/);
  assert.match(slip('- Card: box\n\n## Card clicked\n- Card.Draggable.enabled = false')[0], /Card doesn't have the behaviour Draggable\. Under it, write: - behaviour Draggable/);
});

test('a project from a file: unknown behaviours and settings are dropped', () => {
  const p = read(SORT), card = p.screens[0].objects.find((o) => o.name === 'Card');
  card.behaviours = [{ id: 'constructor' }, { id: 'draggable', dropOn: 5, missed: 'x', lineUp: false, extra: 1 }, { id: 'draggable' }];
  p.screens[0].objects[0].behaviours = 'no';
  checkProject(p);
  assert.deepEqual(card.behaviours, [{ ...newBehaviour('draggable'), lineUp: false }]);
  assert.equal('behaviours' in p.screens[0].objects[0], false);
});

test('renaming the place, or a group of them, keeps the behaviour pointing at it', () => {
  const p = read(SORT), card = p.screens[0].objects.find((o) => o.name === 'Card');
  renameObject(p.screens[0], 'Bin', 'Box', p);
  assert.equal(card.behaviours[0].dropOn, 'Box');
  assert.equal(p.screens[0].events[0].conds[0].onto, 'Box');
  p.groups = [{ name: 'Places', members: ['Box'] }]; card.behaviours[0].dropOn = 'Places';
  renameGroup(p, 'Places', 'Spots');
  assert.equal(card.behaviours[0].dropOn, 'Spots');
});

test('a new "dropped on" event starts with the place the behaviour names', () => {
  const p = read(SORT), scope = scopeFor(p, p.screens[0]);
  assert.deepEqual(defaultParams(CONDITIONS.onDroppedOn, scope, { target: 'Card' }), { target: 'Card', onto: 'Bin' });
  assert.notEqual(defaultParams(CONDITIONS.onDroppedOn, scope, { target: 'Title' }).onto, 'Title');
  assert.equal(defaultParams(ACTIONS.setDraggable, scope).target, 'Card');
});

test('checking an app drags its cards, and a test can say Drag', () => {
  assert.deepEqual(tryApp(read(SORT)).problems, []);
  const bad = tryApp(read(SORT.replace('- score += 1', '- score = 1 - Card.text'))).problems;
  assert.ok(bad.some((p) => p.did === 'I dragged Card onto Bin'), JSON.stringify(bad));
  const { tests, errors } = parseTests('Test: Sorting\n- Drag Card copy 1 to Bin copy 1\nExpect:\n- score == 1\n- The screen shows "Yes! 1 of 6 sorted."\n');
  assert.deepEqual(errors, []);
  const r = runTest(read(SORT), tests[0]);
  assert.equal(r.pass, true, JSON.stringify(r));
});

test('each behaviour has its own id and name, can be switched off, and no object already uses its name', () => {
  for (const [id, b] of Object.entries(BEHAVIOURS)) { assert.equal(b.id, id); assert.ok(b.gives.includes('enabled')); }
  const words = BEHAVIOUR_LIST.map((b) => b.name);
  assert.equal(new Set(words).size, words.length);
  for (const c of Object.values(COMPONENTS)) for (const w of words) assert.ok(!(w in { ...c.props, ...c.extra, ...READABLE_PROPS[c.id] }) && !c.exposes?.includes(w), `${c.id}.${w}`);
});
