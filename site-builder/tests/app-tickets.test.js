// Which app in which site a ticket stands for (core/app-tickets.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readTickets, sameSite, ticketFor, ticketsOf } from '../src/core/app-tickets.js';

test('an app keeps its ticket in the same site, and gets another in another site', () => {
  const a = ticketFor({}, { slug: 'quiz', key: 'k1', id: 't1' });
  assert.equal(a.ticket, 't1');
  assert.equal(ticketFor(a.all, { slug: 'quiz', key: 'k1', id: 't2' }).ticket, 't1');
  assert.equal(ticketFor(a.all, { slug: 'map', key: 'k1', id: 't2' }).ticket, 't2');
  const b = ticketFor(a.all, { slug: 'quiz', key: 'other', id: 't3' });
  assert.equal(b.ticket, 't3');
  assert.deepEqual(ticketsOf(b.all, 'other'), [{ ticket: 't3', slug: 'quiz', here: true }]);
});

test('a ticket still finds its site after Site Builder is opened again, more than once', () => {
  // visit 1 is k1; visit 2 opens it as k2 and changes nothing, so the browser still calls it k1; visit 3 is k3
  let { all } = ticketFor({}, { slug: 'quiz', key: 'k2', before: 'k1', id: 't1' });
  all = sameSite(all, 'k1', 'k3');
  assert.deepEqual(ticketsOf(all, 'k3'), [{ ticket: 't1', slug: 'quiz', here: false }]);
  assert.deepEqual(ticketsOf(all, 'someone-else'), []);
});

test('only the newest are kept, and broken storage is no tickets', () => {
  let all = {};
  for (let i = 0; i < 60; i++) ({ all } = ticketFor(all, { slug: 's' + i, key: 'k', id: 't' + i, now: i }));
  assert.equal(Object.keys(all).length, 40);
  assert.ok(all.t59 && !all.t0);
  assert.deepEqual(readTickets('{nope'), {});
  assert.deepEqual(readTickets('{"a":null,"b":{"slug":"x"}}'), {});
});
