// Container: a plain <div> that keeps things together (types.js, tree.js, generate.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { add, cantHold, containerPartners, dropAim, find, newNode, newProject, putInContainer, readProject, removeBox } from '../src/core/tree.js';
import { linesToText, pageHtml, partTag, siteCss, siteFiles } from '../src/core/generate.js';
import { createComponent } from '../src/core/components.js';
import { applyComponentLook } from '../src/core/component-looks.js';
import { newPageEvent, resolvePageEvents } from '../src/core/behaviour.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { siteText } from '../src/core/site-text.js';
import { TYPES, whyNot } from '../src/core/types.js';

const fresh = () => { const project = newProject(), page = project.pages[0]; page.children = []; return { project, page }; };
const shape = (list) => list.map((n) => n.type + (n.children ? `(${shape(n.children)})` : '')).join(' ');

test('it’s a plain div with no CSS, until it’s given an id, a class or a saved look', () => {
  const { project, page } = fresh(); add(page, null, 'paragraph');
  const before = linesToText(siteCss(project)), box = add(page, null, 'container');
  assert.equal(partTag(box, project, page), '<div>');
  assert.equal(linesToText(siteCss(project)), before, 'nothing is added to style.css');
  box.props.anchor = 'meeting-place'; box.props.classes = ['big'];
  assert.match(partTag(box, project, page), /^<div(?=.* class="big")(?=.* id="meeting-place")[^>]*>$/);
  const comp = createComponent(project, box, 'Photo box', () => 'c1'); project.customCss = applyComponentLook(project, comp, 'surface', 'tinted');
  assert.match(partTag(box, project, page), /class="photo-box big"/);
  assert.match(linesToText(siteCss(project)), /\.photo-box \{[^}]*padding: 1\.5rem/);
  assert.match(linesToText(pageHtml(page, project).lines), /<!-- My component: Photo box -->/);
});

test('it holds what a Text section does, and other Containers', () => {
  assert.deepEqual(TYPES.container.holds, TYPES.section.holds);
  for (const type of ['page', 'hero', 'section', 'column', 'card', 'footer', 'container']) assert.equal(whyNot(type, 'container'), '', type);
  assert.match(whyNot('row', 'container'), /column of the row/); assert.ok(whyNot('details', 'container')); assert.ok(whyNot('cards', 'container'));
});

test('the limits on rows still hold when a Container is in between', () => {
  const { page } = fresh(), cards = add(page, null, 'cards'), card = cards.children[0], inCard = newNode('container'); card.children.push(inCard);
  assert.match(cantHold(page, inCard, { type: 'row' }), /too narrow/); assert.match(cantHold(page, inCard, { type: 'app' }), /too narrow for an app/); assert.equal(cantHold(page, inCard, { type: 'paragraph' }), '');
  const box = add(page, null, 'container'), row = newNode('row', 'columns2'); box.children.push(row);
  assert.match(cantHold(page, card, { type: 'container', node: box }), /too narrow/, 'nor can one with a row in it be moved there');
  const two = add(page, null, 'row', 'columns2'), column = two.children[0]; column.children.push(newNode('container'));
  const inner = column.children[0]; assert.equal(cantHold(page, inner, { type: 'row' }), '');
  inner.children.push(newNode('row', 'columns2')); const deep = inner.children[0].children[0]; deep.children.push(newNode('container'));
  assert.match(cantHold(page, deep.children[0], { type: 'row' }), /can’t be split again/);
  const three = add(page, null, 'row', 'columns3'); three.children[0].children.push(newNode('container'));
  assert.match(cantHold(page, three.children[0].children[0], { type: 'row' }), /third of the page/);
});

test('putting things together, adding a third, and taking the box away again', () => {
  const { page } = fresh(), image = add(page, null, 'image'), words = add(page, null, 'paragraph'), more = add(page, null, 'list'), hero = add(page, null, 'hero');
  assert.deepEqual(containerPartners(page, image.id).map((x) => x.where), ['below']);
  assert.deepEqual(containerPartners(page, more.id).map((x) => x.where), ['above'], 'a hero is a whole section');
  assert.deepEqual(containerPartners(page, hero.id), []);
  assert.equal(putInContainer(page, image.id, more.id), null, 'only a neighbour');
  const box = putInContainer(page, words.id, image.id);
  assert.equal(shape(page.children), 'container(image paragraph) list(item item) hero(heading paragraph button)');
  assert.deepEqual(containerPartners(page, box.id), [], 'a box isn’t offered another box');
  assert.equal(putInContainer(page, more.id, box.id), box);
  assert.equal(shape([box]), 'container(image paragraph list(item item))');
  const top = add(page, null, 'heading'); page.children.unshift(page.children.pop()); assert.equal(putInContainer(page, top.id, box.id), box); assert.equal(box.children[0], top, 'from above, it goes first');
  assert.equal(removeBox(page, box.id), top);
  assert.equal(shape(page.children), 'heading image paragraph list(item item) hero(heading paragraph button)');
});

test('things dropped on one go in it, and beside it with Shift', () => {
  const { page } = fresh(), box = add(page, null, 'container'), para = { type: 'paragraph' };
  assert.deepEqual(dropAim(page, para, box.id), { id: box.id, where: 'inside' }); add(page, box.id, 'paragraph');
  assert.deepEqual(dropAim(page, para, box.id), { near: box.id }); assert.deepEqual(dropAim(page, para, box.id, true), { id: box.id, where: 'beside' });
});

test('an event can show or hide it, and it’s saved, written as text and exported', () => {
  const { project, page } = fresh(), go = add(page, null, 'actionButton'), box = add(page, null, 'container');
  Object.assign(go.props, { text: 'Show it', anchor: 'go' }); box.props.anchor = 'meeting-place'; add(page, box.id, 'paragraph');
  page.events = [newPageEvent(go.id, [{ type: 'disclosure', target: box.id, startOpen: false }])];
  assert.deepEqual(resolvePageEvents(project, page).flatMap((r) => r.errors), []);
  assert.equal(shape(readProject(JSON.parse(JSON.stringify(project))).pages[0].children), 'actionButton container(paragraph)');
  const text = siteText(project); assert.match(text, /^- Container, id meeting-place$/m); assert.match(text, /^- Toggle meeting-place$/m);
  const back = readSiteText(text); assert.deepEqual(back.errors, []); assert.equal(siteText(back.project), text);
  assert.ok(siteFiles(project));
  assert.match(readSiteText(text.replace('- Container, id meeting-place', '- Card row\n  - Card\n    - Container, id meeting-place\n      - Row')).errors[0].message, /too narrow/);
  assert.ok(find(page, box.id));
});
