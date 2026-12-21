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
assert.ok(await page.getByText('You came from Waypoints tutorials › Your first app').isVisible());
assert.equal(await page.evaluate(() => localStorage.getItem('wpp-record')), null, 'nothing saved from a link alone');
assert.equal(await page.evaluate(() => window.pwned), undefined, 'link text is never HTML');
await shot('1-from-link');

// Check in: two lines
await page.getByRole('button', { name: 'Add the steps I finished' }).click();
assert.match(await page.locator('#ci-where').inputValue(), /Finished: Add a button; Add a label/);
await page.locator('#ci-where').fill('Button shows up. Label does not change yet.');
await page.locator('#ci-next').fill('Check the event says the right label name');
await page.getByRole('button', { name: 'Save check-in' }).click();
await page.getByText('Last time, you planned to').waitFor();
assert.match(page.url(), /\?u=unit%3Atutorials/);
const rec = await page.evaluate(() => localStorage.getItem('wpp-record'));
assert.match(rec, /lesson: lesson:tutorials\/code\/apps\/first-app \| https:/); assert.match(rec, /\nwhere: Button shows up/);

// Last time's next step: I did it
await page.reload();
await page.getByRole('button', { name: 'I did it' }).click();
await page.getByText('Done. Nice work.').waitFor();

// Stuck: ask for a hand, then sorted, then Got it
await page.getByRole('button', { name: 'Stuck', exact: true }).click();
await page.getByText('Getting stuck is normal').waitFor();
await page.getByRole('button', { name: 'Ask for help' }).click();
await page.getByText('First, write what you’re stuck on.').waitFor();
await page.locator('#stuck-text').fill('The label name in my event. I tried the hint.');
await page.getByRole('button', { name: 'Ask for help' }).click();
await page.locator('.wpp-help').filter({ hasText: 'The label name in my event' }).waitFor();
await shot('2-stuck-desktop');
await page.getByRole('button', { name: 'Show my teacher' }).click();
await page.getByRole('dialog').getByText('The label name in my event').first().waitFor();
await page.keyboard.press('Escape');
await page.getByRole('button', { name: 'It’s sorted now' }).click();
await page.getByRole('button', { name: 'Got it', exact: true }).click();
await page.locator('.wpp-light.wpp-ready[aria-pressed=true]').waitFor();
await shot('3-stop-desktop');

// Share link
await page.locator('summary', { hasText: 'Show your teacher' }).click();
await page.getByRole('button', { name: 'Copy a link' }).click();
await page.getByText('Link copied').waitFor();
const share = await page.evaluate(() => navigator.clipboard.readText());
assert.match(share, /#s=z/);

// Home: pick up, groups, moments, own stop
await page.getByRole('link', { name: '← Back to My progress' }).click();
await page.getByText('Carry on with App Builder apps: screens and buttons').waitFor();
assert.ok(await page.getByRole('heading', { name: 'Code' }).isVisible());
for (const m of ['Got unstuck', 'Asked for help', 'Did what I planned']) assert.ok(await page.locator('.wpp-moment', { hasText: m }).count(), m);
await page.getByRole('button', { name: '+ Add something I’m learning' }).click();
await page.getByPlaceholder('What are you learning? For example: ukulele, my first song').fill('Ukulele: my first song');
await page.getByRole('button', { name: 'Add', exact: true }).click();
await page.getByRole('heading', { name: 'Ukulele: my first song' }).waitFor();
await page.getByRole('link', { name: '← Back to My progress' }).click();
await page.locator('.wpp-s-outside-the-lessons .wpp-stop-card', { hasText: 'Ukulele' }).waitFor();
await shot('4-home-desktop');

// Export, clear, import
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a copy' }).click()]);
const file = path.join(shots, 'export.txt'); await dl.saveAs(file);
assert.equal(fs.readFileSync(file, 'utf8'), await page.evaluate(() => localStorage.getItem('wpp-record')));
await page.evaluate(() => localStorage.clear()); await page.reload();
await page.getByText('Nothing here yet, and that’s fine.').waitFor();
const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: 'Open a saved copy' }).click()]);
await chooser.setFiles(file);
await page.getByText('Carry on with', { exact: false }).waitFor();

// The shared copy opens read-only in another browser
const teacher = await newPage({ viewport: { width: 1280, height: 900 } });
await teacher.goto(share);
await teacher.getByText(/Shared on/).waitFor();
assert.equal(await teacher.evaluate(() => localStorage.getItem('wpp-record')), null, 'opening a share saves nothing');
await shot('5-shared-copy', teacher);

// Phone and dark
const unitUrl = base + '?u=' + encodeURIComponent(ctx.unit.key);
const storage = await page.evaluate(() => localStorage.getItem('wpp-record'));
for (const [name, opts] of [['phone-light', { viewport: { width: 390, height: 844 }, colorScheme: 'light' }], ['phone-dark', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }], ['desktop-dark', { viewport: { width: 1280, height: 900 }, colorScheme: 'dark' }]]) {
  const p = await newPage(opts);
  await p.goto(base); await p.evaluate((t) => localStorage.setItem('wpp-record', t), storage);
  await p.goto(unitUrl); await p.getByText('How’s it going?').waitFor();
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${name}: nothing wider than the screen`);
  await shot('6-stop-' + name, p);
  await p.goto(base); await p.getByText('Carry on with', { exact: false }).waitFor();
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${name}: home fits`);
  await shot('7-home-' + name, p);
}

assert.deepEqual(errors, []);
console.log('ok: My progress walk-through passed');
await browser.close(); server.close();
