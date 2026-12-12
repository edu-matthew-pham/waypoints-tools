// Apps saved when positions counted from 1 (version 1) are converted when they open (core/count-from-0.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/core/runtime.js';
import { checkProject, newProject } from '../src/core/project.js';
import { convertExpr, countFromZero, positionChecks } from '../src/core/count-from-0.js';
import { SAMPLES } from '../src/samples.js';

const E = (id, conds, actions, children = []) => ({ id, else: false, conds, actions, children });
const old = (events, extra = {}) => ({
  version: 1, name: 'old', features: { level: 4 },
  variables: [{ name: 'shop', value: ['Milk', 'Eggs', 'Bread'] }, { name: 'n', value: 2 }, { name: 'out', value: '' },
    { name: 'Songs', table: { fields: [{ name: 'title', type: 'text' }] }, value: [{ title: 'Blue' }, { title: 'Arc' }] }],
  screens: [{ id: 's', name: 'S', events, objects: [
    { name: 'Items', kind: 'list', instanceVars: [], instances: [{ id: 'l1', x: 0, y: 0, w: 300, h: 200, text: '', visible: true, vars: {}, source: 'shop' }] },
    { name: 'Go', kind: 'button', instanceVars: [], instances: [{ id: 'g', x: 0, y: 220, w: 100, h: 40, text: 'Go', visible: true, vars: {} }] },
  ] }],
  ...extra,
});
const conv = (src) => { const found = {}; return [convertExpr(src, found), !!found.check]; };

test('item(L, n) in a value box: written L[n], one less, text {…} parts too; plain text is left alone', () => {
  assert.deepEqual(conv('item(Songs, 1).title'), ['Songs[0].title', false]);
  assert.deepEqual(conv('"First: {item(Songs, 2).title}"'), ['"First: {Songs[1].title}"', false]);
  assert.deepEqual(conv('"item(Songs, 2) is not code"'), ['"item(Songs, 2) is not code"', false]);
  assert.deepEqual(conv('item(shop, count(shop))'), ['shop[count(shop) - 1]', false]);
  assert.deepEqual(conv('item(shop, count(shop) - 1)'), ['shop[count(shop) - 2]', false]);
  assert.deepEqual(conv('item(shop, count(shop) + 1)'), ['shop[count(shop)]', false]);
  assert.deepEqual(conv('item(Songs, ClickedIndex).title'), ['Songs[ClickedIndex].title', false]); // both sides switch
  assert.deepEqual(conv('item(shop, LoopIndex + 1)'), ['shop[LoopIndex + 1]', false]);
  assert.deepEqual(conv('item(shop, n)'), ['shop[n]', true]); // can't be known: flagged, not changed
  assert.deepEqual(conv('item(shop, item(order, 1))'), ['shop[order[0]]', true]);
  assert.deepEqual(conv('upper(item(shop,3)) & count(shop)'), ['upper(shop[2]) & count(shop)', false]);
  assert.deepEqual(conv('item(Pick(1), 2)'), ['item(Pick(1), 1)', false]); // not a plain list name: kept as item()
});

test('LoopIndex and ClickedIndex shown or used in sums are flagged, not changed', () => {
  assert.deepEqual(conv('"Song {LoopIndex}"'), ['"Song {LoopIndex}"', true]);
  assert.deepEqual(conv('LoopIndex * 50'), ['LoopIndex * 50', true]);
  assert.deepEqual(conv('ClickedIndex'), ['ClickedIndex', true]);
  assert.deepEqual(conv('ClickedItem & "!"'), ['ClickedItem & "!"', false]);
});

test('an old app opens converted: position boxes, item(), flags; it does the same as before', () => {
  const p = checkProject(old([
    E('a', [{ type: 'onItemClicked', target: 'Items' }], [
      { type: 'setVar', var: 'out', value: '"{ClickedItem} was item {ClickedIndex}"' },
      { type: 'listRemoveAt', index: 'ClickedIndex', list: 'shop' },
    ]),
    E('b', [{ type: 'onClicked', target: 'Go' }], [
      { type: 'listSet', index: '1', list: 'shop', value: 'upper(item(shop, 1))' },
      { type: 'tableSet', field: 'title', index: 'count(Songs)', table: 'Songs', value: '"Last"' },
      { type: 'tableRemove', index: 'n', table: 'Songs' },
    ]),
  ]));
  assert.equal(p.version, 2);
  const [a, b] = p.screens[0].events;
  assert.equal(a.actions[0].value, '"{Items.clickedItem} was item {Items.clickedIndex}"'); // the clicked item belongs to its list
  assert.equal(a.actions[0].positionCheck, true);           // shows the index
  assert.equal(a.actions[1].index, 'Items.clickedIndex');   // a position: right as it is
  assert.equal(a.actions[1].positionCheck, undefined);
  assert.equal(b.actions[0].index, '0');
  assert.equal(b.actions[0].value, 'upper(shop[0])');
  assert.equal(b.actions[1].index, 'count(Songs) - 1');
  assert.equal(b.actions[2].index, 'n');                    // kept in a variable: flagged
  assert.equal(b.actions[2].positionCheck, true);
  assert.deepEqual(positionChecks(b).map((x) => x.type), ['tableRemove']);

  const rt = new Runtime(p); rt.start();
  rt.click('g');
  assert.deepEqual(rt.getVar('shop'), ['MILK', 'Eggs', 'Bread']);
  assert.deepEqual(rt.getVar('Songs'), [{ title: 'Blue' }, { title: 'Last' }]); // the last row set; n = 2 was the last row, now past the end (flagged)
  assert.match(rt.errors.at(-1).message, /no row 2/);
  rt.itemClick('l1', 1);                                     // tap Eggs
  assert.deepEqual(rt.getVar('shop'), ['MILK', 'Bread']);
  assert.equal(rt.getVar('out'), 'Eggs was item 1');         // was "item 2": why it's flagged
});

test('LoopItem in a Repeat is flagged (it counted 1, 2, 3); in For each it is not', () => {
  const p = checkProject(old([
    E('r', [{ type: 'onClicked', target: 'Go' }, { type: 'repeat', count: '3' }], [{ type: 'setVar', var: 'n', value: 'LoopItem' }], [
      E('rc', [], [{ type: 'setVar', var: 'out', value: 'LoopItem' }]),
    ]),
    E('f', [{ type: 'onClicked', target: 'Go' }, { type: 'forEach', list: 'shop' }], [{ type: 'setVar', var: 'out', value: 'LoopItem' }], [
      E('fr', [{ type: 'repeat', count: '2' }], [{ type: 'setVar', var: 'out', value: 'LoopItem' }]),
    ]),
  ]));
  const [r, f] = p.screens[0].events;
  assert.equal(r.actions[0].positionCheck, true);
  assert.equal(r.children[0].actions[0].positionCheck, true); // a sub-event inside the Repeat
  assert.equal(f.actions[0].positionCheck, undefined);
  assert.equal(f.children[0].actions[0].positionCheck, true);
});

test('All screens, functions, call arguments and Add a row fields are converted too', () => {
  const p = checkProject(old([], {
    allScreens: { events: [E('x', [], [{ type: 'listRemoveAt', index: '3', list: 'shop' }])] },
    functions: [{ id: 'f1', name: 'Pick', params: ['i'], events: [E('y', [], [
      { type: 'tableAdd', table: 'Songs', values: { title: 'item(shop, 1)' } },
      { type: 'callFunction', fn: 'Pick', args: { i: 'item(shop, 2)' } },
    ])] }],
  }));
  assert.equal(p.allScreens.events[0].actions[0].index, '2');
  const [add, call] = p.functions[0].events[0].actions;
  assert.equal(add.values.title, 'shop[0]');
  assert.equal(call.args.i, 'shop[1]');
});

test('version 2 apps, new apps and the samples are not changed; converting twice changes nothing', () => {
  const p = old([E('b', [], [{ type: 'listSet', index: '1', list: 'shop', value: '"x"' }])]);
  p.version = 2;
  checkProject(p);
  assert.equal(p.screens[0].events[0].actions[0].index, '1');
  assert.equal(newProject('x').version, 2);
  const q = checkProject(old([E('b', [], [{ type: 'listSet', index: '3', list: 'shop', value: '"x"' }])]));
  countFromZero(q); checkProject(q);
  assert.equal(q.screens[0].events[0].actions[0].index, '2');
  for (const s of Object.values(SAMPLES)) {
    const app = checkProject(structuredClone(typeof s === 'function' ? s() : s.project ?? s));
    assert.equal(JSON.stringify(app).includes('positionCheck'), false, app.name);
  }
});

test('ClickedItem / ClickedIndex become View.clickedItem / View.clickedIndex in that list\'s click event', () => {
  const p = checkProject(old([
    E('c', [{ type: 'onItemClicked', target: 'Items' }], [{ type: 'setVar', var: 'out', value: 'upper(ClickedItem)' }], [
      E('cc', [], [{ type: 'listRemoveAt', index: 'ClickedIndex', list: 'shop' }, { type: 'setVar', var: 'n', value: 'item(shop, ClickedIndex)' }]),
    ]),
  ], { functions: [{ id: 'f1', name: 'Show', params: [], events: [E('y', [], [{ type: 'setVar', var: 'out', value: 'ClickedItem' }])] }] }));
  const [c] = p.screens[0].events;
  assert.equal(c.actions[0].value, 'upper(Items.clickedItem)');
  assert.equal(c.actions[0].positionCheck, undefined);
  assert.equal(c.children[0].actions[0].index, 'Items.clickedIndex');
  assert.equal(c.children[0].actions[1].value, 'shop[Items.clickedIndex]');
  assert.equal(c.children[0].actions[1].positionCheck, undefined);
  assert.equal(p.functions[0].events[0].actions[0].value, 'ClickedItem'); // which list isn't known in a function: kept
  const rt = new Runtime(p); rt.start();
  rt.itemClick('l1', 1);
  assert.equal(rt.getVar('out'), 'EGGS');
  assert.deepEqual(rt.getVar('shop'), ['Milk', 'Bread']);
  assert.deepEqual(rt.errors, [], JSON.stringify(rt.errors)); // shop[1] after the remove is Bread
});

test('LoopItem becomes item, row or index from the nearest loop; LoopIndex becomes index', () => {
  const p = checkProject(old([
    E('l', [{ type: 'onClicked', target: 'Go' }, { type: 'forEach', list: 'shop' }], [{ type: 'setVar', var: 'out', value: 'out & LoopItem & LoopIndex' }], [
      E('t', [{ type: 'forEachRow', table: 'Songs' }], [{ type: 'setVar', var: 'out', value: 'LoopItem.title & item(shop, LoopIndex)' }], [
        E('r', [{ type: 'repeat', count: '2' }], [{ type: 'setVar', var: 'n', value: 'LoopItem + LoopIndex' }]),
      ]),
    ]),
  ]));
  const [l] = p.screens[0].events;
  assert.equal(l.actions[0].value, 'out & item & index');
  assert.equal(l.actions[0].positionCheck, true); // shows the index
  assert.equal(l.children[0].actions[0].value, 'row.title & shop[index]');
  assert.equal(l.children[0].actions[0].positionCheck, undefined);
  assert.equal(l.children[0].children[0].actions[0].value, 'index + index');
  assert.equal(l.children[0].children[0].actions[0].positionCheck, true);
});

test('a variable or object already called item, row or index is renamed (item2) before the loop names take over', () => {
  const p = old([E('a', [{ type: 'onClicked', target: 'Go' }, { type: 'forEach', list: 'shop' }], [{ type: 'setVar', var: 'index', value: 'index + count(shop) & LoopItem' }])]);
  p.variables.push({ name: 'index', value: 0 });
  p.screens[0].objects[1].name = 'row';
  p.screens[0].events[0].conds[0].target = 'row';
  checkProject(p);
  assert.ok(p.variables.some((v) => v.name === 'index2'));
  assert.equal(p.screens[0].objects[1].name, 'row2');
  const act = p.screens[0].events[0].actions[0];
  assert.equal(act.var, 'index2');
  assert.equal(act.value, 'index2 + count(shop) & item');
});
