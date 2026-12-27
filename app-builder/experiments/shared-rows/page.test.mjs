// Two devices on one stand-in form and sheet. node --test experiments/shared-rows/page.test.mjs (SHOT=<file> saves a picture)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { Sheet } from './stand-in.js';

const PAGE = 'http://127.0.0.1:8124/';
const PREFILLED = 'https://docs.google.com/forms/d/e/FORM/viewform?usp=pp_url&entry.1=Title&entry.2=Author&entry.3=Claimed+by&entry.4=App+note';
let b;
after(() => b?.close());
test('two devices', { timeout: 60000 }, async () => {
  b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const s = new Sheet(), errors = [];
  const device = async (name, url = PAGE) => {
    const c = await b.newContext({ viewport: { width: 860, height: 900 }, deviceScaleFactor: 2 });
    await c.route(PAGE + '**', (r) => { const f = new URL(r.request().url()).pathname.slice(1) || 'index.html'; r.fulfill({ contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html', body: readFileSync(new URL(f, import.meta.url)) }); });
    await c.route('https://docs.google.com/**', (r) => {
      if (r.request().method() === 'POST') { s.post(r.request().postData()); return r.fulfill({ status: 200, body: 'ok' }); }
      return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/javascript', body: s.answer() });
    });
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(url);
    if (url === PAGE) { await p.fill('#prefilled', PREFILLED); await p.fill('#sheet', 'https://docs.google.com/spreadsheets/d/madeupsheet-madeupsheet/edit#gid=5'); await p.click('#connect'); }
    await p.fill('#me', name); return p;
  };
  const book = (p, t) => p.locator('.book', { hasText: t }), sees = (p, t, words) => book(p, t).filter({ hasText: words }).waitFor();
  const one = await device('Sam'), two = await device('Alex', one.url());
  await one.click('#reset'); await sees(one, 'Paper Boat', 'Free'); await sees(two, 'Paper Boat', 'Free');
  await book(one, 'Paper Boat').getByText('Claim', { exact: true }).click(); await book(one, 'Paper Boat').getByText('Sending your change…').waitFor();
  await sees(one, 'Paper Boat', 'Claimed by Sam'); await sees(two, 'Paper Boat', 'Claimed by Sam');
  // at the same time: neither has seen the other's
  await Promise.all([one, two].map((p) => p.uncheck('#auto')));
  await Promise.all([one, two].map((p) => book(p, 'Moon').getByText('Claim', { exact: true }).click()));
  await one.waitForTimeout(3000); await one.click('#refresh'); await two.click('#refresh'); await one.waitForTimeout(500);
  const told = await Promise.all([one, two].map((p) => p.textContent('#problem')));
  assert.equal(told.filter((t) => /at the same time/.test(t)).length, 1, told.join('|'));
  assert.equal(await book(one, 'Moon').textContent(), await book(two, 'Moon').textContent());
  await book(two, 'Quiet Robots').getByText('Change').click(); await two.locator('.book input').first().fill('Eight Quiet Robots'); await two.getByRole('button', { name: 'Save' }).click();
  await sees(two, 'Eight Quiet Robots', 'Free'); await one.click('#refresh'); await sees(one, 'Eight Quiet Robots', 'Free');
  await book(one, 'Eight Quiet').getByText('Delete').click(); await book(one, 'Eight Quiet').waitFor({ state: 'detached' });
  if (process.env.SHOT) await one.screenshot({ path: process.env.SHOT });
  await one.reload(); await sees(one, 'Moon', 'Claimed');
  assert.deepEqual(errors, []);
});
