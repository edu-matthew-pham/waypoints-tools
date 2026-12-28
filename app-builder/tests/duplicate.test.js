// Duplicate copies what's inside a Container or Tabs too, and event text says which copy a thing is in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEVICES, childrenOf, duplicateInstance } from '../src/core/project.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';

const read = (text) => { const r = readEventText(`# App A\n- size: phone\n# Screen Home\n${text}\n`); assert.deepEqual([r.errors, r.notes], [[], []]); return r.project; };
const CARD = '- Card: container; x: 10; y: 10; width: 150; height: 150\n  - behaviour Flips\n- Row: container; width: 90; height: 60; in: Card\n- Word: text "a"; width: 50; height: 20; in: Row\n  - copy "b"; width: 50; height: 20; in: Row\n- Back: text "back"; width: 50; height: 20; in: Card; side: back\n- Other: text "x"; x: 10; y: 400';
const words = (screen, parent) => childrenOf(screen, parent).map(({ inst }) => inst.text);

test('Duplicate: everything inside comes too, box within box, and the first is left alone', () => {
  const p = read(CARD), s = p.screens[0], [card, row, word, back, other] = s.objects, first = card.instances[0];
  const copy = duplicateInstance(card, first, DEVICES.phone, s);
  assert.deepEqual([card, row, word, back, other].map((o) => o.instances.length), [2, 2, 4, 2, 1]);
  assert.deepEqual([row.instances[1].parent, back.instances[1].parent, back.instances[1].side], [copy.id, copy.id, 'back']);
  assert.deepEqual([words(s, row.instances[0].id), words(s, row.instances[1].id)], [['a', 'b'], ['a', 'b']]);
  word.instances[2].text = 'c'; assert.deepEqual(words(s, row.instances[0].id), ['a', 'b']);
  const ids = s.objects.flatMap((o) => o.instances.map((i) => i.id)); assert.equal(new Set(ids).size, ids.length);
});

test('event text: in: Card (copy 2), there and back', () => {
  const p = read(CARD), s = p.screens[0];
  duplicateInstance(s.objects[0], s.objects[0].instances[0], DEVICES.phone, s);
  const text = eventText(p);
  assert.match(text, /- copy "back"; width: 50; height: 20; in: Card \(copy 2\); side: back/);
  assert.match(text, /- Row: container; width: 90; height: 60; in: Card\n/);
  const again = readEventText(text); assert.deepEqual(again.errors, []); assert.equal(eventText(again.project), text);
  assert.match(readEventText(text.replace('Card (copy 2)', 'Card (copy 5)')).errors[0].message, /^Card has 2 copies, so there's no copy 5\./);
});
