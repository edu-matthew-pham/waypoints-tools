// Event text read back (core/event-text-read.js): text → app. The round trip is the main test: every sample, every
// lesson project (tests/fixtures/lessons, copied from the tutorials) and an app with every block go to text and come
// back unchanged, ids aside. Then the messages a person sees, and the old ways of writing that still read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newBehaviour } from '../src/core/behaviours.js';
import { readFileSync, readdirSync } from 'node:fs';
import { eventText } from '../src/core/event-text.js';
import { readEventText, matchLine, nameKinds, applyFixes } from '../src/core/event-text-read.js';
import { itemText } from '../src/core/sheet-text.js';
import { checkProject } from '../src/core/project.js';
import { CONDITIONS, ACTIONS } from '../src/core/catalog.js';
import { COMPONENTS } from '../src/core/components.js';
import { isSequence } from '../src/core/functions.js';
import { EXAMPLES } from '../src/core/block-examples.js';
import { SAMPLES } from '../src/samples.js';

const fixtures = new URL('./fixtures/', import.meta.url);

// "// region: name" then one JSON line (the tutorials' app.json files)
function regions(file, prefix) {
  return readFileSync(file, 'utf8').split(/^\/\/ region: /m).slice(1).map((part) => {
    const name = part.slice(0, part.indexOf('\n')).trim();
    return [`${prefix} › ${name}`, JSON.parse(part.slice(part.indexOf('\n') + 1).split(/^\/\/ endregion/m)[0].trim())];
  });
}
const lessonApps = () => readdirSync(new URL('lessons/', fixtures)).filter((f) => f.endsWith('.json'))
  .flatMap((f) => regions(new URL(`lessons/${f}`, fixtures), f.replace(/\.json$/, '')));

// An app with one of every block (the event text guide's examples), and the names they use.
export function everyBlockApp() {
  const objs = new Map(), vars = new Set(['goal', 'total', 'choice']), lists = new Set(), tables = new Map(), fns = new Map(), codes = new Set();
  const obj = (n) => { if (!objs.has(n)) objs.set(n, { kinds: [], behaviours: new Set(), vars: new Set(), sends: new Set(), listens: new Set() }); return objs.get(n); };
  for (const kind of ['cond', 'act']) for (const [it] of EXAMPLES[kind]) {
    for (const p of (kind === 'cond' ? CONDITIONS : ACTIONS)[it.type].params) {
      const v = it[p.name];
      if (p.type === 'object') { obj(v).kinds.push(...(p.kinds || [])); if (p.behaviour) obj(v).behaviours.add(p.behaviour); }
      if (p.type === 'variable') vars.add(v);
      if (p.type === 'list') lists.add(v);
      if (p.type === 'table' && !tables.has(v)) tables.set(v, new Set());
      if (p.type === 'field') tables.get(it.table).add(v);
      if (p.type === 'fields' && !p.names) Object.keys(v || {}).forEach((f) => tables.get(it.table).add(f));
      if (p.type === 'instVar') obj(it.target).vars.add(v);
      if (p.type === 'message') obj(it.target)[p.list].add(v);
      if (p.type === 'code') codes.add(v);
      if (p.type === 'function') fns.set(v, Object.keys(it.args || {}));
    }
  }
  // Name a value only goes in a function
  const inFunction = EXAMPLES.act.filter(([it]) => it.type === 'nameValue').map(([it]) => it);
  return checkProject({
    version: 2, name: 'Every block', device: 'web', features: { level: 4 },
    variables: [...[...vars].map((name) => ({ name, value: 0 })), ...[...lists].map((name) => ({ name, value: [] })),
      ...[...tables].map(([name, f]) => ({ name, table: { fields: [...f].map((x) => ({ name: x, type: x === 'length' ? 'number' : 'text' })) }, value: [] }))],
    assets: [{ name: 'dog', data: 'data:image/png;base64,AA' }],
    functions: [...fns].map(([name, params]) => ({ id: `f${name}`, name, params, events: [] })).concat({ id: 'fNames', name: 'Names', params: [], events: [{ id: 'fNamesE', else: false, conds: [], actions: [...inFunction, { type: 'setReturn', value: 'twice' }], children: [] }] }),
    codes: [...codes].map((name) => ({ id: `k${name}`, name, lang: 'python', code: `def ${name}(songs):\n    # sounds like a heading\n    return songs` })),
    screens: [{ id: 's1', name: 'Home', objects: [...objs].map(([name, o], i) => ({ name, kind: o.kinds[0] || (name === 'SaveButton' ? 'button' : 'text'),
      instanceVars: [...o.vars].map((v) => ({ name: v, value: 0 })),
      ...(o.behaviours.size ? { behaviours: [...o.behaviours].map(newBehaviour) } : {}),
      instances: [{ id: `i${i}`, x: 10, y: 10 + i * 40, w: 100, h: 30, text: '', visible: true, vars: {},
        ...(o.sends.size ? { sends: [...o.sends].join(', ') } : {}), ...(o.listens.size ? { listens: [...o.listens].join(', ') } : {}) }] })),
    events: [...EXAMPLES.cond.map(([c], i) => ({ id: `c${i}`, else: false, conds: [c], actions: [], children: [] })),
      { id: 'acts', else: false, conds: [{ type: 'onStart' }], actions: EXAMPLES.act.map(([a]) => a).filter((a) => a.type !== 'nameValue'), children: [] }] }],
  });
}

// What must survive the trip, ids aside: screen ids become names, and what isn't written (a block's empty boxes, a
// copy's object variables left at their start value, an upload's file) isn't compared.
function same(p0) {
  const p = structuredClone(p0);
  const screenName = Object.fromEntries(p.screens.map((s) => [s.id, s.name]));
  const vars = new Set(p.variables.filter((v) => !Array.isArray(v.value)).map((v) => v.name));
  const item = (kind, it0) => {
    let it = it0;
    // agreed 14 Dec 2026 (Matthew): Compare with one variable on the left reads back as the variable check
    if (kind === 'cond' && it.type === 'compareValues' && vars.has(String(it.left).trim())) it = { type: 'compareVar', var: it.left.trim(), op: it.op, value: it.right };
    const out = { type: it.type };
    for (const prm of (kind === 'cond' ? CONDITIONS : ACTIONS)[it.type]?.params || []) {
      let v = it[prm.name];
      if (prm.type === 'screen') v = screenName[v] ?? v;
      if (prm.type === 'fields' || prm.type === 'args') v = Object.fromEntries(Object.entries(v || {}).filter(([, x]) => String(x).trim() !== ''));
      if (v === undefined || v === '' || (typeof v === 'object' && !Object.keys(v).length)) continue;
      out[prm.name] = v;
    }
    return out;
  };
  const evs = (list) => (list || []).map((e) => ({ else: !!e.else, conds: (e.conds || []).map((c) => item('cond', c)), actions: (e.actions || []).map((a) => item('act', a)), children: evs(e.children) }));
  return {
    name: p.name, device: p.device, features: p.features, version: p.version,
    settings: ['allowCamera', 'allowMic', 'allowYoutube', 'allowAnyEmbed'].map((k) => !!p[k]),
    variables: p.variables.map((v) => ({ ...v, remember: !!v.remember, ...(v.table ? { table: { fields: v.table.fields.map((f) => ({ ...f, type: f.type || 'text' })) } } : {}) })),
    uploads: [...p.assets.map((a) => `picture ${a.name}`), ...p.sounds.map((a) => `sound ${a.name} ${a.title ?? ''}`), ...(p.pages || []).map((a) => `page ${a.name}`)],
    allScreens: evs(p.allScreens.events),
    functions: p.functions.map((f) => ({ name: f.name, params: f.params, copyPicked: !!f.copyPicked, asSheet: !!f.asSheet && isSequence(f), events: evs(f.events) })),
    screens: p.screens.map((s) => ({ name: s.name, events: evs(s.events), objects: s.objects.map((o) => ({ name: o.name, kind: o.kind, instanceVars: o.instanceVars, behaviours: o.behaviours || [],
      instances: o.instances.map(({ id, ...i }) => ({ ...structuredClone(COMPONENTS[o.kind]?.extra || {}), ...i,
        vars: { ...Object.fromEntries(o.instanceVars.map((v) => [v.name, v.value])), ...(i.vars || {}) } })) })) })),
  };
}

// Waiting on a decision or a fix elsewhere, so not yet checked (each needs Matthew). Empty since 2.4.1.
const WAITING = {};

function roundTrip(name, app) {
  const before = checkProject(structuredClone(app));
  const r = readEventText(eventText(before));
  assert.deepEqual(r.errors, [], `${name}: errors`);
  // the uploads come back as names (their files aren't in the text)
  const of = (kind) => r.uploads.filter((u) => u.kind === kind).map(({ kind: k, ...u }) => u);
  const back = { ...r.project, assets: of('picture'), sounds: of('sound'), ...(of('page').length ? { pages: of('page') } : {}) };
  assert.deepEqual(same(back), same(before), name);
  assert.equal(eventText(back), eventText(before), `${name}: prints the same text again`);
}

test('round trip: every sample, the v1 fixture and an app with every block come back unchanged (ids aside)', () => {
  roundTrip('v1 fixture', JSON.parse(readFileSync(new URL('v1-project.json', fixtures), 'utf8')));
  for (const [name, make] of Object.entries(SAMPLES)) roundTrip(name, make());
  roundTrip('every block', everyBlockApp());
});

test('round trip: every lesson project comes back unchanged (ids aside)', () => {
  const apps = lessonApps();
  assert.ok(apps.length > 100, `found ${apps.length}`);
  for (const [name, app] of apps) if (!Object.keys(WAITING).some((w) => name.startsWith(w))) roundTrip(name, app);
});
for (const [name, why] of Object.entries(WAITING)) test.todo(`round trip: ${name} (${why})`);

test('no lesson or sample nests deeper than event text shows (5 levels)', () => {
  const depth = (evs, d = 1) => Math.max(0, ...(evs || []).map((e) => Math.max(d, depth(e.children, d + 1))));
  for (const [name, app] of [...lessonApps(), ...Object.entries(SAMPLES).map(([n, m]) => [n, m()])]) {
    for (const s of [...app.screens, app.allScreens || {}, ...(app.functions || [])]) assert.ok(depth(s.events) <= 5, name);
  }
});

test('the 2.0.0 English lines still read, as the same blocks, with a note', () => {
  const app = everyBlockApp();
  const names = nameKinds(app, { screen: app.screens[0] });
  for (const kind of ['cond', 'act']) {
    for (const [it] of EXAMPLES[kind]) {
      if (it.type === 'nameValue') continue; // newer than those lines
      const line = itemText(kind, it, app.screens);
      const r = matchLine(kind, line, names);
      assert.ok(!r.error, `${line}: ${r.error}`);
      const one = (x) => same({ ...app, screens: [{ ...app.screens[0], events: [{ conds: kind === 'cond' ? [x] : [], actions: kind === 'act' ? [x] : [], children: [] }] }] }).screens[0].events;
      assert.deepEqual(one(r.item), one(it), line);
    }
  }
  const r = readEventText('# Screen Home\n\n- Total: text\n\n## Screen starts\n- Set Total text to "Hi"\n');
  assert.deepEqual(r.errors, []);
  assert.equal(r.notes[0].fix, '- Total.text = "Hi"');
});

const APP = `# App Test

- variable Minutes = 0
- variable Goal = 30
- list Journal = []
- table Songs: title, length (number)

  | title | length |
  |---|---|
  | Hey \\| you | 3 |

# Screen Home

- Msg: text "Hi"
- SaveButton: button "Save"; x: 10; y: 20
- Pad: drawing
- Results: list; shows: Journal
`;
const read = (events) => readEventText(APP + '\n' + events);

test('reads an app: names by kind, tables, objects placed when no place is given', () => {
  const r = read('## SaveButton clicked\n- Minutes+=10\n- Clear Pad\n- Clear Journal\n- Clear Songs\n- Add row to Songs\n');
  assert.deepEqual(r.errors, []);
  const p = r.project;
  assert.equal(p.name, 'Test');
  assert.deepEqual(p.variables.find((v) => v.name === 'Songs').value, [{ title: 'Hey | you', length: 3 }]);
  const [msg, save] = p.screens[0].objects;
  assert.deepEqual([save.instances[0].x, save.instances[0].y, save.instances[0].w], [10, 20, 150]);
  assert.ok(msg.instances[0].w === COMPONENTS.text.props.w && msg.instances[0].x > 0);
  assert.deepEqual(p.screens[0].events[0].actions.map((a) => a.type), ['addTo', 'clearDrawing', 'listClear', 'tableClear', 'tableAdd']);
});

test('lines that look the same: the kind of name and the more specific block decide', () => {
  const r = read('## Minutes >= Goal and Msg.text == "" and count(Journal) > 3\n- Msg.text = "x"\n');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.project.screens[0].events[0].conds.map((c) => c.type), ['compareVar', 'compareText', 'compareValues']);
});

test('slips: the line, what is wrong, and did you mean', () => {
  const r = read('## SaveButton clicked\n- Show Savebutton\n- Minutes = Minuts + 1\n- Songs[0].titel = "x"\n- Make it nice\n#### Too deep\n## Else\n');
  assert.deepEqual(r.errors.map((e) => [e.line, e.message]), [
    [20, 'There\'s no object called "Savebutton". Did you mean SaveButton?'],
    [21, 'There\'s no variable called "Minuts". Did you mean Minutes?'],
    [22, 'The table Songs has no field called "titel". Did you mean title?'],
    [23, 'I can\'t read this as an action.'],
    [24, 'This heading has too many #: a sub-event has one more # than the event above it'],
  ]);
  const e = readEventText('# Screen Home\n\n## Else\n');
  assert.match(e.errors[0].message, /Else needs an event above it/);
});

test('quote marks in an object’s words don’t swallow or split the rest of its line', () => {
  for (const words of ['6" ruler', '"', 'Say "a; b"', '“a; b” and "', 'back\\', '\\"; x: 9', 'it’s [half', '“']) {
    const p = readEventText('# App A\n# Screen Home\n- Panel: container; x: 5; y: 5\n- Go: button "x"; in: Panel; colour: red\n  - copy "x"; x: 7; y: 8\n').project, [, go] = p.screens[0].objects; go.instances.forEach((i) => { i.text = words; });
    const { errors, project } = readEventText(eventText(p)); assert.deepEqual(errors, [], words);
    const parts = (x) => x.screens[0].objects[1].instances.map(({ id, parent, ...i }) => ({ ...i, inPanel: parent === x.screens[0].objects[0].instances[0].id }));
    assert.deepEqual(parts(project), parts(p), words);
  }
  const typed = readEventText('# App A\n# Screen Home\n- Go: button "Go”; x: 5; colour: "red”\n'); assert.deepEqual(typed.errors, []); assert.deepEqual([typed.project.screens[0].objects[0].instances[0].text, typed.project.screens[0].objects[0].instances[0].x], ['Go', 5], 'a tablet’s quotes');
});
test('a copy of an object in a container has a size and a place, written or not', () => {
  const { errors, project } = readEventText('# App A\n# Screen Home\n- Panel: container\n- Go: button "x"; in: Panel\n  - copy "y"\n'); assert.deepEqual(errors, []);
  for (const i of project.screens[0].objects[1].instances) for (const k of ['x', 'y', 'w', 'h']) assert.ok(Number.isFinite(i[k]), k);
});
test('rows under a table line that can’t be read, and an empty in:', () => {
  assert.deepEqual(readEventText('# App A\n- tabel Songs: title\n  | Kites |\n  | Rain |\n# Screen Home\n').errors.map((e) => e.line), [2]);
  assert.deepEqual(readEventText('# App A\n# Screen Home\n- Go: button "x"; in:\n').errors.map((e) => e.message), ['Say which container it goes in, such as in: Panel']);
});

test('old ways of writing values: noted, with the fix; Fix these rewrites the text', () => {
  const text = APP + '\n## Results item clicked\n- Msg.text = ClickedItem\n- Msg.text = item(Journal, 0)\n## Minutes = Goal\n- show Msg\n';
  const r = readEventText(text);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.notes.map((n) => n.fix), ['## Results.item clicked', '- Msg.text = Results.clickedItem', '- Msg.text = Journal[0]', '## Minutes == Goal', '- Show Msg']);
  const fixed = readEventText(applyFixes(text, r.notes));
  assert.deepEqual([fixed.errors, fixed.notes], [[], []]);
});

test('no "# App" line, code fences and --- are fine; uploads are listed for Paste to ask for', () => {
  const r = readEventText('```events\n- uploaded picture dog\n\n---\n\n# Screen Home\n\n- Pic: image; picture: Pictures.dog\n```\n');
  assert.deepEqual(r.errors, []);
  assert.equal(r.project.name, 'My app');
  assert.deepEqual(r.uploads, [{ kind: 'picture', name: 'dog' }]);
  assert.equal(r.project.screens[0].objects[0].instances[0].image, 'dog');
});

test('functions: a list of actions, or a sheet', () => {
  const r = readEventText('# Function Add(n)\n\n- Total += n\n\n# Function Pick(), only the picked ones\n\n## Always\n- Return 1\n\n# App x\n\n- variable Total = 0\n\n# Screen Home\n');
  assert.deepEqual(r.errors, []);
  const [add, pick] = r.project.functions;
  assert.deepEqual([add.params, add.events[0].actions[0].type, add.asSheet], [['n'], 'addTo', undefined]);
  assert.deepEqual([pick.copyPicked, pick.asSheet], [true, true]);
});

test('common slips get a message that says what to do instead', () => {
  const read = (...lines) => readEventText(['# App T', '- table Tools: name, job', '# Screen Home', '- ToolCards: cards; shows: Tools', '- Go: button "Go"', '## Go clicked', ...lines].join('\n')).errors.map((e) => e.message);
  const one = (...lines) => { const list = read(...lines); assert.equal(list.length, 1, list.join(' | ')); return list[0]; };
  assert.match(one('- ToolCards.shows = Tools'), /^What ToolCards shows can't change while the app runs/);
  assert.match(one('- ToolCards.titleField = "job"'), /title field can't change/);
  assert.equal(one('- Filter ToolCards: job == "Garden"'), `Put the column's name in quotes: "job"`);
  assert.match(one('- For each row in Tools'), /^Write this as ### For each row in Tools, without the -/);
  assert.match(one('### Always', '- For each row in Tools'), /^Write this as #### For each row in Tools/);
  assert.match(one('### Go clicked', '- ### Else'), /^Take the - off this line/);
  assert.match(one('### Go clicked', '- Else'), /^Write this as ### Else, without the -/);
  assert.match(one('- Wibble'), /^I can't read this as an action/);
  assert.match(one('- Goo.text = "a"'), /Goo/, 'a wrong name still says so');
  assert.deepEqual(read('- Filter ToolCards: "job" == "Garden"', '### For each row in Tools', '- Tools[index].job = "x"'), []);
});
