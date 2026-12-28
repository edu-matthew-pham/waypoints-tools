// Keeping an app's records in its owner's drive (src/drive/home-records.js), against pretend drives
import test from 'node:test';
import assert from 'node:assert/strict';
import { HomeRecords, driveFile, recordsEnding } from '../src/drive/home-records.js';
import { createGoogleDrive } from '../src/drive/gdrive.js';
import { createOneDrive } from '../src/drive/onedrive.js';

function pretendFile(text = null, wait = 0) {
  const f = { text, v: text == null ? 0 : 1, copies: [], offline: false };
  const go = async () => { await new Promise((r) => setTimeout(r, wait)); if (f.offline) throw new Error('No internet'); };
  return Object.assign(f, {
    read: async () => { await go(); return { text: f.text, version: f.v }; },
    version: async () => { await go(); return f.v; },
    write: async (t) => { await go(); f.text = t; return { version: ++f.v }; },
    keepCopy: async (t) => { await go(); f.copies.push(t); },
  });
}

const device = async (file, by) => { const said = []; const h = new HomeRecords({ file, app: 'a1', by, pause: 1e6, say: (s) => said.push(s) }); await h.open(); return { h, said, last: () => said.at(-1).phase }; };
const kept = (file) => JSON.parse(file.text).values;

test('a record made on one device is there on another', async () => {
  const file = pretendFile(), laptop = await device(file, 'laptop');
  laptop.h.store.save('bookings', [{ name: 'Priya' }]);
  assert.equal(await laptop.h.save(), true);
  const phone = await device(file, 'phone');
  assert.deepEqual(phone.h.store.load('bookings'), [{ name: 'Priya' }]);
  assert.equal(phone.said.at(-1).by, 'laptop');
});
test('coming back to a device brings in what the other one saved', async () => {
  const file = pretendFile(), laptop = await device(file, 'laptop'), phone = await device(file, 'phone');
  phone.h.store.save('stock', [9]); await phone.h.save();
  await laptop.h.check();
  assert.deepEqual(laptop.h.store.load('stock'), [9]);
  assert.equal(laptop.last(), 'newer');
});
test('different lists changed in two places are both kept', async () => {
  const file = pretendFile(), laptop = await device(file, 'laptop'), phone = await device(file, 'phone');
  laptop.h.store.save('bookings', ['Priya']); phone.h.store.save('stock', [8]);
  await laptop.h.save(); await phone.h.save();
  assert.deepEqual(kept(file), { bookings: ['Priya'], stock: [8] });
  assert.deepEqual(phone.h.store.load('bookings'), ['Priya']);
  assert.ok(phone.said.some((s) => s.phase === 'newer'));
});
for (const mine of [true, false]) test(`the same list changed in two places: the owner chooses, and nothing is lost (${mine ? 'this device' : 'the other'})`, async () => {
  const file = pretendFile(), laptop = await device(file, 'laptop'), phone = await device(file, 'phone');
  laptop.h.store.save('bookings', ['Priya']); phone.h.store.save('bookings', ['Jo']);
  await laptop.h.save();
  assert.equal(await phone.h.save(), false);
  assert.deepEqual(phone.said.at(-1), { phase: 'clash', names: ['bookings'], by: 'laptop' });
  assert.deepEqual(kept(file).bookings, ['Priya'], 'nothing is written over before they choose');
  await phone.h.choose(mine);
  assert.deepEqual(kept(file).bookings, mine ? ['Jo'] : ['Priya']);
  assert.deepEqual(phone.h.store.load('bookings'), mine ? ['Jo'] : ['Priya']);
  assert.deepEqual(JSON.parse(file.copies[0]).values.bookings, mine ? ['Priya'] : ['Jo'], 'the other one is in a copy');
});
test('without the internet a change waits, and goes later', async () => {
  const file = pretendFile(), laptop = await device(file, 'laptop');
  file.offline = true; laptop.h.store.save('stock', [7]);
  assert.equal(await laptop.h.save(), false);
  assert.equal(laptop.last(), 'unsaved'); assert.equal(laptop.h.unsaved, true);
  file.offline = false;
  assert.equal(await laptop.h.save(), true);
  assert.deepEqual(kept(file).stock, [7]);
});
test('a change made while saving is saved too', async () => {
  const file = pretendFile(null, 5), laptop = await device(file, 'laptop');
  laptop.h.store.save('stock', [1]); const p = laptop.h.save();
  await new Promise((r) => setTimeout(r, 8)); laptop.h.store.save('stock', [2]);
  assert.equal(await p, true);
  assert.deepEqual(kept(file).stock, [2]);
});
test('another app’s file is refused, and left alone', async () => {
  const text = JSON.stringify({ records: 1, app: 'other', values: { stock: [1] } }), file = pretendFile(text);
  await assert.rejects(new HomeRecords({ file, app: 'a1' }).open(), /aren’t this app/);
  assert.equal(file.text, text);
});
test('the first time, it starts with what the maker chose, once', async () => {
  const file = pretendFile(), h = new HomeRecords({ file, app: 'a1' });
  await h.open(() => ({ stock: [3] }));
  assert.deepEqual(kept(file), { stock: [3] });
  const again = new HomeRecords({ file, app: 'a1' });
  await again.open(() => assert.fail('asked twice'));
  assert.deepEqual(again.store.load('stock'), [3]);
});

const APP = { id: 'abcdefghijklmnop', name: 'Thimblewick-Workshop.app.json' };
test('a records file is found by its app, whatever either is called, and copies are not taken for it', async () => {
  const files = [{ id: 'c', name: 'Thimblewick-Workshop records copy 2026-12-29 07.00.00.json', text: 'copy' }, { id: 'r', name: 'Old name' + recordsEnding(APP.id), text: 'mine' }];
  const saved = [];
  const drive = { listRecords: async (end) => files.filter((f) => f.name.endsWith(end)), version: async (id) => 'v-' + id,
    open: async (id) => new TextEncoder().encode(files.find((f) => f.id === id).text), save: async (o) => { saved.push(o); return { id: o.id || 'new', name: o.name }; } };
  const f = driveFile(drive, APP);
  assert.deepEqual(await f.read(), { text: 'mine', version: 'v-r' });
  await f.write('x'); await f.keepCopy('y');
  assert.equal(saved[0].id, 'r'); assert.equal(saved[1].id, undefined, 'a copy is a new file');
  files.length = 0;
  assert.deepEqual(await driveFile(drive, APP).read(), { text: null, version: null });
});

const json = (b) => new Response(JSON.stringify(b), { headers: { 'Content-Type': 'application/json' } });
test('Google Drive: the version is the file’s newest revision; records in the bin say so', async () => {
  const g = (answer) => createGoogleDrive({ clientId: 'c', token: { access: 'G', expires: Date.now() + 1e6 }, fetch: async (u) => { assert.match(String(u), /files\/r\?fields=headRevisionId,trashed$/); return json(answer); } });
  assert.equal(await g({ headRevisionId: '7' }).version('r'), '7');
  await assert.rejects(g({ headRevisionId: '7', trashed: true }).version('r'), /bin/);
});
test('OneDrive: finds the oldest records file, and its version', async () => {
  const end = recordsEnding(APP.id);
  const od = createOneDrive({ clientId: 'c', href: 'https://x.test/app-builder/my-apps.html', token: { access: 'A', expires: Date.now() + 1e6, mode: 'app' }, fetch: async (u) => (String(u).includes('/children')
    ? json({ value: [{ id: '2', name: 'b' + end, createdDateTime: '2026-12-29', file: {} }, { id: '1', name: 'a' + end, createdDateTime: '2026-12-28', file: {} }, { id: '3', name: 'a.app.json', file: {} }] }) : json({ id: '1', cTag: 'c1' })) });
  assert.deepEqual((await od.listRecords(end)).map((x) => x.id), ['1', '2']);
  assert.equal(await od.version('1'), 'c1');
});
