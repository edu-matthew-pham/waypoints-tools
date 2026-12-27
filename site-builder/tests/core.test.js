// The outline, its moves, and the project file (no browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPES, brief, whyNot } from '../src/core/types.js';
import { aboveFooter, add, addAt, drop, dropAim, dropPlace, duplicate, exampleProject, find, move, movePlace, newProject, containerPartners, putInContainer, putInRow, readProject, remove, removeBox, rowPartners, setProp, walk } from '../src/core/tree.js';

const outline = (page) => { const s = (n) => n.type + (n.children ? `(${n.children.map(s).join(' ')})` : ''); return page.children.map(s).join(' '); };
const fresh = () => newProject().pages[0];

test('adding: inside what is picked if it fits there, otherwise after it', () => {
  const p = fresh();
  const hero = add(p, null, 'hero');
  add(p, hero.id, 'paragraph');
  assert.equal(outline(p), 'hero(heading paragraph button) paragraph');
  add(p, hero.children[2].id, 'link'); add(p, hero.children[2].id, 'footer');
  assert.equal(outline(p), 'hero(heading paragraph button link) footer(paragraph) paragraph', 'a section goes on the page, not inside the hero'); p.children.pop();
  add(p, null, 'image');
  assert.equal(outline(p), 'hero(heading paragraph button link) image footer(paragraph)', 'with the page picked, the footer stays last');
  assert.equal(add(p, null, 'card'), null, 'a card needs a card row');
});

test('up and down: past the next thing, then into the neighbouring card', () => {
  const p = fresh(), row = add(p, null, 'cards');
  const [one, two] = row.children, para = one.children[2];
  assert.ok(move(p, para.id, 'up'));
  assert.deepEqual(one.children.map((n) => n.type), ['image', 'paragraph', 'heading']);
  move(p, para.id, 'down'); move(p, para.id, 'down');
  assert.equal(find(p, para.id).parent, two); assert.equal(two.children[0], para);
  move(p, para.id, 'up');
  assert.equal(one.children.at(-1), para);
  move(p, two.id, 'up');
  assert.equal(row.children[0], two);
  assert.match(movePlace(p, two.id, 'up').why, /already at the top/);
});

test('in and out: only where the HTML allows it, with a reason when not', () => {
  const p = fresh(), hero = add(p, null, 'hero'), h = add(p, null, 'heading');
  move(p, h.id, 'in');
  assert.equal(hero.children.at(-1), h);
  move(p, h.id, 'out');
  assert.equal(outline(p), 'hero(heading paragraph button) heading');
  const para = add(p, null, 'paragraph');
  assert.match(movePlace(p, para.id, 'in').why, /heading can’t have anything inside/);
  const row = add(p, null, 'cards'), card = row.children[0];
  assert.match(movePlace(p, card.id, 'out').why, /only goes in a card row/);
  const link = add(p, null, 'link');
  move(p, link.id, 'in');
  assert.equal(row.children.at(-1).children.at(-1), link, 'into the last card, as the row itself only holds cards');
  move(p, link.id, 'out');
  assert.equal(p.children.at(-1), link, 'out of the card and the row, to the page');
});

test('dropping: before, after or inside; never inside itself', () => {
  const p = fresh(), hero = add(p, null, 'hero'), row = add(p, null, 'cards');
  drop(p, { id: hero.id }, row.id, 'after');
  assert.equal(p.children[1], hero);
  drop(p, { type: 'image' }, hero.children[0].id, 'before');
  assert.equal(hero.children[0].type, 'image');
  assert.match(dropPlace(p, { id: row.id }, row.children[0].id, 'inside').why, /inside itself/);
  assert.match(dropPlace(p, { id: hero.id }, row.children[0].id, 'inside').why, /straight on the page/);
  drop(p, { id: row.children[0].id }, row.children[2].id, 'after');
  assert.equal(row.children.length, 3);
});

test('an id is tidied and used once; a copy does not keep it', () => {
  const p = fresh(), a = add(p, null, 'hero'), b = add(p, null, 'cards');
  setProp(p, a.id, 'anchor', 'About Us!');
  assert.equal(a.props.anchor, 'about-us');
  assert.match(setProp(p, b.id, 'anchor', 'about us'), /already used/);
  assert.equal(b.props.anchor, '');
  assert.equal(duplicate(p, a.id).props.anchor, '');
  setProp(p, b.id, 'anchor', '2nd part');
  assert.equal(b.props.anchor, 'section-2nd-part');
});

test('a project survives saving; damaged parts are left out', () => {
  const proj = exampleProject();
  assert.deepEqual(readProject(JSON.parse(JSON.stringify(proj))), proj);
  const bad = JSON.parse(JSON.stringify(proj));
  bad.pages[0].children.push({ type: 'script' }, { type: 'card', props: {} }, { type: 'heading', props: { text: 5, level: '9"><b>' } }, { type: 'image', props: { picture: '../../x' } }, null);
  const back = readProject(bad).pages[0];
  assert.equal(outline(back), outline(proj.pages[0]) + ' heading image');
  assert.equal(back.children.at(-2).props.level, '2'); assert.equal(back.children.at(-1).props.picture, 'river');
  assert.throws(() => readProject({ ...proj, version: 99 }), /newer/);
  assert.throws(() => readProject({ hello: 1 }), /isn’t a Site Builder project/);
});

test('whatever is moved, the nesting stays allowed and nothing is lost', () => {
  let seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const types = Object.keys(TYPES), p = exampleProject().pages[0];
  for (let i = 0; i < 4000; i++) {
    const all = [...walk(p)].map((f) => f.node), pick = all.length ? all[rnd(all.length)] : null, before = all.length;
    const what = rnd(10);
    if (what < 6 && pick) { move(p, pick.id, ['up', 'down', 'in', 'out'][rnd(4)]); assert.equal([...walk(p)].length, before); }
    else if (what < 8 && pick) { drop(p, { id: pick.id }, all[rnd(all.length)].id, ['before', 'after', 'inside'][rnd(3)]); assert.equal([...walk(p)].length, before); }
    else if (before < 60) add(p, pick?.id, types[rnd(types.length)]);
    else remove(p, pick.id);
    const ids = new Set();
    for (const { node, parent } of walk(p)) { assert.equal(whyNot(parent ? parent.type : 'page', node.type), ''); assert.ok(!ids.has(node.id)); ids.add(node.id); }
    const deepest = (n, d) => Math.max(d, ...(n.children || []).map((c) => deepest(c, d + (c.type === 'row')))); assert.ok(deepest(p, 0) <= 2, 'a row in a column in a row is as deep as it goes');
    for (const { node } of walk(p)) if (node.type === 'card') assert.ok(![...walk(node)].some((f) => ['row', 'app'].includes(f.node.type)), 'a Container doesn’t let a row or an app into a card');
  }
});

test('the drag rule: what is pointed at decides, and Shift does the other one', () => {
  const p = fresh(), hero = add(p, null, 'hero'), row = add(p, null, 'cards'), card = row.children[0], h = card.children[1], para = { type: 'paragraph' };
  assert.deepEqual(dropAim(p, para, h.id), { id: h.id, where: 'beside' });
  assert.deepEqual(dropAim(p, para, h.id, true), { id: card.id, where: 'inside' }, 'the nearest thing out that can hold it');
  assert.deepEqual(dropAim(p, para, hero.id), { id: hero.id, where: 'beside' }); assert.deepEqual(dropAim(p, para, hero.id, true), { id: hero.id, where: 'inside' });
  assert.deepEqual(dropAim(p, para, hero.children[0].id), { id: hero.children[0].id, where: 'beside' });
  assert.deepEqual(dropAim(p, para, card.id), { near: card.id }, 'into a card, though it has things in it');
  assert.deepEqual(dropAim(p, para, card.id, true), { id: row.id, where: 'beside' }, 'a card row only holds cards');
  assert.deepEqual(dropAim(p, { id: row.children[2].id }, h.id), { id: card.id, where: 'beside' });
  assert.deepEqual(dropAim(p, { id: row.children[2].id }, card.id), { id: card.id, where: 'beside' });
  assert.deepEqual(dropAim(p, { type: 'card' }, row.id), { near: row.id }, 'the gap between cards');
  assert.match(dropAim(p, { type: 'card' }, hero.id).why, /only goes in a card row/);
  assert.match(dropAim(p, { type: 'hero' }, h.id, true).why, /whole section/);
  assert.deepEqual(dropAim(p, { id: card.id }, h.id), { stay: true });
  card.children = [];
  assert.deepEqual(dropAim(p, para, card.id), { id: card.id, where: 'inside' });
  assert.equal(addAt(p, 'paragraph', row.id, 0), null);
  assert.equal(addAt(p, 'card', row.id, 1), row.children[1]);
});

test('columns: things go in, a row goes below, and Shift splits one once, in a row of two', () => {
  const p = fresh(), two = add(p, null, 'row', 'columns2'), [a, b] = two.children, para = { type: 'paragraph' }, row = { type: 'row', layout: 'columns2' };
  assert.equal(add(p, two.id, 'image'), a.children[0], 'the first empty column'); assert.equal(add(p, two.id, 'heading'), b.children[0]);
  assert.equal(add(p, two.id, 'list'), p.children[1], 'both have something, so below'); p.children.pop();
  assert.deepEqual(dropAim(p, para, b.id), { near: b.id }); assert.deepEqual(dropAim(p, para, b.id, true), { id: b.id, where: 'beside' });
  for (const id of [a.id, b.children[0].id]) assert.deepEqual(dropAim(p, row, id), { id: two.id, where: 'after' });
  b.children = []; assert.deepEqual(dropAim(p, row, b.id), { id: two.id, where: 'after' }, 'an empty column too');
  assert.deepEqual(dropAim(p, row, b.id, true), { id: b.id, where: 'inside' });
  const inner = drop(p, row, b.id, 'inside'); assert.equal(b.children[0], inner);
  assert.match(dropAim(p, row, inner.children[0].id, true).why, /can’t be split again\. Add another row below/);
  assert.deepEqual(dropAim(p, row, inner.children[0].id), { id: two.id, where: 'after' }); assert.equal(add(p, inner.children[0].id, 'row', 'columns2'), p.children[1]);
  const three = add(p, null, 'row', 'columns3'); assert.match(dropAim(p, row, three.children[0].id, true).why, /too narrow to split/); assert.equal(drop(p, row, three.children[0].id, 'inside'), null);
  assert.match(dropAim(p, { id: two.id }, p.children[1].children[0].id, true).why, /already has one inside/);
  assert.equal(move(p, three.id, 'in'), three, 'into the row above: its last column'); assert.equal(p.children[1].children[1].children[0], three);
  const deep = { ...newProject(), pages: [{ ...p, title: 'x', name: 'Home' }] }; inner.children[0].children = [JSON.parse(JSON.stringify(inner))];
  assert.equal(outline(readProject(JSON.parse(JSON.stringify(deep))).pages[0]), outline(p), 'a site saved with more still opens as it was');
});

test('new things go after a hero or a footer, and a footer that is last stays last', () => {
  const p = fresh(), hero = add(p, null, 'hero'), foot = add(p, hero.id, 'footer'), para = { type: 'paragraph' };
  add(p, hero.id, 'paragraph'); add(p, foot.id, 'image'); add(p, null, 'list');
  assert.equal(p.children.map((n) => n.type).join(), 'hero,paragraph,image,list,footer'); assert.equal(foot.children.length, 1);
  assert.equal(add(p, hero.children[0].id, 'link'), hero.children[1], 'beside something picked inside it');
  assert.deepEqual(aboveFooter(p, para, { id: foot.id, where: 'after' }), { id: foot.id, where: 'before' });
  assert.deepEqual(aboveFooter(p, { type: 'footer' }, { id: foot.id, where: 'after' }), { id: foot.id, where: 'after' }); assert.deepEqual(aboveFooter(p, para, { id: hero.id, where: 'after' }), { id: hero.id, where: 'after' });
});

test('rows: ready-made layouts, and putting neighbours that are already there side by side', () => {
  const p = fresh();
  add(p, null, 'row', 'columns2'); add(p, null, 'row', 'pictureText');
  assert.equal(outline(p), 'row(column() column()) row(image column(heading paragraph))');
  assert.match(whyNot('page', 'column'), /only goes in a row/); assert.match(whyNot('card', 'row'), /too narrow/); assert.ok(whyNot('row', 'row'));
  const q = fresh(), a = add(q, null, 'image'), b = add(q, null, 'paragraph'), hero = add(q, null, 'hero');
  assert.deepEqual(rowPartners(q, a.id).map((x) => x.where), ['below']);
  assert.deepEqual(rowPartners(q, b.id).map((x) => x.where), ['above'], 'a hero is a whole section, so not with that');
  assert.deepEqual(rowPartners(q, hero.id), []);
  const row = putInRow(q, b.id, a.id);
  assert.equal(outline(q), 'row(image paragraph) hero(heading paragraph button)');
  assert.deepEqual(rowPartners(q, a.id), [], 'already in a row');
  assert.equal(removeBox(q, row.id), a);
  assert.equal(outline(q), 'image paragraph hero(heading paragraph button)');
  assert.equal(removeBox(p, p.children[1].id).type, 'image');
  assert.equal(outline(p), 'row(column() column()) image heading paragraph');
  const saved = { ...newProject(), pages: [{ ...p, title: 'x', name: 'Home' }] };
  assert.equal(outline(readProject(JSON.parse(JSON.stringify(saved))).pages[0]), outline(p));
});

test('long words are cut short at the end of a word', () => {
  assert.deepEqual(['Grow', 'Green hills', 'Come outside with us', 'We walk, draw and look', 'Supercalifragilistic', '  ', undefined].map((s) => brief(s)), ['Grow', 'Green hills', 'Come…', 'We walk…', 'Supercalif…', '', '']);
});
