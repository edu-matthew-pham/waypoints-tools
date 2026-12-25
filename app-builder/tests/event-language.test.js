// App Builder's words against the standard both builders follow (event-core/LANGUAGE.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONDITIONS, ACTIONS } from '../src/core/catalog.js';
import { EXAMPLES, EXAMPLE_SCREENS } from '../src/core/block-examples.js';
import { eventText, lineText } from '../src/core/event-text.js';
import { applyFixes, matchLine, nameKinds, readEventText } from '../src/core/event-text-read.js';
import { checkProject } from '../src/core/project.js';
import { DICTIONARY, VERBS, wordsFor } from '../../event-core/dictionary.js';
import { checkSlots, formulaOf, valueOf } from '../../event-core/slots.js';
import { shapeOf } from '../../event-core/tests/shapes.js';
import { TEMPLATES } from '../src/templates.js';

const all = [...Object.entries(CONDITIONS).map(([id, e]) => ['cond', id, e]), ...Object.entries(ACTIONS).map(([id, e]) => ['act', id, e])];
const fixture = (name) => readFileSync(new URL('./fixtures/' + name, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('every block’s line is one of the standard’s shapes, and starts with a listed verb if it’s a command', () => {
  const none = all.filter(([kind, , e]) => !shapeOf(kind, e)).map(([, id, e]) => `${id}: ${e.text}`);
  assert.deepEqual(none, [], 'read event-core/LANGUAGE.md before you add or change a line');
  for (const [kind, id, e] of all) {
    const verb = kind === 'act' && e.text.match(/^([A-Z][a-z]+) /)?.[1];
    if (verb && !/ = /.test(e.text.split(':')[0])) assert.ok(VERBS.includes(verb), `${id} starts with ${verb}`);
  }
});

test('the shape check itself refuses what the standard refuses', () => {
  const p = [{ name: 't', type: 'object' }, { name: 'v', type: 'expr' }, { name: 'w', type: 'expr' }];
  for (const text of ['Fling {t}', 'Hit MIDI drum {v}', 'Send {t} = {v} to {t}', 'Play {t} with {v} at {w}', 'Set {t} to {v}']) assert.equal(shapeOf('act', { text, params: p }), null, text);
  for (const text of ['{t} tab changed', 'Enter in {t}', '{t} has loaded']) assert.equal(shapeOf('cond', { text, params: p, trigger: 'x' }), null, text);
});

test('the shared words are the dictionary’s', () => {
  for (const [entry, id] of [[CONDITIONS.onClicked, 'clicked'], [CONDITIONS.onEmbedSends, 'sends'], [ACTIONS.sendToEmbed, 'send']]) {
    const words = wordsFor(id, { param: 'message' });
    assert.deepEqual([entry.means, entry.text, entry.was], [id, words.text, words.was]);
  }
  assert.equal(ACTIONS.sendToEmbed.says, wordsFor('send', { param: 'message' }).label);
  assert.equal(CONDITIONS.onEmbedSends.says, wordsFor('sends', { param: 'message' }).label);
});

test('text from before version 3 reads as the same app, and Fix these brings every line up to date', () => {
  const old = fixture('v1-project.events-v2.md'), now = fixture('v1-project.events.md');
  const r = readEventText(old);
  assert.deepEqual(r.errors, []);
  assert.ok(r.notes.length > 0 && r.notes.every((n) => n.fix));
  assert.equal(eventText(r.project), now);
  assert.deepEqual(readEventText(applyFixes(old, r.notes)).notes, []);
});

test('every block’s older line still reads as that block', () => {
  const objects = new Map(), lists = new Set(), tables = new Map();
  for (const kind of ['cond', 'act']) for (const [it] of EXAMPLES[kind]) for (const p of (kind === 'cond' ? CONDITIONS : ACTIONS)[it.type].params) {
    if (p.type === 'object' && (p.kinds || !objects.has(it[p.name]))) objects.set(it[p.name], p.kinds?.[0] || 'button');
    if (p.type === 'list') lists.add(it[p.name]);
    if (p.type === 'table') tables.set(it.table, ['title', 'length', 'artist'].map((name) => ({ name, type: 'text' })));
  }
  const app = checkProject({ version: 2, name: 'x', device: 'web', variables: [...[...lists].map((name) => ({ name, value: [] })), ...[...tables].map(([name, fields]) => ({ name, table: { fields }, value: [] }))],
    screens: [{ id: 's1', name: 'Home', events: [], objects: [...objects].map(([name, kind], i) => ({ name, kind, instanceVars: [], instances: [{ id: 'i' + i, x: 0, y: 0, w: 9, h: 9, text: '', visible: true, vars: {} }] })) }] });
  const names = nameKinds(app, { screen: app.screens[0] });
  let seen = 0;
  for (const kind of ['cond', 'act']) for (const [it] of EXAMPLES[kind]) for (const was of (kind === 'cond' ? CONDITIONS : ACTIONS)[it.type].was || []) {
    const entry = (kind === 'cond' ? CONDITIONS : ACTIONS)[it.type], line = lineOf(entry, was, it), r = matchLine(kind, line, names);
    assert.equal(r.error, undefined, line);
    assert.deepEqual([r.item.type, lineText(kind, r.item, EXAMPLE_SCREENS)], [it.type, lineText(kind, it, EXAMPLE_SCREENS)], line);
    assert.equal(r.old, line !== lineText(kind, it, EXAMPLE_SCREENS), line);
    seen++;
  }
  assert.ok(seen >= 24, `${seen} older lines`);
});
const lineOf = (entry, was, it) => was.replace(/\{(\w+)\}/g, (m, name) => (name === 'dir' ? (it.dir === 'down' ? ', biggest first' : '') : name === 'op' ? { '=': '==', contains: 'contains', containsAll: 'contains all' }[it.op] : it[name]));

test('the version line: written first, read, and a newer one says what to do', () => {
  assert.match(eventText(readEventText('# App A\n\n# Screen Home\n').project), /^# App A\n\n- event text: 3\n/);
  assert.deepEqual(readEventText('# App A\n- event text: 3\n# Screen Home\n').errors, []);
  assert.match(readEventText('# App A\n- event text: 4\n# Screen Home\n').errors[0].message, /newer App Builder/);
});

test('a param’s values are in quotes; without them they still read, and a type isn’t taken for a value', () => {
  const app = (values) => `# App A\n- event text: 3\n- web page: on\n- sends to the page: param chord (${values})\n\n# Screen Home\n`;
  const quoted = readEventText(app('"C", "F, or G"'));
  assert.deepEqual([quoted.errors, quoted.notes, quoted.project.webPage.choices.chord], [[], [], ['C', 'F, or G']]);
  assert.match(eventText(quoted.project), /param chord \("C", "F, or G"\)/);
  const bare = readEventText(app('C, F'));
  assert.deepEqual([bare.project.webPage.choices.chord, bare.notes[0].fix], [['C', 'F'], '- sends to the page: param chord ("C", "F")']);
  const typed = readEventText(app('number'));
  assert.deepEqual([typed.errors, typed.project.webPage.choices.chord ?? []], [[], []]);
  assert.match(typed.notes[0].message, /type/);
});

test('one name for a drawing and a list: the line that could mean either is an error, not a guess', () => {
  const r = readEventText('# App A\n- list Pad = []\n\n# Screen Home\n- Pad: drawing\n- Go: button "Go"\n\n## Go clicked\n- Add 1 to Pad\n- Clear Pad\n');
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0].message, /the drawing or the list called Pad|the list or the drawing called Pad/);
});

test('templates are written the current way', () => {
  for (const t of TEMPLATES.filter((x) => x.text)) {
    const r = readEventText(t.text);
    assert.deepEqual([r.errors, r.notes], [[], []], t.id);
    assert.match(t.text, /^- event text: 3$/m, t.id);
  }
});

test('forms reserved for things App Builder doesn’t have aren’t read as something else', () => {
  const r = readEventText('# App A\n- list Names = []\n\n# Screen Home\n- Star: button "Star"\n\n## class important clicked\n- Add class important to Star\n- Toggle class important on Star\n- class important.colour = "gold"\n- Wait 2\n### not Star.text == "x"\n');
  assert.equal(r.errors.length, 6, JSON.stringify(r.errors));
});

test('saved values go to plain values and back exactly, and a Send has the slots the dictionary asks for', () => {
  for (const v of ['"G"', '5', '-2.5', '5.0', 'true', 'score + 1', '"Hi {Name.text}"', '"say \\"x\\""', '[1, 2]', '']) assert.equal(formulaOf(valueOf(v)), v);
  assert.deepEqual([valueOf('"G"'), valueOf('5'), valueOf('score')], ['G', 5, { formula: 'score' }]);
  const send = { type: 'sendToEmbed', target: 'piano', message: 'showChord', value: '"G"' };
  const line = { action: ACTIONS[send.type].means, target: send.target, param: send.message, value: valueOf(send.value) };
  assert.deepEqual([line, checkSlots(line)], [{ action: 'send', target: 'piano', param: 'showChord', value: 'G' }, []]);
  assert.ok(Object.hasOwn(DICTIONARY, 'send'));
});

test('App Builder’s examples in LANGUAGE.md read, and come back the same', () => {
  const doc = readFileSync(new URL('../../event-core/LANGUAGE.md', import.meta.url), 'utf8');
  const part = doc.slice(doc.indexOf('## The shape of a line'), doc.indexOf('### What a colon means'));
  // not the forms (they have [ ] or a bare word such as Verb), and not what only a page has so far
  const lines = [...part.matchAll(/`(#{2,3}|-) ([^`]+)`/g)].map((m) => [m[1] === '-' ? 'act' : 'cond', m[2]])
    .filter(([, t]) => !/\[|…|\bclass\b|^Verb|^Name\(|^value operator|^Match|^thing/.test(t) && !/^kind/.test(t));
  assert.ok(lines.length >= 24, `${lines.length} examples`);
  const app = readEventText(`# App A
- variable score = 0
- list Scores = []
- table Songs: title, length (number)

# Function ChooseChord(name)
- Return name

# Screen Home
- save: button "Save"
- menu: text "Menu"
- Star: button "Star"
- Card: text ""
- Tabs: tabs; tabs: "One, Two"
- piano: embed; sends: "chordChosen"
- Roll: embed; listens: "pos"

# Screen Quiz
`);
  assert.deepEqual(app.errors, []);
  const names = nameKinds(app.project, { screen: app.project.screens[0] });
  for (const [kind, line] of lines) {
    const r = matchLine(kind, line, names);
    assert.ok(!r.error && !r.old, `${line}: ${r.error ?? 'an older form'}`);
    assert.equal(lineText(kind, r.item, app.project.screens), line);
  }
});
