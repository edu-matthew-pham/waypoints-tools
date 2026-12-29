// Online data (plans/online-data-plan.md): a table that reads a Google Sheet. The sheet is made up and Google is a
// stand-in (online-google.js), so nothing here goes online.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readSheetLink, readFormLink, sheetAddress, readAnswer, rowsFor, checkSheet, suggestFields, unfilledFields, useSource, isOnline } from '../src/core/online-source.js';
import { OnlineData, askSheet, canAsk, stateText, clockText, forgetCopies } from '../src/online-loader.js';
import { Runtime } from '../src/core/runtime.js';
import { keepSources, withoutExamples, withoutAddresses } from '../src/core/online-source.js';
import { encodePlay, decodeApp } from '../src/core/share-link.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { buildCreatePrompt } from '../src/core/ai-prompt.js';
import { buildAppSpec, buildHandoffPrompt } from '../src/core/spec-export.js';
import { sheetText } from '../src/core/sheet-text.js';
import { usedExtensions, EXTENSION_LIST } from '../src/core/extensions.js';
import { renameField, renameVariable } from '../src/core/rename.js';
import { makeBackup, parseBackup } from '../src/core/export.js';
import { tryApp } from '../src/core/try-app.js';
import { checkProject, scopeFor } from '../src/core/project.js';
import { ACTIONS, CONDITIONS, defaultParams, tablesFor } from '../src/core/catalog.js';
import { SHEET, LINK, HEADINGS, ROWS, fixtures, answer, problemAnswer } from './online-google.js';

const code = (want) => (e) => e.code === want;
const fields = ['date', 'team', 'against', 'place', 'start'].map((name) => ({ name, type: 'text' }));
const source = { kind: 'google-sheet', id: SHEET, gid: '7', columns: { date: 'Date', team: 'Team', against: 'Playing against', place: 'Place', start: 'Start' } };
const table = (extra = {}) => ({ name: 'Fixtures', table: { fields: structuredClone(fields) }, value: [{ date: '2027-01-01', team: 'Example', against: 'Example', place: '', start: '' }], source: structuredClone(source), ...extra });
const app = (v = table()) => ({ name: 'Club fixtures', variables: [v], screens: [{ id: 's1', name: 'Home', objects: [
  { name: 'Search', kind: 'input', instances: [{ id: 'search', x: 0, y: 0, w: 200, h: 40 }] },
  { name: 'FixtureList', kind: 'table', instances: [{ id: 'list', x: 0, y: 60, w: 300, h: 200, source: 'Fixtures' }] },
], events: [{ id: 'e1', else: false, conds: [{ type: 'onChanged', target: 'Search' }], actions: [{ type: 'filterView', target: 'FixtureList', field: '"any"', op: 'contains', value: 'Search.text' }], children: [] }] }] });

// Google's stand-in: each answer in turn (the last one repeats). A string is a good answer, a number an error page.
function google(...answers) {
  const asked = [];
  const fetch = async (url, opts) => {
    asked.push({ url, opts });
    const a = answers.length > 1 ? answers.shift() : answers[0];
    if (a === 'never') return new Promise((_, no) => opts.signal.addEventListener('abort', () => no(new Error('aborted'))));
    if (a === 'refused') throw new TypeError('Failed to fetch');
    return typeof a === 'number' ? { ok: false, status: a, text: async () => '' } : { ok: true, status: 200, text: async () => a };
  };
  return { fetch, asked };
}
const memory = () => { const m = new Map(); return { m, load: (k) => structuredClone(m.get(k)), save: (k, v) => { if (v === undefined) m.delete(k); else m.set(k, structuredClone(v)); } }; };
async function run(g, { store = memory(), project = app(), at = 1000, ask = () => true, wait } = {}) {
  const seen = [], online = new OnlineData({ store, fetch: g.fetch, ask, wait, now: () => at, onState: (n, s) => seen.push(s.phase) });
  const rt = new Runtime(online.prepare(project));
  rt.start(); online.begin(rt, project);
  const before = structuredClone(rt.globals.get('Fixtures'));
  await online.refresh('Fixtures'); // the one already on its way
  return { online, rt, seen, store, before, rows: () => rt.globals.get('Fixtures') };
}
const LOADED = [
  { date: '2027-02-13', team: 'Blue', against: 'Riverbend', place: 'Oval 1', start: '9:30' },
  { date: '2027-02-13', team: 'Gold', against: 'Hilltop', place: 'Oval 2', start: '11:00' },
  { date: '2027-02-27', team: 'Gold', against: 'Riverbend', place: 'Oval 1', start: '' },
];

test('a link: the address bar’s and Share’s, but not Publish to web, a form, another site or words', () => {
  assert.deepEqual(readSheetLink(LINK), { id: SHEET, gid: '7' });
  assert.deepEqual(readSheetLink(`  https://docs.google.com/spreadsheets/d/${SHEET}/edit?usp=sharing `), { id: SHEET });
  assert.deepEqual(readSheetLink(`https://docs.google.com/spreadsheets/u/1/d/${SHEET}/edit?gid=12#gid=12`), { id: SHEET, gid: '12' });
  for (const bad of ['', 'my sheet', 'https://docs.google.com/spreadsheets/d/e/2PACX-1vMadeUpMadeUpMadeUp/pubhtml', 'https://docs.google.com/forms/d/madeupmadeupmadeupmadeup/edit',
    `https://docs.google.com.example.com/spreadsheets/d/${SHEET}/edit`, `http://docs.google.com/spreadsheets/d/${SHEET}/edit`]) assert.throws(() => readSheetLink(bad), code('link'), bad);
});

test('a form’s link: one people fill in, not its editing page', () => {
  assert.ok(readFormLink('https://forms.gle/MadeUp123'));
  assert.ok(readFormLink('https://docs.google.com/forms/d/e/madeup/viewform?usp=header'));
  for (const bad of ['', 'https://forms.gle/', 'https://docs.google.com/forms/d/madeup/edit', LINK, 'javascript:alert(1)']) assert.equal(readFormLink(bad), null, bad);
});

test('the address asks for headings and one row more than the most, and names the tab only if the link did', () => {
  const q = new URL(sheetAddress(source)).searchParams;
  assert.equal(q.get('gid'), '7'); assert.equal(q.get('headers'), '1'); assert.equal(q.get('tq'), 'select * limit 1001');
  assert.equal(new URL(sheetAddress({ id: SHEET })).searchParams.has('gid'), false);
});

test('Google’s answer: dates and times as App Builder writes them, empty columns and rows left out', () => {
  const a = readAnswer(fixtures({ rows: [...ROWS, ['', '', '', '', '']] }));
  assert.deepEqual(a.columns.map((c) => c.heading), HEADINGS);
  assert.deepEqual(a.columns.map((c) => c.blanks), [0, 0, 0, 0, 1]);
  assert.deepEqual(a.columns[4].first, ['9:30', '11:00']);
  assert.equal(a.rows.length, 3);
  assert.deepEqual(rowsFor(a, source, fields), LOADED);
  const kinds = readAnswer(answer({ cols: ['datetime', 'datetime', 'number', 'boolean', 'timeofday'].map((type, i) => ({ label: 'c' + i, type })),
    rows: [{ c: [{ v: 'Date(2027,0,5,14,5,0)' }, { v: 'Date(1899,11,30,9,30,0)' }, { v: 5, f: '$5.00' }, { v: false, f: 'FALSE' }, { v: [9, 5, 7, 0] }] }] }));
  assert.deepEqual(kinds.rows[0].map((c) => c.text), ['2027-01-05 14:05', '9:30', '$5.00', 'FALSE', '9:05:07']);
});

test('a number field gets the number, a text field gets what the sheet shows', () => {
  const a = readAnswer(answer({ cols: [{ label: 'Cost', type: 'number' }, { label: 'Note', type: 'string' }], rows: [{ c: [{ v: 5, f: '$5.00' }, { v: 'x' }] }, { c: [null, { v: 'y' }] }] }));
  const get = (type) => rowsFor(a, { columns: { cost: 'Cost' } }, [{ name: 'cost', type }, { name: 'extra', type: 'text' }]);
  assert.deepEqual(get('number'), [{ cost: 5, extra: '' }, { cost: null, extra: '' }]); // an empty cell is a blank, not 0
  assert.deepEqual(get('text')[0], { cost: '$5.00', extra: '' });
});

test('columns are found by heading, wherever they are; one that’s gone or there twice says so', () => {
  const moved = readAnswer(fixtures({ headings: ['Start', 'playing  against', 'Team', 'Date', 'Place'], rows: [[[9, 30, 0], 'Riverbend', 'Blue', '2027-02-13', 'Oval 1']] }));
  assert.deepEqual(rowsFor(moved, source, fields), [LOADED[0]]);
  assert.throws(() => rowsFor(readAnswer(fixtures({ headings: ['Date', 'Team', 'Opponent', 'Place', 'Start'] })), source, fields), (e) => e.code === 'heading' && /“Playing against”/.test(e.message));
  assert.throws(() => rowsFor(readAnswer(fixtures({ headings: ['Date', 'Team', 'Playing against', 'Team', 'Start'] })), source, fields), code('twice'));
});

test('more than 1,000 rows: the first 1,000', () => {
  const a = readAnswer(answer({ cols: [{ label: 'N', type: 'number' }], rows: Array.from({ length: 1001 }, (_, v) => ({ c: [{ v }] })) }));
  assert.equal(a.rows.length, 1000); assert.equal(a.more, true);
});

test('setup stops for a form’s answers, no headings, or a heading twice', () => {
  const check = (headings, rows = []) => () => checkSheet(readAnswer(fixtures({ headings, rows })));
  assert.doesNotThrow(check(HEADINGS, ROWS));
  assert.throws(check(['Timestamp', 'Team']), code('answers'));
  assert.throws(check(['Team', 'Email Address']), code('answers'));
  const proto = (headings) => () => checkSheet(readAnswer(fixtures({ headings, rows: [] })), { prototype: true });
  assert.doesNotThrow(proto(['Timestamp', 'Team']), 'a prototype can use a form’s answers');
  assert.throws(proto(['Timestamp', 'Email Address', 'Team']), code('emails'), 'but never collected email addresses');
  assert.throws(proto(['Timestamp', 'Team', 'Team']), code('twice'));
  assert.throws(check([]), code('empty'));
  assert.throws(check(['Team', 'team ']), code('twice'));
});

test('field names: the table’s own where they fit, new ones made from the heading', () => {
  const names = (v, a = readAnswer(fixtures())) => suggestFields(a, v).map((c) => c.name);
  assert.deepEqual(names(table({ source: undefined })), ['date', 'team', 'against', 'place', 'start']);
  assert.deepEqual(names({ name: 'New', table: { fields: [{ name: 'name', type: 'text' }] }, value: [] }), ['date', 'team', 'playingAgainst', 'place', 'start']);
  const v = table(); v.source.columns = { ...source.columns, venue: 'Place' }; delete v.source.columns.place; v.table.fields[3].name = 'venue';
  assert.equal(names(v)[3], 'venue', 'already matched: kept');
  assert.deepEqual(names({ name: 'T', table: { fields: [] }, value: [] }, readAnswer(fixtures({ headings: ['Round', '1st', 'A b', 'a-b'] }))), ['round2', 'n1st', 'aB', 'aB2']);
});

test('using a sheet keeps the example rows and unmatched fields, and stops Remember', () => {
  const v = table({ source: undefined, remember: true }); v.table.fields.push({ name: 'notes', type: 'text' }); v.value[0].notes = 'hi';
  const chosen = suggestFields(readAnswer(fixtures()), v);
  assert.deepEqual(unfilledFields(v, chosen).map((f) => f.name), ['notes']);
  useSource(v, { sheet: { id: SHEET, gid: '7' }, chosen });
  assert.deepEqual(v.source, source); assert.ok(isOnline(v)); assert.equal('remember' in v, false);
  const w = table(); useSource(w, { sheet: { id: SHEET }, chosen, prototype: true }); assert.equal(w.source.prototype, true);
  assert.equal(v.value[0].team, 'Example'); assert.equal(v.table.fields.at(-1).name, 'notes');
});

test('rows arrive: the table is empty first, never showing the example rows, then it’s the sheet’s', async () => {
  const g = google(fixtures()), r = await run(g);
  assert.deepEqual(r.before, []);
  assert.deepEqual(r.rows(), LOADED);
  assert.deepEqual(r.seen, ['loading', 'loaded']);
  assert.equal(g.asked.length, 1); assert.equal(g.asked[0].opts.credentials, 'omit');
  assert.equal(stateText('Fixtures', { phase: 'loading' }), 'Getting the fixtures…');
});

test('a search stays on through a refresh; the clicked row stays only if the rows are the same', async () => {
  const more = [...ROWS, ['2027-03-06', 'Blue', 'Riverbend', 'Away', [10, 0, 0]]];
  const r = await run(google(fixtures(), fixtures(), fixtures({ rows: more })));
  const list = r.rt.byId.get('list'), shown = () => r.rt.viewItems(list).length;
  r.rt.userChange('search', 'riverbend');
  assert.equal(shown(), 2);
  r.rt.itemClick('list', 1); assert.equal(list.selected, 1);
  await r.online.refresh('Fixtures'); assert.equal(list.selected, 1);
  await r.online.refresh('Fixtures'); assert.equal(shown(), 3); assert.equal(list.selected, null);
});

test('no answer: the last copy with its time, or nothing and why', async () => {
  const store = memory();
  await run(google(fixtures()), { store, at: 5 });
  for (const [bad, why] of [['refused', 'unreachable'], [500, 'busy'], [404, 'missing'], ['<html>Blocked</html>', 'notdata'], [problemAnswer('access_denied'), 'unreachable'],
    [fixtures({ headings: ['Date', 'Team', 'Opponent', 'Place', 'Start'] }), 'heading']]) {
    const r = await run(google(bad), { store, at: 99 }), s = r.online.state('Fixtures');
    assert.deepEqual([s.phase, s.at, s.problem.code], ['old', 5, why]); assert.deepEqual(r.rows(), LOADED);
    const none = await run(google(bad));
    assert.deepEqual([none.online.state('Fixtures').phase, none.online.state('Fixtures').problem.code], ['none', why]); assert.deepEqual(none.rows(), []);
  }
});

test('a slow answer gives up at the limit, and Try again works', async () => {
  const r = await run(google('never', fixtures()), { wait: 20 });
  assert.equal(r.online.state('Fixtures').phase, 'none');
  await r.online.refresh('Fixtures');
  assert.equal(r.online.state('Fixtures').phase, 'loaded'); assert.deepEqual(r.rows(), LOADED);
});

test('the time limit covers an answer that starts and then stalls', async () => {
  const fetch = async (url, { signal }) => ({ ok: true, status: 200, text: () => new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('aborted')))) });
  await assert.rejects(askSheet(source, { fetch, wait: 20 }), code('unreachable'));
});

test('a failed refresh leaves the rows on show', async () => {
  const r = await run(google(fixtures(), 'refused'), { store: null });
  await r.online.refresh('Fixtures');
  assert.deepEqual([r.online.state('Fixtures').phase, r.online.state('Fixtures').at], ['old', 1000]); assert.deepEqual(r.rows(), LOADED);
});

test('the last copy is only for that sheet and those fields, and can be forgotten', async () => {
  const store = memory(); await run(google(fixtures()), { store });
  const other = table(); other.source.id = 'another-made-up-sheet-0002';
  assert.equal((await run(google('refused'), { store, project: app(other) })).online.state('Fixtures').phase, 'none');
  forgetCopies(app(), store); assert.equal(store.m.size, 0);
});

test('blocked storage: the rows still arrive', async () => {
  const no = () => { throw new Error('blocked'); };
  assert.deepEqual((await run(google(fixtures()), { store: { load: no, save: no } })).rows(), LOADED);
});

test('stopped or restarted: a late answer goes nowhere', async () => {
  let give; const fetch = () => new Promise((ok) => { give = () => ok({ ok: true, status: 200, text: async () => fixtures() }); });
  const project = app(), online = new OnlineData({ fetch, ask: () => true }), rt = new Runtime(online.prepare(project));
  rt.start(); online.begin(rt, project);
  const waiting = online.refresh('Fixtures'); online.stop(); give(); await waiting;
  assert.deepEqual(rt.globals.get('Fixtures'), []); assert.equal(online.state('Fixtures'), null);
});

test('a folder or a sealed frame: the example rows, and Google isn’t asked', async () => {
  assert.equal(canAsk({ location: { protocol: 'https:' }, origin: 'https://example.org' }), true);
  assert.equal(canAsk({ location: { protocol: 'file:' }, origin: 'null' }), false);
  assert.equal(canAsk({ location: { protocol: 'https:' }, origin: 'null' }), false);
  const g = google(fixtures()), r = await run(g, { ask: () => false });
  assert.equal(r.rows()[0].team, 'Example'); assert.equal(g.asked.length, 0); assert.deepEqual(r.seen, ['example']);
});

test('an app without online data is handed on untouched', () => {
  const p = app(table({ source: undefined })), online = new OnlineData({ ask: () => true });
  assert.equal(online.prepare(p), p);
  online.begin({}, p); assert.equal(online.run, null);
});

test('the time in words: today, or the day as well', () => {
  const now = new Date(2026, 11, 24, 15, 40).getTime();
  assert.match(clockText(now, now), /^3:40\spm$/i);
  assert.match(clockText(new Date(2026, 11, 22, 9, 5).getTime(), now), /22 Dec.*9:05/);
});

// ---------- joined up to App Builder ----------
const FORM = 'https://docs.google.com/forms/d/e/madeup/viewform';
const act = (type, extra = {}) => ({ type, table: 'Fixtures', ...extra });
const when = (cond, ...actions) => ({ id: 'e' + when.n++, else: false, conds: structuredClone([cond]), actions, children: [] });
when.n = 10;
const loaded = { type: 'onTableLoaded', table: 'Fixtures' }, pressed = { type: 'onClicked', target: 'Go' };
// the made-up app with a Go button and these events as well
function joined(events, v = table()) {
  const p = app(v); p.variables.push({ name: 'Times', value: 0 }); p.extensions = ['online'];
  p.screens[0].objects.push({ name: 'Go', kind: 'button', instances: [{ id: 'go', x: 0, y: 400, w: 100, h: 40 }] });
  p.screens[0].events.push(...events);
  return checkProject(p);
}
const count = { type: 'addTo', var: 'Times', value: '1' };
// run with the hook the player gives, so Refresh asks the loader
async function live(events, g, v) {
  const project = joined(events, v), forms = [];
  const online = new OnlineData({ store: memory(), fetch: g.fetch, ask: () => true, now: () => live.now });
  const rt = new Runtime(online.prepare(project), { hooks: { refreshTable: (n) => online.refresh(n, { byEvent: true }), openForm: (f) => forms.push(f) } });
  rt.start(); online.begin(rt, project); await online.refresh('Fixtures');
  const settle = async () => { await online.run.asking.get('Fixtures'); };
  return { rt, online, forms, settle, dates: () => rt.globals.get('Fixtures').map((r) => r.date) };
}
live.now = 1000;
const LATER = [['2027-03-06', 'Blue', 'Riverbend', 'Away', [10, 0, 0]], ...ROWS, ['2027-01-30', 'Gold', 'Hilltop', 'Away', [10, 0, 0]]];

test('“has loaded” runs when the rows arrive, and Refresh gets them again', async () => {
  live.now = 1000;
  const r = await live([when(loaded, count), when(pressed, act('refreshTable'))], google(fixtures(), fixtures({ rows: LATER })));
  assert.equal(r.rt.globals.get('Times'), 1);
  live.now += 10000; r.rt.click('go'); await r.settle();
  assert.equal(r.rt.globals.get('Times'), 2); assert.equal(r.dates().length, 5); assert.deepEqual(r.rt.errors, []);
});

test('an event can’t ask Google over and over', async () => {
  live.now = 1000;
  const g = google(fixtures()), r = await live([when({ type: 'everyTick' }, act('refreshTable')), when(loaded, act('refreshTable'))], g);
  for (let i = 0; i < 20; i++) { r.rt.tick(); await r.settle(); }
  assert.equal(g.asked.length, 1);
  assert.match(r.rt.errors.map((e) => e.message).join(), /it would never stop/);
  await r.online.refresh('Fixtures'); assert.equal(g.asked.length, 2, 'a person pressing Refresh always asks');
});

test('a sort is done again when new rows arrive, the latest sort first', async () => {
  live.now = 1000;
  const sort = (field, dir = 'up') => act('tableSort', { field, dir });
  const r = await live([when({ type: 'onStart' }, sort('team'), sort('date', 'down')), when(pressed, act('refreshTable'))], google(fixtures(), fixtures({ rows: LATER })));
  assert.deepEqual(r.dates(), ['2027-02-27', '2027-02-13', '2027-02-13'], 'sorted before any rows had arrived');
  live.now += 10000; r.rt.click('go'); await r.settle();
  assert.deepEqual(r.dates(), ['2027-03-06', '2027-02-27', '2027-02-13', '2027-02-13', '2027-01-30']);
  assert.deepEqual(r.rt.globals.get('Fixtures').slice(2, 4).map((x) => x.team), ['Blue', 'Gold'], 'equal dates keep the sort before');
});

test('the app can’t change a sheet’s rows, and the blocks that do aren’t offered', async () => {
  const r = await live([when(pressed, act('tableClear'))], google(fixtures()));
  r.rt.click('go');
  assert.equal(r.dates().length, 3); assert.match(r.rt.errors[0].message, /Change them in the sheet/);
  const p = joined([]); p.variables.push({ name: 'Teams', table: { fields: [{ name: 'team', type: 'text' }] }, value: [] });
  const scope = scopeFor(p, p.screens[0]);
  assert.equal(defaultParams(ACTIONS.tableAdd, scope).table, 'Teams'); assert.equal(defaultParams(ACTIONS.refreshTable, scope).table, 'Fixtures');
  assert.deepEqual(tablesFor(ACTIONS.tableSort, ACTIONS.tableSort.params[0], scope), ['Fixtures', 'Teams']);
  assert.deepEqual(tablesFor(CONDITIONS.onTableLoaded, CONDITIONS.onTableLoaded.params[0], scope), ['Fixtures']);
});

test('opening the form: only a real form’s link, and whether it’s a prototype', async () => {
  const open = async (form, prototype) => {
    const v = table(); if (form) v.source.form = { url: form, label: 'Suggest a fixture' }; if (prototype) v.source.prototype = true;
    const r = await live([when(pressed, act('openForm'))], google(fixtures()), v); r.rt.click('go'); return r;
  };
  assert.deepEqual((await open(FORM)).forms, [{ url: FORM, prototype: false }]);
  assert.deepEqual((await open(FORM, true)).forms, [{ url: FORM, prototype: true }]);
  for (const bad of [null, 'javascript:alert(1)', 'https://example.com/form']) { const r = await open(bad); assert.deepEqual(r.forms, []); assert.match(r.rt.errors[0].message, /has no form/); }
});

test('opening the sheet: the tab that was connected, and nothing to open without one', async () => {
  const at = (v) => { const links = [], rt = new Runtime(joined([when(pressed, act('openSheet'))], v), { hooks: { refreshTable: () => {}, openLink: (l) => links.push(l) } }); rt.start(); rt.click('go'); return { links, errors: rt.errors.map((e) => e.message) }; };
  assert.deepEqual(at(table()), { links: [`https://docs.google.com/spreadsheets/d/${SHEET}/edit#gid=7`], errors: [] });
  assert.deepEqual(at(table({ source: { kind: 'google-sheet' } })), { links: [], errors: [] }, 'not connected yet: a message, not a problem');
  const own = at(table({ source: undefined })); assert.deepEqual(own.links, []); assert.match(own.errors[0], /no sheet to open/);
});

test('tests and trying an app use the example rows, and “has loaded” still runs', () => {
  const rt = new Runtime(joined([when(loaded, count), when(pressed, act('refreshTable'))])); rt.start();
  assert.equal(rt.globals.get('Times'), 1); assert.equal(rt.globals.get('Fixtures')[0].team, 'Example');
  rt.click('go'); assert.equal(rt.globals.get('Times'), 2);
  assert.deepEqual(tryApp(joined([when(loaded, count)])).problems, []);
});

test('renaming a field or the table keeps it matched to the sheet', () => {
  const p = joined([when(loaded, count)]);
  renameField(p, 'Fixtures', 'against', 'opponent'); renameVariable(p, 'Fixtures', 'Games');
  const v = p.variables[0];
  assert.deepEqual(v.source.columns, { date: 'Date', team: 'Team', opponent: 'Playing against', place: 'Place', start: 'Start' });
  assert.equal(p.screens[0].events.at(-1).conds[0].table, 'Games');
  assert.equal(rowsFor(readAnswer(fixtures()), v.source, v.table.fields)[0].opponent, 'Riverbend');
});

test('AI prompts, the spec and event text say it’s a sheet, but never which one', () => {
  const v = table(); v.source.form = { url: FORM, label: 'Suggest a fixture' };
  const p = joined([when(pressed, act('openForm'))], v);
  const prompt = buildCreatePrompt({ goal: 'x', extensions: [], currentProject: p });
  assert.match(prompt, /- table Fixtures: date, team, against, place, start \(from a Google Sheet\)/); assert.match(prompt, /never add, change or remove its rows/); assert.match(prompt, /<Table> loaded/);
  for (const text of [prompt, eventText(p), sheetText(p), buildAppSpec(p), buildHandoffPrompt(p)]) {
    assert.match(text, /Google Sheet/); assert.ok(!text.includes(SHEET) && !text.includes('madeup') && !text.includes('Playing against'));
  }
  // a new app can use one too (2.66.0): the person connects their own sheet afterwards
  const fresh = buildCreatePrompt({ goal: 'x', extensions: EXTENSION_LIST.map((e) => e.id) });
  assert.match(fresh, /- table songs: song, key, notes \(from a Google Sheet\)/); assert.match(fresh, /Open sheet for/); assert.match(fresh, /paste the sheet’s link/);
  assert.ok(!/from a Google Sheet\)|Open sheet for/.test(buildCreatePrompt({ goal: 'x', extensions: [] })), 'only when the extension is ticked');
});

test('an AI’s reply keeps the sheet of the table with the same name', () => {
  const p = joined([when(loaded, count)]), back = readEventText(eventText(p));
  assert.deepEqual(back.errors, []);
  assert.deepEqual(back.project.variables[0].source, { kind: 'google-sheet' }); assert.deepEqual(usedExtensions(back.project), ['online']);
  const alone = structuredClone(back.project);
  assert.deepEqual(keepSources(alone, null), { kept: [], missing: ['Fixtures'] });
  back.project.variables[0].table.fields.pop();
  assert.deepEqual(keepSources(back.project, p), { kept: ['Fixtures'], missing: [] });
  assert.equal(back.project.variables[0].source.id, SHEET); assert.equal('start' in back.project.variables[0].source.columns, false);
  const other = readEventText(eventText(app(table({ source: undefined }))).replace('# App Club fixtures', '# App Another')).project;
  assert.deepEqual(keepSources(other, p), { kept: [], missing: [] }, 'another app’s own table stays its own');
});

test('a table whose sheet isn’t connected yet shows its example rows and never asks', async () => {
  const g = google(fixtures()), r = await run(g, { project: app(table({ source: { kind: 'google-sheet' } })) });
  assert.equal(g.asked.length, 0); assert.equal(r.rows()[0].team, 'Example');
  assert.equal(r.online.state('Fixtures').why, 'unset'); assert.match(r.online.problems()[0], /No Google Sheet is connected yet/);
});

test('a play link leaves the example rows out; a report leaves the address out; the app itself is unchanged', async () => {
  const p = joined([]), was = JSON.stringify(p), sent = await decodeApp(await encodePlay(p));
  assert.deepEqual(sent.variables[0].value, []); assert.equal(sent.variables[0].source.id, SHEET);
  assert.ok(!JSON.stringify(withoutAddresses(p)).includes(SHEET)); assert.equal(JSON.stringify(p), was);
  const plain = app(table({ source: undefined })); assert.equal(withoutExamples(plain), plain); assert.equal(withoutAddresses(plain), plain);
});

test('a backup leaves a sheet’s rows out, and never puts any in', () => {
  const p = joined([]), globals = new Map([['Fixtures', [{ team: 'x' }]], ['Times', 4]]);
  assert.deepEqual(JSON.parse(makeBackup(p, globals)).data, { Times: 4 });
  assert.deepEqual(parseBackup(JSON.stringify({ format: 'appbuilder-backup', version: 1, data: { Fixtures: [{ team: 'x' }], Times: 4 } }), p).data, { Times: 4 });
});
