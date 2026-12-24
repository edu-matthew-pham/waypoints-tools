// Clicks through the mock-up, checks it and takes the pictures: node plans/google-form-mockup/shots.mjs <the built page> <folder for pictures>
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright';

const [file, folder] = process.argv.slice(2), HTML = readFileSync(file, 'utf8'), SITE = 'http://127.0.0.1:8177/site-builder/';
const LINK = 'https://docs.google.com/forms/d/e/MADE-UP-FORM/viewform?usp=pp_url&entry.101=Your+name&entry.102=email@example.com&entry.103=Comments';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }), errors = [];
const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2, acceptDownloads: true });
await context.addInitScript(() => { delete window.showSaveFilePicker; });
await context.route(SITE + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
const sent = []; await context.route('https://docs.google.com/**', (r) => { sent.push([r.request().url(), r.request().postData()]); return r.fulfill({ contentType: 'text/html', body: 'Your response has been recorded.' }); });
const p = await context.newPage(); p.setDefaultTimeout(6000); context.setDefaultTimeout(6000); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(SITE);
const shot = (name, page = p) => page.screenshot({ path: `${folder}/${name}.png` });
const exported = async () => { // the finished website, unzipped
  await p.click('[data-menu-button=share], button:has-text("Share")'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=export]')]);
  const dir = mkdtempSync(tmpdir() + '/site-'), zip = dir + '/site.zip'; await d.saveAs(zip); execFileSync('unzip', ['-q', zip, '-d', dir]);
  return 'file://' + execFileSync('find', [dir, '-name', 'index.html']).toString().trim().split('\n')[0];
};
await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape'); await p.click('.tile[data-add=form]'); await p.keyboard.press('Escape');
await p.locator('[data-sb=answers-go]').scrollIntoViewIfNeeded(); await shot('1-nowhere');

// not connected: the exported form
const plain = await context.newPage(); await plain.goto(await exported()); await plain.locator('input').first().fill('Zed'); const before = plain.url();
await plain.click('form button'); await plain.getByText('isn’t connected yet').waitFor(); assert.equal(plain.url(), before); await plain.setViewportSize({ width: 900, height: 640 }); await shot('7-not-connected', plain);

const setUp = () => p.click('[data-do=connect-google]'), fits = async (what) => assert.equal(await p.locator('dialog[open]').evaluate((w) => w.scrollHeight > w.clientHeight + 1), false, what + ' fits without scrolling');
const says = (words) => p.locator('#g-says', { hasText: words }).waitFor(), next = () => p.click('[data-do=g-next]');
await p.selectOption('[data-sb=answers-go]', 'google'); await setUp(); await fits('the choice'); await shot('2-choose');

// the ready-made form, one step at a time
await p.click('[data-do=g-ready]'); await fits('step 1'); await shot('3-step-1-copy'); await next(); await fits('step 2'); await shot('3-step-2-publish'); await next();
assert.ok(await p.isDisabled('[data-do=g-next]')); await p.fill('#g-link', 'https://forms.gle/abc123'); await says('Shorten URL'); assert.ok(await p.isDisabled('[data-do=g-next]')); await fits('step 3'); await shot('3-step-3-short-link');
await p.fill('#g-link', 'https://docs.google.com/forms/d/e/MADE-UP-FORM/viewform?usp=header'); await says('That’s the right link'); await shot('3-step-3-link'); await next();
await fits('step 4'); await shot('3-step-4-try'); await p.click('[data-do=g-back]'); assert.match(await p.inputValue('#g-link'), /MADE-UP-FORM/); await next(); await next();
await p.getByText('Connected.', { exact: true }).waitFor();
await p.click('[data-do=form-add-field]'); await p.locator('.form-ed-row input').last().fill('Phone'); await p.locator('.form-ed-row input').last().press('Tab');
await p.getByText('goes in “Extra 1”').waitFor(); await p.locator('.google-part .comp-actions').scrollIntoViewIfNeeded(); await shot('4-connected');

await p.click('[data-do=preview]'); const F = '.live-forms ';
await p.locator(F + 'input').nth(0).fill('Zed'); await p.locator(F + 'input').nth(1).fill('zed@example.com'); await p.fill(F + 'textarea', 'Can I bring seeds?'); await p.locator(F + 'input').nth(2).fill('0400 000 000');
await p.click(F + 'button[type=submit]'); await p.getByText('Preview never sends').waitFor(); await shot('6-preview'); assert.equal(sent.length, 0); await p.keyboard.press('Escape');

// a shared link: still pretend, and it says where the real one goes
await p.click('button:has-text("Share")'); await p.click('[data-do=share-link]');
const view = await p.waitForFunction(() => [...document.querySelectorAll('dialog[open] input, dialog[open] textarea')].map((x) => x.value).find((v) => v.includes('#view='))).then((v) => v.jsonValue());
const seen = await context.newPage(); await seen.goto(SITE + view.slice(view.indexOf('#view='))); await seen.frameLocator('iframe').locator('form button').click();
await seen.getByText('this one goes to a Google Form').waitFor(); await shot('8-shared-link', seen); assert.equal(sent.length, 0); await p.keyboard.press('Escape');

// connected: the exported form really posts, and only what has a question
const real = await context.newPage(); await real.goto(await exported()); await real.locator('input').nth(0).fill('Zed'); await real.locator('input').nth(1).fill('zed@example.com'); await real.fill('textarea', 'Hi'); await real.locator('input').nth(2).fill('0400');
await real.click('form button'); await real.getByText('recorded').waitFor();
assert.deepEqual(sent, [['https://docs.google.com/forms/d/e/MADE-UP-FORM/formResponse', 'entry.9001=Zed&entry.9002=zed%40example.com&entry.9003=Hi&entry.9004=0400']]);

// a form they already have: a button that opens it
await setUp(); await p.click('[data-do=g-have]'); await p.fill('#g-link', 'https://forms.gle/abc123'); await says('That’s the right link'); await fits('the button way'); await shot('5-my-own-form'); await next();
await p.getByText('Your form is a button now.').waitFor(); await p.locator('.google-part .comp-actions').scrollIntoViewIfNeeded(); await shot('5-my-own-form-button');
const button = await context.newPage(); await button.goto(await exported()); assert.equal(await button.locator('a.button').getAttribute('href'), 'https://forms.gle/abc123'); assert.equal(await button.locator('form').count(), 0);

// for people used to setting things up: match by the pre-filled link
await setUp(); await p.click('[data-do=g-have]'); await p.click('[data-do=g-match]');
await p.fill('[data-sb=google-link]', 'https://docs.google.com/forms/d/MADE-UP/prefill'); await p.getByText('Nearly. That’s the address').waitFor();
await p.fill('[data-sb=google-link]', LINK); await p.getByText('2 fields don’t match').waitFor(); await fits('matching'); await shot('9-match-your-own');
await p.locator('.g-match select').nth(2).selectOption('entry.103'); await p.click('[data-do=google-done]'); await p.getByText('“Phone” won’t be sent').waitFor();
assert.deepEqual(errors, []); console.log('All as expected. Sent:', sent[0][1]);
await browser.close();
