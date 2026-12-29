import test from 'node:test';
import assert from 'node:assert/strict';
import { readChecks, writeChecks } from '../src/core/step-condition.js';

test('a condition reads as picks, and writes back the same', () => {
  const one = (src, left, how, right = '') => { const got = readChecks(src); assert.deepEqual(got?.checks, [{ left, how, right }], src); assert.equal(writeChecks(got), src); };
  one('returnedOn == ""', 'returnedOn', 'empty');
  one('returnedOn != ""', 'returnedOn', 'notEmpty');
  one('days < 0', 'days', '<', '0');
  one('row.days >= limit + 1', 'row.days', '≥', 'limit + 1');
  one('status == "late"', 'status', '=', '"late"');
  one('paid == true', 'paid', 'yes');
  one('contains(who, "a, b")', 'who', 'contains', '"a, b"');
  one('days > if(a == 1, 2, 3)', 'days', '>', 'if(a == 1, 2, 3)');
  one('words == "this and that"', 'words', '=', '"this and that"');
  const two = readChecks('days > 0 and returnedOn == ""');
  assert.deepEqual([two.join, two.checks.length, writeChecks(two)], ['and', 2, 'days > 0 and returnedOn == ""']);
  assert.equal(writeChecks(readChecks('a > 1 or b < 2 or c == ""')), 'a > 1 or b < 2 or c == ""');
});
test('what the lists can\'t say is left as it was written', () => {
  for (const src of ['', 'paid', 'a > 1 and b < 2 or c == 3', '(a > 1 or b < 2) and c == 3', 'days + 1 > 2', 'count(jobs) == 0', '1 < days', 'a > ', 'not paid', 'contains(lower(who), "a")', 'a < b < c']) assert.equal(readChecks(src), null, src);
});
