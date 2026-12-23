// The panels, end to end in real Chromium: whose settings are showing, names, the note while typing, what something is in, and
// room for everything on a small screen.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { setReading } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), URL_ = 'http://127.0.0.1:8127/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open(width = 1366, height = 650, reading = '') {
  const ctx = await browser.newContext({ viewport: { width, height } }); await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(URL_);
  if (reading) await setReading(p, reading);
  await p.click('[data-do=example]'); return p;
}
const frame = (p) => p.frameLocator('iframe[title="Preview of your page"]');
const settings = (p) => p.$$eval('.which button', (l) => l.filter((b) => b.getAttribute('aria-current')).map((b) => b.textContent).join());
const on = async (p, sel, dbl) => { const r = await frame(p).locator(sel).first().boundingBox(); await p.mouse[dbl ? 'dblclick' : 'click'](r.x + 30, r.y + 8); };
const note = (p) => p.$eval('.keys', (e) => e.innerText.replace(/\s+/g, ' ').trim());

test('picking something shows only its settings, and This page and Whole site are one click away', async () => {
  const p = await open(); assert.equal(await settings(p), 'This page'); assert.equal(await p.locator('.props [name=style]').count(), 0);
  await on(p, '.hero p'); assert.equal(await p.textContent('.props h2'), 'Paragraph'); assert.equal(await settings(p), ''); assert.equal(await p.locator('.props [name=page-name], .props [name=style]').count(), 0);
  await p.click('[data-settings=site]'); assert.equal(await settings(p), 'Whole site'); assert.ok(await p.locator('.props [name=style]').count()); assert.equal(await p.locator('.props [name=page-name]').count(), 0); assert.equal(await p.isVisible('.pickbox'), false);
  await p.click('[data-settings=page]'); assert.equal(await p.inputValue('.props [name=page-name]'), 'Home');
  await p.click('[data-do=look]'); assert.equal(await settings(p), 'Whole site'); await p.click('[data-id=""]'); assert.equal(await settings(p), 'This page');
  await p.click('[data-do=look]'); await p.click('[data-do=add-page]'); assert.equal(await settings(p), 'This page'); await p.keyboard.type('Our walks'); assert.equal(await p.textContent('.tab-says'), 'Our walks'); assert.equal(await p.textContent('.file'), 'our-walks.html');
  await p.click('[data-do=tab-words]'); await p.keyboard.type('Walks with Bush Club'); await p.fill('.props [name=page-name]', 'Walks'); await p.click('#panel-code'); assert.match(await p.textContent('#code'), /<title>Walks with Bush Club<\/title>/); assert.deepEqual(p.errors, []);
});

test('the site’s name is in the top bar, and a tab is renamed by double-clicking it', async () => {
  const p = await open(); assert.equal(await p.inputValue('.site-name'), 'Bush Club'); await p.fill('.site-name', 'Creek Club'); await p.keyboard.press('Enter');
  await p.click('.tile[data-add=navbar]'); assert.equal(await frame(p).locator('.navbar-name').textContent(), 'Creek Club'); await p.click('[data-do=undo]'); await p.click('[data-do=undo]'); assert.equal(await p.inputValue('.site-name'), 'Bush Club');
  await p.click('[data-do=add-page]'); const names = () => p.$$eval('.pages [data-page]', (l) => l.map((b) => b.textContent)), tab = (n) => p.locator('.pages [data-page]').nth(n);
  await tab(0).dblclick(); await p.keyboard.type('Start'); await p.keyboard.press('Escape'); assert.deepEqual(await names(), ['Home', 'Page 2']);
  await tab(1).dblclick(); assert.equal(await p.inputValue('.tab-name'), 'Page 2'); await p.keyboard.type('Our team'); await p.keyboard.press('Enter'); assert.deepEqual(await names(), ['Home', 'Our team']); assert.equal(await p.textContent('.file'), 'our-team.html'); assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Our team');
  await p.keyboard.press('F2'); await p.keyboard.type('Crew'); await p.click('.site-name'); assert.deepEqual(await names(), ['Home', 'Crew']); await tab(1).dblclick(); await p.fill('.tab-name', ' '); await p.keyboard.press('Enter'); assert.deepEqual(await names(), ['Home', 'Crew']);
  await p.click('[data-do=undo]'); assert.deepEqual(await names(), ['Home', 'Our team']); assert.deepEqual(p.errors, []);
});

test('while typing, a note says what the symbols do and what the keys do here', async () => {
  const p = await open(); await on(p, '.hero p', true); assert.equal(await note(p), 'Enter new paragraph Esc finish');
  await p.fill('.editor', 'A **big** and *small* walk'); assert.match(await note(p), /^\*\* makes words bold\. \* makes words italic\. You’ll see it when you finish\. Enter/); await p.fill('.editor', '5 * 3 * 2 **'); assert.equal(await note(p), 'Enter new paragraph Esc finish');
  await p.keyboard.press('End'); await p.keyboard.press('Enter'); assert.equal(await note(p), 'Enter finish Backspace remove'); await p.keyboard.press('Backspace'); assert.equal(await note(p), 'Enter new paragraph Esc finish'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.keys').count(), 0);
  await on(p, 'h1', true); assert.equal(await note(p), 'Enter finish'); await p.keyboard.press('Escape');
  await p.locator('.tile[data-add=list]').click(); await frame(p).locator('li').first().scrollIntoViewIfNeeded(); await on(p, 'li', true); assert.equal(await note(p), 'Enter new item Esc finish');
  await p.keyboard.press('Escape'); await frame(p).locator('footer p').scrollIntoViewIfNeeded(); await p.locator('.scroller').evaluate((e) => { e.scrollTop = 1e5; }); await on(p, 'footer p', true); // the end of the page: it's still all in view
  const [k, s] = [await p.locator('.keys').boundingBox(), await p.locator('.sheet').boundingBox()]; assert.ok(k.y + k.height <= s.y + s.height + 1); assert.deepEqual(p.errors, []);
});

test('what something is in has a solid outline, and a line down its code', async () => {
  const p = await open(), parents = () => p.$$eval('.handle.parent', (l) => l.map((e) => e.textContent).join()), beside = () => p.$$eval('.line.in-parent .t', (l) => [l[0], l.at(-1)].map((e) => e?.textContent.trim()));
  await p.click('#panel-code'); await on(p, '.hero p'); assert.equal(await parents(), 'Hero'); assert.deepEqual(await beside(), ['<section class="hero">', '</section>']);
  await on(p, '.card img'); assert.equal(await parents(), 'Card'); assert.deepEqual(await beside(), ['<article class="card">', '</article>']);
  await p.click('.handle:text-is("Hero")'); assert.equal(await parents(), ''); assert.deepEqual(await beside(), ['<body>', '</body>']);
  await p.click('[data-settings=page]'); assert.equal(await parents(), ''); assert.equal(await p.locator('.in-parent').count(), 0); assert.deepEqual(p.errors, []);
});

test('the outline always has room, the top bar keeps to one line, and pressing twice beside the page doesn’t select it', async () => {
  for (const [w, h, r, rows] of [[1280, 600, 'large', 4], [1366, 650, 'large', 5], [1366, 650, '', 7], [1280, 600, '', 6]]) {
    const p = await open(w, h, r), [tree, row] = await p.$eval('.tree', (t) => [t.clientHeight, t.querySelector('li').offsetHeight]); assert.ok(tree >= rows * row, `${w} ${r}: ${tree / row} rows`); assert.ok((await p.locator('.top').boundingBox()).height < 62, `${w} ${r}: one line`);
    await p.locator('.tile[data-layout]').last().click(); await p.context().close();
  }
  const p = await open(), s = await p.locator('.scroller').boundingBox(); for (const [x, y] of [[s.x - 6, s.y + 100], [s.x + 60, s.y + s.height + 7]]) { await p.mouse.dblclick(x, y); assert.equal(await p.evaluate(() => getSelection().isCollapsed || getSelection().rangeCount === 0), true, `${x} ${y}`); }
});
