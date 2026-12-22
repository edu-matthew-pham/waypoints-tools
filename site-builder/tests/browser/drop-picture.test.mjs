// A photo dragged in from outside the browser, and what's said about one that can't be read. From the built index.html.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), URL_ = 'http://127.0.0.1:8131/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function start() {
  const p = await (await browser.newContext({ viewport: { width: 1366, height: 650 } })).newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await p.goto(URL_);
  return { p, errors };
}
// The browser's own events, with a real file, at a point in the window. Gives back what the tool did with them
const fire = (p, kinds, name, type, at) => p.evaluate(async ({ kinds, name, type, at }) => {
  const c = document.createElement('canvas'); c.width = 30; c.height = 20;
  const png = await new Promise((ok) => c.toBlob(ok)), d = new DataTransfer(), out = {};
  d.items.add(new File([/png/.test(type) ? png : 'not a picture'], name, { type }));
  for (const k of kinds) { const e = new DragEvent(k, { dataTransfer: d, bubbles: true, cancelable: true, clientX: at.x, clientY: at.y }); document.elementFromPoint(at.x, at.y).dispatchEvent(e); out[k] = e.defaultPrevented; }
  return out;
}, { kinds, name, type, at });
const inFrame = async (p, sel) => { const f = await p.locator('.sheet iframe').first().boundingBox(), r = await p.frameLocator('.sheet iframe').first().locator(sel).evaluate((e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }); return { x: f.x + r.x, y: f.y + r.y, w: r.w, h: r.h }; };
const says = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.body.innerText), re.source);

test('a photo dropped on a built page lands where the line shows, and Undo takes it away', async () => {
  const { p, errors } = await start();
  await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape'); await p.click('.tile[data-add=paragraph]'); await p.keyboard.press('Escape');
  const words = await inFrame(p, 'p'), at = { x: words.x + 40, y: words.y + 3 }; // the top half: before it
  assert.deepEqual(await fire(p, ['dragover'], 'My Dog.png', 'image/png', at), { dragover: true });
  assert.equal(await p.locator('.dropmark').isVisible(), true);
  await fire(p, ['drop'], 'My Dog.png', 'image/png', at); await says(p, /Added my-dog\.png/);
  assert.deepEqual(await p.frameLocator('.sheet iframe').first().locator('body > *').evaluateAll((e) => e.map((x) => x.tagName)), ['H2', 'IMG', 'P']);
  assert.equal(await p.locator('.dropmark').isVisible(), false);
  assert.equal(await p.evaluate(() => document.activeElement.name), 'alt'); // ready to describe it
  await p.click('[data-do=undo]'); assert.equal(await p.frameLocator('.sheet iframe').first().locator('img').count(), 0);
  assert.deepEqual(errors, []);
});

test('on a typed page, the whole tag goes in', async () => {
  const { p, errors } = await start(); await p.click('[data-do=write]'); await p.fill('.typing', '<h1>Dogs</h1>\n');
  await fire(p, ['dragover', 'drop'], 'My Dog.png', 'image/png', { x: 900, y: 400 }); await says(p, /Added my-dog\.png/);
  assert.match(await p.inputValue('.typing'), /<h1>Dogs<\/h1>\s*<img src="images\/my-dog\.png" alt="[^"]*">/);
  assert.deepEqual(errors, []);
});

test('nothing dropped can take the tool’s place, and each says why', async () => {
  const { p, errors } = await start(); await p.click('.tile[data-add=image]'); const at = { x: 900, y: 400 };
  assert.equal(await p.textContent('.props [data-add]').catch(() => ''), '');
  assert.deepEqual(await fire(p, ['dragover', 'drop'], 'club.site.json', 'application/json', at), { dragover: true, drop: true }); await says(p, /Only pictures can be dropped here/);
  await fire(p, ['drop'], 'IMG_1.HEIC', '', at); await says(p, /IMG_1\.HEIC is an iPhone photo \(HEIC\), which this browser can’t open/);
  await fire(p, ['drop'], 'broken.jpg', 'image/jpeg', at); await says(p, /Could not read that picture/);
  await p.click('[data-do=preview]'); assert.deepEqual(await fire(p, ['drop'], 'My Dog.png', 'image/png', at), { drop: true }); await says(p, /Go back to editing/);
  assert.deepEqual(errors, []);
});

test('a gallery offers “an image”', async () => {
  const { p } = await start(); await p.click('.tile[data-add=gallery]'); assert.equal((await p.textContent('.props [data-add=image]')).trim(), 'Add an image');
});
