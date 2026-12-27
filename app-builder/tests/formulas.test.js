// Formulas accept the code-shaped forms of event text (13 Dec 2026, event text step 1). The old forms
// (item(Songs, 0), ClickedIndex, Card.w, =, ≥) still work; since the count-from-0 step every form counts from 0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { check, highlight } from '../../event-core/expr.js';
import { newProject, addObject, exprScopeFor, newEvent } from '../src/core/project.js';
import { renameField } from '../src/core/rename.js';

function app() {
  const p = newProject('Formulas');
  p.features = { level: 4 };
  p.variables.push(
    { name: 'Songs', table: { fields: [{ name: 'title', type: 'text' }, { name: 'length', type: 'number' }] },
      value: [{ title: 'Blue', length: 3 }, { title: 'Arc', length: 5 }, { title: 'Cove', length: 4 }] },
    { name: 'Journal', value: ['one', 'two'] },
    { name: 'Choice', value: 'win' },
    { name: 'Total', value: 0 },
  );
  const s = p.screens[0];
  for (const [kind, name] of [['text', 'Msg'], ['shape', 'Card'], ['image', 'Pic'], ['drawing', 'Pad'], ['sound', 'Cheer'], ['list', 'Results'], ['table', 'View'], ['button', 'Go']]) {
    const { obj } = addObject(s, kind);
    obj.name = name;
  }
  const inst = (n) => s.objects.find((o) => o.name === n).instances[0];
  inst('Results').source = 'Journal';
  inst('View').source = 'Songs';
  Object.assign(inst('Card'), { w: 120, h: 40, color: '#ff0000' });
  Object.assign(inst('Pad'), { pen: 6, color: '#222222' });
  return p;
}
const ctx = () => ({ picked: new Map(), loop: [] });
const run = (p = app()) => { const rt = new Runtime(p); rt.start(); return rt; };
const find = (rt, name) => rt.instancesOf(name)[0];
const ok = (src, p = app()) => assert.equal(check(src, exprScopeFor(p, p.screens[0])), null, src);
const bad = (src, re, p = app()) => assert.match(check(src, exprScopeFor(p, p.screens[0])) || '', re, src);

test('positions in brackets count from 0: Songs[0], Songs[1].title, Journal[count(Journal) - 1]', () => {
  const rt = run();
  assert.equal(rt.evalExpr('Songs[0].title', ctx()), 'Blue');
  assert.equal(rt.evalExpr('Songs[1].length * 2', ctx()), 10);
  assert.equal(rt.evalExpr('Journal[0]', ctx()), 'one');
  assert.equal(rt.evalExpr('Journal[count(Journal) - 1]', ctx()), 'two');
  assert.equal(rt.evalExpr('"First: {Songs[0].title}"', ctx()), 'First: Blue');
  assert.equal(rt.evalExpr('item(Songs, 0).title', ctx()), 'Blue'); // the same as Songs[0]
  for (const src of ['Songs[0].title', 'Journal[Total]', 'Songs[count(Songs) - 1].length', 'Songs[0].title & "!"']) ok(src);
});

test('bracket mistakes get plain messages', () => {
  const rt = run();
  assert.throws(() => rt.evalExpr('Journal[2]', ctx()), /Journal has 2 items, so there is no Journal\[2\]\. Positions start at 0: the first is Journal\[0\], the last is Journal\[1\]/);
  assert.throws(() => rt.evalExpr('Journal[0.5]', ctx()), /whole number inside \[ \]/);
  assert.throws(() => rt.evalExpr('Total[0]', ctx()), /isn't one/);
  bad('Journal["one"]', /position number/);
  bad('Journal[0', /needs a \] to close it/);
  bad('Journal[]', /Put a position inside/);
  assert.deepEqual(rt.evalExpr('[0, 1]', ctx()), [0, 1]);
  bad('Journal]', /needs a \[ before it/);
  bad('Songs[0].titel', /No table has a field called "titel"/);
});

test('readable property names: Card.width, Card.height, Msg.colour, Pad.penSize; Card.w still works', () => {
  const rt = run();
  assert.equal(rt.evalExpr('Card.width', ctx()), 120);
  assert.equal(rt.evalExpr('Card.height + Card.h', ctx()), 80);
  assert.equal(rt.evalExpr('Card.colour', ctx()), '#ff0000');
  assert.equal(rt.evalExpr('Pad.penSize', ctx()), 6);
  assert.equal(rt.evalExpr('Pad.penColour', ctx()), '#222222');
  assert.equal(rt.evalExpr('Pic.picture', ctx()), 'star');
  for (const src of ['Card.width', 'Card.height', 'Card.w', 'Msg.colour', 'Pad.penSize', 'Pad.penColour', 'Pad.background', 'Pic.picture', 'Cheer.sound']) ok(src);
  bad('Card.penSize', /Card has no property "penSize"/);
  bad('Card.Width', /Use Card.width \(small letters\)/);
});

test('Pictures.heart, Sounds.win and Sounds[Choice]: pictures and sounds by name', () => {
  const p = app();
  p.screens[0].events.push(newEvent({ conds: [{ type: 'onClicked', target: 'Go' }], actions: [{ type: 'setImageFrom', target: 'Pic', value: 'Pictures.heart' }] }));
  const rt = run(p);
  assert.equal(rt.evalExpr('Sounds.win', ctx()), 'win');
  assert.equal(rt.evalExpr('Sounds[Choice]', ctx()), 'win');
  assert.equal(rt.evalExpr('Pictures["heart"]', ctx()), 'heart');
  assert.throws(() => rt.evalExpr('Pictures.hart', ctx()), /There's no picture called "hart"\. Did you mean heart\?/);
  rt.click(find(rt, 'Go').id);
  assert.equal(find(rt, 'Pic').props.image, 'heart');
  for (const src of ['Pictures.heart', 'Sounds.win', 'Sounds[Choice]', 'Pictures["heart"]']) ok(src);
  bad('Sounds.wim', /no sound called "wim"\. Did you mean win\?/);
  bad('Pictures', /pick one, like Pictures\.heart/);
});

test("an app's own variable called Pictures comes first", () => {
  const p = app();
  p.variables.push({ name: 'Pictures', value: ['dog.png', 'cat.png'] });
  const rt = run(p);
  assert.equal(rt.evalExpr('Pictures[1]', ctx()), 'cat.png');
  ok('Pictures[0]', p);
});

test('Results.clickedItem and Results.clickedIndex (from 0) belong to the list that was clicked', () => {
  const p = app();
  p.screens[0].events.push(
    newEvent({ conds: [{ type: 'onItemClicked', target: 'Results' }], actions: [{ type: 'setText', target: 'Msg', value: '"{Results.clickedIndex}: {Results.clickedItem}"' }] }),
    newEvent({ conds: [{ type: 'onItemClicked', target: 'View' }], actions: [{ type: 'setText', target: 'Msg', value: '"{View.clickedIndex}: {View.clickedItem.title} {Songs[View.clickedIndex].length}"' }] }),
    newEvent({ conds: [{ type: 'onClicked', target: 'Go' }], actions: [{ type: 'setText', target: 'Msg', value: 'Results.clickedItem' }] }),
  );
  const rt = run(p);
  rt.itemClick(find(rt, 'Results').id, 1); // the second item
  assert.equal(find(rt, 'Msg').props.text, '1: two');
  rt.itemClick(find(rt, 'View').id, 0);
  assert.equal(find(rt, 'Msg').props.text, '0: Blue 3');
  rt.click(find(rt, 'Go').id);
  assert.match(rt.errors.at(-1).message, /Results\.clickedItem only works in a "Results\.item clicked" event/);
  for (const src of ['Results.clickedItem', 'View.clickedItem.title', 'Songs[View.clickedIndex].title']) ok(src, p);
  bad('Msg.clickedItem', /Msg has no property "clickedItem"/, p);
});

test('Screen.background: what an event set, "" before that', () => {
  const p = app();
  p.screens[0].events.push(newEvent({ conds: [{ type: 'onClicked', target: 'Go' }], actions: [{ type: 'setBackground', value: '"navy"' }] }));
  const rt = run(p);
  assert.equal(rt.evalExpr('Screen.background', ctx()), '');
  rt.click(find(rt, 'Go').id);
  assert.match(String(rt.evalExpr('Screen.background', ctx())), /navy|#/);
  ok('Screen.background');
  bad('Screen.colour', /Screen\.background/);
});

test('code-shaped comparisons in if(): ==, !=, >=, <=', () => {
  const rt = run();
  assert.equal(rt.evalExpr('if(Songs[1].length >= 5, "long", "short")', ctx()), 'long');
  assert.equal(rt.evalExpr('if(Journal[0] == "one", "yes", "no")', ctx()), 'yes');
  assert.equal(rt.evalExpr('if(Total != 0, "some", "none")', ctx()), 'none');
});

test('colouring keeps brackets, and renaming a field reaches Songs[0].title and View.clickedItem.title', () => {
  for (const src of ['Songs[0].title', 'Sounds[Choice]', 'View.clickedItem.title & "!"']) assert.equal(highlight(src).map(([, t]) => t).join(''), src);
  assert.deepEqual(highlight('Songs[0]').filter(([k]) => k === 'op').map(([, t]) => t), ['[', ']']);
  const p = app();
  p.screens[0].events.push(newEvent({ conds: [{ type: 'onClicked', target: 'Go' }], actions: [{ type: 'setText', target: 'Msg', value: 'Songs[0].title & View.clickedItem.title' }] }));
  renameField(p, 'Songs', 'title', 'name');
  assert.equal(p.screens[0].events.at(-1).actions[0].value, 'Songs[0].name & View.clickedItem.name');
});

test('picture, sound and video boxes start with the first list\'s clicked item, or a picture or sound by name', async () => {
  const { defaultParams, ACTIONS } = await import('../src/core/catalog.js');
  const { scopeFor } = await import('../src/core/project.js');
  const p = app();
  const sc = scopeFor(p, p.screens[0]);
  assert.equal(defaultParams(ACTIONS.setImageFrom, sc).value, 'Results.clickedItem.picture');
  assert.equal(defaultParams(ACTIONS.setSoundNamed, sc).name, 'Results.clickedItem.sound');
  const none = { ...sc, objects: sc.objects.filter((o) => o.kind !== 'list' && o.kind !== 'table') };
  assert.equal(defaultParams(ACTIONS.setImageFrom, none).value, 'Pictures.star');
  assert.equal(defaultParams(ACTIONS.setSoundNamed, none).name, 'Sounds.chime');
  ok('Pictures.star'); ok('Sounds.chime');
});

test('loop names: item in a list, row in a table, index (from 0); the nearest loop of each kind', () => {
  const p = app();
  p.screens[0].events.push(newEvent({ conds: [{ type: 'onClicked', target: 'Go' }, { type: 'forEach', list: 'Journal' }], actions: [], children: [
    newEvent({ conds: [{ type: 'forEachRow', table: 'Songs' }], actions: [], children: [
      newEvent({ conds: [{ type: 'repeat', count: '1' }], actions: [{ type: 'setText', target: 'Msg', value: 'Msg.text & item & row.title & index & " "' }] }),
    ] }),
  ] }));
  const rt = run(p);
  find(rt, 'Msg').props.text = '';
  rt.click(find(rt, 'Go').id);
  assert.equal(find(rt, 'Msg').props.text, 'oneBlue0 oneArc0 oneCove0 twoBlue0 twoArc0 twoCove0 ');
  assert.throws(() => rt.evalExpr('row', ctx()), /row only works inside a "For each row" event/);
  assert.throws(() => rt.evalExpr('index', ctx()), /index only works inside/);
  assert.throws(() => rt.evalExpr('row', { picked: new Map(), loop: [{ index: 0, item: 'x', kind: 'item' }] }), /use item/);
  for (const src of ['item', 'row.title', 'index + 1', 'Songs[index].title', 'item(Songs, index).title']) ok(src);
  bad('row.titel', /No table has a field called "titel"/);
});

test('item, row, index, Pictures, Sounds and Screen can\'t be used as names', async () => {
  const { nameProblem } = await import('../src/core/rename.js');
  for (const n of ['item', 'row', 'index', 'Pictures', 'Sounds', 'Screen']) assert.match(nameProblem(n, []), /built-in word/, n);
});
