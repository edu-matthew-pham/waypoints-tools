// End-to-end test for students' own picture uploads in real Chromium (from the built index.html).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromShare } from './top-bar.mjs';
import { fromFile } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readZip } from '../../../shared/zip.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8125/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(view = [1366, 650]) {
  const ctx = await browser.newContext({ viewport: { width: view[0], height: view[1] }, acceptDownloads: true });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  await p.goto(URL_);
  return p;
}

// Make a valid 1200x600 PNG in the browser via canvas so we can test 800px resizing end-to-end
async function makePngBuffer(page, width, height) {
  const b64 = await page.evaluate(([w, h]) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#3f7d5c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffc857'; g.fillRect(40, 40, w - 80, h - 80);
    return c.toDataURL('image/png').split(',')[1];
  }, [width, height]);
  return Buffer.from(b64, 'base64');
}

test('upload a picture, resize to 800px, prompt for alt text, persist across reload, export, save/open .site.zip, and remove', async () => {
  const p = await open([1366, 650]);
  const bigPng = await makePngBuffer(p, 1200, 600);

  // Add an Image element
  await p.click('.tile[data-add=image]');
  await p.waitForSelector('[data-do=upload-picture]');

  // Upload via file chooser
  const [chooser] = await Promise.all([
    p.waitForEvent('filechooser'),
    p.click('[data-do=upload-picture]'),
  ]);
  await chooser.setFiles({ name: 'My Photo!.PNG', mimeType: 'image/png', buffer: bigPng });

  // Wait for upload tile and check alt text cleared & focused
  await p.waitForSelector('.upload-tile [data-remove-upload="my-photo.png"]');
  assert.equal(await p.inputValue('.props [name=alt]'), '');
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('name')), 'alt');
  assert.match(await p.textContent('[role=status]'), /my-photo\.png.*Describe/);

  // Enter alt text and check generated HTML
  await p.fill('.props [name=alt]', 'Green and gold flag');
  await p.click('[data-tab=code]');
  const html = await p.$$eval('#code .line .t', (l) => l.map((x) => x.textContent).join('\n'));
  assert.match(html, /<img src="images\/my-photo\.png" alt="Green and gold flag">/);

  // Check preview iframe renders the resized 800x400 image from blob: URL
  const previewImg = p.frameLocator('.sheet iframe').locator('img');
  await previewImg.waitFor();
  const dims = await previewImg.evaluate(async (img) => {
    if (!img.complete) await new Promise((ok) => { img.onload = ok; img.onerror = ok; });
    return { src: img.getAttribute('src'), w: img.naturalWidth, h: img.naturalHeight };
  });
  assert.match(dims.src, (process.env.BROWSER ? /^(blob|data):/ : /^blob:/));
  assert.equal(dims.w, 800);
  assert.equal(dims.h, 400);

  // Reload page: IndexedDB image should still load and render
  await p.reload();
  const afterReload = await p.frameLocator('.sheet iframe').locator('img').evaluate(async (img) => {
    if (!img.complete) await new Promise((ok) => { img.onload = ok; img.onerror = ok; });
    return { src: img.getAttribute('src'), w: img.naturalWidth, h: img.naturalHeight };
  });
  assert.match(afterReload.src, (process.env.BROWSER ? /^(blob|data):/ : /^blob:/));
  assert.equal(afterReload.w, 800);

  // Export website -> zip includes images/my-photo.png
  const [exportDl] = await Promise.all([
    p.waitForEvent('download'),
    fromShare(p, 'export'),
  ]);
  const exportBytes = readFileSync(await exportDl.path());
  const exportEntries = await readZip(new Uint8Array(exportBytes));
  assert.ok(exportEntries.has('images/my-photo.png'));
  assert.match(new TextDecoder().decode(exportEntries.get('index.html')), /src="images\/my-photo\.png"/);

  // Save editable site -> downloads .site.zip (disable showSaveFilePicker so download triggers in headless Chromium)
  await p.evaluate(() => { delete window.showSaveFilePicker; delete window.showOpenFilePicker; });
  const [saveDl] = await Promise.all([
    p.waitForEvent('download'),
    p.click('[data-do=save]'),
  ]);
  assert.match(saveDl.suggestedFilename(), /\.site\.zip$/);
  const savedZipPath = await saveDl.path();

  // Start a new site, then Open the .site.zip back
  await fromFile(p, 'new');
  assert.equal(await p.frameLocator('.sheet iframe').locator('img').count(), 0);
  const [openChooser] = await Promise.all([
    p.waitForEvent('filechooser'),
    fromFile(p, 'open'),
  ]);
  await openChooser.setFiles(savedZipPath);
  await p.frameLocator('.sheet iframe').locator('img').waitFor();
  const reopened = await p.frameLocator('.sheet iframe').locator('img').evaluate(async (img) => {
    if (!img.complete) await new Promise((ok) => { img.onload = ok; img.onerror = ok; });
    return { w: img.naturalWidth, alt: img.getAttribute('alt') };
  });
  assert.equal(reopened.w, 800);
  assert.equal(reopened.alt, 'Green and gold flag');

  // Trying to remove while used is refused; switching to built-in lets us remove it
  await p.click('[data-tab=outline]');
  await p.click('[role=treeitem]:has(.what:text-is("Image"))');
  await p.click('[data-remove-upload="my-photo.png"]');
  assert.match(await p.textContent('[role=status]'), /used on Home/);
  await p.locator('.pictures:not(.uploads) label', { hasText: 'Hills' }).click();
  await p.click('[data-remove-upload="my-photo.png"]');
  assert.equal(await p.locator('[data-remove-upload="my-photo.png"]').count(), 0);

  // Save now goes back to .site.json
  const [jsonDl] = await Promise.all([
    p.waitForEvent('download'),
    p.click('[data-do=save]'),
  ]);
  assert.match(jsonDl.suggestedFilename(), /\.site\.json$/);
  assert.deepEqual(p.errors, []);
});
