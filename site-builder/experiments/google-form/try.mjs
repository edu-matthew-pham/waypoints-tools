// Sends made-up answers to a real form from the made-up site, and says what a visitor gets back each time.
// node try.mjs <public link> [name of this form, for the pictures] [only these tries, such as 4,5]. Run make.mjs with the same link first.
// "website" is out/ served at a made-up https address, so Google sees a page from another site. "file" is the same page opened from the disk.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { readQuestions, sendAddress } from './questions.js';

const [link, name = 'form', only = ''] = process.argv.slice(2), action = sendAddress(link);
const questions = readQuestions(await (await fetch(link)).text());
const out = new URL('out/', import.meta.url), pictures = new URL('pictures/', out), SITE = 'https://pine-club.example/';
mkdirSync(pictures, { recursive: true });
const isEmail = (q) => /email/i.test(q.label);
const good = (q, n) => (isEmail(q) ? `test${n}@example.com` : q.kind === 'short' ? `Test ${n}` : q.kind === 'long' ? `Line one of ${n}\nLine two, with “quotes” & an é` : q.kind === 'ticks' ? q.options.slice(0, 2) : q.options[0]);
const CASES = [
  ['website, everything filled in'],
  ['file, everything filled in', { file: true }],
  ['only the required ones', { only: (q) => q.required }],
  ['a required answer left out', { skip: (q) => q.required }],
  ['a wrong email', { answer: (q) => isEmail(q) && 'not an email' }],
  ['a dropdown choice the form doesn’t have', { odd: 'dropdown' }],
  ['a tick box the form doesn’t have', { odd: 'ticks' }],
  ['a question the form doesn’t have, as if it was deleted', { extra: ['entry.123456789', 'Left over'] }],
  ['the page’s own email box sent as Google’s collected email', { extra: ['emailAddress', 'collected@example.com'] }],
];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
async function run([title, c = {}], i) {
  const n = i + 1;
  if (c.odd && !questions.some((q) => q.kind === c.odd)) return `\n${n}. ${title}: left out, as the form has no question like that`;
  const context = await browser.newContext({ viewport: { width: 1000, height: 900 } }), page = await context.newPage();
  await page.route(SITE + '**', (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('.' + new URL(r.request().url()).pathname, out)) }));
  await page.goto(c.file ? new URL('join-us.html', out).href : SITE + 'join-us.html');
  for (const q of questions) {
    if (c.skip?.(q) || (c.only && !c.only(q))) continue;
    const value = c.answer?.(q) || good(q, n), box = page.locator(`[name="${q.entry}"]`);
    if (q.kind === 'dropdown') await box.selectOption(value);
    else if (q.kind === 'ticks' || q.kind === 'choice') for (const v of [].concat(value)) await page.locator(`[name="${q.entry}"][value="${v}"]`).check();
    else await box.fill(value);
  }
  await page.evaluate(({ odd, extra, name }) => {
    const form = document.querySelector('form');
    form.noValidate = true; // so Google's own checks answer, not the browser's
    if (odd === 'dropdown') { const s = form.elements[name]; s.add(new Option('Someday')); s.value = 'Someday'; }
    if (odd === 'ticks') { const box = form.querySelector(`[name="${name}"]:checked`); box.value = 'Spaceship'; }
    if (extra) form.append(Object.assign(document.createElement('input'), { type: 'hidden', name: extra[0], value: extra[1] }));
  }, { ...c, answer: undefined, skip: undefined, only: undefined, name: questions.find((q) => q.kind === c.odd)?.entry });
  const answered = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().startsWith(action), { timeout: 30000 }).catch(() => null);
  await page.click('button[type=submit]');
  const r = await answered;
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await page.waitForTimeout(1500);
  const at = new URL(page.url());
  const words = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 420);
  await page.screenshot({ path: new URL(`${name}-${n}.png`, pictures).pathname });
  await context.close();
  return `\n${n}. ${title}\n   Google answered: ${r?.status() ?? 'nothing'}   now at: ${at.host}${at.pathname.replace(/\/e\/[\w-]+/, '/e/…')}\n   The visitor sees: ${words}`;
}
const wanted = CASES.map((c, i) => i).filter((i) => !only || only.split(',').includes(String(i + 1)));
for (let i = 0; i < wanted.length; i += 3) for (const said of await Promise.all(wanted.slice(i, i + 3).map((k) => run(CASES[k], k)))) console.log(said); // three at a time
await browser.close();
// The answers summary, asked for by someone who isn't signed in
const summary = await fetch(action.replace('formResponse', 'viewanalytics'), { redirect: 'manual' });
console.log(`\nThe summary of answers: ${summary.status}${summary.headers.get('location')?.includes('analyticsrestricted') ? ', refused' : ''}`);
