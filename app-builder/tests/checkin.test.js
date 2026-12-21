// Check in (2.7.10): the context a guided tutorial hands to My progress (progress/link.js reads it).
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkInContext } from '../src/edu/checkin.js';
import { cleanContext, checkInLink, decode } from '../../progress/link.js';

const list = { v: 1, courses: [{ path: 'code/apps', title: 'App Builder apps', units: [{ id: 'first', title: 'Your first app' }],
  lessons: [{ slug: 'code/apps/practice-tracker', title: 'Practice tracker', unit: 'first' }] }] };

test('a tutorial from the list lands in its unit, with goals and finished steps', async () => {
  const ctx = checkInContext({ id: 'code/apps/practice-tracker', title: 'Practice tracker', goals: ['I can a', 'I can b'], finished: ['Build 1'], list });
  assert.equal(ctx.unit.key, 'unit:tutorials/code/apps/first');
  assert.equal(ctx.unit.title, 'Your first app');
  assert.equal(ctx.lesson.url, 'https://tutorials.learningwaypoints.com/code/apps/practice-tracker/');
  const c = cleanContext(ctx);
  assert.deepEqual(c.aims[0].ican, ['I can a', 'I can b']);
  assert.deepEqual(c.finished, ['Build 1']);
  const { href } = await checkInLink(ctx);
  assert.equal((await decode(href.split('#c=')[1])).unit.key, 'unit:tutorials/code/apps/first');
});

test('without the list (offline), or from another address, the lesson is its own stop', () => {
  const c = cleanContext(checkInContext({ id: 'code/apps/practice-tracker', title: 'Practice tracker' }));
  assert.equal(c.unit.key, 'lesson:tutorials/code/apps/practice-tracker');
  assert.equal(c.unit.title, 'Practice tracker');
  const o = cleanContext(checkInContext({ id: 'raw.githubusercontent.com/me/repo/main/lesson', title: 'Mine', list }));
  assert.equal(o.lesson.url, '');
  assert.equal(o.unit.key, 'lesson:raw.githubusercontent.com/me/repo/main/lesson');
});
