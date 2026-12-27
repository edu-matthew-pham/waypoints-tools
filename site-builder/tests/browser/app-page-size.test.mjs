// An app's size on the page, from the built files: Settings, Preview, and the exported folder on three screens.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromShare } from './top-bar.mjs';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readZip } from '../../../shared/zip.js';
import { add, newProject } from '../../src/core/tree.js';
import { siteFiles } from '../../src/core/generate.js';
import { appFrameHtml, appPath, appSize, sizeFacts } from '../../src/core/apps.js';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const HTML = read('../../index.html'), PLAYER = read('../../../app-builder/app-player.js');
const BASE = 'http://127.0.0.1:8131/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

const app = (extra = {}, device = 'web') => ({ version: 4, name: 'Strip', device, variables: [], screens: [{ id: 's', name: 'Home', objects: [{ name: 'Go', kind: 'button', instanceVars: [], instances: [{ id: 'o', x: 20, y: 120, w: 200, h: 48, text: 'Go', visible: true, vars: {} }] }], events: [] }], ...extra });

// The exported folder for one page: words, the app, and enough words after it to scroll
function exported(props, appProject) {
  const project = newProject(), page = project.pages[0];
  project.apps = [{ slug: 'strip', name: 'Strip', device: appProject.device, data: 'data:application/json;base64,e30=', ...appSize(sizeFacts(appProject)) }];
  add(page, null, 'heading').props.text = 'A page';
  Object.assign(add(page, null, 'app').props, { app: 'strip', title: 'Strip' }, props);
  for (let i = 0; i < 40; i++) add(page, null, 'paragraph').props.text = 'Line ' + i;
  const dir = mkdtempSync(join(tmpdir(), 'size-'));
  const files = [...siteFiles(project), { name: 'apps/app-player.js', text: PLAYER }, { name: appPath('strip'), text: appFrameHtml(project.apps[0], JSON.stringify(appProject)) }];
  for (const f of files) { mkdirSync(dirname(join(dir, f.name)), { recursive: true }); writeFileSync(join(dir, f.name), f.text); }
  return pathToFileURL(join(dir, 'index.html')).href;
}

async function measure(page, url) {
  await page.goto(url);
  await page.frameLocator('iframe.app-frame').locator('.stage').waitFor();
  const frame = await page.locator('iframe.app-frame').boundingBox();
  const stage = await page.frameLocator('iframe.app-frame').locator('.stage').boundingBox();
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  return { frame, stage, sideways };
}

for (const [width, height] of [[1366, 768], [1180, 820], [390, 800]]) {
  test(`exported Wide and Whole page at ${width} by ${height}`, async () => {
    const page = await browser.newPage({ viewport: { width, height } }), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      for (const project of [app(), app({ fit: 16 }, 'wide'), app({}, 'phone')]) {
        const normal = await measure(page, exported({}, project));
        for (const size of ['wide', 'whole']) {
          const got = await measure(page, exported({ size }, project)), what = `${size}, ${project.device}${project.fit ? ', fitted' : ''}`;
          assert.equal(got.sideways, 0, what + ' scrolls sideways');
          assert.ok(got.frame.width >= normal.frame.width - 3, what + ' is no narrower');
          if (width > 1100) assert.ok(got.frame.width > 1024, `${what} goes past the text: ${got.frame.width}`);
          if (size === 'whole') assert.ok(Math.abs(got.frame.height - (height - 112)) < 2 && got.frame.width > width - 40, `${what}: ${JSON.stringify(got.frame)}`);
          else assert.ok(got.frame.height <= height - 95, what + ' fits the window');
        }
      }
      assert.deepEqual(errors, []);
    } finally { await page.close(); }
  });
}

test('an app that isn’t fitted grows in a big box, and stays its own size otherwise', async () => {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  try {
    const small = app({}, 'phone');
    const kept = await measure(page, exported({ keep: 'yes' }, app()));
    assert.ok(kept.stage.width <= 801, 'kept in view alone: ' + kept.stage.width);
    const whole = await measure(page, exported({ size: 'whole' }, small));
    assert.ok(whole.stage.height > 750, 'a phone app in a whole page: ' + JSON.stringify(whole.stage));
  } finally { await page.close(); }
});

test('Keep in view holds the app at the top while the page scrolls, but not on a short screen', async () => {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  try {
    const url = exported({ keep: 'yes' }, app({ fit: 16 }, 'wide'));
    await measure(page, url);
    await page.evaluate(() => scrollTo(0, 900));
    const stuck = await page.locator('.app-part').boundingBox();
    assert.ok(Math.abs(stuck.y) < 1 && stuck.height < 820 * 0.7, JSON.stringify(stuck));
    await page.setViewportSize({ width: 800, height: 420 });
    await page.goto(url);
    await page.evaluate(() => scrollTo(0, 900));
    assert.ok((await page.locator('.app-part').boundingBox()).y < -100, 'it scrolls away on a short screen');
  } finally { await page.close(); }
});

test('Settings gives the choice to an app on the page, and Preview shows it', async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
  await context.addInitScript(() => { window.showSaveFilePicker = undefined; window.showOpenFilePicker = undefined; });
  await context.route(BASE + 'site-builder/**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await context.route(BASE + 'app-builder/app-player.js', (r) => r.fulfill({ contentType: 'application/javascript', body: PLAYER }));
  const p = await context.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  try {
    await p.goto(BASE + 'site-builder/');
    await p.locator('.add .tile[data-add=app]').click();
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=upload-app]').click()]);
    await chooser.setFiles({ name: 'strip.app.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(app())) });
    await p.locator('.app-tile').waitFor();
    const preview = p.frameLocator('iframe[title="Preview of your page"]');
    await p.locator('[name=app-size][value=whole]').check();
    await preview.locator('.app-part-whole .app-placeholder').waitFor();
    assert.equal(await p.locator('.props [name=keep]').count(), 0, 'no tick for a whole page');
    await p.locator('[name=app-size][value=wide]').check();
    await p.locator('.props [name=keep]').check();
    await preview.locator('.app-part-wide.app-part-keep .app-placeholder').waitFor();

    await p.locator('[data-do=preview]').click();
    await p.frameLocator('iframe.live-app-frame').locator('.stage').waitFor();
    const holder = await preview.locator('.app-placeholder').boundingBox(), live = await p.locator('iframe.live-app-frame').boundingBox();
    assert.ok(Math.abs(holder.width - live.width) < 2 && Math.abs(holder.height - live.height) < 2 && live.height < 768, JSON.stringify({ holder, live }));
    await p.keyboard.press('Escape');

    const [download] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
    const files = new Map([...await readZip(new Uint8Array(readFileSync(await download.path())))].map(([name, data]) => [name, new TextDecoder().decode(data)]));
    assert.match(files.get('index.html'), /<div class="app-part app-part-wide app-part-keep">\s*<iframe [^>]*src="apps\/strip\/index\.html#grow"/);

    await p.locator('[name=app-size][value=""]').check();
    await p.locator('.props [name=keep]').uncheck();
    await preview.locator('.app-part').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
