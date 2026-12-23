// End-to-end test for embedding an App Builder app inside Site Builder (from built index.html + real app-player.js).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromShare } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readZip } from '../../../shared/zip.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const PLAYER_JS = readFileSync(fileURLToPath(new URL('../../../app-builder/app-player.js', import.meta.url)), 'utf8');
const BASE = 'http://127.0.0.1:8128/';
const URL_ = BASE + 'site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(view = [1366, 650]) {
  const ctx = await browser.newContext({ viewport: { width: view[0], height: view[1] }, acceptDownloads: true });
  await ctx.route(BASE + 'site-builder/**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await ctx.route(BASE + 'app-builder/app-player.js', (r) => r.fulfill({ contentType: 'application/javascript', body: PLAYER_JS }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/focus-without-user-activation/.test(m.text()) && p.errors.push(m.text()));
  await p.goto(URL_);
  return p;
}

const TINY_APP = {
  version: 2,
  name: 'Tap Counter',
  device: 'web',
  variables: [{ name: 'Count', value: 0 }],
  screens: [{
    id: 's1', name: 'Home',
    objects: [
      { name: 'Label', kind: 'text', instances: [{ id: 'o1', x: 40, y: 40, w: 240, h: 48, text: 'Count: 0', visible: true }] },
      { name: 'TapBtn', kind: 'button', instances: [{ id: 'o2', x: 40, y: 110, w: 160, h: 48, text: 'Tap me', visible: true }] },
    ],
    events: [{
      id: 'e1',
      conds: [{ type: 'onClicked', target: 'TapBtn' }],
      actions: [
        { type: 'setText', target: 'Label', value: '"Count: 1"' },
      ],
    }],
  }],
};

test('embed an App Builder .app.json, see placeholder in Edit, run live in Preview, and export with app-player.js', async () => {
  const p = await open([1366, 650]);
  try {
    // Add an App component and choose the .app.json file
    await p.locator('.add .tile[data-add=app]').click();
    const [chooser] = await Promise.all([
      p.waitForEvent('filechooser'),
      p.locator('[data-do=upload-app]').click(),
    ]);
    await chooser.setFiles({
      name: 'tap-counter.app.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(TINY_APP)),
    });

    // Edit mode shows the clean placeholder (no live scripts in Edit)
    const previewFrame = p.frameLocator('iframe[title="Preview of your page"]');
    await previewFrame.locator('.app-placeholder[data-app-slug="tap-counter"]').waitFor({ state: 'visible' });
    assert.equal(await p.locator('.live-app-frame').count(), 0);

    // Code tab shows the clean <iframe> and style.css has .app-frame
    await p.locator('#panel-code').click();
    assert.match(await p.locator('#code').textContent(), /src="apps\/tap-counter\/index\.html"/);
    await p.getByRole('tab', { name: 'css/style.css' }).click();
    assert.match(await p.locator('#code').textContent(), /\.app-frame \{/);

    // Switch to Preview mode -> live App Builder iframe mounts and responds to clicks!
    await p.locator('[data-do=preview]').click();
    const liveFrame = p.frameLocator('iframe.live-app-frame[title="Tap Counter"]');
    const btn = liveFrame.locator('[data-ab="widget:TapBtn"]');
    await btn.waitFor({ state: 'visible' });
    await btn.click();
    assert.equal(await liveFrame.locator('[data-ab="widget:Label"]').textContent(), 'Count: 1');

    const originalFrame = await p.locator('iframe.live-app-frame').elementHandle();
    const originalWidth = Math.round((await originalFrame.boundingBox()).width);
    for (const width of ['tablet', 'phone', 'full']) {
      await p.click('[data-width=' + width + ']');
      await p.waitForFunction(([iframe, width, originalWidth]) => !iframe.isConnected ||
        (width === 'full' ? iframe.offsetWidth === originalWidth : iframe.offsetWidth < originalWidth),
      [originalFrame, width, originalWidth]);
      assert.equal(await originalFrame.evaluate((iframe) => iframe.isConnected), true, width);
      assert.equal(await liveFrame.locator('[data-ab="widget:Label"]').textContent(), 'Count: 1', width);
    }

    // Export website -> zip includes apps/app-player.js and apps/tap-counter/index.html
    const [dl] = await Promise.all([
      p.waitForEvent('download'),
      fromShare(p, 'export'),
    ]);
    const zipBytes = readFileSync(await dl.path());
    const entries = await readZip(new Uint8Array(zipBytes));
    assert.ok(entries.has('apps/app-player.js'), 'export should include apps/app-player.js');
    assert.ok(entries.has('apps/tap-counter/index.html'), 'export should include apps/tap-counter/index.html');
    const appHtml = new TextDecoder().decode(entries.get('apps/tap-counter/index.html'));
    assert.match(appHtml, /data-app-player/);
    assert.match(appHtml, /Tap Counter/);

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('an app saved with what was typed in it: the message says it was left out, and it isn’t in the saved site or the website', async () => {
  const p = await open();
  try {
    await p.locator('.add .tile[data-add=app]').click();
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=upload-app]').click()]);
    await chooser.setFiles({ name: 'tap-counter.app.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...TINY_APP, remembered: { Names: ['Zoe'] } })) });
    await p.getByText('What was typed while running it was left out. It’s still in your app’s file.').waitFor();
    const [dl] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
    const entries = await readZip(new Uint8Array(readFileSync(await dl.path()))), page = new TextDecoder().decode(entries.get('apps/tap-counter/index.html'));
    assert.match(page, /Tap Counter/); for (const [name, data] of entries) assert.doesNotMatch(new TextDecoder().decode(data), /Zoe/, name);
    await p.evaluate(() => { window.showSaveFilePicker = undefined; }); // Save downloads, as in Firefox and Safari
    const [site] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=save]')]);
    const kept = await readZip(new Uint8Array(readFileSync(await site.path()))); assert.ok(kept.size > 1); for (const [name, data] of kept) assert.doesNotMatch(new TextDecoder().decode(data), /Zoe/, name);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
});
