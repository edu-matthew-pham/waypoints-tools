// Headless browser walk-through of My progress. Run from the repo root:
//   node progress/tests/browser.e2e.mjs            (screenshots in progress/tests/shots/, not committed)
// Needs Playwright (PLAYWRIGHT_PATH or the global install) and Chromium.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { checkInLink } from '../link.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/npm-tools/node_modules/playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const shots = path.join(root, 'progress/tests/shots'); fs.mkdirSync(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mjs': 'text/javascript' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
  if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/progress/`;

const ctx = {
  from: { name: 'Waypoints tutorials', url: 'https://tutorials.learningwaypoints.com/' },
  unit: { key: 'unit:tutorials/code/apps/screens', title: 'App Builder apps: screens and buttons' },
  lesson: { key: 'lesson:tutorials/code/apps/first-app', title: 'Your first app', url: 'https://tutorials.learningwaypoints.com/code/apps/first-app/' },
  aims: [
    { key: 'lesson:tutorials/code/apps/first-app#1', text: 'Make a button change what a label says', ican: ['I can add a button and a label', 'I can write a when-clicked event'], check: 'https://tutorials.learningwaypoints.com/code/apps/first-app/#step-4' },
    { key: 'lesson:tutorials/code/apps/first-app#2', text: 'Test my app <img src=x onerror="window.pwned=1">', ican: ['I can run my app and try each button'] },
  ],
  finished: ['Add a button', 'Add a label'],
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] });
const errors = [];
async function newPage(opts) {
  const c = await browser.newContext({ acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], ...opts });
  const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return p;
}

const { href, dropped } = await checkInLink(ctx, base);
assert.equal(dropped.length, 0); console.log('link length', href.length);
const page = await newPage({ viewport: { width: 1280, height: 900 } });
const shot = (n, p = page) => p.screenshot({ path: path.join(shots, n + '.png'), fullPage: true });

await page.goto(href);
await page.getByRole('heading', { name: 'App Builder apps: screens and buttons' }).waitFor();
assert.ok(await page.getByText('New here, from Waypoints tutorials › Your first app').isVisible());
assert.equal(await page.evaluate(() => localStorage.getItem('wpp-record')), null, 'nothing saved from a link alone');
assert.equal(await page.evaluate(() => window.pwned), undefined, 'link text is never HTML');
await shot('1-from-link');

await page.getByRole('button', { name: 'Fill in what I finished' }).click();
assert.match(await page.locator('textarea[data-f=where]').inputValue(), /Finished: Add a button; Add a label/);
await page.locator('textarea[data-f=where]').fill('Button shows up. Label does not change yet.');
await page.locator('textarea[data-f=next]').fill('Check the event says the right label name, then try two buttons');
await page.getByRole('button', { name: 'Save check-in' }).click();
await page.getByText('Last time you said next:').waitFor();
assert.match(page.url(), /\?u=unit%3Atutorials/);
const rec = await page.evaluate(() => localStorage.getItem('wpp-record'));
assert.match(rec, /lesson: lesson:tutorials\/code\/apps\/first-app \| https:/); assert.match(rec, /\nwhere: Button shows up/);

// Lights: stuck on the first aim, then which part, then a help request from the next move
const aim1 = page.locator('.wpp-aim').filter({ hasText: 'Make a button change' });
await aim1.getByRole('button', { name: /Stuck, need help/ }).click();
await aim1.getByText('Write what you’ve tried, then ask.').waitFor();
await aim1.getByText('Which part? (optional)').click();
await aim1.getByRole('button', { name: 'I can write a when-clicked event' }).click();
await aim1.getByText('Which part: I can write a when-clicked event').waitFor();
await aim1.getByRole('button', { name: 'Add a help request' }).click();
await page.getByPlaceholder('What do you need help with?').fill('Make a button change what a label says: the label name in my event');
await page.getByRole('button', { name: 'Add', exact: true }).click();
await page.locator('.wpp-items li').filter({ hasText: 'label name in my event' }).waitFor();
const aim2 = page.locator('.wpp-aim').filter({ hasText: 'Test my app' });
await aim2.getByRole('button', { name: /Need more practice/ }).click();
await aim2.getByText('Practise this.').waitFor();

// Next step and status, own goal from the start prompt
await page.getByRole('button', { name: '+ Next step' }).click();
await page.getByPlaceholder('A next step (small is good)').fill('Add a second screen');
await page.getByRole('button', { name: 'Add', exact: true }).click();
await page.locator('.wpp-items li').filter({ hasText: 'Add a second screen' }).getByRole('button', { name: 'Doing' }).click();
await page.getByRole('button', { name: 'Add a goal' }).click();
await page.getByPlaceholder('Something I want to be able to do').fill('Make an app my little brother can use');
await page.getByRole('button', { name: 'Add goal' }).click();
await page.locator('.wpp-aim').filter({ hasText: 'little brother' }).getByText('my goal').waitFor();
assert.equal(await page.getByText('Anything you want to be able to do by the end').count(), 0, 'start prompt asked once');
assert.ok(await page.getByText('2 open items · 1 help request open').isVisible());
await shot('2-unit-desktop-light');

// Show my teacher and a share link
await page.getByRole('button', { name: 'Show my teacher' }).click();
await page.getByRole('dialog').getByText('Help needed').waitFor();
await shot('3-show-teacher');
await page.keyboard.press('Escape');
await page.getByRole('button', { name: 'Copy a share link' }).click();
await page.getByText('Link copied').waitFor();
const share = await page.evaluate(() => navigator.clipboard.readText());
assert.match(share, /#s=z/);

// Home, export, clear, import
await page.getByRole('link', { name: '← My progress' }).click();
await page.getByText('2 open items · 1 help request open').waitFor();
await shot('4-home-desktop-light');
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export a copy' }).click()]);
const file = path.join(shots, 'export.txt'); await dl.saveAs(file);
const exported = fs.readFileSync(file, 'utf8');
assert.match(exported, /^My progress\n/); assert.equal(exported, await page.evaluate(() => localStorage.getItem('wpp-record')));
await page.evaluate(() => localStorage.clear()); await page.reload();
await page.getByText('Nothing here yet.').waitFor();
const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Import a file' }).click()]);
await chooser.setFiles(file);
await page.getByText('2 open items · 1 help request open').waitFor();
const [chooser2] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Import a file' }).click()]);
await chooser2.setFiles(file);
await page.getByText('Everything in that file is already here.').waitFor();

// The shared copy opens read-only in another browser
const teacher = await newPage({ viewport: { width: 1280, height: 900 } });
await teacher.goto(share);
await teacher.getByText(/A copy shared on/).waitFor();
assert.ok(await teacher.getByText('the label name in my event').isVisible());
assert.equal(await teacher.evaluate(() => localStorage.getItem('wpp-record')), null, 'opening a share saves nothing');
await shot('5-shared-copy', teacher);

// Phone and dark
const unitUrl = page.url().replace(/\?.*/, '') + '?u=' + encodeURIComponent(ctx.unit.key);
const storage = await page.evaluate(() => localStorage.getItem('wpp-record'));
for (const [name, opts] of [['phone-light', { viewport: { width: 390, height: 844 }, colorScheme: 'light' }], ['phone-dark', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }], ['desktop-dark', { viewport: { width: 1280, height: 900 }, colorScheme: 'dark' }]]) {
  const p = await newPage(opts);
  await p.goto(base); await p.evaluate((t) => localStorage.setItem('wpp-record', t), storage);
  await p.goto(unitUrl); await p.getByText('Last time you said next:').waitFor();
  const wide = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  assert.equal(wide, false, `${name}: nothing wider than the screen`);
  await shot('6-unit-' + name, p);
  await p.goto(base); await shot('7-home-' + name, p);
}

assert.deepEqual(errors, []);
console.log('ok: My progress walk-through passed');
await browser.close(); server.close();
