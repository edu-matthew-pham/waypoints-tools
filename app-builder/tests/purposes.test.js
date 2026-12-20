// The purpose chips in the Add menus (issue log 19) come from the guide's sections: src/core/block-purposes.js is
// generated from guide-src/guide.yml by tools/build.mjs, so the guide and the editor can't disagree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { purposesModule } from '../guide-src/purposes.mjs';
import { PURPOSES, BLOCK_PURPOSE } from '../src/core/block-purposes.js';
import { SECTION_ICONS } from '../src/core/section-icons.js';
import { CONDITIONS, ACTIONS } from '../src/core/catalog.js';
import { resolve, canUse } from '../src/edu/features.js';
import { PURPOSE_CHIPS_FROM } from '../src/ui/sheet-dialogs.js';

const guide = load(readFileSync(new URL('../guide-src/guide.yml', import.meta.url), 'utf8'));

test('block-purposes.js matches guide.yml (run npm run build after changing the guide)', () => {
  assert.equal(readFileSync(new URL('../src/core/block-purposes.js', import.meta.url), 'utf8'), purposesModule(guide));
});

test('every block has a purpose, and every purpose a short name and an icon', () => {
  for (const type of [...Object.keys(CONDITIONS), ...Object.keys(ACTIONS)]) assert.ok(BLOCK_PURPOSE[type], type);
  for (const p of PURPOSES) { assert.ok(p.short && p.short.length <= 18, p.id); assert.ok(SECTION_ICONS[p.id], p.id); }
});

test('no chips at Level 1; a handful from Level 2', () => {
  const chips = (level, kind) => {
    const rf = resolve({ level });
    const usable = Object.keys(kind === 'cond' ? CONDITIONS : ACTIONS).filter((t) => canUse(rf, kind, t));
    const n = new Set(usable.map((t) => BLOCK_PURPOSE[t])).size;
    return usable.length >= PURPOSE_CHIPS_FROM.blocks && n >= PURPOSE_CHIPS_FROM.purposes ? n : 0;
  };
  assert.equal(chips(1, 'cond'), 0);
  assert.equal(chips(1, 'act'), 0);
  for (const level of [2, 3, 4]) for (const kind of ['cond', 'act']) assert.ok(chips(level, kind) >= 3 && chips(level, kind) <= 7, `${level} ${kind}`);
});
