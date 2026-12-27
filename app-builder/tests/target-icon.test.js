// Every block's first cell on the event sheet has an icon, and no two kinds of object share one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONDITIONS, ACTIONS } from '../src/core/catalog.js';
import { blockCells } from '../src/core/block-cells.js';
import { COMPONENTS } from '../src/core/components.js';
import { ICONS } from '../src/ui/component-ui.js';
import { targetKind } from '../src/ui/target-icon.js';

test('every condition and action has an icon for what it is about', () => {
  for (const [type, entry] of [...Object.entries(CONDITIONS), ...Object.entries(ACTIONS)]) {
    const [name] = blockCells(type, entry), prm = entry.params.find((p) => name === `{${p.name}}`);
    const kind = targetKind(name, entry, prm ? { [prm.name]: 'It' } : {}, { objects: [{ name: 'It', kind: 'button' }] });
    assert.ok(kind?.[0]?.startsWith('<svg'), `${type}: ${name}`);
    assert.equal(!!kind[1], !!prm, type);
  }
  assert.equal(targetKind('{target}', CONDITIONS.onClicked, { target: 'Gone' }, { objects: [] }), null);
});
test('each kind of object has its own icon', () => {
  const all = Object.keys(COMPONENTS).map((id) => ICONS[id]);
  assert.ok(all.every(Boolean)); assert.equal(new Set(all).size, all.length);
});
