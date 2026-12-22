import test from 'node:test';
import assert from 'node:assert/strict';
import { nameOf, noteOf, tagOf, wordsOf } from '../src/core/structure-words.js';

const n = (tag, line, children = [], more = {}) => ({ tag, line, children, attrs: {}, words: '', ...more });
const said = (note) => note.what + note.so;

test('names, tags with their classes, and words', () => {
  assert.equal(nameOf(n('h2')), 'Heading'); assert.equal(nameOf(n('div')), '<div>'); assert.equal(nameOf(n('my-thing')), '<my-thing>');
  assert.equal(tagOf(n('div', 1, [], { attrs: { class: ' card  big wide' } })), 'div.card.big');
  assert.equal(wordsOf(n('ul', 1, [n('li')])), '1 item'); assert.equal(wordsOf(n('img', 1, [], { attrs: { alt: 'A river' } })), 'A river'); assert.equal(wordsOf(n('img')), '');
});

test('a note only where something ended up in the wrong place', () => {
  const list = n('ul', 13), open = n('h2', 12, [n('em', 12), list], { unclosed: { line: 12, holds: [list], copies: 0 } }), note = noteOf(open);
  assert.equal(said(note), 'This heading isn’t closed, so everything in this box is inside it.');
  assert.deepEqual(note.lines, [{ line: 12, label: 'no </h2>' }]); assert.equal(note.from, 1); // not the <em> on its own line
  assert.equal(noteOf(n('h1', 1)), null); assert.equal(noteOf(n('h1', 1, [], { unclosed: { line: 1, holds: [], copies: 0 } })), null);
  assert.equal(said(noteOf(n('b', 1, [], { unclosed: { line: 1, holds: [], copies: 2 } }))), 'This <b> isn’t closed, so the browser repeats it on what comes after.');
});

test('when it could be one of several', () => {
  const inner = n('section', 14), out = n('section', 10, [n('h1', 11), inner, n('footer', 19)], { unclosed: { line: 10, holds: [inner], copies: 0, among: { opened: [10, 14], closed: [17] } } });
  assert.equal(said(noteOf(out)), 'One of these two sections isn’t closed, so the second one is inside the first.'); assert.equal(noteOf(out).from, 1);
  assert.deepEqual(noteOf(out).lines.map((l) => l.line + ' ' + l.label), ['10 opened', '14 opened', '17 only one is closed']);
  const row = n('div', 1, [n('div', 2)], { unclosed: { line: 1, holds: [1], copies: 0, among: { opened: [1, 2, 6, 10, 14, 18], closed: [9, 13, 17, 21, 22] } } }), note = noteOf(row);
  assert.equal(said(note), 'One of these six <div>s isn’t closed, so some things are inside the wrong one.');
  assert.equal(note.lines.length, 8); assert.equal(note.more, 3); assert.equal(note.lines.at(-1).label, 'only five are closed');
  row.unclosed.among = { opened: [1, 2, 3], closed: [5] }; assert.match(said(noteOf(row)), /^Two of these three <div>s aren’t closed,/);
});
