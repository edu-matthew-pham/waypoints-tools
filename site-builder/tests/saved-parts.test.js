// From the second test report: saved components keep their pictures, apps and links; and what Save makes, Open can read
import test from 'node:test';
import assert from 'node:assert/strict';
import { add, find, newProject, setProp, uid } from '../src/core/tree.js';
import { createComponent } from '../src/core/components.js';
import { componentsUsing, linesToText, pageHtml, pagesUsingUpload } from '../src/core/generate.js';
import { uploadId } from '../src/core/pictures.js';
import { addPage, brokenLinks, renamePage } from '../src/core/pages.js';
import { LARGE, MOST, sizeNote } from '../src/core/file.js';

test('a picture or app inside a saved component counts as used, even with no copy on a page', () => {
  const p = newProject(), [home] = p.pages, name = (list) => list.map((c) => c.name);
  p.uploads.push({ file: 'dog.jpg', data: 'media:a1b2c3d4', type: 'image/jpeg' }, { file: 'cat.jpg', data: 'media:a1b2c3d5', type: 'image/jpeg' }); p.apps.push({ slug: 'quiz', name: 'Quiz', device: 'web', data: 'media:a1b2c3d6' });
  const section = add(home, null, 'section'), image = add(home, section.children[1].id, 'image'); image.props.picture = uploadId('dog.jpg');
  const app = add(home, section.children[1].id, 'app'); app.props.app = 'quiz'; const block = add(home, section.children[1].id, 'html'); block.props.html = '<img src="images/cat.jpg" alt="Cat">';
  createComponent(p, section, 'Pets', uid); home.children = [];
  assert.deepEqual(pagesUsingUpload(p, 'dog.jpg'), []); assert.deepEqual(name(componentsUsing(p, { picture: uploadId('dog.jpg') })), ['Pets']); assert.deepEqual(name(componentsUsing(p, { picture: uploadId('cat.jpg') })), ['Pets'], 'typed in a block too');
  assert.deepEqual(name(componentsUsing(p, { app: 'quiz' })), ['Pets']); assert.deepEqual(componentsUsing(p, { picture: uploadId('fish.jpg') }), []); assert.deepEqual(componentsUsing(p, { app: 'other' }), []);
});

test('renaming a page changes links inside saved components, so the next copy works', () => {
  const p = newProject(), [home] = p.pages, about = addPage(p, 'Page 2'), cards = add(home, null, 'cards'), card = cards.children[0];
  setProp(home, card.children.find((c) => c.type === 'paragraph').id, 'text', 'See [more](page-2.html#top) or [home](index.html)'); const button = add(home, card.children[0].id, 'button'); button.props.href = 'page-2.html';
  createComponent(p, card, 'Event', uid); renamePage(p, about.id, 'Our team');
  const copy = add(home, cards.id, 'card', undefined, p.components[0]), html = linesToText(pageHtml(home, p).lines);
  assert.ok(find(home, copy.id)); assert.equal(html.match(/our-team\.html/g).length, 4); assert.doesNotMatch(html, /page-2\.html/); assert.equal(html.match(/href="index\.html"/g).length, 2); assert.deepEqual(brokenLinks(p), []);
});

test('Save says when a file is getting large, and when it’s too big to open', () => {
  assert.equal(sizeNote(27.6e6), ''); assert.match(sizeNote(LARGE + 1), /slow to open/); assert.match(sizeNote(MOST + 1), /too big to open again/); assert.ok(MOST > 20 * 15e6);
});
