// A pretend student in What's inside a component? (a copy of it): a hero on a new page, one typed by hand on Home, a class spelt wrong, and cards.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), HTML = read('../../index.html'), TOOL = 'http://127.0.0.1:8127/site-builder/', REPO = 'https://raw.githubusercontent.com/edu-matthew-pham/waypoints-tutorials/main/content/code/site-builder/';
const FILES = { 'lesson.md': read('../lessons/whats-inside.md'), 'page.html': read('../lessons/built-second.html') }, DONE = 'Done. Press Next when you’re ready.';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }); after(() => browser.close());
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } }); await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await ctx.route(REPO + '**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/plain', body: FILES[r.request().url().split('/').at(-1)] }));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(TOOL + '?tutorial=' + REPO + 'whats-inside-a-component/lesson.md'); await p.waitForSelector('.step .dots'); return p;
}
const left = async (p, wait = 1500) => { await p.waitForTimeout(wait); return p.textContent('.to-go'); }, mark = (p) => p.evaluate(() => { const s = document.querySelector('.guide-says'); return s.hidden ? '' : s.textContent; }), at = (p, i) => p.locator('.dots button').nth(i).click(), tab = (p, i) => p.locator('.pages [data-page]').nth(i).click();
const retype = async (p, sel, words) => { const e = p.frameLocator('iframe[title="Preview of your page"]').locator(sel).first(); await e.evaluate((x) => x.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); const r = await e.boundingBox(); await p.mouse.dblclick(r.x + 20, r.y + r.height / 2); await p.keyboard.press('Control+a'); await p.keyboard.type(words); await p.keyboard.press('Escape'); };

test('What’s inside a component?: from start to finish, one thing pointed at a time', async () => {
  const p = await open(); assert.match(await left(p), /Press \+ Page/); assert.equal(await mark(p), 'Press + Page', 'though the page that’s open is the typed one'); assert.equal(await p.locator('[data-add=hero]').isVisible(), false);
  await p.click('[data-do=add-page]'); await p.keyboard.type('Club'); await p.keyboard.press('Enter'); await left(p); assert.equal(await mark(p), 'Press Hero'); await p.click('.tile[data-add=hero]'); assert.match(await left(p), /^2 of 3 done/); assert.equal(await mark(p), 'Double-click, then type'); await retype(p, 'h1', 'Biscuit'); assert.equal(await left(p), DONE);
  await at(p, 1); assert.equal(await left(p), 'Choose an answer.'); await p.click('[data-do=ask-1]'); assert.match(await p.textContent('.answer'), /How many rows/); await p.click('[data-do=ask-0]'); assert.equal(await left(p), DONE);
  await at(p, 2); await left(p); assert.equal(await mark(p), 'Click Hero, then Code'); await p.locator('.tree [data-tag="section.hero"]').click(); await p.click('#panel-code'); await p.click('[data-do=ask-0]'); assert.equal(await left(p), DONE);
  await at(p, 3); await left(p); assert.equal(await mark(p), 'Click Home'); await tab(p, 0); await left(p); assert.equal(await mark(p), 'The box starts here'); await p.focus('.typing'); await p.keyboard.press('Control+Home'); await p.keyboard.type('<section class="hero">\n');
  assert.match(await left(p, 4200), /^1 of 2 done\. Now end the box/); assert.equal(await mark(p), 'The box ends here', 'what comes next, not a mistake'); await p.evaluate(() => { const t = document.querySelector('.typing'), i = t.value.indexOf('</p>') + 4; t.setSelectionRange(i, i); }); await p.keyboard.type('\n</section>'); assert.equal(await left(p), DONE);
  await at(p, 4); const right = await p.inputValue('.typing'); assert.match(await left(p), /change hero to heroo/); await p.fill('.typing', right.replace('"hero"', '"heroo"')); await left(p); await p.click('[data-do=ask-2]'); assert.match(await left(p), /Change it back/); await p.fill('.typing', right); assert.equal(await left(p), DONE);
  await at(p, 5); await tab(p, 1); await p.click('.tile[data-add=cards]'); assert.match(await left(p), /your own heading on one of the cards/); await retype(p, 'article h2', 'Naps'); await left(p); await p.click('[data-do=ask-0]'); assert.equal(await left(p), DONE);
  await at(p, 6); await p.click('#panel-outline'); await left(p); assert.equal(await mark(p), 'Click a card, then Copy'); await p.locator('.tree [data-tag="article.card"]').first().click(); await p.click('[data-tool=copy]'); assert.match(await left(p), /Choose an answer/); await p.click('[data-do=ask-1]'); assert.match(await left(p), /^Done/); assert.equal(await p.locator('.dots .ok').count(), 7); assert.deepEqual(p.errors, []);
});
test('What’s inside a component?: skipping ahead says what’s needed, and a wrong class doesn’t count', async () => {
  const p = await open(); for (const [i, need] of [[1, /needs a hero/], [2, /needs a hero/], [4, /hero you typed on Home/], [5, /needs your new page/], [6, /needs your card row/]]) { await at(p, i); assert.match(await p.textContent('.bring'), need); }
  await at(p, 3); const v = await p.inputValue('.typing'), boxed = (c) => `<section class="${c}">\n${v.replace('</p>', '</p>\n</section>')}`; await p.fill('.typing', boxed('Hero')); assert.doesNotMatch(await left(p), /Done/); await p.fill('.typing', boxed('hero big')); assert.equal(await left(p), DONE); assert.deepEqual(p.errors, []);
});
