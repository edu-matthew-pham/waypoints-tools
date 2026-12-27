// Container in the tool: adding one, putting things in one, and showing and hiding it, here and in an exported site.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { newNode, newProject, packed } from '../../src/core/tree.js';
import { siteFiles } from '../../src/core/generate.js';
import { pickTarget } from './pick-target.mjs';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), TOOL = 'http://127.0.0.1:8176/site-builder/', SITE = 'http://127.0.0.1:8177/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
function site() {
  const project = newProject(), page = project.pages[0], make = (type, props) => { const n = newNode(type); Object.assign(n.props, props); page.children.push(n); return n; };
  page.children = [];
  make('actionButton', { text: 'Show where to meet', anchor: 'where-button' }); make('image'); make('paragraph', { text: 'At the back gate.' });
  return project;
}
async function open(project, level = 3) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); p.on('dialog', (d) => { p.asked = d.message(); d.accept(); });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await p.addInitScript((s) => { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', s); }, JSON.stringify(packed(project)));
  await p.goto(`${TOOL}?level=${level}`); await p.locator('.tree [role=treeitem]').nth(1).waitFor();
  return p;
}
const outline = (p) => p.$$eval('[role=treeitem]', (r) => r.map((x) => x.getAttribute('aria-level') + ' ' + x.querySelector('.what').textContent));
const frame = (p) => p.frameLocator('.sheet iframe');
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('site-builder.project')));

test('it’s in Layout, and an empty one shows where to drop things without changing the code', async () => {
  const p = await open(site(), 2);
  assert.equal(await p.isVisible('.tile[data-add=container]'), false);
  await p.selectOption('[data-do=set]', '3'); await p.click('.tile[data-add=container]');
  assert.deepEqual(await outline(p), ['1 Page', '2 Action button', '2 Image', '2 Paragraph', '2 Container']);
  await p.locator('.mark .bare', { hasText: 'Drop something here' }).waitFor();
  assert.ok((await frame(p).locator('body > div').last().boundingBox()).height > 50);
  assert.match(await p.$$eval('#code .line .t', (l) => l.map((x) => x.textContent).join('\n')), /<div><\/div>|<div>\n\s*<\/div>/);
  await p.click('.tile[data-add=heading]'); assert.equal((await outline(p)).at(-1), '3 Heading', 'what’s added next goes in it');
  assert.deepEqual(p.errors, []); await p.context().close();
});

test('put a picture and its words together, show and hide them, then take the box away', async () => {
  const p = await open(site());
  await p.locator('.tree [data-tag=img]').click(); await p.click('[data-together=below]');
  assert.deepEqual(await outline(p), ['1 Page', '2 Action button', '2 Container', '3 Image', '3 Paragraph']);
  await p.fill('.props [name=anchor]', 'meeting-place'); await p.press('.props [name=anchor]', 'Tab');
  await p.click('[data-do=options]'); await p.click('[data-do=toggle-behaviour]'); await p.click('[data-do=add-event]');
  const ids = Object.fromEntries((await saved(p)).pages[0].children.map((n) => [n.type, n.id]));
  await pickTarget(p, 'When this happens', 'button ' + ids.actionButton); await pickTarget(p, 'What to change', 'part ' + ids.container);
  await p.getByLabel('Action', { exact: true }).selectOption('disclosure');
  await p.locator('.behaviour-dialog-footer button', { hasText: 'Add' }).click();
  const box = frame(p).locator('#meeting-place');
  await box.waitFor({ state: 'hidden' }); await frame(p).locator('#where-button').click(); await box.waitFor({ state: 'visible' });
  const project = await saved(p);
  // the finished site, as a visitor sees it
  const files = new Map(siteFiles(project).map((f) => [f.name, f])), visit = await browser.newPage();
  await visit.route(SITE + '**', (r) => { const f = files.get(new URL(r.request().url()).pathname.slice(1)); return f ? r.fulfill({ body: Buffer.from(f.data ?? f.text ?? ''), contentType: f.name.endsWith('.html') ? 'text/html' : f.name.endsWith('.js') ? 'text/javascript' : f.name.endsWith('.css') ? 'text/css' : undefined }) : r.fulfill({ status: 404 }); });
  await visit.goto(SITE + 'index.html'); await visit.locator('#meeting-place').waitFor({ state: 'hidden' });
  await visit.click('#where-button'); assert.equal(await visit.isVisible('#meeting-place'), true); assert.equal(await visit.getAttribute('#where-button', 'aria-expanded'), 'true');
  await visit.click('#where-button'); assert.equal(await visit.isVisible('#meeting-place'), false); await visit.close();
  // taking away a box that an event uses asks first
  await p.locator('[data-workspace=design]').click(); await p.locator('.tree [data-tag=div]').click(); await p.click('[data-do=unbox]');
  assert.match(p.asked, /break an event/); assert.deepEqual(await outline(p), ['1 Page', '2 Action button', '2 Image', '2 Paragraph']);
  assert.deepEqual(p.errors, []); await p.context().close();
});
