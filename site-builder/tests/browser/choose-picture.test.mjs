// Choose image on a page typed by hand: the window, the tag it puts in, and writing over the description. From the built index.html.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { setReading } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), URL_ = 'http://127.0.0.1:8131/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
const start = async (size = { width: 1366, height: 650 }) => {
  const p = await (await browser.newContext({ viewport: size })).newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
  await p.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await p.goto(URL_);
  p.png = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 30; c.height = 20; return c.toDataURL().split(',')[1]; }), 'base64');
  p.text = () => p.inputValue('.typing'); p.picked = () => p.$eval('.typing', (t) => t.value.slice(t.selectionStart, t.selectionEnd));
  p.caret = (at) => p.$eval('.typing', (t, i) => { t.focus(); t.setSelectionRange(i, i); }, at);
  return p;
};
const shot = async (p, name) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };

test('upload, use it, and type the description straight over the highlighted words', async () => {
  const p = await start(); assert.equal(await p.locator('[data-do=choose-image]').count(), 0); // a built page picks pictures its own way
  await p.click('[data-do=write]'); await p.fill('.typing', '<h1>My dog</h1>\n<p>This is Biscuit.</p>\n\n<p>She is four.</p>'); await p.caret(40);
  await shot(p, 'button'); await p.click('[data-do=choose-image]'); assert.equal(await p.isDisabled('[data-do=use-picture]'), true); assert.match(await p.textContent('.choose'), /None yet/);
  const [pick] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-here]')]); await pick.setFiles({ name: 'My Dog.png', mimeType: 'image/png', buffer: p.png });
  await p.waitForSelector('.choose input:checked'); assert.equal(await p.textContent('.choose footer code'), 'images/my-dog.png'); await shot(p, 'window');
  await p.click('[data-do=use-picture]'); assert.equal(await p.isVisible('.choose'), false);
  assert.equal(await p.text(), '<h1>My dog</h1>\n<p>This is Biscuit.</p>\n<img src="images/my-dog.png" alt="Describe the picture">\n<p>She is four.</p>');
  assert.equal(await p.picked(), 'Describe the picture'); assert.match(await p.textContent('.found'), /Tip, line 12.*write over/); assert.equal(await p.evaluate(() => document.activeElement.className.includes('typing')), true); await shot(p, 'after');
  assert.equal(await p.frameLocator('.sheet iframe').locator('img').evaluate(async (i) => { await i.decode(); return i.naturalWidth; }), 30);
  // the reminder brings the words back, not the whole line
  await p.caret(0); await p.click('.found li button'); assert.equal(await p.picked(), 'Describe the picture');
  await p.keyboard.type('A brown dog'); assert.match(await p.text(), /alt="A brown dog">/); await p.waitForTimeout(3600); assert.match(await p.textContent('.found'), /No common mistakes/);
  // Undo: the words, then the tag; the upload stays
  await p.click('[data-do=undo]'); assert.match(await p.text(), /alt="Describe the picture"/); await p.click('[data-do=undo]'); assert.doesNotMatch(await p.text(), /<img/);
  await p.click('[data-do=choose-image]'); assert.equal(await p.locator('.choose .choices .pictures').first().locator('label').count(), 1); assert.deepEqual(p.errors, []);
});
test('change a picture, cancel, and use the keyboard', async () => {
  const p = await start(); await p.click('[data-do=write]'); const was = '<h1>a</h1>\n<img src="images/river.svg" alt="My river">'; await p.fill('.typing', was); await p.caret(25);
  await p.click('[data-do=choose-image]'); await p.click('.choose label:has(input[value=forest])'); await p.click('[data-do=cancel-choose]'); assert.equal(await p.text(), was);
  await p.click('[data-do=choose-image]'); assert.equal(await p.isDisabled('[data-do=use-picture]'), true); await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.choose'), false);
  await p.focus('[data-do=choose-image]'); await p.keyboard.press('Enter'); await p.focus('.choose input[value=forest]'); await p.keyboard.press('Space'); await p.keyboard.press('Enter');
  assert.equal(await p.text(), was.replace('river.svg', 'forest.svg')); assert.match(await p.textContent('body'), /Check the description still fits/);
  // from the Outline tab, it comes back to the code
  await p.click('[data-tab=outline]'); await p.click('[data-do=choose-image]'); await p.dblclick('.choose label:has(input[value=coast])'); assert.equal(await p.isVisible('.typing'), true); assert.match(await p.text(), /coast\.svg/); assert.deepEqual(p.errors, []);
});
test('lots of pictures, a small screen and bigger text: the buttons can still be reached', async () => {
  const p = await start({ width: 1280, height: 600 }); await p.click('[data-do=write]'); await setReading(p, 'large'); await p.click('[data-do=choose-image]');
  const [pick] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-here]')]); await pick.setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }); await p.waitForSelector('.choose .problem:not(:empty)');
  for (let i = 0; i < 30; i++) { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-here]')]); await c.setFiles({ name: `A rather long picture name ${i}.png`, mimeType: 'image/png', buffer: p.png }); await p.waitForFunction((n) => document.querySelectorAll('.choose .pictures')[0]?.children.length === n && document.querySelectorAll('.choose .pictures').length === 2, i + 1); }
  assert.equal(await p.textContent('.choose .problem'), ''); await shot(p, 'lots');
  for (const b of ['use-picture', 'cancel-choose', 'upload-here']) { const r = await p.locator(`[data-do=${b}]`).boundingBox(); assert.ok(r.y >= 0 && r.y + r.height <= 600, b); }
  assert.equal(await p.$eval('.choose .choices', (c) => c.scrollWidth <= c.clientWidth), true); assert.deepEqual(p.errors, []);
});
test('remove one of their own: only when nothing uses it, and it can be put back', async () => {
  const p = await start(); await p.click('[data-do=write]'); await p.click('[data-do=choose-image]');
  for (const n of ['one', 'two']) { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-here]')]); await c.setFiles({ name: `${n}.png`, mimeType: 'image/png', buffer: p.png }); await p.waitForSelector(`[data-remove="${n}.png"]`); }
  await p.click('[data-remove="two.png"]'); assert.equal(await p.locator('[data-remove]').count(), 1); assert.match(await p.textContent('.choose .removed'), /Removed two\.png/); assert.equal(await p.isDisabled('[data-do=use-picture]'), true); await shot(p, 'removed');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'upload-here');
  await p.click('[data-do=put-back]'); assert.equal(await p.locator('[data-remove]').count(), 2); assert.equal(await p.locator('.choose .removed').count(), 0);
  await p.click('.choose label:has(input[value="upload:one.png"])'); await p.click('[data-do=use-picture]'); await p.click('[data-do=choose-image]'); await p.click('[data-remove="one.png"]');
  assert.match(await p.textContent('.choose .problem'), /used on this page/); assert.equal(await p.locator('[data-remove]').count(), 2); await shot(p, 'in-use'); assert.deepEqual(p.errors, []);
});
test('in full screen code there’s a button above the code, and it stays in full screen', async () => {
  const p = await start(); await p.click('[data-do=write]'); assert.equal(await p.isVisible('[data-do=choose-image-full]'), true, 'beside the code in the ordinary view too');
  await p.click('[data-do=full]'); await p.waitForTimeout(100); await shot(p, 'full'); await p.click('[data-do=choose-image-full]'); await p.click('.choose label:has(input[value=forest])'); await p.click('[data-do=use-picture]');
  assert.equal(await p.getAttribute('#app', 'data-view'), 'code'); assert.equal(await p.picked(), 'Describe the picture'); assert.match(await p.text(), /forest\.svg/);
  await p.click('[data-do=choose-image-full]'); await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.choose'), false); assert.equal(await p.getAttribute('#app', 'data-view'), 'code'); await shot(p, 'full-after'); assert.deepEqual(p.errors, []);
});
