// The event sheet's two cells for each block (core/block-cells.js): nothing the label has can be missing from the sheet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONDITIONS, ACTIONS } from '../src/core/catalog.js';
import { blockCells } from '../src/core/block-cells.js';

const blocks = [...Object.entries(CONDITIONS), ...Object.entries(ACTIONS)];
const params = (words) => [...words.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const NAMES = ['object', 'variable', 'list', 'table', 'function', 'code', 'newName'];

test('every blank in a block shows once in its cells', () => {
  for (const [type, entry] of blocks) assert.deepEqual(params(blockCells(type, entry).join(' ')), params(entry.label), type);
});

test('a block about one thing has only its name in the first cell, and words in the second', () => {
  for (const [type, entry] of blocks) {
    const [name, words] = blockCells(type, entry);
    const about = entry.params.filter((p) => NAMES.includes(p.type));
    if (!about.length) assert.equal(name, entry.category, type);
    else assert.ok(about.some((p) => name === `{${p.name}}`), type);
    assert.ok(words.trim() && words === words.trim() && !words.includes('  '), type);
  }
});

test('actions start with a capital', () => {
  for (const [type, entry] of Object.entries(ACTIONS)) assert.match(blockCells(type, entry)[1], /^[A-Z{]/, type);
});
