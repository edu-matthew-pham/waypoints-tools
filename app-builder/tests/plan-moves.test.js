// Guide me through this step (issue log 18): the clicks for the next event the student's app hasn't got, worked out
// by comparing it with the step's solution app (not the step's text check).
import test from 'node:test';
import assert from 'node:assert/strict';
import { planNext, leftToAdd } from '../src/edu/plan-moves.js';

const ev = (id, conds, actions, children = [], extra = {}) => ({ id, else: false, conds, actions, children, ...extra });
const click = { type: 'onClicked', target: 'SaveButton' };
const add = { type: 'addTo', var: 'Minutes', value: '15' };
const show = { type: 'setText', target: 'TotalText', value: '"Total: {Minutes}"' };
const dark = { type: 'compareVar', var: 'Dark', op: '=', value: 'false' };
const app = (events) => ({ version: 1, variables: [{ name: 'Minutes', value: 0 }], screens: [{ id: 's1', name: 'Home', objects: [], events }] });
const sels = (moves) => moves.map((m) => m.selector.replace(/^\.view-events /, ''));

test('a missing event: add it, then each condition and action with its blanks', () => {
  const moves = planNext(app([ev('a', [click], [add, show])]), app([]), { tab: 'events' });
  assert.deepEqual(sels(moves), [
    "[data-ab='add-event']",
    ".ev.sel > .ev-main > .ev-conds > [data-ab='add-condition']", "[data-ab='group:object:SaveButton']", "[data-ab='entry:onClicked']", "dialog[open] [data-ab='done']",
    ".ev.sel > .ev-main > .ev-acts > [data-ab='add-action']", "[data-ab='group:Variables']", "[data-ab='entry:addTo']",
    "dialog[open] [data-ab='param:value']", "dialog[open] [data-ab='param:var']", "dialog[open] [data-ab='done']",
    ".ev.sel > .ev-main > .ev-acts > [data-ab='add-action']", "[data-ab='group:object:TotalText']", "[data-ab='entry:setText']", "dialog[open] [data-ab='param:value']", "dialog[open] [data-ab='done']",
  ]);
  assert.equal(moves[8].text, '15');
  assert.equal(moves[9].choose, 'Minutes');
  assert.deepEqual(moves[9].needs, { kind: 'variable', name: 'Minutes', value: '0' });
  assert.equal(moves[0].caption, 'A new event: SaveButton is clicked.');
});

test('the Events tab first when it is not open; no Done for a block with no blanks', () => {
  const moves = planNext(app([ev('a', [{ type: 'everyTick' }], [show])]), app([]), { tab: 'design' });
  assert.equal(moves[0].selector, "[data-ab='tab:events']");
  assert.deepEqual(sels(moves).slice(2, 5), [".ev.sel > .ev-main > .ev-conds > [data-ab='add-condition']", "[data-ab='group:System']", "[data-ab='entry:everyTick']"]);
  assert.equal(sels(moves)[5], ".ev.sel > .ev-main > .ev-acts > [data-ab='add-action']");
});

test('the event is there: only its missing actions, on that event; nothing when the app has it all', () => {
  const sol = app([ev('a', [click], [add, show])]);
  const moves = planNext(sol, app([ev('mine1', [click], [add])]), { tab: 'events' });
  assert.equal(moves[0].selector, ".view-events .ev[data-id='mine1'] > .ev-main > .ev-acts > [data-ab='add-action']");
  assert.equal(moves.length, 5);
  assert.deepEqual(planNext(sol, app([ev('m', [click], [add, show])]), { tab: 'events' }), []);
  assert.deepEqual(planNext(null, app([]), {}), []);
});

test('a sub-event goes on the student’s own parent; an Else below the student’s own event', () => {
  const sol = app([ev('a', [click], [], [ev('b', [dark], [add]), ev('c', [], [show], [], { else: true })])]);
  let moves = planNext(sol, app([ev('p', [click], [])]), { tab: 'events' });
  assert.deepEqual(sels(moves).slice(0, 2), [".ev[data-id='p'] > .ev-main [data-ab='event-menu']", "[data-ab='menu:add-a-sub-event']"]);
  moves = planNext(sol, app([]), { tab: 'events' }); // the parent first, its own level only
  assert.equal(moves[0].selector, ".view-events [data-ab='add-event']");
  assert.ok(!moves.some((m) => /sub-event/.test(m.selector)));
  moves = planNext(sol, app([ev('p', [click], [], [ev('q', [dark], [add])])]), { tab: 'events' });
  assert.deepEqual(sels(moves).slice(0, 2), [".ev[data-id='q'] > .ev-main [data-ab='event-menu']", "[data-ab='menu:add-an-else-below']"]);
});

test('an action or event the student has with other values is theirs to change, never added a second time', () => {
  const more = { ...show, value: '"Total: {Minutes} of 60"' };
  // the text to change is left to them; the other missing action is still led
  const moves = planNext(app([ev('a', [click], [add, more])]), app([ev('x', [click], [show])]), { tab: 'events' });
  assert.ok(moves.some((m) => /entry:addTo/.test(m.selector)));
  assert.ok(!moves.some((m) => /entry:setText/.test(m.selector)));
  assert.deepEqual(planNext(app([ev('a', [click], [more])]), app([ev('x', [click], [show])]), { tab: 'events' }), []);
  // an event whose condition changes
  assert.deepEqual(planNext(app([ev('a', [{ ...dark, value: 'true' }], [add])]), app([ev('x', [dark], [add])]), { tab: 'events' }), []);
  // but two of a kind that the solution does have are both led
  const two = planNext(app([ev('a', [dark], [add]), ev('b', [{ ...dark, value: 'true' }], [add])]), app([ev('x', [dark], [add])]), { tab: 'events' });
  assert.ok(two.length > 0);
});

test('leftToAdd goes down as the solution is built, and is 0 when it is all there', () => {
  const sol = app([ev('a', [click], [add, show])]);
  assert.equal(leftToAdd(sol, app([])), 4);
  assert.equal(leftToAdd(sol, app([ev('x', [click], [add])])), 1);
  assert.equal(leftToAdd(sol, sol), 0);
  assert.equal(leftToAdd(null, app([])), 0);
});
