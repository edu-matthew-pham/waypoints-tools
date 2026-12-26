// The Lesson with an app template, from the built files: opened from Templates and tried in Preview, then as an exported folder.
// The page changes the graph, and the graph changes the page.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fromStarter } from '../../src/core/starters.js';
import { siteFiles } from '../../src/core/generate.js';
import { appFrameHtml, appPath } from '../../src/core/apps.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const TOOL = read('../../index.html'), PLAYER = read('../../../app-builder/app-player.js');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function bothWays(root, app) {
  const slope = app.getByRole('slider', { name: 'Slope' }), lit = (name) => root.locator('.direction.chosen').filter({ hasText: name }).waitFor();
  await slope.waitFor(); await lit('Going up');
  for (const [button, value, card] of [['Show the slide', '-2', 'Going down'], ['Show the road', '0', 'Flat'], ['Show the ramp', '0.5', 'Going up'], ['Show the hill', '3', 'Going up']]) {
    await root.getByRole('button', { name: button }).click();
    await app.getByText(`Slope: ${value}`, { exact: true }).waitFor(); assert.equal(await slope.inputValue(), value); await lit(card);
  }
  await app.getByText('Set slope to -2', { exact: true }).click(); await lit('Going down');
  await slope.fill('0.04'); await app.getByText('Slope: 0', { exact: true }).waitFor(); await lit('Flat'); // a drag can land on exactly 0
  await slope.fill('1.23'); await app.getByText('Slope: 1.2', { exact: true }).waitFor(); await lit('Going up');
  assert.equal(await root.locator('.chosen').count(), 1);
}

test('opened from Templates, the page and its graph change each other in Preview', async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), p = await context.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await context.route('http://127.0.0.1:8147/**', (r) => (r.request().url().endsWith('app-player.js') ? r.fulfill({ contentType: 'application/javascript', body: PLAYER }) : r.fulfill({ contentType: 'text/html', body: TOOL })));
  await p.goto('http://127.0.0.1:8147/site-builder/');
  await p.getByRole('button', { name: 'Create', exact: true }).click(); await p.locator('[data-do=templates]').click(); await p.click('[data-template=slope-lesson]');
  await p.click('[data-do=preview]');
  await bothWays(p.frameLocator('iframe[title="Preview of your page"]'), p.frameLocator('.live-app-frame'));
  const at = async (q) => Math.round((await p.locator(q).boundingBox()).y), scroll = (y) => p.locator('.scroller').evaluate((el, y) => { el.scrollTop = y; }, y);
  await scroll(0); const start = await at('.live-app-frame'); await scroll(700);
  await p.waitForFunction((y) => document.querySelector('.live-app-frame').getBoundingClientRect().top < y, start);
  assert.ok(await at('.live-app-frame') >= await at('.scroller'), 'the graph stays in view'); await p.screenshot({ path: process.env.SHOTS ? join(process.env.SHOTS, 'preview-kept.png') : undefined });
  await scroll(0); await p.waitForFunction((y) => Math.round(document.querySelector('.live-app-frame').getBoundingClientRect().top) === y, start);
  assert.deepEqual(errors, []); await context.close();
});

test('the exported folder does the same, on a computer and a phone', async () => {
  const site = fromStarter('slope-lesson'), [app] = site.apps, dir = mkdtempSync(join(tmpdir(), 'lesson-app-'));
  const files = [...siteFiles(site), { name: 'apps/app-player.js', text: PLAYER }, { name: appPath(app.slug), text: appFrameHtml(app, Buffer.from(app.data.split(',')[1], 'base64').toString()) }];
  for (const f of files) { mkdirSync(dirname(join(dir, f.name)), { recursive: true }); writeFileSync(join(dir, f.name), f.text); }
  try {
    for (const viewport of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
      const context = await browser.newContext({ viewport }), p = await context.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(pathToFileURL(join(dir, 'index.html')).href);
      await bothWays(p, p.frameLocator('iframe.app-frame'));
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out');
      if (process.env.SHOTS) { await p.screenshot({ path: join(process.env.SHOTS, `end-${viewport.width}.png`) }); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: join(process.env.SHOTS, `top-${viewport.width}.png`), fullPage: true }); }
      await p.getByRole('navigation').getByRole('link', { name: 'Slopes around you' }).click(); await p.getByRole('heading', { level: 1, name: 'Slopes around you' }).waitFor();
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out of Slopes around you');
      await p.getByRole('link', { name: 'Try some questions' }).click();
      await p.frameLocator('iframe.app-frame').getByText('Slope: 1', { exact: true }).waitFor(); await p.getByRole('button', { name: 'Show the waterslide' }).click();
      await p.frameLocator('iframe.app-frame').getByText('Slope: -1.5', { exact: true }).waitFor();
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out of Practise');
      assert.deepEqual(errors, []); await context.close();
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
