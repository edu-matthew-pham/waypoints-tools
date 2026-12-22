import test from 'node:test';
import assert from 'node:assert/strict';
import { spotWords, spotsFor } from '../src/core/closing-spots.js';

const n = (tag, line, children = [], more = {}) => ({ tag, line, children, attrs: {}, words: '', ...more });
const page = { tag: 'body', children: [] };

test('mistyped ends and tags inside a sentence get no spot, only advice', () => {
  const typo = n('article', 1, [], { unclosed: { at: 0, line: 1, holds: [], mistyped: true } });
  assert.deepEqual(spotsFor(typo, page, '<article>\n<p>x</p>\n</aritcle>'), []);
  const b = n('b', 1, [], { unclosed: { at: 3, line: 1, holds: [], copies: 1 } });
  assert.deepEqual(spotsFor(b, page, '<p><b>x</p>'), []);
  assert.equal(spotWords(b, [], 9)[0].text, 'There’s no clear clue here. Find the last thing that belongs inside this <b>: </b> goes straight after it.');
});

test('the words name the student’s own lines, and never say it’s certain', () => {
  const s = n('section', 1), two = spotWords(s, [{ at: 'above', line: 5, why: 'twin' }, { at: 'last', line: 12, why: 'all' }], 9);
  assert.deepEqual(two.map((t) => t.ask), ['Meant to be side by side?', 'Meant to be one inside the other?']); assert.match(two[0].text, /above line 14/); assert.match(two[1].text, /after line 21/);
  for (const why of ['words', 'indent', 'next', 'all', 'twin']) assert.match(spotWords(s, [{ at: 'above', line: 5, why }], 9)[0].text, /could/, why);
});
