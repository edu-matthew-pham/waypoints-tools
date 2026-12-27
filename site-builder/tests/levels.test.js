import test from 'node:test';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';
import { PIECES, SETS, allParts, fromAddress, homeSet, offers, readSet, setChoices, setOf, shows } from '../src/core/levels.js';
import { LAYOUTS, TYPES, holds } from '../src/core/types.js';
import { readSteps } from '../src/lesson-steps.js';

const added = (n) => allParts().filter((p) => p !== 'row' && (LAYOUTS[p] ? setOf('row', p) : setOf(p)) === n).map((p) => (LAYOUTS[p] || TYPES[p]).label).sort();

test('every part and layout is in exactly one set, so a new one is not forgotten', () => {
  const placed = Object.values(SETS).flatMap((s) => s.parts);
  assert.deepEqual([...placed].sort(), allParts().sort(), 'put the new part in a set in src/core/levels.js');
  assert.equal(new Set(placed).size, placed.length);
});

test('the sets are the ones agreed with Matthew (claude/site-builder-levels-plan.md)', () => {
  assert.deepEqual(setChoices().map((c) => c.name), ['Basics', 'Components', 'Layout', 'Everything']);
  assert.deepEqual(added(1), ['Button', 'Heading', 'Image', 'Link', 'List', 'Paragraph', 'Show more']);
  assert.deepEqual(added(2), ['App', 'Card row', 'Footer', 'Gallery', 'Hero', 'Navbar', 'Text section']);
  assert.deepEqual(added(3), ['2 columns', '3 columns', 'Action button', 'Container', 'Form', 'Picture + text', 'Table']);
  assert.deepEqual(added(4), ['Custom HTML']);
});

test('each set keeps everything from the one before, and Everything has it all', () => {
  assert.equal(offers(1, 'heading'), true);
  assert.equal(offers(1, 'hero'), false);
  assert.equal(offers(2, 'hero'), true);
  assert.equal(offers(2, 'row', 'columns2'), false);
  assert.equal(offers(3, 'row', 'columns2'), true);
  assert.equal(offers(3, 'html'), false);
  for (const type of Object.keys(TYPES)) {
    assert.equal(offers(4, type), true, type);
    for (const n of [1, 2, 3]) if (offers(n, type)) assert.equal(offers(n + 1, type), true, `${type}, ${n}`);
  }
  for (const layout of Object.keys(LAYOUTS)) assert.equal(offers(4, 'row', layout), true, layout);
});

test('a part nobody has placed yet is only in Everything', () => {
  assert.equal(offers(3, 'something-new'), false);
  assert.equal(offers(4, 'something-new'), true);
});

test('a card, list item or column can be added wherever what holds it already is', () => {
  for (const piece of PIECES) {
    assert.equal(offers(1, piece), true, piece);
    assert.equal(holds('page').includes(piece), false, `${piece} can’t go straight on the page, so it can’t slip in`);
  }
});

test('tools come with their set, and a misspelt one is an error', () => {
  const at = (n) => ['my-components', 'outlines', 'boxes', 'box-model', 'put-in-row'].filter((t) => shows(n, t));
  assert.deepEqual(at(1), []);
  assert.deepEqual(at(2), ['my-components', 'outlines']);
  assert.deepEqual(at(3), ['my-components', 'outlines', 'boxes', 'box-model', 'put-in-row']);
  assert.deepEqual(at(4), at(3));
  assert.throws(() => shows(4, 'boxs'));
});

test('the place for an AI button is only at Everything, never in a lesson or on a locked link', () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => shows(n, 'ai')), [false, false, false, true]);
  assert.equal(shows(4, 'ai', { locked: true }), false);
  assert.equal(shows(4, 'ai', { lesson: true }), false);
  assert.equal(shows(4, 'boxes', { locked: true, lesson: true }), true);
});

test('the address and the lesson: ?level= wins, then the lesson, then everything', () => {
  assert.deepEqual(fromAddress('?level=2&lock=1'), { set: 2, locked: true });
  assert.deepEqual(fromAddress('?lesson=code/site-builder/same-page-two-ways'), { set: null, locked: false });
  assert.equal(homeSet(fromAddress('?level=3'), 1), 3);
  assert.equal(homeSet(fromAddress(''), 1), 1);
  assert.equal(homeSet(fromAddress(''), undefined), 4);
  assert.equal(homeSet(fromAddress('?level=9'), 2), 2);
});

test('anything that isn’t a set shows everything, never nothing', () => {
  for (const bad of [null, undefined, '', 0, 5, 9, '2.5', '1e0', true, 'Basics', 'constructor']) {
    assert.equal(readSet(bad), null, String(bad));
    assert.equal(offers(bad, 'html'), true, String(bad));
    assert.equal(shows(bad, 'boxes'), true, String(bad));
  }
  assert.equal(readSet(' 2 '), 2);
});

test('readSteps reads level from a lesson’s tool block, and rejects an unknown one', () => {
  const md = (tool) => `---\ntitle: Test\n---\n\n## Build\n\n\`\`\`step\ntool: ${tool}\n\`\`\`\n\nDo it.\n`;
  assert.equal(readSteps(md('site-builder'), yaml).level, null);
  assert.equal(readSteps(md('{ name: site-builder, level: 1 }'), yaml).level, 1);
  assert.equal(readSteps(md('{ name: site-builder, level: 3 }'), yaml).level, 3);
  assert.throws(() => readSteps(md('{ name: site-builder, level: 9 }'), yaml), /level “9”/);
  assert.throws(() => readSteps(md('{ name: site-builder, level: Basics }'), yaml), /level “Basics”/);
});
