// From the second test report, in real Chromium: a site with big pictures opens again in another browser
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromFile } from './top-bar.mjs';
import { copyFileSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), URL_ = 'http://127.0.0.1:8131/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 }, acceptDownloads: true }); await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.addInitScript(() => { delete window.showOpenFilePicker; delete window.showSaveFilePicker; }); await p.goto(URL_); return p;
}
const says = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector('[role=status]').textContent), re.source);
const chooser = async (p, press, files) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), press()]); await c.setFiles(files); };
const shown = (p) => p.frameLocator('.sheet iframe').locator('img').evaluateAll((l) => l.map((i) => i.naturalWidth > 0));

test('six 4.6 MB pictures: saved, then opened in another browser; a picture in a saved component can’t be removed', async () => {
  const p = await open(), gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  for (let i = 1; i <= 6; i++) {
    await p.click('.tile[data-add=image]'); const noise = Buffer.alloc(4.6e6, i); await chooser(p, () => p.click('[data-do=upload-picture]'), { name: `big-${i}.gif`, mimeType: 'image/gif', buffer: Buffer.concat([gif, noise]) }); await p.locator(`[data-remove-upload="big-${i}.gif"]`).waitFor();
  }
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=save]')]), path = await d.path(); assert.ok(statSync(path).size > 27e6);
  const big = join(dirname(path), 'my-site.site.zip'); copyFileSync(path, big); // by its place: 50 MB is the most a test may hand over
  const q = await open(); await chooser(q, () => fromFile(q, 'open'), big); await says(q, /Opened/);
  await q.waitForFunction(() => { const l = [...document.querySelector('.sheet iframe').contentDocument.images]; return l.length === 6 && l.every((i) => i.complete); }); assert.deepEqual(await shown(q), Array(6).fill(true)); assert.deepEqual([...p.errors, ...q.errors], []);
  // 3: in a saved component, then nowhere on the page
  await fromFile(q, 'new'); await q.click('.tile[data-add=section]'); await q.click('[data-do=fold-all]'); await q.click('[role=treeitem][data-tag=p]'); await q.click('.tile[data-add=image]'); await chooser(q, () => q.click('[data-do=upload-picture]'), { name: 'dog.gif', mimeType: 'image/gif', buffer: gif }); await q.locator('[data-remove-upload="dog.gif"]').waitFor();
  await q.click('[role=treeitem][data-tag="section.text-section"]'); await q.click('[data-do=save-component]'); await q.keyboard.type('Pets'); await q.click('[data-do=save-component-confirm]'); await says(q, /Saved “Pets”/);
  await q.locator('[role=treeitem][data-tag^="section.text-section"]').click(); await q.keyboard.press('Delete'); await q.click('.tile[data-add=image]');
  await q.click('[data-remove-upload="dog.gif"]'); await says(q, /dog\.gif is part of “Pets”, saved in My components/); assert.equal(await q.locator('[data-remove-upload="dog.gif"]').count(), 1); assert.deepEqual(q.errors, []);
});
