import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newProject, addObject, newEvent, checkProject,
  childrenOf, canReparent, reparentInstance, moveChildOrder, deleteInstance,
} from '../src/core/project.js';
import { Runtime } from '../src/core/runtime.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { sheetText } from '../src/core/sheet-text.js';
import { LEVELS } from '../src/edu/features.js';

test('Container component is available from Level 3 and supports nesting helpers + cycle prevention', () => {
  assert.ok(!LEVELS[1].kinds.includes('container'));
  assert.ok(!LEVELS[2].kinds.includes('container'));
  assert.ok(LEVELS[3].kinds.includes('container'));
  assert.ok(LEVELS[4].kinds.includes('container'));

  const p = checkProject(newProject('Layout'));
  const s = p.screens[0];
  const outer = addObject(s, 'container'); outer.obj.name = 'Outer';
  const inner = addObject(s, 'container'); inner.obj.name = 'Inner';
  const btn1 = addObject(s, 'button'); btn1.obj.name = 'Btn1';
  const btn2 = addObject(s, 'button'); btn2.obj.name = 'Btn2';

  assert.equal(canReparent(s, outer.inst.id, outer.inst.id), false);
  assert.equal(canReparent(s, btn1.inst.id, btn2.inst.id), false);
  assert.equal(reparentInstance(s, inner.inst.id, outer.inst.id), true);
  assert.equal(canReparent(s, outer.inst.id, inner.inst.id), false); // prevents cycle

  assert.equal(reparentInstance(s, btn1.inst.id, inner.inst.id), true);
  assert.equal(reparentInstance(s, btn2.inst.id, inner.inst.id), true);
  assert.deepEqual(childrenOf(s, inner.inst.id).map((c) => c.obj.name), ['Btn1', 'Btn2']);

  assert.equal(moveChildOrder(s, btn2.inst.id, -1), true);
  assert.deepEqual(childrenOf(s, inner.inst.id).map((c) => c.obj.name), ['Btn2', 'Btn1']);
});

test('deleteInstance unparents children by default and deletes descendants when deleteChildren is true', () => {
  const p = checkProject(newProject('DeleteTest'));
  const s = p.screens[0];
  const box = addObject(s, 'container'); box.obj.name = 'Box'; box.inst.x = 50; box.inst.y = 40;
  const b1 = addObject(s, 'button'); b1.obj.name = 'B1'; b1.inst.x = 10; b1.inst.y = 12;
  reparentInstance(s, b1.inst.id, box.inst.id);

  // Default: keep children on screen with stage coordinates
  deleteInstance(s, box.inst.id);
  assert.equal(s.objects.some((o) => o.name === 'Box'), false);
  assert.equal(s.objects.some((o) => o.name === 'B1'), true);
  assert.equal(b1.inst.parent, undefined);
  assert.equal(b1.inst.x, 60);
  assert.equal(b1.inst.y, 52);

  // With deleteChildren: true -> deletes container and nested subtree
  const box2 = addObject(s, 'container'); box2.obj.name = 'Box2';
  const nested = addObject(s, 'container'); nested.obj.name = 'Nested';
  const leaf = addObject(s, 'text'); leaf.obj.name = 'Leaf';
  reparentInstance(s, nested.inst.id, box2.inst.id);
  reparentInstance(s, leaf.inst.id, nested.inst.id);
  deleteInstance(s, box2.inst.id, { deleteChildren: true });
  assert.equal(s.objects.some((o) => ['Box2', 'Nested', 'Leaf'].includes(o.name)), false);
});

test('checkProject cleans dangling and cyclic parent references', () => {
  const p = newProject('Clean');
  const s = p.screens[0];
  const a = addObject(s, 'container'); a.obj.name = 'A';
  const b = addObject(s, 'container'); b.obj.name = 'B';
  const c = addObject(s, 'button'); c.obj.name = 'C';
  a.inst.parent = b.inst.id;
  b.inst.parent = a.inst.id; // cycle
  c.inst.parent = 'missing-id'; // dangling
  checkProject(p);
  assert.equal(a.inst.parent, undefined);
  assert.equal(c.inst.parent, undefined);
});

test('Runtime: Tab panels switch effective visibility without losing child state, and Hide on Container hides descendants', () => {
  const p = checkProject(newProject('TabPanels'));
  const s = p.screens[0];
  const tabs = addObject(s, 'tabs'); tabs.obj.name = 'Pages';
  const inp = addObject(s, 'input'); inp.obj.name = 'Notes';
  const toggle = addObject(s, 'toggle'); toggle.obj.name = 'DarkOpt';
  const panel = addObject(s, 'container'); panel.obj.name = 'Bar';
  const btn = addObject(s, 'button'); btn.obj.name = 'Go';

  reparentInstance(s, inp.inst.id, tabs.inst.id, { tab: 'Overview' });
  reparentInstance(s, toggle.inst.id, tabs.inst.id, { tab: 'Settings' });
  reparentInstance(s, btn.inst.id, panel.inst.id);

  s.events.push(
    newEvent({ conds: [{ type: 'onClicked', target: 'Go' }], actions: [{ type: 'setVisible', target: 'Bar', visible: 'hide' }] }),
  );

  const rt = new Runtime(p, {});
  rt.start();
  const tInst = rt.instancesOf('Pages')[0];
  const nInst = rt.instancesOf('Notes')[0];
  const tgInst = rt.instancesOf('DarkOpt')[0];
  const bInst = rt.instancesOf('Go')[0];

  assert.equal(rt.isEffectivelyVisible(nInst), true);
  assert.equal(rt.isEffectivelyVisible(tgInst), false);

  // Type into Notes on Overview, switch to Settings, toggle DarkOpt, switch back to Overview
  rt.userChange(nInst.id, 'Keep me');
  rt.userChange(tInst.id, 'Settings');
  assert.equal(rt.isEffectivelyVisible(nInst), false);
  assert.equal(rt.isEffectivelyVisible(tgInst), true);
  rt.userChange(tgInst.id, true);

  rt.userChange(tInst.id, 'Overview');
  assert.equal(rt.isEffectivelyVisible(nInst), true);
  assert.equal(nInst.props.text, 'Keep me');
  assert.equal(tgInst.props.on, true);

  // Hiding Container hides its child too
  assert.equal(rt.isEffectivelyVisible(bInst), true);
  rt.click(bInst.id);
  assert.equal(rt.isEffectivelyVisible(bInst), false);
  assert.deepEqual(rt.errors, []);
});

test('Event Text round-trips Container (row/column/scroll/fill) and Tabs with children, and reports bad in: targets', () => {
  const p = checkProject(newProject('LayoutText'));
  const s = p.screens[0];
  const nav = addObject(s, 'container'); nav.obj.name = 'NavBar';
  Object.assign(nav.inst, { x: 20, y: 16, w: 760, h: 52, layout: 'row', gap: 8, padding: 6, align: 'center', justify: 'between', scroll: true, border: false });
  const b1 = addObject(s, 'button'); b1.obj.name = 'HomeBtn'; b1.inst.text = 'Home'; b1.inst.w = 100; b1.inst.h = 36;
  const b2 = addObject(s, 'button'); b2.obj.name = 'SaveBtn'; b2.inst.text = 'Save'; b2.inst.w = 100; b2.inst.h = 36; b2.inst.fill = true;
  reparentInstance(s, b1.inst.id, nav.inst.id);
  reparentInstance(s, b2.inst.id, nav.inst.id);

  const tabs = addObject(s, 'tabs'); tabs.obj.name = 'Pages'; tabs.inst.h = 260;
  const lbl = addObject(s, 'text'); lbl.obj.name = 'Summary'; lbl.inst.text = 'Hello'; lbl.inst.x = 16; lbl.inst.y = 14;
  reparentInstance(s, lbl.inst.id, tabs.inst.id, { tab: 'Details' });

  const txt = eventText(p);
  assert.match(txt, /- NavBar: container; .*layout: "row"; gap: 8; padding: 6; align: center; justify: between; scroll: yes; border: no/);
  assert.match(txt, /- HomeBtn: button "Home"; width: 100; height: 36; in: NavBar/);
  assert.doesNotMatch(txt, /HomeBtn:.*x:/); // stack children omit x/y
  assert.match(txt, /- SaveBtn: button "Save"; width: 100; height: 36; in: NavBar; fill: yes/);
  assert.match(txt, /- Summary: text "Hello"; x: 16; y: 14; .*in: Pages; tab: "Details"/);

  const back = readEventText(txt);
  assert.deepEqual(back.errors, []);
  assert.equal(eventText(back.project), txt);

  // Sheet text mentions parent cleanly
  const st = sheetText(p);
  assert.match(st, /object HomeBtn \(button\) text "Home" in NavBar/);
  assert.match(st, /object Summary \(text\) text "Hello" in Pages tab "Details"/);

  // Invalid `in:` target reports a clear error
  const bad = readEventText('# App Bad\n\n# Screen Home\n\n- Btn: button "Hi"; in: Nowhere\n');
  assert.ok(bad.errors.some((e) => /no container called "Nowhere"/i.test(e.message)));

  // Non-container `in:` target reports a clear error
  const badKind = readEventText('# App Bad2\n\n# Screen Home\n\n- A: button "A"\n- B: button "B"; in: A\n');
  assert.ok(badKind.errors.some((e) => /can't hold other objects/i.test(e.message)));
});

test('sheetText reports theme, extensions, groups, container layout, tabs, grid source and chart type', () => {
  const src = `# App FeatureChecks
- theme: dark
- extension charts
- group Buttons = [A, B]
- list Board = [[1, 0], [0, 1]]
- table Scores: name (text), pts (number)
  | name | pts |
  | Ana | 10 |

# Screen Home
- Bar: container; layout: row
- A: button "A"; in: Bar
- B: button "B"; in: Bar
- Views: tabs; tabs: "One, Two"
- Pad: grid; shows: Board
- Graph: chart; shows: Scores; type: bar
`;
  const r = readEventText(src);
  assert.deepEqual(r.errors, []);
  const st = sheetText(r.project);
  assert.match(st, /^theme dark$/m);
  assert.match(st, /^extension charts$/m);
  assert.match(st, /^group Buttons = \[A, B\]$/m);
  assert.match(st, /object Bar \(container\) text "" layout row/);
  assert.match(st, /object Views \(tabs\) text "" tabs "One, Two"/);
  assert.match(st, /object Pad \(grid\) text "" shows Board/);
  assert.match(st, /object Graph \(chart\) text "" shows Scores chart bar/);
});
