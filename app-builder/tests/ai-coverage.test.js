// The AI's reference has to cover everything App Builder can do. Add something to a list and this fails until the
// prompt mentions it, or it's added to LEFT_OUT here with the reason an AI shouldn't use it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSyntaxReference } from '../src/core/ai-prompt.js';
import { COMPONENTS, readableProps } from '../src/core/components.js';
import { CONDITIONS, ACTIONS, KEYS } from '../src/core/catalog.js';
import { AI_EXTENSIONS, EXTENSIONS } from '../src/core/extensions.js';
import { BUILTIN_IMAGES, BUILTIN_SOUNDS } from '../src/core/assets.js';
import { INSTRUMENT_PRESETS, INSTRUMENT_PROGRAMS } from '../src/core/instruments.js';
import { DEVICES, THEMES, FIELD_TYPES } from '../src/core/project.js';
import { SETTINGS } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { FUNCTION_NAMES } from '../../event-core/expr.js';

const LEFT_OUT = {
  extensions: { supabase: 'only a person can connect their project' },
  functions: { item: 'the older way to write list[n]', uppercase: 'same as upper()', lowercase: 'same as lower()' },
};
const full = buildSyntaxReference({ extensions: AI_EXTENSIONS.map((e) => e.id), allowEmbed: true });
const has = (words, what) => assert.ok(full.includes(words), `${what} isn't in the AI's reference (app-builder/src/core/ai-prompt.js): looked for ${JSON.stringify(words)}`);
const lineCount = (section) => full.split(`\n${section}:\n`)[1].split('\n\n')[0].split('\n').length;

test('every extension is offered to an AI, or has a reason not to be', () => {
  for (const e of Object.values(EXTENSIONS)) assert.equal(e.ai === false, e.id in LEFT_OUT.extensions, e.id);
});

test('every object, condition and action is in the reference', () => {
  const ai = (list) => (id) => AI_EXTENSIONS.some((e) => e[list].includes(id)) || !Object.values(EXTENSIONS).some((e) => e.ai === false && e[list].includes(id)); // Supabase shares a few with Google Sheets
  for (const c of Object.values(COMPONENTS).filter((c) => ai('kinds')(c.id))) {
    has(`\n- ${c.label.toLowerCase()}: ${c.hint}`, c.id);
    for (const name of [...readableProps(c.id).filter((n) => n !== 'width' && n !== 'height'), ...(c.exposes || [])]) {
      assert.match(full.split('\n').find((l) => l.startsWith(`- ${c.label.toLowerCase()}: `)), new RegExp(`reads: [^)]*\\b${name}\\b`), `${c.id}.${name}`);
    }
  }
  assert.equal(lineCount('Conditions (triggers, plain conditions & loops)'), Object.keys(CONDITIONS).filter(ai('cond')).length);
  assert.equal(lineCount('Actions'), Object.keys(ACTIONS).filter(ai('act')).length);
  assert.doesNotMatch(full, /\{(show|visible|op|state|dir)\}/);
});

test("an extension's blocks explain themselves", () => {
  for (const e of AI_EXTENSIONS) for (const [list, table] of [['cond', CONDITIONS], ['act', ACTIONS]]) for (const id of e[list]) {
    assert.ok(table[id].help, `${id} needs a help line in catalog.js, which is what tells an AI what it does`);
    has(table[id].help, id);
  }
});

test('every name a value can be is in the reference', () => {
  for (const f of FUNCTION_NAMES()) if (!(f in LEFT_OUT.functions)) assert.match(full, new RegExp('`' + f + '\\('), f);
  for (const n of Object.keys(BUILTIN_IMAGES)) has(`Pictures.${n}`, n);
  for (const n of Object.keys(BUILTIN_SOUNDS)) has(`Sounds.${n}`, n);
  for (const [k] of KEYS) has(k === 'any' ? 'Any' : /^[A-Z0-9]$/.test(k) ? 'A to Z and 0 to 9' : k, k);
  for (const n of [...Object.keys(INSTRUMENT_PRESETS), ...Object.keys(INSTRUMENT_PROGRAMS)]) has(`"${n}"`, n);
  for (const d of Object.keys(DEVICES)) has(d, d);
  for (const th of Object.keys(THEMES)) has(th === 'contrast' ? 'contrast' : th, th);
  for (const [type] of FIELD_TYPES) if (type !== 'text') has(`(${type})`, type);
});

test('every app setting is in the reference, or is one only a person turns on', () => {
  const permissions = ['camera', 'mic', 'YouTube', 'any embed'];
  has('off until the person turns them on', 'the permissions');
  for (const [, name] of SETTINGS) if (!permissions.includes(name)) has(`- ${name}: `, name);
});

test('the ways of writing the reference gives can all be read', () => {
  const app = `# App Things
- event text: 3
- table Playlists: name
- table Songs: title, plays (number), tags (list), art (picture), tune (sound), playlist (links to Playlists)

# Screen Home
- height: 1200
- Enemy: box; x: 8; y: 8; width: 40; height: 40
  - variable hp = 3
  - copy; x: 80; y: 8
- Go: button "Go"
- Songlist: table; shows: Songs

## Go clicked
- Hide Enemy
- Sort Songs by plays: order = "down"
- Filter Songlist by "tags" contains all ["a", "b"]

## Enemy.hp <= 0
- Destroy Enemy
`;
  const read = readEventText(app);
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.notes, []);
});
