// The Nature trail template, from the built files: three pages joined by a navbar, and an app on one of them. The places on Explore
// change the field guide, and the field guide changes the places. In Preview, then as an exported folder.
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
  const lit = (name) => root.locator('.place.chosen').filter({ hasText: name }).waitFor(), card = (name) => app.locator('.w-repeater').getByText(name, { exact: true });
  await card('Banjo frog').waitFor(); await lit('Creek');
  for (const [button, place, finds, gone] of [['Show the gully', 'Fern gully', ['Tree fern', 'Orange fungi'], 'Banjo frog'], ['Show the lookout', 'Lookout', ['Wedge-tailed eagle', 'Golden everlasting'], 'Tree fern'], ['Show the creek', 'Creek', ['Banjo frog', 'Dragonfly'], 'Wedge-tailed eagle']]) {
    await root.getByRole('button', { name: button }).click();
    await app.getByText(`${finds[0]}, ${place}`, { exact: true }).waitFor(); await lit(place);
    for (const name of finds) await card(name).waitFor();
    assert.equal(await card(gone).count(), 0);
  }
  await root.getByRole('button', { name: 'Show every find' }).click();
  await card('Orange fungi').click(); await app.getByText('Orange fungi, Fern gully', { exact: true }).waitFor(); await lit('Fern gully');
  await card('Golden everlasting').click(); await lit('Lookout');
  assert.equal(await root.locator('.chosen').count(), 1);
}

test('opened from Templates, the places and the field guide change each other in Preview', async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), p = await context.newPage(), errors = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message));
  await context.route('http://127.0.0.1:8147/**', (r) => (r.request().url().endsWith('app-player.js') ? r.fulfill({ contentType: 'application/javascript', body: PLAYER }) : r.fulfill({ contentType: 'text/html', body: TOOL })));
  await p.goto('http://127.0.0.1:8147/site-builder/');
  await p.getByRole('button', { name: 'Create', exact: true }).click(); await p.locator('[data-do=templates]').click(); await p.click('[data-template=nature-trail]');
  await p.click('[data-do=preview]');
  const root = p.frameLocator('iframe[title="Preview of your page"]');
  await root.getByRole('navigation').getByRole('link', { name: 'Explore' }).click({ force: true });
  await bothWays(root, p.frameLocator('.live-app-frame'));
  if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, 'trail-preview.png') });
  assert.deepEqual(errors, []); await context.close();
});

test('the exported folder does the same, and the navbar joins its pages, on a computer and a phone', async () => {
  const site = fromStarter('nature-trail'), [app] = site.apps, dir = mkdtempSync(join(tmpdir(), 'trail-app-'));
  const files = [...siteFiles(site), { name: 'apps/app-player.js', text: PLAYER }, { name: appPath(app.slug), text: appFrameHtml(app, Buffer.from(app.data.split(',')[1], 'base64').toString()) }];
  for (const f of files) { mkdirSync(dirname(join(dir, f.name)), { recursive: true }); writeFileSync(join(dir, f.name), f.text); }
  try {
    for (const viewport of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
      const context = await browser.newContext({ viewport }), p = await context.newPage(), errors = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message));
      const shot = async (name) => { assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `nothing sticks out of ${name}`); if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, `trail-${name}-${viewport.width}.png`), fullPage: true }); };
      const go = async (name, heading) => { await p.getByRole('navigation').getByRole('link', { name, exact: true }).click(); await p.getByRole('heading', { level: 1, name: heading }).waitFor(); };
      await p.goto(pathToFileURL(join(dir, 'index.html')).href); await shot('home');
      await go('Plan your visit', 'Plan your visit'); await shot('plan');
      await go('Explore', 'Explore the trail');
      await bothWays(p, p.frameLocator('iframe.app-frame')); await shot('explore');
      await go('Home', 'A short walk with a lot living on it');
      assert.deepEqual(errors, []); await context.close();
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
