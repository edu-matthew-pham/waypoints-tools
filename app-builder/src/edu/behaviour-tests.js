// Behaviour tests for App Builder steps (issue log 26; Project doc claude/handoff-behaviour-tests.md, 21 Dec 2026).
// A step's text rules check what the sheet *says*; a behaviour test checks what the app *does*, so any route that works
// passes and the right text in the wrong place fails. Each test runs the app from a fresh start in its own Runtime:
// never the student's running app, never their remembered data (an in-memory store), random seeded, sound, embeds,
// dialogs and downloads off.
//
// The format (a ```test block in a lesson, under the step or task it checks; no # headings, since lesson files are
// split on them):
//
//   Test: Reset sets the glasses back to 0
//   - Click AddButton 3 times
//   - Click ResetButton
//   Expect:
//   - glasses == 0
//   - The screen shows "0 of 8"
//
// Steps:  Click X · Click X 3 times · Click X row 2 (from 0) · Click X copy 1 (from 0) · Drag X to Y · Drag X copy 1 to Y copy 0 · Type "text" in X · Type "5" in X row 0 price (a cell people can change) · Switch X on|off · Choose "a" in X · Tick "a" in X · Untick "a" in X ·
//         Sim sends period 2.01 (an Embed's page sending a value) · Wait 2 seconds · Press Space (a key: Space, Enter, ArrowUp, A …) · Close and reopen the app · Do: <any App Builder action, as the Text view writes it>, to change
//         the data first so a typed-in answer can't pass (Do: Add row to songs: title = "Zed", artist = "Ola", length = 9)
// Expect: an App Builder expression that should be true (glasses == 0, songs[0].title == "Blue Sky", glasses <= goal)
//         · The screen shows "text" · The screen doesn't show "text" · X played 1 time · X is playing · X is not playing
//         · The screen is Details · The background is dark|light · Star has 3 copies
// The prototype's standalone form (# Test name / ## Steps / ## Expect) is read too.
import { Runtime } from '../core/runtime.js';
import { itemText, joinWhens, sheetText } from '../core/sheet-text.js';
import { functionsOf } from '../core/functions.js';
import { allScreensEvents } from '../core/shared.js';
import { matchLine, nameKinds } from '../core/event-text-read.js';
import { menuScreens } from '../core/every-screen.js';
import { ACTIONS } from '../core/catalog.js';

const FRAME = 1000 / 60;
const MAX_WAIT = 120; // seconds a test may wait in app time
const name = (s) => String(s).trim();

// ---------- reading tests ----------
const STEP_FORMS = [
  [/^click (\w+) row (\d+)$/i, (m) => ({ op: 'row', target: m[1], index: +m[2] })],
  [/^click (\w+) copy (\d+)$/i, (m) => ({ op: 'click', target: m[1], times: 1, copy: +m[2] })],
  [/^click (\w+) (\d+) times?$/i, (m) => ({ op: 'click', target: m[1], times: +m[2] })],
  [/^drag (\w+)(?: copy (\d+))? to (\w+)(?: copy (\d+))?$/i, (m) => ({ op: 'drag', target: m[1], copy: +(m[2] || 0), to: m[3], toCopy: +(m[4] || 0) })],
  [/^click (\w+)$/i, (m) => ({ op: 'click', target: m[1], times: 1 })],
  [/^type "(.*)" in(?:to)? (\w+) row (\d+) (\w+)$/i, (m) => ({ op: 'edit', target: m[2], index: +m[3], field: m[4], value: m[1] })],
  [/^type "(.*)" in(?:to)? (\w+)$/i, (m) => ({ op: 'type', target: m[2], value: m[1] })],
  [/^switch (\w+) (on|off)$/i, (m) => ({ op: 'switch', target: m[1], value: m[2].toLowerCase() === 'on' })],
  [/^choose "(.*)" in (\w+)$/i, (m) => ({ op: 'choose', target: m[2], value: m[1] })],
  [/^(un)?tick "(.*)" in (\w+)$/i, (m) => ({ op: 'tick', target: m[3], value: { option: m[2], on: !m[1] } })],
  [/^wait (\d+(?:\.\d+)?) seconds?$/i, (m) => ({ op: 'wait', seconds: Math.min(+m[1], MAX_WAIT) })],
  [/^close and reopen the app$/i, () => ({ op: 'reopen' })],
  [/^press (?:the )?(?:key )?(\S+)(?: key)?$/i, (m) => ({ op: 'press', key: m[1] === 'space' || m[1] === 'Space' ? ' ' : m[1] })],
  [/^do:\s*(.+)$/i, (m) => ({ op: 'do', action: m[1].trim() })],
  [/^(\w+) sends (\w+)(?: =)? (.+)$/i, (m) => ({ op: 'sends', target: m[1], name: m[2], value: /^-?\d+(\.\d+)?$/.test(m[3].trim()) ? +m[3] : m[3].trim().replace(/^"(.*)"$/, '$1') })],
];
const EXPECT_FORMS = [
  [/^the screen shows "(.*)"$/i, (m) => ({ kind: 'shows', value: m[1] })],
  [/^the screen (?:doesn't|does not) show "(.*)"$/i, (m) => ({ kind: 'hides', value: m[1] })],
  [/^(\w+) played (\d+) times?$/i, (m) => ({ kind: 'played', target: m[1], count: +m[2] })],
  [/^(\w+) is (not )?playing$/i, (m) => ({ kind: 'playing', target: m[1], value: !m[2] })],
  [/^the screen is (\w+)$/i, (m) => ({ kind: 'screen', value: m[1] })],
  [/^(\w+) shows "(.*)"$/i, (m) => ({ kind: 'objshows', target: m[1], value: m[2] })], // TotalText shows "25 minutes"
  [/^(\w+) (?:doesn't|does not) show "(.*)"$/i, (m) => ({ kind: 'objhides', target: m[1], value: m[2] })],
  [/^(\w+) has (\d+) cop(?:y|ies)$/i, (m) => ({ kind: 'copies', target: m[1], count: +m[2] })],
  [/^the background is (dark|light)$/i, (m) => ({ kind: 'background', value: m[1].toLowerCase() })],
];
function parseLine(forms, text) {
  for (const [re, make] of forms) { const m = text.match(re); if (m) return { text, ...make(m) }; }
  return null;
}
// One step or one Expect line, read on its own (a how-to's script uses the same lines: edu/howto.js)
export const readStep = (text) => parseLine(STEP_FORMS, name(text));
export const readExpect = (text) => parseLine(EXPECT_FORMS, name(text)) || { text: name(text), kind: 'expr', src: name(text) };

// { tests: [{ name, steps: [{ text, op, ... }], expect: [{ text, kind, ... }] }], errors: [{ line, message }] }
//
// Test data (2.8.0): a test can name its values with {placeholders} and give a table of them, run once per row
// (normal, boundary and invalid data). Each row becomes its own test, named with its values, with group (the
// test's own name), row ({ minutes: "25", … }) and given (the step texts with placeholders, to mark test data).
//   Test: Save adds the minutes
//   - Type "{minutes}" in MinutesInput
//   - Click SaveButton
//   Expect:
//   - minutes == {total}
//   Test data:
//   | minutes | total | kind     |
//   | 25      | 25    | normal   |
//   | abc     | 0     | invalid  |
const cells = (l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
export function parseTests(text) {
  const raw = [], errors = [];
  let cur = null, part = null;
  String(text || '').replace(/\r\n/g, '\n').split('\n').forEach((rawLine, i) => {
    const l = rawLine.trim();
    const line = i + 1;
    if (!l) return;
    let m;
    if ((m = l.match(/^(?:#\s*)?Test:?\s+(.+)$/i)) && !/^Test data:?$/i.test(l) && !l.startsWith('-')) { cur = { name: name(m[1]), line, steps: [], expect: [], data: null, notes: [] }; raw.push(cur); part = 'steps'; return; }
    if ((m = l.match(/^(?:##\s*)?(Steps|Expect|Test data):?$/i))) {
      part = m[1].toLowerCase();
      if (!cur) errors.push({ line, message: `"${l}" comes before any Test: line` });
      else if (part === 'test data') cur.data = { line, columns: null, rows: [] };
      return;
    }
    if (part === 'test data' && cur && l.startsWith('|')) {
      if (/^\|[\s:|-]+\|?$/.test(l)) return; // the |---|---| line under the headings
      const c = cells(l);
      if (!cur.data.columns) cur.data.columns = c;
      else if (c.length !== cur.data.columns.length) errors.push({ line, message: `This row has ${c.length} values, but the table has ${cur.data.columns.length} columns (${cur.data.columns.join(', ')})` });
      else cur.data.rows.push({ line, values: Object.fromEntries(cur.data.columns.map((k, n) => [k, c[n]])) });
      return;
    }
    // Words under a Test: line are its notes: the plan in the student's own words. A test with only notes is a
    // sketch: planned, not run (refine it with steps and Expect lines, or by recording).
    if (!l.startsWith('- ') && cur && part === 'steps' && !cur.steps.length) { cur.notes.push(l); return; }
    if (!l.startsWith('- ')) { errors.push({ line, message: cur ? `I don't understand "${l}". Words go straight under the Test: line; after that, lines start with "- ", Expect:, Test data: or "|"` : `"${l}" comes before any Test: line` }); return; }
    if (!cur) { errors.push({ line, message: `"${l}" comes before any Test: line` }); return; }
    if (part === 'test data') { errors.push({ line, message: 'Test data is a table: a line of column names like | minutes | total |, then one line per row' }); return; }
    (part === 'steps' ? cur.steps : cur.expect).push({ line, body: l.slice(2).trim() });
  });
  const tests = [], sketches = [];
  for (const t of raw) {
    if (!t.steps.length && !t.expect.length && !t.data) { sketches.push({ name: t.name, notes: t.notes, line: t.line }); continue; }
    if (!t.expect.length) errors.push({ line: t.line, message: `Test "${t.name}" has no Expect lines` });
    const rows = t.data?.rows.length ? t.data.rows : [null];
    if (t.data && !t.data.rows.length) errors.push({ line: t.data.line, message: `Test "${t.name}" has a Test data table with no rows` });
    rows.forEach((row, n) => {
      const fill = (body, line) => body.replace(/\{(\w+)\}/g, (all, k) => {
        if (row && k in row.values) return row.values[k];
        if (n === 0) errors.push({ line, message: row ? `There's no column "${k}" in the test data (${t.data.columns.join(', ')})` : `{${k}} needs a Test data table with a "${k}" column` });
        return all;
      });
      const test = { name: row ? `${t.name} (${Object.entries(row.values).map(([k, v]) => `${k} ${v}`).join(', ')})` : t.name, steps: [], expect: [], notes: t.notes };
      if (row) Object.assign(test, { group: t.name, row: row.values, columns: t.data.columns });
      for (const s of t.steps) {
        const body = fill(s.body, s.line);
        const st = parseLine(STEP_FORMS, body);
        if (st) test.steps.push({ ...st, given: s.body });
        else if (n === 0) errors.push({ line: s.line, message: `Unknown step "${body}". Steps: Click X, Click X 3 times, Click X row 0, Click X copy 0, Type "…" in X, Type "…" in X row 0 column, Switch X on, Choose "…" in X, Tick "…" in X, Wait 2 seconds, Press Space, Close and reopen the app, Do: <action>, Sim sends period 2.01` });
      }
      for (const e of t.expect) { const body = fill(e.body, e.line); test.expect.push({ ...(parseLine(EXPECT_FORMS, body) || { text: body, kind: 'expr', src: body }), given: e.body }); }
      tests.push(test);
    });
  }
  return { tests, errors, sketches };
}

// ---------- describing what ran ----------
// event id -> how the sheet text writes its "when" path: "when AddButton is clicked > when Glasses < Goal", "… > else"
// roots: event id -> the id of the top-level event it sits under (a function's events have none: a call runs them
// for the event that called it)
export function eventLabels(project, roots = new Map()) {
  const labels = new Map();
  const screens = project.screens || [];
  const walk = (evs, path) => {
    let prev = null;
    for (const ev of evs || []) {
      if (ev.comment != null) continue;
      const conds = joinWhens(ev, (ev.conds || []).map((c) => 'when ' + itemText('cond', c, screens)));
      const otherwise = prev ? `else (not ${prev})` : 'else'; // an Else says what it's the else of
      const here = [...(ev.else ? [otherwise] : []), ...(conds ? [conds] : [])].join(' and ') || 'always';
      if (!ev.else) prev = conds || 'always';
      const p = [...path, here];
      labels.set(ev.id, p.join(' > '));
      if (root !== null) roots.set(ev.id, root ?? ev.id);
      const was = root;
      if (root === undefined) root = ev.id;
      walk(ev.children, p);
      root = was;
    }
  };
  let root;
  walk(allScreensEvents(project), []);
  root = null;
  for (const f of functionsOf(project)) walk(f.events, [`function ${f.name}`]);
  root = undefined;
  for (const s of screens) walk(s.events, []);
  return labels;
}

export const show = (v) => (Array.isArray(v) ? `${v.length} ${v.length === 1 ? 'item' : 'items'}` : typeof v === 'string' ? JSON.stringify(v) : v === undefined ? 'nothing' : JSON.stringify(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function changes(before, after) {
  const out = [];
  for (const [k, b] of Object.entries(after)) {
    const a = before[k];
    if (same(a, b)) continue;
    if (Array.isArray(b) && Array.isArray(a) && b.length !== a.length) {
      const d = b.length - a.length;
      out.push(`${k}: ${d > 0 ? `${d} added` : b.length ? `${-d} removed` : 'emptied'} (${show(a)} → ${show(b)})`);
    } else if (Array.isArray(b) && Array.isArray(a)) out.push(`${k}: ${b.length === 1 ? 'its item' : `its ${b.length} items`} changed`);
    else out.push(`${k}: ${show(a)} → ${show(b)}`);
  }
  return out;
}
const texts = (rt) => Object.fromEntries(rt.allInstances.filter((i) => typeof i.props?.text === 'string' && i.kind !== 'input').map((i) => [`${i.object}${rt.instancesOf(i.object).length > 1 ? '#' + i.id : ''} text`, i.props.text]));
const visibleTexts = (rt) => { // not what was typed, but what a form says to fix under it is
  const seen = rt.allInstances.filter((i) => rt.isEffectivelyVisible(i));
  return [...seen.filter((i) => i.kind !== 'input' && typeof i.props?.text === 'string').map((i) => i.props.text), ...seen.map((i) => i.problem).filter(Boolean)];
};

// Seeded random (mulberry32), so a test that rolls dice gets the same rolls every run.
function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A how-to's steps are strict: a choice or a row the app doesn't have right now is a mistake, not something to skip
function offers(rt, inst, s) {
  const want = s.op === 'tick' ? s.value.option : s.value;
  const names = (t) => String(t || '').split(',').map((x) => x.trim()).filter(Boolean);
  const has = !['choose', 'tick'].includes(s.op) ? null : inst.kind === 'dropdown' || inst.kind === 'ticklist' ? rt.optionsOf(inst)
    : inst.kind === 'tabs' ? names(inst.props.tabs) : inst.kind === 'menu' ? menuScreens(rt.project, inst.props).map((x) => x.name) : null;
  if (has && !has.map(String).includes(String(want))) throw new Error(`${s.target} has no "${want}". It has: ${has.join(', ') || 'nothing yet'}`);
  if (s.op === 'edit' && !rt.editBoxesOf(inst)[s.field]) throw new Error(`People can't change ${s.field} in ${s.target}. ${Object.keys(rt.editBoxesOf(inst)).length ? `They can change: ${Object.keys(rt.editBoxesOf(inst)).join(', ')}` : 'Choose the columns they can change in its Properties'}`);
  if (s.op === 'row' || s.op === 'edit') { const n = rt.viewItems(inst)?.length ?? 0; if (s.index >= n) throw new Error(`${s.target} has no row ${s.index}. ${n ? `Its rows are 0 to ${n - 1}` : 'It has no rows yet'}`); }
}

class TooLong extends Error {}
// "when A" and "when A > when B" both ran: say only the deeper one
const deepest = (list) => list.filter((l) => !list.some((o) => o !== l && o.startsWith(l + ' > ')));

// Run one test on a project. Returns { name, pass, steps: [{ text, screen, goes, ran: [labels], changes, error }],
// expect: [{ text, pass, actual, message }], error }
export function runTest(project, test, { budgetMs = 2000, seed = 1, inspect = null } = {}) { // inspect(rt, plays): the app as the test leaves it (tools/draft-tests.mjs)
  const roots = new Map();
  const labels = eventLabels(project, roots);
  // the data flow (edu/data-flow.js): for each top-level event that ran, what started it, what it read and what it
  // wrote. Recorded only while the app runs a step or a frame, not while the test changes data or checks results.
  const flow = new Map();
  let rec = false, cur = null, buf = null, via = null;
  let stepWrites = null; // texts the user's own step set, changed or not (Reset that sets the same text again shows it)
  const proc = (id) => {
    if (!flow.has(id)) flow.set(id, { id, label: labels.get(id), from: new Set(), reads: new Set(), writes: new Set() });
    return flow.get(id);
  };
  const key = (o, p) => (p ? `${o}.${p}` : o);
  const trace = {
    onEventCheck: (id) => { if (rec && roots.get(id) === id) buf = new Set(); }, // a top-level event's conditions are read before it runs
    onEventRan: (id) => {
      if (!rec || roots.get(id) !== id) return;
      cur = proc(id);
      for (const r of buf || []) cur.reads.add(r);
      buf = null;
      if (via) cur.from.add(`${via.op}:${via.target ?? ''}`); // click:SaveButton, type:MinutesInput, press: …
    },
    onRead: (o, p) => { if (rec) (buf || cur?.reads)?.add(key(o, p)); },
    onWrite: (o, p) => { if (rec) cur?.writes.add(key(o, p)); if (via && p === 'text') stepWrites?.add(o); },
  };
  const recording = (fn, step = null) => {
    rec = true; cur = null; buf = null; via = step;
    try { return fn(); } finally { rec = false; cur = null; buf = null; via = null; }
  };
  const saved = new Map(); // the in-memory "Remember between visits"
  const store = { load: (k) => (saved.has(k) ? structuredClone(saved.get(k)) : undefined), save: (k, v) => (v === undefined ? saved.delete(k) : saved.set(k, structuredClone(v))) };
  const plays = {};
  let sink = null; // where onEventRan writes: the step's own events, or a frame's
  const t0 = Date.now();
  const noop = () => {};
  const make = () => {
    const rt = new Runtime(structuredClone(project), {
      store, random: seeded(seed), clock: () => new Date(2027, 1, 1, 9, 0, 0),
      hooks: { ...trace, onEventRan: (id) => { sink?.push(id); trace.onEventRan(id); }, synth: noop, sendToEmbed: noop, toast: noop, dialog: noop, download: noop, openLink: noop, classify: noop,
        runCode: ({ name }) => rt.reportError(null, `Tests can't run code, so ${name} never finishes here. Use Try it beside the code`) },
    });
    const media = rt.media.bind(rt);
    rt.media = (inst, op) => { if (op === 'play') { plays[inst.object] = (plays[inst.object] || 0) + 1; if (rec) cur?.writes.add(key(inst.object, 'play')); } return media(inst, op); };
    return rt;
  };
  // One animation frame, as the player runs it; returns the events that ran in it
  const frame = (rt, ms = FRAME) => {
    if (Date.now() - t0 > budgetMs) throw new TooLong();
    const got = [], was = sink;
    sink = got;
    try {
      recording(() => {
        if (rt.hasTimers) rt.advance(ms);
        if (rt.needsTick) rt.tick();
      });
    } finally { sink = was; }
    return got;
  };
  const result = { name: test.name, group: test.group ?? test.name, row: test.row ?? null, columns: test.columns ?? null, pass: false, steps: [], expect: [], error: null, flow: [] };
  let rt;
  try {
    rt = make();
    recording(() => rt.start());
    let last = frame(rt); // events that run every frame anyway (Every tick, a true condition) aren't news
    for (const s of test.steps) {
      const before = { ...rt.watch().vars, ...texts(rt) };
      const playsBefore = { ...plays };
      stepWrites = new Set();
      const screen = rt.screen?.name;
      const errs = rt.errors.length;
      const quiet = new Set(last), acted = [], framed = [];
      const act = (fn, user = true) => { sink = acted; try { if (user) recording(fn, s); else fn(); } finally { sink = null; } last = frame(rt); framed.push(...last); };
      let error = null;
      const one = () => {
        const all = rt.instancesOf(s.target);
        if (!all.length) throw new Error(`There's no ${s.target} on the ${rt.screen?.name} screen`);
        const inst = all[s.copy || 0];
        if (!inst) throw new Error(`There are only ${all.length} copies of ${s.target}`);
        if (!rt.isEffectivelyVisible(inst)) throw new Error(`${s.target} is hidden, so it can't be used`);
        if (inst.props.disabled) throw new Error(`${s.target} is turned off, so it can't be used`);
        if (s.strict || s.op === 'edit') offers(rt, inst, s);
        return inst;
      };
      try {
        if (s.op === 'click') for (let n = 0; n < s.times; n++) act(() => rt.click(one().id));
        else if (s.op === 'drag') {
          const inst = one(), to = rt.instancesOf(s.to)[s.toCopy];
          if (!rt.dragMode(inst)) throw new Error(`${s.target} can't be dragged: give it the Draggable behaviour`);
          if (!to) throw new Error(`There's no ${s.to}${s.toCopy ? ` copy ${s.toCopy}` : ''} on the ${rt.screen?.name} screen`);
          if (!rt.dropTargets(inst.id).includes(to)) throw new Error(`${s.target} can't be dropped on ${s.to}`);
          act(() => rt.dropOnto(inst.id, to.id));
        }
        else if (s.op === 'point') { // a how-to's "Point to X": nothing happens, but it has to be there to point at
          const inst = rt.instancesOf(s.target)[s.copy || 0];
          if (!inst) throw new Error(`There's no ${s.target} on the ${rt.screen?.name} screen`);
          if (!rt.isEffectivelyVisible(inst)) throw new Error(`${s.target} is hidden, so nobody can see it`);
        }
        else if (s.op === 'row') act(() => rt.itemClick(one().id, s.index));
        else if (s.op === 'edit') act(() => rt.userChange(one().id, { edit: { row: s.index, field: s.field, text: s.value } }));
        else if (s.op === 'type') act(() => (one().kind === 'table' ? rt.userChange(one().id, s.value) : rt.typeInto(one().id, s.value)));
        else if (s.op === 'switch' || s.op === 'choose' || s.op === 'tick') act(() => rt.userChange(one().id, s.value));
        else if (s.op === 'wait') for (let n = Math.round(s.seconds * 60); n > 0; n--) { last = frame(rt); framed.push(...last); }
        else if (s.op === 'sends') { const inst = one(); act(() => rt.embedMessage(inst.id, s.name, s.value)); }
        else if (s.op === 'press') act(() => { rt.key(s.key, true); rt.key(s.key, false); });
        else if (s.op === 'reopen') { rt = make(); recording(() => rt.start()); last = frame(rt); }
        else if (s.op === 'do') {
          const r = matchLine('act', s.action, nameKinds(project, { screen: rt.screen }));
          if (r.error) throw new Error(`I can't read "${s.action}": ${r.error}`);
          act(() => ACTIONS[r.item.type].run(rt, { picked: new Map(), loop: [], clicked: null, fn: null }, r.item), false); // the test's own change: not the app's flow
        }
      } catch (e) {
        if (e instanceof TooLong) throw e;
        error = e.message;
      }
      const after = { ...rt.watch().vars, ...texts(rt) };
      const appErrors = rt.errors.slice(errs).map((e) => e.message);
      // the same, as values for the test table and step flow (edu/data-flow.js): data that changed, what's shown
      const vars = new Set(Object.keys(rt.watch().vars));
      const diff = Object.keys(after).filter((k) => !same(before[k], after[k])).map((k) => ({ name: k, from: before[k], to: after[k] }));
      const played = Object.keys(plays).filter((k) => plays[k] > (playsBefore[k] || 0));
      const shownNow = diff.filter((d) => !vars.has(d.name)).map((d) => ({ ...d, name: d.name.replace(/ text$/, '') }));
      for (const o of stepWrites) if (!shownNow.some((d) => d.name === o)) { const t = rt.instancesOf(o)[0]?.props?.text; if (typeof t === 'string') shownNow.push({ name: o, from: t, to: t }); }
      stepWrites = null;
      result.steps.push({
        given: s.given ?? s.text, data: diff.filter((d) => vars.has(d.name)), shown: shownNow, played,
        text: s.text, op: s.op, screen, goes: rt.screen?.name !== screen ? rt.screen?.name : null,
        ran: deepest([...new Set([...acted, ...framed.filter((id) => !quiet.has(id))].map((id) => labels.get(id)).filter(Boolean))]), changes: changes(before, after),
        error: error || (appErrors.length ? appErrors.join('; ') : null),
      });
      if (error) break; // the rest of the test can't mean anything
    }
    if (inspect) inspect(rt, plays);
    result.expect = test.expect.map((e) => check(rt, e, plays));
  } catch (e) {
    result.error = e instanceof TooLong ? 'This took too long to run. Is something waiting or looping a lot?' : e.message;
  }
  result.pass = !result.error && result.steps.every((s) => !s.error) && result.expect.length > 0 && result.expect.every((x) => x.pass);
  result.flow = [...flow.values()].map((f) => ({ ...f, from: [...f.from], reads: [...f.reads], writes: [...f.writes] }));
  return result;
}

// Dark or light, for "The background is dark": a colour code by its brightness, a name by a short list of dark names
const DARK_NAMES = new Set('black navy darkblue midnightblue darkgreen maroon darkred indigo purple dimgray dimgrey slategray slategrey rebeccapurple darkviolet teal olive brown firebrick sienna forestgreen seagreen royalblue steelblue crimson darkslategray darkslategrey darkolivegreen'.split(' '));
export function isDark(c) {
  const s = String(c).trim().toLowerCase().replace(/\s+/g, '');
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (m) {
    const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    return 0.299 * r + 0.587 * g + 0.114 * b < 128;
  }
  return DARK_NAMES.has(s);
}

const CMP = /^(.+?)\s*(==|!=|<=|>=|<|>|=)\s*(.+)$/;
function check(rt, e, plays) {
  const ctx = { picked: new Map(), loop: [], clicked: null, fn: null };
  try {
    if (e.kind === 'shows' || e.kind === 'hides') {
      const hit = visibleTexts(rt).find((t) => t.includes(e.value));
      const found = hit !== undefined;
      const pass = e.kind === 'shows' ? found : !found;
      return { text: e.text, pass, actual: hit ?? null, message: pass ? '' : e.kind === 'shows' ? `Nothing on the screen shows "${e.value}"` : `The screen still shows "${e.value}"` };
    }
    if (e.kind === 'objshows' || e.kind === 'objhides') {
      const insts = rt.instancesOf(e.target);
      if (!insts.length) return { text: e.text, pass: false, actual: null, message: `There's no ${e.target} on this screen` };
      const seen = insts.filter((i) => rt.isEffectivelyVisible(i) && typeof i.props?.text === 'string').flatMap((i) => (i.problem ? [i.props.text, i.problem] : [i.props.text]));
      const found = seen.some((t) => t.includes(e.value));
      const pass = e.kind === 'objshows' ? found : !found;
      const now = seen.length ? seen.map((t) => JSON.stringify(t)).join(', ') : 'nothing (hidden)';
      return { text: e.text, pass, actual: seen[0] ?? null, message: pass ? '' : e.kind === 'objshows' ? `${e.target} shows ${now} (should show "${e.value}")` : `${e.target} still shows "${e.value}"` };
    }
    if (e.kind === 'copies') {
      const n = rt.instancesOf(e.target).length;
      return { text: e.text, pass: n === e.count, actual: n, message: n === e.count ? '' : `${e.target} has ${n} ${n === 1 ? 'copy' : 'copies'} (should be ${e.count})` };
    }
    if (e.kind === 'screen') {
      const now = rt.screen?.name;
      return { text: e.text, pass: now === e.value, actual: now, message: now === e.value ? '' : `The app is on the ${now} screen (should be ${e.value})` };
    }
    if (e.kind === 'background') {
      const dark = rt.background ? isDark(rt.background) : false; // as designed: the light theme
      const pass = (e.value === 'dark') === dark;
      return { text: e.text, pass, actual: rt.background, message: pass ? '' : `The background is ${dark ? 'dark' : 'light'} (should be ${e.value})` };
    }
    if (e.kind === 'played') {
      const n = plays[e.target] || 0;
      return { text: e.text, pass: n === e.count, actual: n, message: n === e.count ? '' : `${e.target} played ${n} ${n === 1 ? 'time' : 'times'} (should be ${e.count})` };
    }
    if (e.kind === 'playing') {
      const inst = rt.instancesOf(e.target)[0];
      if (!inst) return { text: e.text, pass: false, actual: null, message: `There's no ${e.target}` };
      const on = !!inst.props.playing;
      return { text: e.text, pass: on === e.value, actual: on, message: on === e.value ? '' : `${e.target} is ${on ? 'still playing' : 'not playing'}` };
    }
    const pass = rt.evalExpr(`if(${e.src}, 1, 0)`, ctx) === 1; // App Builder's own compare (comparisons live in if())
    const m = e.src.match(CMP);
    if (pass) { let actual = true; try { if (m) actual = rt.evalExpr(m[1], ctx); } catch { /* keep true */ } return { text: e.text, pass, actual, message: '' }; }
    if (!m) return { text: e.text, pass, actual: false, message: `This isn't true yet: ${e.src}` };
    const left = rt.evalExpr(m[1], ctx);
    const want = m[2] === '==' || m[2] === '=' ? show(rt.evalExpr(m[3], ctx)) : m[2] === '!=' ? `anything but ${show(rt.evalExpr(m[3], ctx))}` : `${m[2]} ${m[3].trim()}`;
    return { text: e.text, pass, actual: left, message: `${m[1].trim()} is ${show(left)} (should be ${want})` };
  } catch (err) {
    return { text: e.text, pass: false, actual: null, message: err.message };
  }
}

export const runTests = (project, tests, opts) => tests.map((t) => runTest(project, t, opts));
export const allPass = (results) => results.length > 0 && results.every((r) => r.pass);

// What a student sees on Check my work for a failing test: what happened, and which events ran (issue log 26
// decision 3). Steps that changed nothing and ran nothing are the commonest slip, so they always say so.
export function explain(result) {
  const lines = [];
  if (result.error) return [result.error];
  for (const s of result.steps) {
    if (s.error) { lines.push(`${s.text}: ${s.error}`); continue; }
    if (s.op === 'do') { lines.push(`First the test changed the data: ${s.text.replace(/^do:\s*/i, '')}${s.changes.length ? ` (${s.changes.join(', ')})` : ''}`); continue; }
    if (s.op === 'wait' || s.op === 'reopen') { if (s.changes.length) lines.push(`${s.text}: ${s.changes.join(', ')}`); continue; }
    if (s.op === 'type' && !s.ran.length && !s.changes.length) continue; // typing alone usually runs nothing: not news
    const where = s.ran.length ? `ran ${s.ran.map((r) => `"${r}"`).join(', ')}` : 'no event ran';
    lines.push(`${s.text}: ${where}${s.changes.length ? `. Changed ${s.changes.join(', ')}` : '. Nothing changed'}${s.goes ? `. Went to ${s.goes}` : ''}`);
  }
  for (const x of result.expect) if (!x.pass) lines.push(x.message);
  return lines;
}

// ---------- tests in a lesson ----------
// The ```test blocks of a lesson, by the key App Builder's tutorial gives each step or task (tutorial.js parseLesson:
// step-<section>, or step-<section>#t<n> when a step has two or more ### tasks). A block belongs to the section or
// task it sits in.
const TEST_RE = /^```test[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm;
export const stripTests = (text) => String(text).replace(/^```test[ \t]*\n[\s\S]*?\n```[ \t]*$\n?/gm, '');
export function lessonTests(raw) {
  raw = String(raw).replace(/\r\n/g, '\n');
  const fm = raw.match(/^---\n[\s\S]*?\n---\n?/);
  const rest = (fm ? raw.slice(fm[0].length) : raw)
    .replace(/^```code[ \t]+[\w.\-/]+#[\w-]+[ \t]*\n[\s\S]*?\n```[ \t]*$\n?/gm, '')
    .replace(/^```teacher[ \t]*\n[\s\S]*?\n```[ \t]*$\n?/gm, '');
  const out = [];
  let sec = 0;
  for (const chunk of rest.split(/^## /m).slice(1)) {
    sec++;
    const body = chunk.replace(/```step[ \t]*\n[\s\S]*?\n```[ \t]*\n?/, '');
    const parts = body.split(/^### /m);
    const lead = parts.shift();
    const add = (key, text) => {
      const blocks = [...text.matchAll(TEST_RE)].map((m) => m[1]);
      if (!blocks.length) return;
      const parsed = blocks.map(parseTests);
      out.push({ key, tests: parsed.flatMap((p) => p.tests), errors: parsed.flatMap((p) => p.errors) });
    };
    if (parts.length >= 2) {
      add(`step-${sec}#t1`, lead + parts[0]); // tests before the first ### belong to the first task
      parts.slice(1).forEach((p, n) => add(`step-${sec}#t${n + 2}`, p));
    } else add(`step-${sec}`, body);
  }
  return out;
}

// The text lesson checks read (2.8.1): the app's sheet text, then one line per test the student wrote in the Tests
// tab: "test: Save adds the minutes (passes)", "(fails)", or "(planned)" for a sketch. An app with no tests reads
// exactly as sheetText, so every check that was written before tests existed reads the same.
export function checkText(project) {
  const text = sheetText(project);
  const own = String(project?.tests || '');
  if (!own.trim()) return text;
  const { tests, sketches } = parseTests(own);
  const { tests: _t, ...app } = project;
  let results = [];
  try { results = runTests(app, tests); } catch { results = tests.map((t) => ({ name: t.name, pass: false })); }
  const lines = [...results.map((r) => `test: ${r.name} (${r.pass ? 'passes' : 'fails'})`), ...sketches.map((k) => `test: ${k.name} (planned)`)];
  return lines.length ? text + '\n' + lines.join('\n') : text;
}
