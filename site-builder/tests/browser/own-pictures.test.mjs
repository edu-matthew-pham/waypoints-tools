// A student's own picture in HTML they type: on a typed page, and in a Custom HTML block. From the built index.html.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), URL_ = 'http://127.0.0.1:8131/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

test('their own picture shows, and isn’t called a mistake', async () => {
  const p = await (await browser.newContext({ viewport: { width: 1366, height: 650 } })).newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await p.goto(URL_);
  const png = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 30; c.height = 20; return c.toDataURL().split(',')[1]; }), 'base64');
  await p.click('.tile[data-add=image]'); const [pick] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-picture]')]); await pick.setFiles({ name: 'My Dog.png', mimeType: 'image/png', buffer: png }); await p.waitForSelector('[data-remove-upload="my-dog.png"]');
  // a block
  await p.click('.tile[data-add=html]'); const block = p.locator('.props textarea'); await block.fill('<img src="images/my-dog.png" alt="Dog">'); assert.match(await p.textContent('.block-check'), /No mistakes/);
  await block.fill('<img src="images/My Dog.PNG" alt="Dog">'); assert.match(await p.textContent('.block-check'), /Did you mean images\/my-dog\.png\?/);
  // a typed page
  await p.click('[data-do=add-page]'); await p.click('[data-do=write]'); const type = async (t) => { await p.fill('.typing', t); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(900); };
  await type('<img src="images/my-dog.png" alt="Dog">\n<a href="images/my-dog.png">See it big</a>'); assert.match(await p.textContent('.found'), /^\s*No common mistakes found\.\s*$/);
  assert.equal(await p.frameLocator('.sheet iframe').locator('img').evaluate(async (i) => { await i.decode(); return i.naturalWidth; }), 30);
  await type('<img src="images/my-dgo.png" alt="Dog">'); assert.match(await p.textContent('.found'), /Did you mean images\/my-dog\.png\?/);
  assert.deepEqual(errors, []);
});
