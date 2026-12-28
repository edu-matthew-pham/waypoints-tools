// node --test app-builder/experiments/my-apps/home.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { HomeRecords, pretendFile } from './home.js';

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
