// End-to-end Share by link in the built index.html: Share menu, dialog, classroom starter fold,
// uploads fallback, #view= and #open= links, and never losing an already-open site.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromFile, fromShare } from './top-bar.mjs';
import { encodeSite } from '../../src/core/share-link.js';
import { fromStarter } from '../../src/core/starters.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const TOOL = 'http://127.0.0.1:8150/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(url = TOOL, { beforeGoto } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 }, acceptDownloads: true });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: HTML }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  if (beforeGoto) await beforeGoto(p);
  await p.goto(url);
  return p;
}

test('Share by link dialog builds #view= and classroom starter #open= links, and opening #view= leaves existing work untouched', async () => {
  const p = await open();
  await p.click('[data-do=example]');
  await fromShare(p, 'share-link');
  await p.waitForSelector('.window.share[open]');

  const viewUrl = await p.inputValue('[data-do=share-url]');
  assert.ok(viewUrl.startsWith(TOOL + '#view=z.'), 'builds compressed #view= URL');
  assert.equal(await p.getAttribute('[data-do=share-try]', 'href'), viewUrl);

  // Classroom starter fold builds ?level=&lock=1#open=
  await p.click('[data-sb=share-starter] summary');
  await p.selectOption('[data-do=share-level]', '2');
  await p.check('[data-do=share-lock]');
  const openUrl = await p.inputValue('[data-do=share-open-url]');
  assert.ok(openUrl.startsWith(TOOL + '?level=2&lock=1#open=z.'), 'builds locked classroom starter link');

  // Opening #view= in another tab renders the shared site and leaves localStorage untouched
  const beforeStorage = await p.evaluate(() => localStorage.getItem('site-builder.project'));
  const viewTab = await p.context().newPage();
  viewTab.errors = [];
  viewTab.on('pageerror', (e) => viewTab.errors.push(e.message));
  await viewTab.goto(viewUrl);
  await viewTab.waitForSelector('[data-sb=view-bar]');
  assert.equal(await viewTab.textContent('[data-sb=view-bar] .sb-view-name'), 'Bush Club');
  assert.match(await viewTab.textContent('[data-sb=view-bar]'), /Made with Site Builder/);
  assert.equal(await viewTab.evaluate(() => localStorage.getItem('site-builder.project')), beforeStorage);
  assert.deepEqual(viewTab.errors, []);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('opening #open= never loses an already-open site: moves it to Recent and Undo brings it back', async () => {
  const shared = fromStarter('club');
  const code = await encodeSite(shared);

  // Start with the user's own edited site in this browser
  const p = await open();
  await p.fill('.site-name', 'My Own Site');
  await p.click('.tile[data-add=heading]');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('site-builder.project') || '{}').name === 'My Own Site');

  // Now open a #open= shared link in the same browser context
  await p.goto(`${TOOL}?level=2&lock=1#open=${code}`);
  await p.waitForFunction(() => document.querySelector('.site-name')?.value === 'Night Sky Club');
  assert.equal(p.url(), `${TOOL}?level=2&lock=1`, 'strips #open= from address bar');
  assert.match(await p.textContent('.message'), /This is your own copy of Night Sky Club\./);
  assert.match(await p.textContent('.message'), /Recent, in the File menu/);

  // Their previous site is in File -> Recent
  await p.click('[data-do=file]');
  assert.match(await p.textContent('.menu:not([hidden])'), /My Own Site/);
  await p.keyboard.press('Escape');

  // Undo brings their previous site straight back
  await p.click('[data-do=undo]');
  assert.equal(await p.inputValue('.site-name'), 'My Own Site');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('broken #open= link leaves existing site untouched and shows a plain message', async () => {
  const p = await open();
  await p.fill('.site-name', 'Keep Me Safe');
  await p.click('.tile[data-add=heading]');
  await p.keyboard.press('Escape');

  await p.goto(`${TOOL}#open=z.broken-link`);
  await p.waitForFunction(() => /cut short/.test(document.querySelector('.message')?.textContent || ''));
  assert.equal(await p.inputValue('.site-name'), 'Keep Me Safe');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('site with uploaded picture shows the file-sharing fallback in Share by link', async () => {
  const p = await open();
  // Seed a project with an upload reference directly in storage and reload
  await p.evaluate(() => {
    const proj = JSON.parse(localStorage.getItem('site-builder.project') || 'null') || { tool: 'site-builder', version: 10, name: 'Photo Site', look: { style: 'clean', colours: 'ocean', own: {} }, uploads: [], sounds: [], components: [], apps: [], pages: [{ id: 'p1', name: 'Home', file: 'index.html', title: 'Photo Site', children: [] }] };
    proj.uploads = [{ file: 'cat.png', data: 'data:image/png;base64,iVBORw0KGgo=' }];
    localStorage.setItem('site-builder.project', JSON.stringify(proj));
  });
  await p.reload();
  await fromShare(p, 'share-link');
  await p.waitForSelector('.window.share[open]');
  assert.match(await p.textContent('.window.share'), /uploaded pictures, sounds or apps/);
  assert.equal(await p.locator('[data-do=share-export]').count(), 1);
  assert.equal(await p.locator('[data-do=share-save]').count(), 1);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Share → Put your site online opens the guide in a new tab and leaves the site alone; it isn’t in a lesson', async () => {
  const p = await open(), guide = 'https://tools.learningwaypoints.com/site-builder/publish.html';
  await p.context().route(guide, (r) => r.fulfill({ contentType: 'text/html', body: '<title>Guide</title>' }));
  await p.click('[data-do=example]');
  const [tab] = await Promise.all([p.context().waitForEvent('page'), fromShare(p, 'put-online')]);
  await tab.waitForURL(guide);
  assert.equal(p.url(), TOOL);
  assert.ok(await p.isHidden('.menu [data-do=put-online]'), 'the menu closes');
  assert.deepEqual(p.errors, []);

  const l = await open(TOOL + '?lesson=code/site-builder/demo');
  await l.click('[data-do=share]');
  await l.waitForSelector('.menu [data-do=export]', { state: 'visible' });
  assert.equal(await l.locator('[data-do=put-online]').count(), 0);
});
