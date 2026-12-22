// The checks a lesson's steps are ticked by. Needs a browser's reader for the structure, so the walk-through is in
// tests/browser/lesson-ticks.test.mjs; here is what a lesson's settings may say, and what a saved file keeps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import yaml from 'js-yaml';
import { readCheck } from '../src/core/lesson-checks.js';
import { readLessonPart, readSaved, saveText } from '../src/core/file.js';
import { newProject } from '../src/core/tree.js';
import { readSteps } from '../src/lesson-steps.js';

const has = { has: 'ul', say: 'Look again.' };
test('a check says its page and one list of parts, and a slip in it is named', () => {
  assert.equal(readCheck(undefined), null); assert.deepEqual(readCheck({ page: 'typed', needs: [has] }), { page: 'typed', needs: [has] }); assert.deepEqual(readCheck({ page: 'built', 'in-order': [has, has] }), { page: 'built', order: [has, has] });
  for (const [bad, why] of [[{ needs: [has] }, /typed or built/], [{ page: 'typed' }, /one list/], [{ page: 'typed', needs: [] }, /one list/], [{ page: 'typed', needs: [has], 'in-order': [has] }, /one list/], [{ page: 'typed', needs: [{ ...has, cuont: 4 }] }, /“cuont”/], [{ page: 'typed', needs: [{ say: 'x' }] }, /has or changed/], [{ page: 'typed', needs: [{ has: 'ul' }] }, /has a say/]]) assert.throws(() => readCheck(bad), why);
});
test('in Lesson 1, the steps with something to check tick themselves and the rest are the student’s', () => {
  const { steps } = readSteps(readFileSync(new URL('./lessons/same-page-two-ways.json', import.meta.url), 'utf8'), yaml);
  assert.deepEqual(steps.map((s) => [s.key, s.ticks?.page ?? null, s.ticks?.needs?.length ?? s.ticks?.order.length ?? 0]), [['2', 'typed', 2], ['4.1', 'built', 6], ['4.2', null, 0], ['5', null, 0], ['6', 'typed', 2], ['7', 'built', 3]]);
});
test('a saved file keeps the lesson beside the site, never in it', () => {
  const p = newProject(), part = { id: 'code/a/b', step: '6', done: ['2'], seen: { 6: 1 } }, text = saveText(p, part);
  assert.deepEqual(readLessonPart(JSON.parse(text)), part); assert.equal('lesson' in readSaved(new TextEncoder().encode(text)), false); assert.equal('lesson' in JSON.parse(saveText(p)), false);
  assert.equal(readLessonPart({}), null); assert.equal(readLessonPart({ lesson: { id: 5 } }), null); assert.deepEqual(readLessonPart({ lesson: { id: 'x', step: 3, done: [1, 'a', {}], seen: { a: 'no', b: 2 } } }), { id: 'x', step: '', done: ['a'], seen: { b: 2 } });
});
