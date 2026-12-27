// node --test experiments/shared-rows/rows.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './rows.js';
import { Sheet, SETUP } from './stand-in.js';

const put = (s, line, ms) => { s.post(R.sendBody(SETUP, line), ms); return line; };
const books = (s) => R.booksFrom(R.readLines(s.answer()).lines);
const titles = (s) => R.shown(books(s)).map((b) => b.Title + (b['Claimed by'] ? ':' + b['Claimed by'] : ''));
function start() {
  const s = new Sheet();
  const boat = put(s, R.nextLine(null, 'add', { Title: 'Boat', Author: 'A' })), moon = put(s, R.nextLine(null, 'add', { Title: 'Moon' }));
  return { s, boat, moon };
}

test('setup links', () => {
  const good = 'https://docs.google.com/forms/d/e/ABC_-1/viewform?usp=pp_url&entry.11=Title&entry.22=author&entry.33=Claimed+by&entry.44=App+note';
  assert.deepEqual(R.readPrefilled(good), { form: 'ABC_-1', entries: ['entry.11', 'entry.22', 'entry.33', 'entry.44'] });
  assert.throws(() => R.readPrefilled(good.replace('author', 'x')), /Missing: Author/);
  assert.throws(() => R.readPrefilled('https://docs.google.com/forms/d/ABC/edit'), /pre-filled/);
  assert.deepEqual(R.readSheetLink('https://docs.google.com/spreadsheets/d/' + 'x'.repeat(30) + '/edit?gid=9#gid=9'), { sheet: 'x'.repeat(30), gid: '9' });
});
test('add, change and delete: the newest line for each book', () => {
  const { s, boat, moon } = start();
  assert.deepEqual(titles(s), ['Boat', 'Moon']);
  const claim = put(s, R.nextLine(boat, 'change', { 'Claimed by': 'Sam' })); assert.deepEqual(titles(s), ['Boat:Sam', 'Moon']);
  put(s, R.nextLine(moon, 'delete')); assert.deepEqual(titles(s), ['Boat:Sam']);
  put(s, claim); assert.equal(books(s).get(boat.book).lines.length, 2, 'sent twice counts once');
});
test('two people at once: every device agrees, and the loser is told', () => {
  for (const ms of [1000, 0]) { // a second apart, and in the same second
    const { s, boat } = start();
    const a = put(s, R.nextLine(boat, 'change', { 'Claimed by': 'Sam' })), b = put(s, R.nextLine(boat, 'change', { 'Claimed by': 'Alex' }), ms);
    const all = books(s), won = all.get(boat.book).newest, lost = won.id === a.id ? b : a;
    if (ms) assert.equal(won.id, b.id);
    assert.equal(R.lostTo(all, lost).id, won.id); assert.equal(R.lostTo(all, won), null);
    s.rows.reverse(); assert.equal(books(s).get(boat.book).newest.id, won.id);
  }
});
test('by hand: sorting changes nothing', () => {
  const { s, boat } = start(); put(s, R.nextLine(boat, 'change', { 'Claimed by': 'Sam' }));
  for (const col of [0, 1, 4]) { s.rows.sort((a, b) => (String(a[col]) < String(b[col]) ? 1 : -1)); assert.deepEqual(titles(s), ['Boat:Sam', 'Moon']); }
});
test('by hand: editing the newest line shows, editing an older one doesn’t', () => {
  const { s, boat } = start(); put(s, R.nextLine(boat, 'change', { 'Claimed by': 'Sam' }));
  s.rows[0][1] = 'Old edit'; assert.deepEqual(titles(s), ['Boat:Sam', 'Moon']);
  s.rows[2][1] = 'New edit'; assert.deepEqual(titles(s), ['Moon', 'New edit:Sam']);
});
test('by hand: deleting a line undoes that change, all of a book’s lines removes it, and a "delete" line brings it back', () => {
  const { s, boat, moon } = start(); put(s, R.nextLine(boat, 'change', { 'Claimed by': 'Sam' }));
  s.rows.splice(2, 1); assert.deepEqual(titles(s), ['Boat', 'Moon']);
  put(s, R.nextLine(moon, 'delete')); assert.deepEqual(titles(s), ['Boat']);
  s.rows.pop(); assert.deepEqual(titles(s), ['Boat', 'Moon']);
  s.rows.splice(0, 1); assert.deepEqual(titles(s), ['Moon']);
});
test('by hand: a spoiled app note drops the line, a cleared time makes it oldest, a typed-in line is left out', () => {
  const { s, boat } = start(); const c = put(s, R.nextLine(boat, 'change', { 'Claimed by': 'Sam' }));
  s.rows[2][0] = null; assert.deepEqual(titles(s), ['Boat', 'Moon']);
  s.rows[2][0] = s.clock; s.rows[2][4] = 'oops'; assert.deepEqual(titles(s), ['Boat', 'Moon']); assert.equal(R.readLines(s.answer()).skipped, 1);
  s.rows[2][4] = R.writeNote(c); s.rows.push([null, 'Typed in', 'Someone', null, null]); assert.deepEqual(titles(s), ['Boat:Sam', 'Moon']);
  s.rows.push([null, null, null, null, null]); assert.equal(R.readLines(s.answer()).skipped, 1, 'an empty line is nothing');
});
test('a title that is only a number comes back blank, if Google stores it as one', () => {
  const { s } = start(); put(s, R.nextLine(null, 'add', { Title: '1984' })); assert.deepEqual(titles(s), ['', 'Boat', 'Moon']);
});
