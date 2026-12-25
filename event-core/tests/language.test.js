// The shared words and the slot check, on their own
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DICTIONARY, NOUNS, VERBS, say, wordsFor } from '../dictionary.js';
import { checkSlots } from '../slots.js';
import { compile } from '../event-text.js';

test('every entry’s words use only its slots, and compile', () => {
  for (const [id, e] of Object.entries(DICTIONARY)) for (const line of [e.text, e.label, ...(e.was || [])]) {
    for (const [, slot] of line.matchAll(/\{(\w+)\}/g)) assert.ok(slot in e.slots, `${id}: ${slot}`);
    assert.ok(compile(line).length);
  }
  assert.equal(new Set(VERBS).size, VERBS.length);
  assert.equal(new Set(NOUNS).size, NOUNS.length);
});

test('a tool’s own names for the slots', () => {
  assert.equal(wordsFor('send', { param: 'message' }).text, 'Send to {target}: param {message} = {value}');
  assert.equal(say('sends', { target: 'Piano', param: 'chord' }), 'Piano sends param chord');
});

test('the check names what’s missing, wrong or extra', () => {
  const send = { action: 'send', target: 'piano', param: 'showChord', value: 'G' };
  assert.deepEqual(checkSlots(send), []);
  assert.deepEqual(checkSlots({ ...send, value: { formula: 'score + 1' } }), []);
  assert.deepEqual(checkSlots({ action: 'send', target: 'piano' }), ['send needs param.', 'send needs value.']);
  assert.deepEqual(checkSlots({ ...send, param: { formula: 'x' } }), ['send: param has to be a name.']);
  assert.deepEqual(checkSlots({ ...send, value: [1] }), ['send: value has to be text, a number, true or false, or a formula.']);
  assert.deepEqual(checkSlots({ ...send, colour: 'red' }), ['send doesn\'t take colour.']);
  assert.match(checkSlots({ action: 'transmit' })[0], /no action called "transmit"/);
  assert.match(checkSlots({ action: 'clicked', target: 'x' })[0], /no action/);
  assert.match(checkSlots({ action: 'constructor' })[0], /no action/);
  assert.deepEqual(checkSlots({ event: 'clicked', target: { class: 'letter' } }), []);
});

test('the JSON in LANGUAGE.md passes the check', () => {
  const rows = [...readFileSync(new URL('../LANGUAGE.md', import.meta.url), 'utf8').matchAll(/^\| `[^`]+` \| `(\{.*\})` \|$/gm)];
  assert.ok(rows.length >= 9);
  for (const [, json] of rows) assert.deepEqual(checkSlots(JSON.parse(json)), [], json);
});
