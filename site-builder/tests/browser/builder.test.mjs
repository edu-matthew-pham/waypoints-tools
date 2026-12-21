// Site Builder in real Chromium, from the built index.html (npm run build first).
// Run: npm run test:browser (needs `npx playwright install chromium` once; CHROMIUM_PATH uses another copy).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readZip } from '../../../shared/zip.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8124/site-builder/'; // never contacted: answered below
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open({ example = false, view = [1366, 768] } = {}) {
  const ctx = await browser.newContext({ viewport: { width: view[0], height: view[1] }, acceptDownloads: true });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage();
  p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  await p.goto(URL_);
  if (example) await p.click('[data-do=example]');
  return p;
}
const item = (p, text) => p.locator('[role=treeitem]', { hasText: text }).first();
const outline = (p) => p.$$eval('[role=treeitem]', (r) => r.map((x) => x.getAttribute('aria-level') + ' ' + x.querySelector('.what').textContent));
const picked = (p) => p.$eval('[role=treeitem][aria-selected=true]', (r) => r.querySelector('.what').textContent + '|' + r.querySelector('.snip').textContent);
const codeText = (p) => p.$$eval('#code .line .t', (l) => l.map((x) => x.textContent).join('\n') + '\n');
const marked = (p) => p.$$eval('#code .line.on .t', (l) => l.map((x) => x.textContent.trim()));
const message = (p) => p.textContent('[role=status]');
const frame = (p) => p.frameLocator('.sheet iframe');

test('build a page from the three components, then find it again after a refresh', async () => {
  const p = await open();
  for (const c of ['hero', 'cards', 'footer']) await p.click(`.tile[data-add=${c}]`);
  assert.deepEqual((await outline(p)).filter((r) => r.startsWith('2')), ['2 Hero', '2 Card row', '2 Footer']);
  await item(p, 'Say what your site is about').click();
  await p.fill('.props [name=text]', 'My <great> site');
  assert.equal(await frame(p).locator('h1').textContent(), 'My <great> site');
  assert.match(await codeText(p), /<h1>My &lt;great&gt; site<\/h1>/);
  await p.reload();
  assert.equal(await frame(p).locator('h1').textContent(), 'My <great> site');
  assert.deepEqual(p.errors, []);
});

test('picking is in step: outline, preview and code, each way', async () => {
  const p = await open({ example: true });
  await item(p, 'Grow').click();
  assert.deepEqual(await marked(p), ['<h2>Grow</h2>']);
  await p.locator('#code .line', { hasText: 'Component: Footer' }).click();
  assert.match(await picked(p), /^Footer/);
  // a click in the preview, on the hero's button: picks it and doesn't follow the link
  await p.locator('.scroller').evaluate((s) => { s.scrollTop = 0; });
  const b = await frame(p).locator('a.button').boundingBox();
  await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  assert.equal(await picked(p), 'Button|See what we do');
  assert.deepEqual(await marked(p), ['<a class="button" href="#what-we-do">See what we do</a>']);
  await p.click('[data-file=css]');
  assert.ok((await marked(p)).includes('.button {'));
  await p.locator('#code .line', { hasText: '.card-row {' }).click();
  assert.match(await picked(p), /^Card row/);
  assert.deepEqual(p.errors, []);
});

test('the keyboard alone: walk, move up, down, in and out, delete, undo', async () => {
  const p = await open({ example: true });
  await item(p, 'Page').click();
  for (const k of ['ArrowDown', 'ArrowDown']) await p.keyboard.press(k);
  assert.equal(await picked(p), 'Heading|Come outside with Bush Club');
  await p.keyboard.press('Shift+ArrowDown');
  assert.deepEqual((await outline(p)).slice(1, 5), ['2 Hero', '3 Paragraph', '3 Heading', '3 Button']);
  await p.keyboard.press('Shift+ArrowLeft');
  assert.deepEqual((await outline(p)).slice(1, 5), ['2 Hero', '3 Paragraph', '3 Button', '2 Heading']);
  assert.equal(await p.evaluate(() => document.activeElement.querySelector('.what')?.textContent), 'Heading', 'focus stays on what moved');
  await p.keyboard.press('Shift+ArrowRight');
  assert.deepEqual((await outline(p)).slice(1, 5), ['2 Hero', '3 Paragraph', '3 Button', '3 Heading']);
  const before = await outline(p);
  await p.keyboard.press('Delete');
  assert.equal((await outline(p)).length, before.length - 1);
  await p.keyboard.press('Control+z');
  assert.deepEqual(await outline(p), before);
  await p.keyboard.press('Home'); await p.keyboard.press('Shift+ArrowUp');
  assert.match(await message(p), /Pick something/);
  assert.deepEqual(p.errors, []);
});

test('dragging: from Add into a card, from card to card, and a wrong place says why', async () => {
  const p = await open({ example: true, view: [1366, 1100] }); // tall, so no row has to be scrolled to mid-drag
  await p.dragAndDrop('.tile[data-add=list]', '[role=treeitem]:has(code:text-is("article.card"))');
  assert.deepEqual((await outline(p)).slice(6, 13), ['3 Card', '4 Image', '4 Heading', '4 Paragraph', '4 List', '5 List item', '5 List item']);
  const row = await item(p, 'Record').boundingBox();
  await item(p, 'Grow').dragTo(item(p, 'Record'), { targetPosition: { x: 80, y: row.height - 3 } });
  assert.equal(await picked(p), 'Heading|Grow');
  assert.match(await codeText(p), /<h2>Record<\/h2>\n\s+<h2>Grow<\/h2>/);
  const before = await outline(p);
  await p.dragAndDrop('.tile[data-add=hero]', '[role=treeitem]:has(code:text-is("article.card"))');
  assert.deepEqual(await outline(p), before);
  assert.match(await message(p), /A hero is a whole section/);
  assert.deepEqual(p.errors, []);
});

test('typing in a box is one undo step; a used id is refused', async () => {
  const p = await open({ example: true });
  await item(p, 'Come outside').click();
  await p.fill('.props [name=text]', ''); await p.type('.props [name=text]', 'Hello there');
  await p.keyboard.press('Control+z');
  assert.equal(await p.inputValue('.props [name=text]'), 'Come outside with Bush Club');
  await p.locator('[role=treeitem]:has(code:text-is("section.hero"))').click();
  await p.fill('.props [name=anchor]', 'What we do'); await p.keyboard.press('Tab');
  assert.match(await message(p), /already used/);
  assert.equal(await p.inputValue('.props [name=anchor]'), '');
  assert.deepEqual(p.errors, []);
});

test('changing the picture changes its built-in description, but not one the student wrote', async () => {
  const p = await open({ example: true });
  await item(p, 'A plant in a pot').click();
  await p.check('.props [value=planet]', { force: true });
  assert.equal(await p.inputValue('.props [name=alt]'), 'A planet with a ring');
  await p.fill('.props [name=alt]', 'My planet');
  await p.check('.props [value=book]', { force: true });
  assert.equal(await p.inputValue('.props [name=alt]'), 'My planet');
  assert.match(await codeText(p), /src="images\/book\.svg" alt="My planet"/);
});

test('the download is the code view exactly, and opens from a folder', async () => {
  const p = await open({ example: true });
  const html = await codeText(p);
  await p.click('[data-file=css]');
  const css = await codeText(p);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=export]')]);
  assert.equal(d.suggestedFilename(), 'bush-club-website.zip');
  const files = await readZip(new Uint8Array(readFileSync(await d.path()))), text = (n) => new TextDecoder().decode(files.get(n));
  assert.equal(text('index.html'), html); assert.equal(text('css/style.css'), css);
  const dir = mkdtempSync(join(tmpdir(), 'site-'));
  try {
    for (const [n, bytes] of files) { mkdirSync(dirname(join(dir, n)), { recursive: true }); writeFileSync(join(dir, n), bytes); }
    for (const width of [1200, 375]) {
      const site = await browser.newPage({ viewport: { width, height: 700 } }), failed = [];
      site.on('requestfailed', (r) => failed.push(r.url())); site.on('console', (m) => m.type() === 'error' && failed.push(m.text()));
      await site.goto(pathToFileURL(join(dir, 'index.html')).href);
      const seen = await site.evaluate(() => ({ hero: getComputedStyle(document.querySelector('.hero')).backgroundColor, images: [...document.images].map((i) => i.naturalWidth), wide: document.documentElement.scrollWidth }));
      assert.equal(seen.hero, 'rgb(31, 78, 95)'); assert.deepEqual(seen.images, [640, 640, 640]);
      assert.ok(seen.wide <= width, 'no sideways scrolling at ' + width);
      await site.click('a.button'); assert.match(site.url(), /#what-we-do$/);
      assert.deepEqual(failed, []);
      await site.close();
    }
  } finally { rmSync(dir, { recursive: true }); }
});

test('a damaged saved site starts a new one and is kept aside', async () => {
  const p = await open();
  await p.evaluate(() => localStorage.setItem('site-builder.project', '{oops'));
  await p.reload();
  assert.match(await message(p), /couldn’t be opened/);
  assert.equal(await p.evaluate(() => localStorage.getItem('site-builder.project.unreadable')), '{oops');
  await p.click('.tile[data-add=hero]');
  assert.equal(await frame(p).locator('.hero').count(), 1);
});
