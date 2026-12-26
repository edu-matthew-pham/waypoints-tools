// The Revision site template, from the built files: a topic on Practise deals that topic's flashcards, each card lights up its topic, and
// finishing a topic ticks it on every page. In Preview, then as an exported folder.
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
  const topic = (name) => root.locator('.topic').filter({ has: root.getByRole('heading', { name }) }), press = (name) => app.getByText(name, { exact: true }).click();
  const lit = (name) => root.locator('.topic.chosen').filter({ has: root.getByRole('heading', { name }) }).waitFor(), done = async () => { const out = []; for (const t of await root.locator('.topic').filter({ has: root.locator('.tick:visible') }).all()) out.push(await t.getByRole('heading').textContent()); return out; };
  await app.getByText('What gas do plants take in for photosynthesis?').waitFor(); await lit('Living things');
  await press('Got it ✓'); await lit('Space'); // all the cards: the next one is from another topic
  await topic('Geography').getByRole('button').click(); await app.getByText(/Geography .* Card 1 of 4/).waitFor(); await lit('Geography');
  await press('Review again'); for (let i = 2; i <= 4; i++) { await app.getByText(`Card ${i} of 4`).waitFor(); await press('Got it ✓'); }
  await app.getByText(/Round finished/).waitFor(); assert.deepEqual(await done(), []);
  await press('Retry missed'); await app.getByText('1 to go').waitFor(); await press('Got it ✓');
  await topic('Geography').locator('.tick').waitFor(); assert.deepEqual(await done(), ['Geography']);
  await topic('Space').getByRole('button').click(); for (let i = 1; i <= 4; i++) { await app.getByText(`Card ${i} of 4`).waitFor(); await press('Got it ✓'); }
  await topic('Space').locator('.tick').waitFor(); assert.deepEqual(await done(), ['Space', 'Geography'], 'the first one stays done');
}

test('opened from Templates, the topics and the flashcards change each other in Preview', async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), p = await context.newPage(), errors = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message));
  await context.route('http://127.0.0.1:8147/**', (r) => (r.request().url().endsWith('app-player.js') ? r.fulfill({ contentType: 'application/javascript', body: PLAYER }) : r.fulfill({ contentType: 'text/html', body: TOOL })));
  await p.goto('http://127.0.0.1:8147/site-builder/');
  await p.getByRole('button', { name: 'Create', exact: true }).click(); await p.locator('[data-do=templates]').click(); await p.click('[data-template=revision]');
  await p.click('[data-do=preview]');
  const root = p.frameLocator('iframe[title="Preview of your page"]');
  await root.getByRole('navigation').getByRole('link', { name: 'Practise' }).click({ force: true });
  await bothWays(root, p.frameLocator('.live-app-frame'));
  if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, 'revision-preview.png') });
  assert.deepEqual(errors, []); await context.close();
});

test('the exported folder does the same, and the navbar joins its pages, on a computer and a phone', async () => {
  const site = fromStarter('revision'), [app] = site.apps, dir = mkdtempSync(join(tmpdir(), 'revision-app-'));
  const files = [...siteFiles(site), { name: 'apps/app-player.js', text: PLAYER }, { name: appPath(app.slug), text: appFrameHtml(app, Buffer.from(app.data.split(',')[1], 'base64').toString()) }];
  for (const f of files) { mkdirSync(dirname(join(dir, f.name)), { recursive: true }); writeFileSync(join(dir, f.name), f.text); }
  try {
    for (const viewport of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
      const context = await browser.newContext({ viewport }), p = await context.newPage(), errors = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message));
      const shot = async (name) => { assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `nothing sticks out of ${name}`); if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, `revision-${name}-${viewport.width}.png`), fullPage: true }); };
      const go = async (name, heading) => { await p.getByRole('navigation').getByRole('link', { name, exact: true }).click(); await p.getByRole('heading', { level: 1, name: heading }).waitFor(); };
      await p.goto(pathToFileURL(join(dir, 'index.html')).href); await shot('home');
      await go('Study tips', 'Study tips'); await shot('tips');
      await go('Practise', 'Practise');
      await bothWays(p, p.frameLocator('iframe.app-frame')); await shot('practise');
      await go('Home', 'Five minutes is enough');
      assert.equal(await p.locator('.tick:visible').count(), 2, 'Home has the ticks too');
      await p.reload(); assert.equal(await p.locator('.tick:visible').count(), 2);
      const later = await context.newPage(); await later.goto(pathToFileURL(join(dir, 'practise.html')).href); // the tab was closed: another visit
      await later.locator('.space .tick').waitFor(); assert.equal(await later.locator('.tick:visible').count(), 2);
      await later.getByRole('button', { name: 'Clear my ticks' }).click(); assert.equal(await later.locator('.tick:visible').count(), 0);
      assert.deepEqual(errors, []); await context.close();
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
