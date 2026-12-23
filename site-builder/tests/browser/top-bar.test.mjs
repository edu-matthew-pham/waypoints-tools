// The top bar: its two menus by mouse and keyboard, what stays put, and that it fits on one line.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromFile, readingNow, setReading } from './top-bar.mjs';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), TOOL = 'http://127.0.0.1:8141/site-builder/', LESSON = TOOL + '?lesson=code/site-builder/bar';
const F = '```', lesson = JSON.stringify({ files: { 'lesson.md': `---\ntitle: "What’s inside a component?"\n---\n\n## Build\n\n${F}step\ntool: { name: site-builder, level: 2 }\n${F}\n\nPress **File**, then **New**.\n` } });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open(url = TOOL, { width = 1366, wide = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 650 } });
  await ctx.route('**', (r) => (r.request().url().startsWith(TOOL) ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: lesson })));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(url);
  if (wide) await p.addStyleTag({ content: ':root, button, input, select { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' }); // as wide as GitHub's
  if (url !== TOOL) await p.waitForSelector('.step .dots');
  return p;
}
const shown = (p) => p.$$eval('.menu:not([hidden])', (l) => l.map((m) => m.getAttribute('aria-label'))), focused = (p) => p.evaluate(() => document.activeElement.dataset.do || document.activeElement.dataset.reading);

test('File and Options work by mouse and by keyboard, one at a time', async () => {
  const p = await open(); await p.click('[data-do=file]'); assert.deepEqual(await shown(p), ['File']); assert.equal(await focused(p), 'new'); assert.equal(await p.getAttribute('[data-do=file]', 'aria-expanded'), 'true');
  await p.click('[data-do=options]'); assert.deepEqual(await shown(p), ['Options']); await p.click('.site-name'); assert.deepEqual(await shown(p), []);
  await p.focus('[data-do=file]'); await p.keyboard.press('ArrowDown'); assert.equal(await focused(p), 'new'); await p.keyboard.press('ArrowDown'); assert.equal(await focused(p), 'open'); await p.keyboard.press('ArrowDown'); assert.equal(await focused(p), 'new', 'round to the top; Save as isn’t offered yet');
  await p.keyboard.press('End'); assert.equal(await focused(p), 'open'); await p.keyboard.press('Escape'); assert.deepEqual(await shown(p), []); assert.equal(await focused(p), 'file');
  await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); assert.deepEqual(await shown(p), []); assert.equal(await focused(p), 'save', 'Tab goes on along the bar');
  await setReading(p, 'large cream'); assert.equal(await readingNow(p), 'large cream'); assert.deepEqual(await shown(p), []); await p.reload(); assert.equal(await readingNow(p), 'large cream');
  await p.click('[data-do=options]'); assert.equal(await focused(p), 'large cream', 'it opens on the one that’s chosen'); assert.equal(await p.locator('.menu [role=menuitemradio][aria-checked=true]').count(), 1); assert.deepEqual(p.errors, []);
});

test('Escape closes a menu and leaves Preview open', async () => {
  const p = await open(); await p.click('[data-do=example]'); await p.click('[data-do=preview]'); await p.click('[data-do=file]'); await p.keyboard.press('Escape');
  assert.deepEqual(await shown(p), []); assert.equal(await p.getAttribute('#app', 'data-view'), 'preview'); await p.keyboard.press('Escape'); assert.equal(await p.getAttribute('#app', 'data-view'), 'edit');
});

test('Undo stays put, whatever the note beside Save says', async () => {
  const p = await open(), x = async () => (await p.locator('[data-do=undo]').boundingBox()).x, start = await x(); assert.equal(await p.textContent('.saved'), '');
  await p.click('.tile[data-add=heading]'); assert.equal(await p.textContent('.saved'), 'Kept in this browser'); assert.equal(await x(), start);
  await p.evaluate(() => { delete window.showSaveFilePicker; }); await p.keyboard.press('Escape'); await p.click('[data-do=save]'); await p.waitForFunction(() => /^Saved: /.test(document.querySelector('.saved').textContent)); assert.equal(await x(), start);
  await fromFile(p, 'new'); assert.equal(await x(), start); assert.deepEqual(p.errors, []);
});

test('the bar is on one line and nothing in it is cut off, at each laptop size, with a lesson, larger text and a wide font; on a tablet it can wrap, and the menus stay on the screen', async () => {
  for (const url of [TOOL, LESSON]) for (const width of [820, 1024, 1180, 1280, 1366, 1920]) for (const wide of [false, true]) {
    const p = await open(url, { width, wide }); await p.fill('.site-name', 'A rather long name for a site');
    for (const look of ['', 'large']) {
      await setReading(p, look);
      const bar = await p.$eval('.top', (t) => ({ over: t.scrollWidth - t.clientWidth, height: t.offsetHeight, name: t.querySelector('.site-name').offsetWidth, cut: [...t.querySelectorAll('button, h1')].filter((b) => !b.closest('.menu') && b.offsetWidth && b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent) }));
      const at = `${width} ${wide ? 'wide font' : ''} ${look} ${url === LESSON ? 'lesson' : ''}`; assert.ok(bar.over <= 0 && (bar.height < 72 || width < 1280) && bar.name > 70, at + JSON.stringify(bar)); assert.deepEqual(bar.cut, [], at);
      for (const name of ['file', 'options', 'share']) { await p.click(`[data-do=${name}]`); const m = await p.locator('.menu:not([hidden])').boundingBox(); assert.ok(m.x >= 0 && m.x + m.width <= width && (m.y + m.height <= 650 || width < 1280), at + name); await p.keyboard.press('Escape'); }
    }
    await p.context().close();
  }
});
