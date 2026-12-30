// App Builder's words against the standard both builders follow (event-core/LANGUAGE.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACTIONS, CATALOG, CONDITIONS } from '../src/core/catalog.js';
import { EXAMPLES, EXAMPLE_SCREENS } from '../src/core/block-examples.js';
import { eventText, lineText } from '../src/core/event-text.js';
import { applyFixes, matchLine, nameKinds, readEventText } from '../src/core/event-text-read.js';
import { Runtime } from '../src/core/runtime.js';
import { sheetText } from '../src/core/sheet-text.js';
import { validateSheet } from '../../event-core/events.js';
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
    const said = it.options && !was.includes('{options}') ? { ...it, options: {} } : it; // an older line had no optional settings
    assert.equal(r.error, undefined, line);
    assert.deepEqual([r.item.type, lineText(kind, r.item, EXAMPLE_SCREENS)], [it.type, lineText(kind, said, EXAMPLE_SCREENS)], line);
    assert.equal(r.old, line !== lineText(kind, said, EXAMPLE_SCREENS), line);
    seen++;
  }
  assert.ok(seen >= 24, `${seen} older lines`);
});
const lineOf = (entry, was, it) => was.replace(/\{(\w+)\}/g, (m, name) => (name === 'dir' ? (it.dir === 'down' ? ', biggest first' : '') : name === 'op' ? { '=': '==', '≤': '<=', contains: 'contains', containsAll: 'contains all' }[it.op] : it[name]));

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
  const r = readEventText('# App A\n- list Names = []\n\n# Screen Home\n- Star: button "Star"\n\n## class important clicked\n- Add class important to Star\n- Toggle class important on Star\n- class important.colour = "gold"\n- Wait 2\n');
  assert.equal(r.errors.length, 5, JSON.stringify(r.errors));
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
    .filter(([, t]) => !/\[|…|\bclass\b|^Verb|^Name\(|^value operator|^Match|^thing|^name = |^days = /.test(t) && !/^kind/.test(t)); // (days = … is only for a function: function-names.test.js)
  assert.ok(lines.length >= 24, `${lines.length} examples`);
  const app = readEventText(`# App A
- variable score = 0
- list scores = []
- table songs: title, length (number)

# Code OrderList

~~~python
def OrderList(stock, weeks):
    return stock
~~~

# Function ChooseChord(name)
- Return name

# Screen Home
- save: button "Save"
- menu: text "Menu"
- Star: button "Star"
- Card: text ""
  - behaviour Draggable; dropOn: Bin
  - variable group = 1
- Bin: container
  - variable group = 1
- Tabs: tabs; tabs: "One, Two"
- piano: embed; sends: "chordChosen"
- Roll: embed; listens: "pos"

# Screen Quiz
`);
  assert.deepEqual(app.errors, []);
  const names = nameKinds(app.project, { screen: app.project.screens[0] });
  for (const [kind, line] of lines) {
    if (/^Once while | where | and /.test(line)) { // words around whole checks: a heading's, not one block's
      const doc = readEventText(`# App A\n- variable score = 0\n- variable lives = 3\n- table songs: title, length (number), artist\n- list scores = []\n# Screen Home\n- save: button "Save"\n\n## ${line}\n`);
      assert.deepEqual([doc.errors, doc.notes], [[], []], line);
      assert.ok(eventText(doc.project).includes(`## ${line}\n`), line);
      continue;
    }
    const r = matchLine(kind, line, names);
    assert.ok(!r.error && !r.old, `${line}: ${r.error ?? 'an older form'}`);
    assert.equal(lineText(kind, r.item, app.project.screens), line);
  }
});

test('Once while goes in front of the checks, and the older line still reads', () => {
  const app = (head) => `# App A\n- event text: 3\n- variable score = 0\n- variable lives = 3\n\n# Screen Home\n- Msg: text "Hi"\n\n${head}\n- Msg.text = "Yes"\n`;
  const conds = (head) => { const r = readEventText(app(head)); assert.deepEqual(r.errors, [], head); return { r, types: r.project.screens[0].events.at(-1).conds.map((c) => c.type) }; };
  for (const [head, types] of [
    ['## Once while score >= 10', ['compareVar', 'triggerOnce']],
    ['## Once while score >= 10 and lives > 0', ['compareVar', 'compareVar', 'triggerOnce']],
    ['## Once while true', ['triggerOnce']],
    ['## score == 1\n### Once while lives > 0', ['compareVar']],
  ]) {
    const got = conds(head);
    assert.deepEqual(got.types, types, head);
    assert.deepEqual(got.r.notes, [], head);
    assert.ok(eventText(got.r.project).includes(head), head);
  }
  const sub = conds('## score == 1\n- score = 2\n### Else if Once while lives > 0'.replace('### Else if', '### lives == 9\n### Else if'));
  assert.match(eventText(sub.r.project), /### Else if Once while lives > 0/);

  // the line before 26 Dec 2026: read, with one fix that puts the other old forms right too
  const old = '## score ≥ 10 and lives > 0 and Once while true', was = conds(old);
  assert.deepEqual(was.types, ['compareVar', 'compareVar', 'triggerOnce']);
  const fixed = applyFixes(app(old), was.r.notes);
  assert.ok(fixed.includes('## Once while score >= 10 and lives > 0\n'), fixed);
  assert.deepEqual(readEventText(fixed).notes, []);

  // with "or" it's refused, and as an action it says to make it a heading
  assert.match(readEventText(app('## Once while score >= 10 or lives > 0')).errors[0].message, /doesn't work with "or"/);
  assert.match(readEventText(app('## score == 1\n- Once while lives > 0')).errors[0].message, /### Once while lives > 0/);
});

const LOOPS = (head) => `# App A
- event text: 3
- variable hits = ""
- variable go = 1
- table songs: title, length (number)

  | title | length |
  |---|---|
  | A | 1 |
  | B | 5 |
  | C | 9 |

# Screen Home
- Msg: text "Hi"
- Save: button "Save"

## Save clicked
- hits = ""
${head}
- hits = "{hits}{row.title}"
`;
test('A loop’s checks go after where, with and or or, and only the rows that pass run', () => {
  const run = (head) => {
    const r = readEventText(LOOPS(head));
    assert.deepEqual(r.errors, [], head);
    const rt = new Runtime(r.project);
    rt.start(); rt.click(rt.instancesOf('Save')[0].id);
    assert.deepEqual(rt.errors, [], head);
    return { r, hits: rt.globals.get('hits') };
  };
  for (const [head, hits] of [
    ['### For each row in songs', 'ABC'],
    ['### For each row in songs where row.length > 3', 'BC'],
    ['### For each row in songs where row.length > 3 and row.length < 9', 'B'],
    ['### For each row in songs where row.length < 3 or row.title == "C"', 'AC'],
    ['### For each row in songs where row.title == "a where b" or row.title == "B"', 'B'],
    ['### go == 1 and For each row in songs where row.length > 3', 'BC'],
    ['### go == 2\n- go = 3\n### Else if For each row in songs where row.length > 3', 'BC'],
  ]) {
    const got = run(head);
    assert.equal(got.hits, hits, head);
    assert.deepEqual(got.r.notes, [], head);
    assert.ok(eventText(got.r.project).includes(head), eventText(got.r.project));
    assert.deepEqual(validateSheet(CATALOG, got.r.project.screens[0].events), [], head);
  }
  // the older line, alone and with the other older forms
  for (const [old, now] of [
    ['### For each row in songs and row.length > 3', '### For each row in songs where row.length > 3'],
    ['### For each row in songs and row.length ≥ 5 and row.length < 9', '### For each row in songs where row.length >= 5 and row.length < 9'],
  ]) {
    const { r } = run(old), fixed = applyFixes(LOOPS(old), r.notes);
    assert.ok(fixed.includes(now + '\n'), fixed);
    assert.deepEqual(readEventText(fixed).notes, []);
  }
  // what can't be written, with what to do instead
  for (const [head, says] of [
    ['### For each row in songs or row.length > 3', /after where/],
    ['### go == 1 where go < 3', /where goes after a loop/],
    ['### For each row in songs where go == 1 where go < 3', /where once/],
    ['### go == 1 and For each row in songs where go == 1 or go == 2', /loop goes first/],
  ]) assert.match(readEventText(LOOPS(head)).errors[0]?.message ?? '', says, head);
  // the English line the lesson checks read
  assert.match(sheetText(run('### For each row in songs where row.length < 3 or row.title == "C"').r.project), /when For each row in table songs where when Compare row\.length < 3 or when /);
});

test('After under an event reads, runs from there, and says what it can\u2019t do yet', () => {
  const app = (events) => `# App A\n- event text: 3\n- table songs: title\n- variable score = 0\n\n# Screen Home\n- Turn: button "Turn over"\n- Card: text "?"\n\n${events}`;
  const text = app('## Turn clicked\n- Card.text = "Paris"\n### After 2 seconds\n- Card.text = "?"\n');
  const r = readEventText(text);
  assert.deepEqual([r.errors, r.notes], [[], []]);
  assert.ok(eventText(r.project).includes('## Turn clicked\n- Card.text = "Paris"\n### After 2 seconds\n- Card.text = "?"\n'), 'comes back the same');
  assert.deepEqual(validateSheet(CATALOG, r.project.screens[0].events), []);
  const rt = new Runtime(r.project); rt.start();
  const card = rt.instancesOf('Card')[0];
  rt.click(rt.instancesOf('Turn')[0].id); rt.advance(1900); assert.equal(card.props.text, 'Paris');
  rt.advance(100); assert.equal(card.props.text, '?');
  for (const line of ['### After songs loaded', '### After Turn clicked']) {
    const e = readEventText(app(`## Turn clicked\n${line}\n- score = 1\n`)).errors;
    assert.match(e[0].message, /After can only wait for a time so far.*## (songs loaded|Turn clicked)$/, line);
  }
});

// not, Shuffle, enabled and Reset variables (2.19.0)
const QUIZ = `# App Quiz
- event text: 3
- variable Place = 0
- variable Score = 0
- variable Best = 7 (remembered)
- list Used = []
- table Questions: ask, answer

  | ask | answer |
  |---|---|
  | 2 + 2 | 4 |
  | 3 + 3 | 6 |
  | 4 + 4 | 8 |
  | 5 + 5 | 10 |

- group Answers = [A, B]

# Screen Home
- A: button "4"
- B: button "6"
- WordIn: text input
- Msg: text ""
- New: button "New game"

`;
const play = (events, opts, fn = '') => {
  const r = readEventText(QUIZ.replace('# Screen Home', () => `${fn}# Screen Home`) + events);
  assert.deepEqual([r.errors, r.notes], [[], []], events);
  assert.ok(eventText(r.project).includes(events.trim()), eventText(r.project));
  assert.deepEqual(validateSheet(CATALOG, r.project.screens[0].events), []);
  const rt = new Runtime(r.project, opts);
  rt.start();
  const one = (name) => rt.instancesOf(name)[0];
  return { rt, one, click: (name) => rt.click(one(name).id), text: () => one('Msg').props.text, r };
};

test('not turns one check round, and works with and, or, Else if, Once while and where', () => {
  const g = play('## WordIn submitted\n### not Used contains WordIn.text\n- Add WordIn.text to Used\n- Msg.text = "New"\n### Else\n- Msg.text = "Used"\n');
  const say = (w) => { g.rt.typeInto(g.one('WordIn').id, w); g.rt.submit(g.one('WordIn').id); return g.text(); };
  assert.deepEqual([say('cat'), say('cat'), say('dog')], ['New', 'Used', 'New']);
  for (const [head, runs] of [
    ['### not Used contains 1 and Score == 0', true], ['### not Used contains 1 and Score == 1', false], ['### not Score == 0 or not Used contains 1', true],
    ['### Score == 5\n- Score = 5\n### Else if not Used contains 1', true], ['### For each row in Questions where not row.answer == "4"', true], ['### not Score == 0', false],
  ]) {
    const x = play(`## A clicked\n${head}\n- Msg.text = "ran"\n`);
    x.click('A');
    assert.equal(x.text() === 'ran', runs, head);
  }
  const once = play('## Once while not Used contains 1\n- Score += 1\n');
  once.rt.tick(); once.rt.tick();
  assert.equal(once.rt.getVar('Score'), 1);
  assert.match(sheetText(g.r.project), /when not List Used contains WordIn\.text \| do: Add/);
});

test('not goes only in front of one check, and says so', () => {
  const error = (head) => readEventText(`${QUIZ}## A clicked\n- Score = 1\n${head}\n- Score = 2\n`).errors[0]?.message ?? '';
  assert.match(error('## not A clicked'), /isn't one/);
  assert.match(error('### not For each row in Questions'), /isn't one/);
  assert.match(error('## not Every tick'), /isn't one/);
  assert.match(error('### not (Score > 3 and Place > 1)'), /brackets/);
  assert.match(error('### Used not contains 3'), /not Used contains 3/);
  assert.match(error('### not Usedd contains 3'), /Did you mean Used/);
  assert.match(validateSheet(CATALOG, [{ id: 'e', conds: [{ type: 'onStart', not: true }], actions: [], children: [] }])[0].message, /not can only go/);
  // a thing called not is still that thing
  const r = readEventText('# App A\n- variable not = 1\n# Screen Home\n## not == 1\n- not = 2\n');
  assert.deepEqual([r.errors, r.project.screens[0].events[0].conds[0].var, r.project.screens[0].events[0].conds[0].not], [[], 'not', undefined]);
});

test('Sort puts a plain list in order, up unless it says down, and changes the list itself', () => {
  const sorted = (items, line = 'Sort Used') => {
    const g = play(`## A clicked\n- Used = ${items}\n- ${line}\n`);
    g.click('A');
    return g.rt.listOf('Used');
  };
  assert.deepEqual(sorted('[10, 9, -2, 100, 1.5]'), [-2, 1.5, 9, 10, 100]);
  assert.deepEqual(sorted('[10, 9, 100]', 'Sort Used: order = "down"'), [100, 10, 9]);
  assert.deepEqual(sorted('["10", "9", "-2"]'), ['-2', '9', '10'], 'numbers typed into a Text input');
  assert.deepEqual(sorted('["pear", "Apple", "fig"]'), ['Apple', 'fig', 'pear']);
  assert.deepEqual(sorted('["pear", "Apple", "fig"]', 'Sort Used: order = "down"'), ['pear', 'fig', 'Apple']);
  assert.deepEqual(sorted('[]'), []);
  assert.match(sheetText(play('## A clicked\n- Sort Used\n').r.project), /Sort list Used A to Z, smallest first/);
});

test('Shuffle keeps every item once, for a list and a table', () => {
  let n = 0;
  const g = play('## A clicked\n- Add 1 to Used\n- Add 2 to Used\n- Add 3 to Used\n- Shuffle Used\n- Shuffle Questions\n', { random: () => [0.1, 0.7, 0.3, 0.9, 0.2][n++ % 5] });
  const before = g.rt.tableOf('Questions').map((q) => q.ask);
  g.click('A');
  const after = g.rt.tableOf('Questions').map((q) => q.ask);
  assert.notDeepEqual(after, before);
  assert.deepEqual([...after].sort(), [...before].sort());
  assert.deepEqual([...g.rt.listOf('Used')].sort(), [1, 2, 3]);
  // every order comes up about as often: 3 items have 6
  const seen = {};
  for (let i = 0; i < 6000; i++) { const l = [1, 2, 3]; g.rt.random = Math.random; g.rt.shuffle(l); seen[l.join('')] = (seen[l.join('')] || 0) + 1; }
  assert.equal(Object.keys(seen).length, 6);
  for (const c of Object.values(seen)) assert.ok(c > 800 && c < 1200, JSON.stringify(seen));
});

test('a control that is turned off ignores the user but not the app, one or a whole group', () => {
  const g = play('## Answers clicked\n- Score += 1\n- Lock()\n- WordIn.enabled = false\n\n## WordIn.text changed\n- Place += 1\n\n## New clicked\n- Answers.enabled = true\n- WordIn.text = "app"\n\n## A.enabled == false\n- Msg.text = "Off"\n', {}, '# Function Lock()\n- Answers.enabled = false\n\n');
  g.click('A'); g.click('A'); g.click('B');
  assert.equal(g.rt.getVar('Score'), 1);
  g.rt.typeInto(g.one('WordIn').id, 'no'); g.rt.userChange(g.one('WordIn').id, 'no');
  assert.deepEqual([g.one('WordIn').props.text, g.rt.getVar('Place')], ['', 0]);
  g.rt.tick(); assert.equal(g.text(), 'Off');
  g.click('New'); g.click('B');
  assert.deepEqual([g.rt.getVar('Score'), g.one('WordIn').props.text], [2, 'app']);
  // in the group's own click it's only the one clicked, as with every action: a function starts with them all
  const one = play('## Answers clicked\n- Answers.enabled = false\n');
  one.click('A');
  assert.deepEqual([one.rt.isOff(one.one('A').id), one.rt.isOff(one.one('B').id)], [true, false]);
  // written the way the blocks say it: read, with the line to use
  const r = readEventText(`${QUIZ}## New clicked\n- Disable A\n`);
  assert.deepEqual([r.errors, r.notes[0].fix], [[], '- A.enabled = false']);
  assert.match(readEventText(`${QUIZ}## New clicked\n- Msg.enabled = false\n`).errors[0].message, /Msg is a Text/);
});

test('an older app with its own variable called enabled still means that', () => {
  const r = readEventText('# App A\n# Screen Home\n- Go: button "Go"\n  - variable enabled = true\n## Go clicked\n- Go.enabled = false\n## Go.enabled == false\n- Go.text = "Own"\n');
  assert.deepEqual([r.errors, r.project.screens[0].events[0].actions[0].type], [[], 'setInst']);
  const rt = new Runtime(r.project); rt.start();
  const go = rt.instancesOf('Go')[0];
  rt.click(go.id); rt.tick();
  assert.deepEqual([go.vars.enabled, go.props.disabled, go.props.text], [false, undefined, 'Own']);
});

test('Reset variables puts variables and lists back, and leaves tables and what is remembered', () => {
  const kept = new Map(), store = { load: (n) => kept.get(n), save: (n, v) => kept.set(n, v) };
  const g = play('## A clicked\n- Score = 9\n- Best = 9\n- Add "cat" to Used\n- Remove Questions[0]\n\n## New clicked\n- Reset variables\n', { store });
  g.click('A'); g.click('New');
  assert.deepEqual([g.rt.getVar('Score'), g.rt.listOf('Used'), g.rt.getVar('Best'), kept.get('Best'), g.rt.tableOf('Questions').length], [0, [], 9, 9, 3]);
  g.click('A'); // the starting list is a copy: adding to it again doesn't change what Reset goes back to
  g.click('New');
  assert.deepEqual(g.rt.listOf('Used'), []);
});
