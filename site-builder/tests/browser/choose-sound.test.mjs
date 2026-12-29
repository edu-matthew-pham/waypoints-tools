// Choose sound on a page typed by hand: listen, upload, put it in, play it on the page, and find it in the save and the export.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromShare } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readZip } from '../../../shared/zip.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), ROOT = 'http://127.0.0.1:8131/', URL_ = ROOT + 'site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
const wav = (seconds) => { // a quiet tone
  const n = 8000 * seconds, b = Buffer.alloc(44 + n); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  for (let i = 0; i < n; i++) b[44 + i] = 128 + Math.round(20 * Math.sin(i / 3)); return b;
};
const start = async ({ sounds = true } = {}) => {
  const p = await (await browser.newContext({ viewport: { width: 1366, height: 650 }, acceptDownloads: true })).newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
  await p.route(ROOT + '**', (r) => { const m = /app-builder\/sounds\/(\w+\.mp3)/.exec(r.request().url()); return m ? (sounds ? r.fulfill({ contentType: 'audio/mpeg', body: readFileSync(fileURLToPath(new URL(`../../../app-builder/sounds/${m[1]}`, import.meta.url))) }) : r.fulfill({ status: 404 })) : r.fulfill({ contentType: 'text/html', body: HTML }); }); await p.goto(URL_);
  p.text = () => p.inputValue('.typing'); p.upload = async (f) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-sound]')]); await c.setFiles(f); };
  return p;
};
const shot = async (p, name) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const files = async (p, button) => { const [d] = await Promise.all([p.waitForEvent('download'), button === '[data-do=export]' ? fromShare(p, 'export') : p.click(button)]); return readZip(new Uint8Array(readFileSync(await d.path()))); };
const playing = (p, sel) => p.$eval(sel, (a) => !a.paused && a.currentTime > 0);

test('listen, upload, use it, play it, save it and export it', async () => {
  const p = await start(); await p.evaluate(() => { delete window.showSaveFilePicker; }); await p.click('[data-do=write]'); await p.fill('.typing', '<h1>Camp</h1>\n'); await shot(p, 's-button');
  await p.click('[data-do=choose-sound]'); assert.match(await p.textContent('.choose[open]'), /None yet/); assert.equal(await p.isDisabled('[data-do=use-sound]'), true);
  await p.click('[data-play="calm.mp3"]'); assert.equal(await p.textContent('[data-play="calm.mp3"]'), '■'); await p.click('[data-play="pop.mp3"]'); assert.equal(await p.textContent('[data-play="calm.mp3"]'), '▶');
  await p.upload({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }); await p.waitForFunction(() => /Choose a sound file/.test(document.querySelector('.choose[open] .problem').textContent));
  await p.upload({ name: 'broken.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('not a sound') }); await p.waitForFunction(() => /can’t play that file/.test(document.querySelector('.choose[open] .problem').textContent));
  await p.upload({ name: 'big.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(5_100_000) }); await p.waitForFunction(() => /too big/.test(document.querySelector('.choose[open] .problem').textContent));
  await p.upload({ name: 'Camp Song.wav', mimeType: 'audio/x-wav', buffer: wav(4) }); await p.waitForFunction(() => document.querySelector('.choose[open] input:checked')?.closest('.sound-row').querySelector('small').textContent === '0:04'); assert.equal(await p.textContent('.choose[open] .problem'), ''); await shot(p, 's-window');
  await p.click('[data-do=use-sound]'); assert.equal(await p.text(), '<h1>Camp</h1>\n<audio controls src="sounds/camp-song.wav"></audio>'); assert.match(await p.textContent('.found'), /No common mistakes/);
  await p.waitForSelector('.live-sound'); await p.waitForTimeout(300); await shot(p, 's-page');
  const r = await p.locator('.live-sound').boundingBox(); assert.ok(r.width > 100); await p.mouse.click(r.x + 25, r.y + r.height / 2); await p.waitForTimeout(500); assert.equal(await playing(p, '.live-sound'), true); // a real click on the player
  await p.click('.typing'); await p.keyboard.press('Control+End'); await p.keyboard.type('\n<p>More</p>'); assert.equal(await playing(p, '.live-sound'), true); // typing doesn't stop it
  await p.click('[data-do=choose-sound]'); await p.click('.choose[open] label:has(input[value="chime.mp3"])'); await p.click('[data-do=use-sound]'); await p.waitForFunction(() => document.querySelectorAll('.live-sound').length === 2);
  const out = await files(p, '[data-do=export]'); assert.equal(out.get('sounds/camp-song.wav').length, 32044); assert.ok(out.get('sounds/chime.mp3').length > 5000); assert.equal([...out.keys()].filter((k) => k.startsWith('sounds/')).length, 2);
  const save = await files(p, '[data-do=save]'); assert.ok([...save.keys()].some((k) => /^media\/(\w{8}|camp-song)\.wav$/.test(k)));
  await p.reload(); await p.waitForSelector('.live-sound'); await p.waitForFunction(() => document.querySelector('.live-sound').duration > 3.9); assert.deepEqual(p.errors, []);
});
test('remove one: not while it’s used, and it can be put back; Preview plays too', async () => {
  const p = await start(); await p.click('[data-do=write]'); await p.click('[data-do=choose-sound]'); await p.upload({ name: 'one.wav', mimeType: 'audio/wav', buffer: wav(4) }); await p.waitForSelector('[data-remove="one.wav"]');
  await p.click('[data-remove="one.wav"]'); assert.match(await p.textContent('.choose[open] .removed'), /Removed one\.wav/); await p.click('[data-do=put-back]'); await p.click('.choose[open] label:has(input[value="one.wav"])'); await p.click('[data-do=use-sound]');
  await p.click('[data-do=choose-sound]'); await p.click('[data-remove="one.wav"]'); assert.match(await p.textContent('.choose[open] .problem'), /used on this page/); await p.click('[data-do=cancel-sound]');
  await p.click('[data-do=preview]'); await p.waitForSelector('.live-sound'); await p.click('.live-sound', { position: { x: 25, y: 25 } }); await p.waitForTimeout(400); assert.equal(await playing(p, '.live-sound'), true);
  if (process.env.BROWSER !== 'firefox') { // its own player misses a click that comes soon after another
    await p.click('.live-sound', { position: { x: 25, y: 25 } }); await p.waitForTimeout(400); assert.equal(await playing(p, '.live-sound'), false); await p.click('.live-sound', { position: { x: 25, y: 25 } }); await p.waitForTimeout(400);
  }
  await p.keyboard.press('Escape'); assert.equal(await p.getAttribute('#app', 'data-view'), 'edit'); // Chrome's player would keep the key
  await p.focus('[data-do=preview]'); let there = false; for (let i = 0; i < 8 && !there; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(50); there = await p.evaluate(() => document.activeElement.className === 'live-sound'); } assert.equal(there, true, 'reached with Tab');
  await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(50); assert.equal(await p.evaluate(() => document.activeElement.className === 'live-sound'), false);
  await p.click('[data-do=add-page]'); assert.equal(await p.locator('.live-sound').count(), 0); assert.deepEqual(p.errors, []);
});
test('a ready-made sound that can’t be fetched is mentioned at export', async () => {
  const p = await start({ sounds: false }); await p.click('[data-do=write]'); await p.fill('.typing', '<audio controls src="sounds/calm.mp3"></audio>'); const out = await files(p, '[data-do=export]'); assert.equal(out.has('sounds/calm.mp3'), false);
  assert.match(await p.textContent('.message'), /One sound couldn’t be put in/); await p.click('[data-do=full]'); assert.equal(await p.isVisible('[data-do=choose-sound-full]'), true); await shot(p, 's-full');
});
