// Behaviour's words against the standard both builders follow (event-core/LANGUAGE.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE_CATALOG, newPageEvent, readPageEvents } from '../src/core/behaviour.js';
import { actionFromSlots, actionSlots, triggerSlots } from '../src/core/behaviour-slots.js';
import { validateSheet } from '../../event-core/events.js';
import { DICTIONARY, wordsFor } from '../../event-core/dictionary.js';
import { checkSlots } from '../../event-core/slots.js';
import { shapeOf } from '../../event-core/tests/shapes.js';

const { conditions, actions } = SITE_CATALOG;
const part = (value) => ({ kind: 'part', value }), cls = (value) => ({ kind: 'class', value });
const ACTIONS = [
  { type: 'disclosure', target: 'k1', startOpen: true },
  { type: 'changeClass', operation: 'add', stateClass: 'big wide', target: cls('tip') },
  { type: 'changeClass', operation: 'remove', stateClass: 'big', target: part('k1') },
  { type: 'changeClass', operation: 'toggle', stateClass: 'big', target: cls('tip') },
  { type: 'changeClass', operation: 'clear', target: cls('tip') },
  { type: 'changeClass', operation: 'match', stateClass: 'chosen', choices: [['C', cls('c-use')], ['F', part('k2')]] },
  { type: 'classStyle', target: cls('chosen'), property: 'background', value: 'gold' },
  { type: 'classStyle', target: cls('chosen'), property: 'background' },
  { type: 'classStyle', target: cls('chosen'), property: 'background', choices: [['C', 'gold'], ['F', 'red']] },
  { type: 'send', target: 'app1', message: 'showChord', value: 'G' },
  { type: 'send', target: 'app1', message: 'level', value: 5 },
  { type: 'send', target: 'app1', message: 'showChord' },
];

test('Behaviour’s words are the dictionary’s, and every line is one of the standard’s shapes', () => {
  assert.equal(conditions.pressed.text, DICTIONARY.clicked.text);
  assert.equal(conditions.appSends.label, wordsFor('sends', { param: 'message' }).label);
  assert.equal(actions.send.text, wordsFor('send', { param: 'message' }).text);
  for (const e of Object.values(conditions)) assert.ok(shapeOf('cond', e), e.text);
  const p = (name, type = 'object') => ({ name, type });
  const params = [p('target'), p('classes'), p('message', 'message'), p('value', 'value'), p('choices', 'choices')];
  for (const e of [...Object.values(actions).filter((a) => a.text), ...Object.values(actions.changeClass.words), ...Object.values(actions.siteValue.words)]) assert.ok(shapeOf('act', { text: e.text, params }), e.text);
});

test('the same Send from either tool has the same slots', () => {
  assert.deepEqual(actionSlots(ACTIONS[9], { type: 'pressed' }), { action: 'send', target: 'app1', param: 'showChord', value: 'G' });
  assert.deepEqual(actionSlots(ACTIONS[11], { type: 'appSends', message: 'picked' }).value, { formula: 'app.picked' });
});

test('every action goes to slots and back unchanged, and passes the check', () => {
  for (const a of ACTIONS) for (const c of [{ type: 'pressed', target: 'b' }, { type: 'appSends', target: 'app1', message: 'picked' }]) {
    const line = JSON.parse(JSON.stringify(actionSlots(a, c)));
    assert.deepEqual(checkSlots(line), [], JSON.stringify(line));
    assert.deepEqual(actionFromSlots(line), a);
  }
  for (const c of [{ type: 'pressed', target: 'b' }, { type: 'pressedAny', target: 'letter' }, { type: 'appSends', target: 'app1', message: 'picked' }]) assert.deepEqual(checkSlots(triggerSlots(c)), []);
});

test('the shared check refuses an action with something missing', () => {
  const row = (a) => [newPageEvent('b', [a])];
  assert.deepEqual(validateSheet(SITE_CATALOG, row({ type: 'send' })).map((p) => p.message), ['"send" needs target.', '"send" needs message.']);
  for (const a of ACTIONS) { assert.deepEqual(validateSheet(SITE_CATALOG, row(a)), []); readPageEvents(row(a)); }
});

test('a site saved by 0.51.0, and Learn Twinkle, read the same', () => {
  for (const f of ['fixtures/messages-v15/site.json', '../plans/app-size-stage-5/learn-twinkle.site.json']) {
    const site = JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), rows = (site.pages || site.project.pages).flatMap((p) => p.events || []);
    assert.ok(rows.length);
    assert.deepEqual(readPageEvents(rows), rows);
    for (const r of rows) for (const a of r.actions) { const { name, ...saved } = a; assert.deepEqual(actionFromSlots(actionSlots(a, r.conds[0])), saved); }
  }
});
