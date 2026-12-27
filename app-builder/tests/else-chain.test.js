// Which events an Else belongs with, for the line down the side of the sheet (core/else-chain.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { elseChain, noElse } from '../src/core/else-chain.js';

const check = { conds: [{ type: 'compareVar' }] }, click = { conds: [{ type: 'onClicked' }] }, other = { else: true, conds: [] }, note = { comment: 'hi' };

test('an event and every Else after it, through comments', () => {
  const list = [check, check, note, other, other, check];
  for (const i of [1, 2, 3, 4]) assert.deepEqual(elseChain(list, i), [1, 3, 4], String(i));
  for (const i of [0, 5]) assert.deepEqual(elseChain(list, i), [], String(i));
});

test('nothing to join: no event above, a trigger above, or a comment after the last one', () => {
  assert.deepEqual(elseChain([other], 0), []);
  assert.deepEqual(elseChain([click, other], 1), []);
  assert.deepEqual(elseChain([click, other], 0), []);
  assert.deepEqual(elseChain([check, other, note], 2), []);
});

test('Comments only: a comment starts a new section, so the line stops there', () => {
  assert.deepEqual(elseChain([check, other, note, other], 0, true), [0, 1]);
  assert.deepEqual(elseChain([check, other, note, other], 3, true), []);
});

test('an Else is offered only where it could run', () => {
  assert.equal(noElse([check], 0), '');
  assert.equal(noElse([check, { else: true, conds: check.conds }], 1), '');
  assert.match(noElse([click], 0), /⚡/);
  assert.match(noElse([{ conds: [] }], 0), /always runs/);
  assert.match(noElse([check, other], 1), /already runs/);
});
