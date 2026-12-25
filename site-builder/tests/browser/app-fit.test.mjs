// A fitted App Builder app in a site, from the built files: Preview, the exported folder, the note about empty space, and Replace.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromShare } from './top-bar.mjs';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readZip } from '../../../shared/zip.js';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const HTML = read('../../index.html'), PLAYER = read('../../../app-builder/app-player.js');
const BASE = 'http://127.0.0.1:8129/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 700 }, acceptDownloads: true });
  await ctx.addInitScript(() => { window.showSaveFilePicker = undefined; window.showOpenFilePicker = undefined; });
  await ctx.route(BASE + 'site-builder/**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await ctx.route(BASE + 'app-builder/app-player.js', (r) => r.fulfill({ contentType: 'application/javascript', body: PLAYER }));
  const p = await ctx.newPage();
  p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(BASE + 'site-builder/');
  return p;
}
const STRIP = { version: 4, name: 'Strip', device: 'wide', variables: [], screens: [{ id: 's', name: 'Home', objects: [{ name: 'Go', kind: 'button', instanceVars: [], instances: [{ id: 'o', x: 20, y: 160, w: 200, h: 48, text: 'Go', visible: true, vars: {} }] }], events: [] }] };
const choose = async (p, button, app) => {
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator(button).click()]);
  await chooser.setFiles({ name: 'strip.app.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(app)) });
};
const ratio = async (locator) => { const b = await locator.boundingBox(); return b.width / b.height; };
const near = (got, want, what) => assert.ok(Math.abs(got - want) < want * 0.05, `${what}: ${got}, wanted about ${want}`);

test('an unfitted app says how much empty space it has; Replace with a fitted one gives the page its shape, both ways', async () => {
  const p = await open();
  try {
    await p.locator('.add .tile[data-add=app]').click();
    await choose(p, '[data-do=upload-app]', STRIP);
    await p.locator('.app-spare').waitFor();
    assert.match(await p.textContent('.app-spare'), /about 512 pixels of empty space/);
    const holder = p.frameLocator('iframe[title="Preview of your page"]').locator('.app-placeholder');
    near(await ratio(holder), 5 / 3, 'unfitted');

    await choose(p, '[data-do=replace-app]', { ...STRIP, fit: 16 });
    await p.locator('.app-spare').waitFor({ state: 'detached' });
    await p.waitForFunction(() => document.querySelector('iframe[title="Preview of your page"]').contentDocument.querySelector('.app-fit-strip'));
    near(await ratio(holder), 1200 / 224, 'fitted, in Edit');

    await p.locator('[data-do=preview]').click();
    const live = p.locator('iframe.live-app-frame');
    await p.frameLocator('iframe.live-app-frame').locator('[data-ab="widget:Go"]').waitFor();
    near(await ratio(live), 1200 / 224, 'fitted, in Preview');
    await p.keyboard.press('Escape');

    // The exported folder, opened as files
    const [dl] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
    const dir = mkdtempSync(join(tmpdir(), 'fit-'));
    for (const [name, data] of await readZip(new Uint8Array(readFileSync(await dl.path())))) { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), data); }
    const site = await p.context().newPage();
    site.on('pageerror', (e) => p.errors.push(e.message));
    for (const width of [1100, 390]) {
      await site.setViewportSize({ width, height: 800 });
      await site.goto(pathToFileURL(join(dir, 'index.html')).href);
      const frame = site.locator('iframe.app-fit-strip');
      near(await ratio(frame), 1200 / 224, 'exported at ' + width);
      const inside = site.frameLocator('iframe.app-fit-strip');
      await inside.locator('.stage').waitFor();
      // the app fills the frame: as wide as it, with its button on show
      const [outer, stage, go] = await Promise.all([frame.boundingBox(), inside.locator('.stage').boundingBox(), inside.locator('[data-ab="widget:Go"]').boundingBox()]);
      assert.ok(Math.abs(outer.width - stage.width) < 4 && go.y + go.height <= outer.y + outer.height, JSON.stringify({ outer, stage, go }));
    }
    await site.close();

    await choose(p, '[data-do=replace-app]', STRIP);
    await p.locator('.app-spare').waitFor();
    await p.waitForFunction(() => !document.querySelector('iframe[title="Preview of your page"]').contentDocument.querySelector('.app-fit-strip'));
    near(await ratio(holder), 5 / 3, 'unfitted again');
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
});
