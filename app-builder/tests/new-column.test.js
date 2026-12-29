// A column added to a table after people have used the app: the rows they'd already added have it too, blank, as a new row would
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { extractEmbedBlocks } from '../src/core/ai-prompt.js';

const read = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };
const APP = `# App Shop

- event text: 3
- table goods: name, stock (number), note (remembered)

  | name | stock | note |
  |---|---|---|
  | Milk | 20 | |

# Screen Home

- NameText: text ""

## Screen starts
### For each row in goods where row.stock == ""
- goods[index].stock = 20
### For each row in goods
- goods[index].note = if(row.stock < 10, "Order more", "Plenty")
`;
const play = (project, kept) => { const saved = structuredClone(kept), rt = new Runtime(project, { store: { load: (n) => saved[n], save: (n, v) => { saved[n] = structuredClone(v); } } }); rt.start(); return rt; };

test('rows kept from before a column was added have it, blank, so events can fill it in', () => {
  const rt = play(read(APP), { goods: [{ name: 'Butter' }, { name: 'Eggs', stock: 4, note: 'x' }] });
  assert.deepEqual(rt.errors, []);
  assert.deepEqual(rt.globals.get('goods'), [{ name: 'Butter', stock: 20, note: 'Plenty' }, { name: 'Eggs', stock: 4, note: 'Order more' }]);
});

test('what was kept is not lost: a column taken out of the app stays in its rows, and lists and odd values are left alone', () => {
  const rt = play(read(APP), { goods: [{ name: 'Butter', colour: 'yellow', stock: 0, note: '' }] });
  assert.equal(rt.globals.get('goods')[0].colour, 'yellow');
  assert.equal(rt.globals.get('goods')[0].stock, 0);
});

test('and so do the rows in a backup from before', () => {
  const project = read(APP), rt = play(project, {});
  assert.equal(rt.restoreBackup(JSON.stringify({ format: 'appbuilder-backup', version: 1, data: { goods: [{ name: 'Butter' }] } })).ok, true);
  assert.deepEqual(rt.globals.get('goods'), [{ name: 'Butter', stock: null, note: '' }]);
});

test('the app from the change test that failed for this now fills in the owner\u2019s own ingredient', () => {
  const at = (f) => new URL(`evals/changes/replies/haiku-app/${f}`, import.meta.url);
  const kept = Object.fromEntries(JSON.parse(fs.readFileSync(at('owner.4.json'), 'utf8')).origins[0].localStorage.map((e) => [e.name.split('.remember.')[1], JSON.parse(e.value)]));
  const rt = play(read(extractEmbedBlocks(fs.readFileSync(at('5.go3.md'), 'utf8')).text), kept);
  assert.equal(rt.globals.get('ingredients').find((r) => r.name === 'Butter').stock, 20);
});
