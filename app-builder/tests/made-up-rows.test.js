// Made-up rows (src/core/made-up-rows.js): they suit the fields, and can't be anyone's real details.
import test from 'node:test';
import assert from 'node:assert/strict';
import { madeUpRows, rowsToPaste, rowsPrompt, readRows } from '../src/core/made-up-rows.js';

const table = (...fields) => ({ name: 'T', table: { fields: fields.map((f) => { const [name, type = 'text', to] = f.split(':'); return { name, type, ...(to ? { to } : {}) }; }) }, value: [] });
const opts = { today: new Date(2027, 0, 28), random: () => 0.5 };

test('fixtures: each field gets something that suits its name', () => {
  assert.deepEqual(madeUpRows(table('date', 'team', 'playingAgainst', 'place', 'start_time'), 2, opts), [
    { date: '2027-02-04', team: 'Blue', playingAgainst: 'Riverbend', place: 'Oval 1', start_time: '9:30' },
    { date: '2027-02-11', team: 'Gold', playingAgainst: 'Hilltop', place: 'Oval 2', start_time: '10:00' }]);
});
test('details that could reach someone never can', () => {
  for (const r of madeUpRows(table('name', 'email', 'parentPhone'), 20, opts)) {
    assert.match(r.email, /@example\.com$/); assert.match(r.parentPhone, /^0491 57\d \d{3}$/);
  }
});
test('every type of field: numbers are numbers, links name a real row, and an unknown name still gets text', () => {
  const playlists = table('title'); playlists.name = 'Playlists'; playlists.value = [{ title: 'Morning' }];
  const t = table('rating:number', 'widgets:number', 'tags:list', 'photo:picture', 'playlist:link:Playlists', 'zorp');
  const [r] = madeUpRows(t, 1, { ...opts, project: { variables: [playlists, t] } });
  assert.deepEqual(r, { rating: 3, widgets: 11, tags: ['one', 'four'], photo: '', playlist: 'Morning', zorp: 'zorp 1' });
  assert.equal(madeUpRows(t, 0, opts).length, 0);
});
test('to paste into a sheet: headings, then a line for each row', () => {
  const t = table('date', 'playingAgainst', 'cost:number');
  assert.equal(rowsToPaste(t, madeUpRows(t, 1, opts)), 'Date\tPlaying against\tCost\n2027-02-04\tRiverbend\t11');
  t.source = { columns: { cost: 'Price each' } };
  assert.match(rowsToPaste(t, []), /Price each$/);
});

const fixtures = table('date', 'against', 'goals:number', 'photo:picture');
test('the prompt has the fields and the idea, and never the rows or the sheet', () => {
  const t = structuredClone(fixtures); t.value = [{ date: 'SECRET', against: 'SECRET', goals: 1, photo: '' }]; t.source = { id: 'SECRET', columns: { date: 'SECRET' } };
  const p = rowsPrompt(t, { count: 5, about: 'netball' });
  assert.match(p, /Make up 5 rows/); assert.match(p, /netball/); assert.match(p, /exactly: date,against,goals$/m); assert.doesNotMatch(p, /SECRET|photo/);
});
test('an answer comes back: a code block with chat round it, a drawn table, or cells with no headings', () => {
  const want = [{ date: '2027-02-13', against: 'Hilltop, B', goals: 3, photo: '' }];
  for (const said of ['Here you go!\n```csv\ndate,against,goals\n2027-02-13,"Hilltop, B",3\n```\nWant more?',
    'Goals\tDate\tAgainst\n3\t2027-02-13\tHilltop, B', '| Date | Against | Goals |\n|---|:--|--:|\n| 2027-02-13 | Hilltop, B | 3 |', '2027-02-13,"Hilltop, B",3']) assert.deepEqual(readRows(fixtures, said).rows, want, said);
  assert.deepEqual(readRows(fixtures, 'date,goals\n2027-02-13,3').missing, ['against']);
  assert.deepEqual(readRows(table('tags:list'), 'tags\nred; blue').rows, [{ tags: ['red', 'blue'] }]);
});
test('what can’t be used says why', () => {
  assert.match(readRows(fixtures, '').error, /no rows/);
  assert.match(readRows(fixtures, 'date,against,goals').error, /no rows under/);
  assert.match(readRows(fixtures, 'Sorry, I can’t help with that.').error, /needs 3 values/);
  assert.match(readRows(fixtures, 'date,against,goals\n2027-02-13,Hilltop,lots').error, /Row 1, goals: "lots" isn't a number/);
});
