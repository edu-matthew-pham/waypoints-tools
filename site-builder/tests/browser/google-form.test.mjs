// Connecting a form to a Google Form, from the built index.html. Every link is made up, and nothing reaches Google.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), URL_ = 'http://127.0.0.1:8147/site-builder/';
const LINK = 'https://docs.google.com/forms/d/e/MADE-UP/viewform?usp=pp_url&entry.1=Your+name&entry.2=me@example.com&entry.3=Comments';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function start() {
  const p = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage(), errors = [], google = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.context().route('**', (r) => { const q = r.request(); if (q.url().includes('google.com')) { google.push([q.method(), q.url(), q.postData()]); return r.fulfill({ contentType: 'text/html', body: 'Your response has been recorded.' }); } return r.fulfill({ contentType: 'text/html', body: HTML }); });
  await p.goto(URL_); await p.click('.tile[data-add=form]');
  return { p, errors, google };
}
const code = async (p) => { if (!await p.locator('#code').isVisible()) await p.click('#panel-code'); return p.locator('#code').innerText(); };

test('keeping the boxes: paste the pre-filled link, pick the one that doesn’t match, and Google gets its own names', async () => {
  const { p, errors, google } = await start();
  await p.selectOption('#answers-go', 'google'); assert.equal(await p.inputValue('#answers-go'), ''); // not until it's finished
  await p.click('[data-do=google-boxes]'); assert.ok(await p.isDisabled('[data-do=google-done]'));
  await p.fill('#google-link', 'https://docs.google.com/forms/d/ABC/prefill'); assert.match(await p.textContent('#google-says'), /press Get link/);
  await p.fill('#google-link', LINK); assert.match(await p.textContent('.g-found h3'), /1 box doesn’t match/);
  await p.click('[data-do=google-done]'); assert.match(await p.textContent('.google-part'), /“Message” won’t be sent/);
  await p.click('[data-do=connect-google]'); await p.click('[data-do=google-boxes]'); await p.fill('#google-link', LINK); await p.selectOption('.g-match tr:last-child select', 'entry.3'); await p.click('[data-do=google-done]');
  assert.match(await p.textContent('.google-part'), /Connected\. All 3 boxes/); assert.match(await code(p), /formResponse/);
  const [tab] = await Promise.all([p.context().waitForEvent('page'), p.click('[data-do=test-google]')]); await tab.waitForLoadState(); await tab.close();
  assert.deepEqual(google, [['POST', 'https://docs.google.com/forms/d/e/MADE-UP/formResponse', 'entry.1=Test+from+my+site&entry.2=test%40example.com&entry.3=Test+from+my+site']]);
  await p.keyboard.press('Escape'); await p.click('[data-do=preview]'); const F = '.live-forms '; await p.fill(F + 'input >> nth=0', 'Mia'); await p.click(F + 'button[type=submit]');
  assert.match(await p.textContent('.sent-note'), /goes to your Google Form/); assert.equal(await p.locator('.sent-note dt').first().textContent(), 'Your name'); assert.equal(google.length, 1); // still pretend
  assert.deepEqual(errors, []);
});

test('a button that opens it, and back to nowhere', async () => {
  const { p, errors, google } = await start(), before = await code(p);
  await p.selectOption('#answers-go', 'google'); await p.click('[data-do=google-button]'); await p.fill('#google-link', 'https://forms.gle/abc'); await p.click('[data-do=google-done]');
  assert.match(await p.textContent('.google-part'), /button now/); assert.match(await code(p), /class="button" href="https:\/\/forms\.gle\/abc">\s*Fill in the form/);
  assert.equal(await p.inputValue('#answers-go'), 'google'); await p.selectOption('#answers-go', ''); assert.equal(await code(p), before);
  await p.click('[data-do=undo]'); assert.match(await code(p), /forms\.gle/);
  assert.deepEqual([errors, google], [[], []]);
});

test('a finished website with nothing connected says so, and keeps answers out of the address', async () => {
  const { p } = await start(), html = (await code(p)).match(/<form[\s\S]*<\/form>/)[0], q = await p.context().newPage();
  await p.context().route('http://site.example/', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })); await q.goto('http://site.example/');
  await q.fill('input >> nth=0', 'Mia'); assert.equal(await q.locator('p').isVisible(), false); await q.click('button'); assert.match(await q.innerText('p'), /isn’t connected yet, so nothing was sent/); assert.equal(q.url(), 'http://site.example/'); assert.equal(await q.inputValue('input >> nth=0'), 'Mia');
});
