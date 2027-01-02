// Rental Condition Record on a phone: a room, photos at move-in and the same spot at move-out, the printed report, and a saved copy that
// opens in another browser with its photos. SHOTS=<folder> saves a picture of each step, and the report as a PDF.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTemplate } from '../../src/templates.js';
import { encodePlay } from '../../src/core/share-link.js';
import { page, close, BASE } from './helpers.mjs';
after(close);
const at = (p, n) => p.locator(`[data-ab="widget:${n}"]`), shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, n + '.png') }); };
const press = (p, n) => at(p, n).locator('button').or(at(p, n).and(p.locator('button'))).first().click();
const fill = (p, n, words) => at(p, n).locator('input, textarea').first().fill(words), menu = (p, n) => at(p, 'MainMenu').getByText(n, { exact: true }).click();
const shows = (img) => img.evaluate(async (e) => { await e.decode(); return e.naturalWidth; });
// a picture to choose, of one colour, made in the page
const photo = async (p, name, colour) => ({ name, mimeType: 'image/png', buffer: Buffer.from((await p.evaluate((c) => { const k = document.createElement('canvas'); k.width = 400; k.height = 300; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 400, 300); return k.toDataURL(); }, colour)).split(',')[1], 'base64') });
const choose = async (p, button, ...files) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), press(p, button)]); await c.setFiles(files); };
const openLink = async (p) => { p.setDefaultTimeout(8000); await p.context().addInitScript(() => { window.__prints = 0; window.print = () => { window.__prints++; }; }); await p.goto(BASE + 'index.html#play=' + await encodePlay(buildTemplate('rental-condition'))); await at(p, 'RoomCards').waitFor(); };
const print = async (p, button) => { const [paper] = await Promise.all([p.context().waitForEvent('page'), press(p, button)]); await paper.waitForFunction(() => window.__prints === 1, null, { timeout: 8000 }); return paper; };
const good = (p, thing) => at(p, 'ThingCards').locator('[data-ab^="widget:GoodButton"]').nth(thing);

test('a room, photos in and out, the report, and a saved copy opened somewhere else', async () => {
  const p = await page({ view: [390, 800], dpr: process.env.SHOTS ? 2 : 1 }); await openLink(p);
  await at(p, 'CountText').getByText('1 thing still to look at.').waitFor(); await shot(p, 'rc-1-rooms');
  await at(p, 'RoomCards').getByText('Bedroom', { exact: true }).click(); await at(p, 'RoomTitle').getByText('Bedroom').waitFor(); await shot(p, 'rc-2-room');
  await at(p, 'RoomTabs').getByText('Photos', { exact: true }).click(); await at(p, 'PhotoCards').getByText('Stain near the window').waitFor(); await shot(p, 'rc-3-photos');
  await at(p, 'PhotoCards').getByText('Stain near the window').click(); await at(p, 'OutImage').waitFor(); await shot(p, 'rc-4-photo'); assert.equal(await at(p, 'DropButton').isVisible(), false, 'a move-in photo stays');
  await menu(p, 'Report'); await shot(p, 'rc-5-report');
  if (process.env.SHOTS) { const both = await print(p, 'PrintBothButton'); await both.pdf({ path: join(process.env.SHOTS, 'example.pdf'), format: 'A4' }); await both.close(); }

  // start their own, at move-in
  await press(p, 'ClearButton'); await p.getByRole('button', { name: 'OK' }).click(); await at(p, 'CountText').getByText('Add your first room').waitFor();
  await press(p, 'AddRoomButton'); await at(p, 'KindPicker').locator('select').selectOption('Kitchen'); await shot(p, 'rc-6-new'); await press(p, 'MakeRoomButton');
  await at(p, 'ThingCards').getByText('Oven and cooktop').waitFor(); assert.equal(await at(p, 'ThingCards').locator('[data-ab^="widget:GoodButton"]').count(), 7);
  await shot(p, 'rc-7-things'); await good(p, 0).click();
  await at(p, 'ThingCards').getByText('Oven and cooktop').click(); await at(p, 'InPicker').locator('select').selectOption('Not clean'); await fill(p, 'InInput', 'Grease on the door.'); await shot(p, 'rc-8-thing'); await press(p, 'SaveButton');
  await at(p, 'ThingCards').getByText('Not clean. Grease on the door.').waitFor();
  await at(p, 'RoomTabs').getByText('Photos', { exact: true }).click();
  await choose(p, 'AddPhotosButton', await photo(p, '1.png', '#b33'), await photo(p, '2.png', '#3b3'), ...await Promise.all(Array.from({ length: 10 }, (_, i) => photo(p, `${i + 3}.png`, '#33b')))); // more than the 8 that fit beside the words
  await p.getByText('12 pictures added').waitFor(); await at(p, 'PhotoCards').getByText('Tap to say what it shows').first().click();
  await fill(p, 'AboutInput', 'Oven door'); await press(p, 'KeepButton'); await at(p, 'PhotoCards').getByText('Oven door').waitFor();

  // move-out: the same spot goes beside it, and what was written at move-in can’t be changed
  await menu(p, 'Report'); await fill(p, 'AddressInput', '9 Sample Road'); await menu(p, 'Rooms'); await at(p, 'StagePicker').locator('select').selectOption('Move-out');
  await at(p, 'RoomCards').getByText('Kitchen', { exact: true }).click(); await at(p, 'ThingCards').getByText('Oven and cooktop').click(); await at(p, 'WasText').getByText('At move-in: Not clean. Grease on the door.').waitFor(); assert.equal(await at(p, 'InInput').isVisible(), false);
  await at(p, 'OutPicker').locator('select').selectOption('Clean and undamaged'); await press(p, 'SaveButton');
  await at(p, 'RoomTabs').getByText('Photos', { exact: true }).click(); await at(p, 'PhotoCards').getByText('Oven door').click();
  await choose(p, 'MatchButton', await photo(p, 'after.png', '#eee')); await at(p, 'OutImage').waitFor(); assert.ok(await shows(at(p, 'OutImage').locator('img')));

  // a saved copy, opened in a browser that has never seen it
  await menu(p, 'Report'); const [file] = await Promise.all([p.waitForEvent('download'), press(p, 'BackupButton')]), path = await file.path(), saved = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(Object.keys(saved.files).length, 13);
  await p.reload(); await at(p, 'RoomCards').getByText('12 photos').waitFor(); await at(p, 'RoomCards').getByText('Kitchen', { exact: true }).click(); await at(p, 'RoomTabs').getByText('Photos', { exact: true }).click(); await at(p, 'PhotoCards').getByText('Oven door').waitFor();
  if (process.env.BROWSER !== 'webkit') assert.ok(await shows(at(p, 'PhotoCards').locator('img').first())); // the test WebKit can't store files, as in a private window
  assert.deepEqual(p.errors, []);
  const q = await page({ view: [390, 800] }); await openLink(q); await menu(q, 'Report');
  await choose(q, 'RestoreButton', { name: 'copy.json', mimeType: 'application/json', buffer: readFileSync(path) }); await q.getByRole('button', { name: 'Restore' }).click();
  await at(q, 'TitleText').getByText('9 Sample Road').waitFor(); await q.reload(); await at(q, 'RoomCards').getByText('Kitchen', { exact: true }).click(); await at(q, 'RoomTabs').getByText('Photos', { exact: true }).click();
  assert.ok(await shows(at(q, 'PhotoCards').locator('img').first()));

  // the two reports
  await menu(q, 'Report'); const both = await print(q, 'PrintBothButton'), words = await both.locator('body').innerText();
  for (const w of ['Rental condition record', '9 Sample Road', 'At move-out', 'Not clean. Grease on the door.', 'Kitchen: Oven door', 'Not recorded', 'Agent or owner']) assert.ok(words.includes(w), w);
  assert.equal(await both.locator('img').count(), 13); for (const i of [0, 1, 12]) assert.ok(await shows(both.locator('img').nth(i)));
  assert.equal(await both.evaluate(() => { const [a, b] = [...document.images].map((i) => i.getBoundingClientRect()); return Math.abs(a.top - b.top) < 2 && b.left > a.left; }), true, 'side by side');
  await both.close(); const first = await print(q, 'PrintInButton'), early = await first.locator('body').innerText();
  assert.ok(early.includes('At move-in')); assert.ok(!early.includes('At move-out')); assert.ok(!/move-out/i.test(early)); assert.equal(await first.locator('img').count(), 12);
  assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(q.errors, []);
});

test('a browser that can’t keep files says so, and a saved copy still has the photo', async () => {
  const p = await page({ view: [390, 800] }); await p.context().addInitScript(() => { IDBFactory.prototype.open = () => { throw new Error('not here'); }; }); await openLink(p);
  await at(p, 'RoomCards').getByText('Kitchen', { exact: true }).click(); await at(p, 'RoomTabs').getByText('Photos', { exact: true }).click(); await choose(p, 'AddPhotosButton', await photo(p, '1.png', '#b33'));
  await p.getByText('couldn’t be kept in this browser').waitFor(); await p.locator('[data-ab="not-saved"] button').click(); await menu(p, 'Report');
  const [file] = await Promise.all([p.waitForEvent('download'), press(p, 'BackupButton')]), saved = JSON.parse(readFileSync(await file.path(), 'utf8'));
  assert.match(Object.values(saved.files)[0], /^data:image\/jpeg;base64,/); assert.deepEqual(p.errors, []);
});
