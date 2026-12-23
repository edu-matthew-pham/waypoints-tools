// End-to-end browser tests for Pictures from the web: finder, pasting links, page-URL error,
// credit on built & typed pages, Outline "from the web" badge, teacher settings, broken-image fallback,
// and Share by link (#view=) opt-in warning.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromShare } from './top-bar.mjs';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const TOOL = 'http://127.0.0.1:8151/site-builder/';
// Tiny valid 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8b8AAAAASUVORK5CYII=', 'base64');
const GOOD_URL = 'https://upload.wikimedia.org/wikipedia/commons/test-bird.png';
const OTHER_URL = 'https://example.com/other-bird.png';
const PAGE_URL = 'https://openverse.org/image/12345';
const BROKEN_URL = 'https://upload.wikimedia.org/wikipedia/commons/missing.png';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(url = TOOL) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } });
  const fetched = [];
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: HTML }));
  await ctx.route(GOOD_URL, (r) => { fetched.push(GOOD_URL); return r.fulfill({ contentType: 'image/png', body: PNG }); });
  await ctx.route(OTHER_URL, (r) => { fetched.push(OTHER_URL); return r.fulfill({ contentType: 'image/png', body: PNG }); });
  await ctx.route(PAGE_URL, (r) => r.fulfill({ contentType: 'text/html', body: '<html><body>Not an image</body></html>' }));
  await ctx.route(BROKEN_URL, (r) => r.fulfill({ status: 404, body: 'Not found' }));
  const p = await ctx.newPage();
  p.errors = [];
  p.fetched = fetched;
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(url);
  return p;
}

test('built page: finder lists Pics4Learning & Openverse, page URL warns, valid web picture adds credit & Outline badge', async () => {
  const p = await open();
  await p.click('[data-add=image]');
  await p.waitForSelector('[data-sb=find-online]');

  // Finder lists Pics4Learning and Openverse
  await p.click('[data-sb=find-online] summary');
  const sitesText = await p.textContent('[data-sb=find-online]');
  assert.match(sitesText, /Pics4Learning/);
  assert.match(sitesText, /Openverse/);

  // Pasting a web page address shows the "looks like a web page" message
  await p.click('[data-sb=paste-web] summary');
  await p.fill('[data-sb=paste-web] input[name=web-url]', PAGE_URL);
  await p.locator('[data-sb=paste-web] input[name=web-url]').dispatchEvent('change');
  await p.waitForFunction(() => /looks like a web page/i.test(document.querySelector('[data-sb=paste-web] .web-status')?.textContent || ''));
  assert.equal(await p.isDisabled('[data-do=use-web-picture]'), true);

  // Pasting a valid picture address requires description + Made by + Where it's from
  await p.fill('[data-sb=paste-web] input[name=web-url]', GOOD_URL);
  await p.locator('[data-sb=paste-web] input[name=web-url]').dispatchEvent('change');
  await p.waitForFunction(() => /Picture loaded/i.test(document.querySelector('[data-sb=paste-web] .web-status')?.textContent || ''));
  assert.equal(await p.isDisabled('[data-do=use-web-picture]'), true, 'still disabled without credit');

  await p.fill('[data-sb=paste-web] input[name=web-alt]', 'A kookaburra on a branch');
  await p.fill('[data-sb=paste-web] input[name=web-by]', 'Jane Doe');
  await p.fill('[data-sb=paste-web] input[name=web-from]', 'Openverse');
  assert.equal(await p.isDisabled('[data-do=use-web-picture]'), false);
  await p.click('[data-do=use-web-picture]');

  // Outline shows "from the web"
  const outlineText = await p.textContent('.tree [aria-selected=true]');
  assert.match(outlineText, /from the web/);

  // Preview renders <figure class="picture-credit"> with <figcaption>
  const frame = p.frameLocator('.sheet iframe');
  await frame.locator('figure.picture-credit figcaption').waitFor();
  assert.equal(await frame.locator('figure.picture-credit figcaption').textContent(), 'Photo by Jane Doe, Openverse');
  assert.equal(await frame.locator('figure.picture-credit img').getAttribute('src'), GOOD_URL);

  // Share by link: starter fold has web-pictures selector; #view= starts hidden with warning, then loads on opt-in
  await fromShare(p, 'share-link');
  await p.waitForSelector('.window.share[open]');
  assert.match(await p.textContent('[data-sb=share-web-note]'), /asked before those pictures load/);
  await p.click('[data-sb=share-starter] summary');
  await p.selectOption('[data-do=share-web-pictures]', 'approved');
  assert.match(await p.inputValue('[data-do=share-open-url]'), /web-pictures=approved/);

  const viewUrl = await p.inputValue('[data-do=share-url]');
  const fetchedBeforeView = p.fetched.length;
  const viewTab = await p.context().newPage();
  viewTab.errors = [];
  viewTab.on('pageerror', (e) => viewTab.errors.push(e.message));
  await viewTab.goto(viewUrl);
  await viewTab.waitForSelector('[data-sb=view-web-bar]');
  assert.match(await viewTab.textContent('[data-sb=view-web-bar]'), /haven’t been checked/);
  const viewFrame = viewTab.frameLocator('[data-sb=view-frame]');
  await viewFrame.locator('[data-web-hidden="1"]').waitFor();
  assert.equal(p.fetched.length, fetchedBeforeView, '#view= must not fetch external images before opt-in');

  // Click "Show web pictures" -> banner hides and image loads
  await viewTab.click('[data-do=view-show-web]');
  await viewFrame.locator('figure.picture-credit img').waitFor();
  assert.equal(await viewFrame.locator('figure.picture-credit img').getAttribute('src'), GOOD_URL);
  assert.equal(await viewTab.isHidden('[data-sb=view-web-bar]'), true);
  assert.ok(p.fetched.length > fetchedBeforeView, 'image fetched after viewer opted in');

  assert.deepEqual(viewTab.errors, []);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('teacher settings: ?web-pictures=off hides web UI; ?web-pictures=approved blocks non-approved hosts', async () => {
  const pOff = await open(TOOL + '?web-pictures=off');
  await pOff.click('[data-add=image]');
  assert.equal(await pOff.locator('[data-sb=find-online]').count(), 0);
  assert.equal(await pOff.locator('[data-sb=paste-web]').count(), 0);
  assert.deepEqual(pOff.errors, []);
  await pOff.context().close();

  const pApp = await open(TOOL + '?web-pictures=approved');
  await pApp.click('[data-add=image]');
  await pApp.click('[data-sb=paste-web] summary');
  await pApp.fill('[data-sb=paste-web] input[name=web-url]', OTHER_URL);
  await pApp.locator('[data-sb=paste-web] input[name=web-url]').dispatchEvent('change');
  await pApp.waitForFunction(() => /aren’t allowed/i.test(document.querySelector('[data-sb=paste-web] .web-status')?.textContent || ''));
  assert.equal(await pApp.isDisabled('[data-do=use-web-picture]'), true);
  assert.deepEqual(pApp.errors, []);
  await pApp.context().close();
});

test('typed page: Choose image inserts figure with credit, and broken web picture shows calm placeholder', async () => {
  const p = await open();
  await p.click('[data-do=write]');
  await p.click('[data-do=choose-image]');
  await p.waitForSelector('.window.choose[open]');
  await p.click('.window.choose [data-sb=paste-web] summary');
  await p.fill('.window.choose input[name=web-url]', GOOD_URL);
  await p.locator('.window.choose input[name=web-url]').dispatchEvent('change');
  await p.waitForFunction(() => /Picture loaded/i.test(document.querySelector('.window.choose .web-status')?.textContent || ''));
  await p.fill('.window.choose input[name=web-alt]', 'A bird');
  await p.fill('.window.choose input[name=web-by]', 'Sam');
  await p.fill('.window.choose input[name=web-from]', 'Pics4Learning');
  await p.click('.window.choose [data-do=use-web-picture]');

  const typed = await p.inputValue('.typing');
  assert.match(typed, /<figure class="picture-credit">/);
  assert.match(typed, /<figcaption>Photo by Sam, Pics4Learning<\/figcaption>/);

  // Now type a broken web image URL and confirm preview shows calm placeholder
  await p.fill('.typing', `<img src="${BROKEN_URL}" alt="Broken bird">`);
  const frame = p.frameLocator('.sheet iframe');
  await frame.locator('[data-web-broken="1"]').waitFor();
  assert.match(await frame.locator('[data-web-broken="1"]').textContent(), /couldn’t load/);

  assert.deepEqual(p.errors, []);
  await p.context().close();
});
