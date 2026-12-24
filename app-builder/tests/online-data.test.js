// Online data (plans/online-data-plan.md): a table that reads a Google Sheet. The sheet is made up and Google is a
// stand-in (online-google.js), so nothing here goes online.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readSheetLink, readFormLink, sheetAddress, readAnswer, rowsFor, checkSheet, suggestFields, unfilledFields, useSource, isOnline } from '../src/core/online-source.js';
import { OnlineData, askSheet, canAsk, stateText, clockText, forgetCopies } from '../src/online-loader.js';
import { Runtime } from '../src/core/runtime.js';
import { SHEET, LINK, HEADINGS, ROWS, fixtures, answer, problemAnswer } from './online-google.js';

const code = (want) => (e) => e.code === want;
const fields = ['date', 'team', 'against', 'place', 'start'].map((name) => ({ name, type: 'text' }));
const source = { kind: 'google-sheet', id: SHEET, gid: '7', columns: { date: 'Date', team: 'Team', against: 'Playing against', place: 'Place', start: 'Start' } };
const table = (extra = {}) => ({ name: 'Fixtures', table: { fields: structuredClone(fields) }, value: [{ date: '2027-01-01', team: 'Example', against: 'Example', place: '', start: '' }], source: structuredClone(source), ...extra });
const app = (v = table()) => ({ name: 'Club fixtures', variables: [v], screens: [{ id: 's1', name: 'Home', objects: [
  { name: 'Search', kind: 'input', instances: [{ id: 'search', x: 0, y: 0 }] },
  { name: 'FixtureList', kind: 'table', instances: [{ id: 'list', x: 0, y: 60, source: 'Fixtures' }] },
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
  assert.deepEqual(get('number'), [{ cost: 5, extra: '' }, { cost: 0, extra: '' }]);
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
