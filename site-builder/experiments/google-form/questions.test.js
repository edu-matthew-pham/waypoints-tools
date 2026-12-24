// node --test site-builder/experiments/google-form/questions.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readQuestions, sendAddress } from './questions.js';
import { makeSite } from './site.js';

const data = [null, ['', [[1, 'Your name', null, 0, [[11, null, 1]]], [2, 'Email', null, 0, [[12, null, 0, null, [[1, 102]]]]], [3, 'Which "day"', null, 3, [[13, [['Thursday'], ['Friday']], 0]]],
  [4, 'Bringing', null, 4, [[14, [['Seeds'], ['Gloves']], 0]]], [5, 'A heading', null, 6]]]];
const html = `<script>var FB_PUBLIC_LOAD_DATA_ = ${JSON.stringify(data)};</script>`;

test('reads the questions, and leaves out headings', () => {
  const q = readQuestions(html);
  assert.deepEqual(q.map((x) => [x.kind, x.entry, x.required]), [['short', 'entry.11', true], ['short', 'entry.12', false], ['dropdown', 'entry.13', false], ['ticks', 'entry.14', false]]);
  assert.ok(q[1].rule); assert.deepEqual(q[3].options, ['Seeds', 'Gloves']);
  assert.throws(() => readQuestions('<p>Sign in</p>'), /sign-in/);
});
test('the page has a plain form with Google’s names, and no script', () => {
  const action = sendAddress('https://docs.google.com/forms/d/e/ABC-1/viewform?usp=header'), page = makeSite(action, readQuestions(html))['join-us.html'];
  assert.match(page, /<form method="post" action="https:\/\/docs\.google\.com\/forms\/d\/e\/ABC-1\/formResponse">/);
  for (const e of ['11', '12', '13', '14']) assert.match(page, new RegExp(`name="entry\\.${e}"`));
  assert.match(page, /Which &quot;day&quot;/); assert.doesNotMatch(page, /<script/);
  assert.throws(() => sendAddress('https://docs.google.com/forms/d/ABC/edit'), /public link/);
});
