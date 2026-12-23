// Steps that tick themselves, walked through as a student would, in a copy of Lesson 1 as it was when this was built (0.28.0).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromFile } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const HTML = read('../../index.html'), SOURCE = read('../lessons/same-page-two-ways.json'), TOOL = 'http://127.0.0.1:8127/site-builder/', LINK = TOOL + '?lesson=code/site-builder/same-page-two-ways';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open(url = LINK, { source = SOURCE, ctx } = {}) {
  ctx ||= await browser.newContext({ viewport: { width: 1366, height: 650 }, acceptDownloads: true });
  await ctx.addInitScript(() => { delete window.showSaveFilePicker; delete window.showOpenFilePicker; });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await ctx.route('https://tutorials.learningwaypoints.com/**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: source }));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(url); return p;
}
const done = (p) => p.$$eval('.dots button', (l) => l.map((b) => (b.className === 'ok' ? 1 : 0)).join('')), title = (p) => p.textContent('.step h2');
const ticked = (p, dots) => p.waitForFunction((d) => [...document.querySelectorAll('.dots button')].map((b) => (b.className === 'ok' ? 1 : 0)).join('') === d, dots, { timeout: 5000 });
const says = async (p) => { await p.waitForTimeout(1100); return p.textContent('.step .to-go'); }; // what's left, after a pause
const change = async (p, from, to) => { const t = await p.inputValue('.typing'); assert.ok(t.includes(from), from); await p.fill('.typing', t.replace(from, to)); };
const item = async (p) => { await p.locator('.tree [data-tag=ul]').click(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.click('[data-tool=copy]'); await p.click('[data-tool=copy]'); };
const file = (p, text, name = 'mine.site.json') => p.waitForEvent('filechooser').then((c) => c.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) }));

test('Lesson 1 from start to finish: each step ticks itself once it’s done, and the panel says what’s left', async () => {
  const p = await open(); await p.waitForSelector('.step h2'); assert.equal(await done(p), '000000'); assert.equal(await p.locator('[name=step-done]').count(), 0);
  assert.match(await says(p), /main heading still has its first words/);
  await change(p, 'Looking after a pothos', 'Biscuit the dog'); await p.waitForTimeout(900); assert.equal(await done(p), '000000'); assert.match(await says(p), /one more item/);
  await change(p, '</ul>', '  <li></li>\n</ul>'); await p.waitForTimeout(900); assert.equal(await done(p), '000000', 'an empty item doesn’t count');
  await p.focus('.typing'); await change(p, '<li></li>', '<li>Walks</li>'); assert.equal(await done(p), '000000', 'it waits for a pause'); await ticked(p, '100000');
  assert.equal(await p.evaluate(() => document.activeElement.className), 'typing', 'the keyboard stays where they’re typing'); assert.match(await p.textContent('.step-news'), /Done: Make it yours/); assert.match(await p.textContent('.step .to-go.ok'), /^Done\. Press Next/);

  await p.click('[data-do=step-next]'); assert.equal(await title(p), 'Build your page'); assert.match(await says(p), /isn’t a page made from parts/);
  await p.click('[data-do=add-page]'); await p.keyboard.type('Mine'); await p.keyboard.press('Enter');
  const add = async (part, words) => { await p.click(`.tile[data-add=${part}]`); if (words) { await p.keyboard.press('Control+a'); await p.keyboard.type(words); } await p.keyboard.press('Escape'); };
  await add('heading', 'Biscuit'); await p.selectOption('.props [name=level]', '2'); assert.match(await says(p), /from Home is missing/); await add('paragraph', 'A dog.'); await add('image'); await add('heading', 'What he needs'); await add('list');
  assert.match(await says(p), /isn't Level 1/); await p.locator('.tree [data-tag=h2]').first().click(); await p.selectOption('.props [name=level]', '1');
  assert.match(await says(p), /Count the items/); await item(p); await ticked(p, '110000');

  await p.click('[data-do=step-next]'); assert.equal(await title(p), 'Compare the outlines'); await p.check('[name=step-done]'); await p.waitForTimeout(450); await p.click('[data-do=step-next]'); await p.check('[name=step-done]'); assert.equal(await done(p), '111100'); await p.waitForTimeout(450);
  await p.click('[data-do=step-next]'); assert.equal(await title(p), 'Lose a closing tag'); await p.locator('nav [data-page]').first().click(); 
  assert.match(await says(p), /still outside the heading/); await change(p, '</h2>', ''); await p.waitForTimeout(900); assert.equal(await done(p), '111100', 'breaking it is only half'); assert.match(await says(p), /still inside the heading/);
  await p.reload(); await p.waitForSelector('.step h2'); assert.match(await says(p), /still inside the heading/, 'a refresh keeps the first half');
  await change(p, '<h2>What it needs', '<h2>What it needs</h2>'); await ticked(p, '111110');

  await p.click('[data-do=step-next]'); assert.equal(await title(p), 'Move the list'); await p.locator('nav [data-page]').last().click(); await p.click('#panel-outline'); await p.locator('.tree [data-tag=ul]').click(); assert.match(await says(p), /hasn't moved/);
  await p.click('[data-tool=up]'); assert.equal(await done(p), '111110'); await p.click('[data-do=undo]'); await ticked(p, '111111'); assert.match(await p.textContent('.step footer'), /All done/); assert.deepEqual(p.errors, []);
});

test('a tick is live while its step is open and stays once they go on, and what a later step asks for isn’t noticed early', async () => {
  const p = await open(); await p.waitForSelector('.step h2'); await change(p, 'Looking after a pothos', 'Rex'); await change(p, '</ul>', '<li>Food</li>\n</ul>'); await ticked(p, '100000');
  await change(p, '</h2>', ''); await p.waitForTimeout(900); await change(p, '<h2>What it needs', '<h2>What it needs</h2>'); await ticked(p, '100000'); // Lose a closing tag wasn't open
  const whole = await p.inputValue('.typing'); await p.fill('.typing', '<p>Gone</p>'); await p.waitForTimeout(900); assert.equal(await done(p), '000000'); await p.fill('.typing', whole); await ticked(p, '100000');
  await p.click('[data-do=step-next]'); await p.fill('.typing', '<p>Gone</p>'); await p.waitForTimeout(900); assert.equal(await done(p), '100000'); assert.deepEqual(p.errors, []);
});

test('progress is in the saved file, so they can carry on from it on another computer', async () => {
  let p = await open(); await p.waitForSelector('.step h2'); await change(p, 'Looking after a pothos', 'Rex'); await change(p, '</ul>', '<li>Food</li>\n</ul>'); await ticked(p, '100000'); await p.locator('.dots button').nth(4).click(); await change(p, '</h2>', ''); await p.waitForTimeout(900);
  const [down] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=save]')]), saved = readFileSync(await down.path(), 'utf8'); assert.deepEqual(JSON.parse(saved).lesson, { id: 'code/site-builder/same-page-two-ways', step: '6', done: ['2'], seen: { 6: 1 } });
  p = await open(); await p.waitForSelector('.step h2'); let chosen = file(p, saved); await fromFile(p, 'open'); await chosen; await ticked(p, '100000'); assert.equal(await title(p), 'Lose a closing tag'); assert.match(await p.inputValue('.typing'), /Rex/); await change(p, '<h2>What it needs', '<h2>What it needs</h2>'); await ticked(p, '100010');
  const own = await open(TOOL); chosen = file(own, saved); await fromFile(own, 'open'); await chosen; await own.waitForFunction(() => /open the lesson’s link/.test(document.body.textContent)); assert.match(await own.inputValue('.typing'), /Rex/); assert.equal(await own.locator('.step').count(), 0); assert.equal(await own.getAttribute('[data-do=to-lesson]', 'href'), '?lesson=code/site-builder/same-page-two-ways');
  const again = async (t) => { const [d] = await Promise.all([t.waitForEvent('download'), t.click('[data-do=save]')]); return JSON.parse(readFileSync(await d.path(), 'utf8')).lesson; };
  assert.equal((await again(own)).step, '6', 'saving it again here keeps the step and ticks'); await own.reload(); await own.waitForSelector('.typing'); assert.equal((await again(own)).step, '6', 'after a refresh too'); await fromFile(own, 'new'); await own.click('.tile[data-add=heading]'); await own.keyboard.press('Escape'); assert.equal(await again(own), undefined, 'a new site isn’t from a lesson'); assert.equal(await own.locator('[data-do=to-lesson]').isVisible(), false);
  const { lesson, ...plain } = JSON.parse(saved); chosen = file(p, JSON.stringify(plain)); await fromFile(p, 'open'); await chosen; await p.waitForTimeout(300); assert.equal(await done(p), '100010', 'a file with no progress leaves the ticks alone'); assert.deepEqual([...p.errors, ...own.errors], []);
});

test('Move the list says so when the main heading isn’t Level 1 yet', async () => {
  const p = await open(); await p.waitForSelector('.step h2'); await p.click('[data-do=add-page]'); await p.keyboard.press('Enter'); for (const t of ['heading', 'heading', 'list']) { await p.click(`.tile[data-add=${t}]`); await p.keyboard.press('Escape'); if (t === 'heading') await p.selectOption('.props [name=level]', '2'); }
  await p.locator('.dots button').nth(5).click(); await p.locator('.tree [data-tag=ul]').click(); await p.click('[data-tool=up]'); assert.match(await says(p), /needs to be Level 1 first/); await p.click('[data-do=undo]');
  await p.locator('.tree [data-tag=h2]').first().click(); await p.selectOption('.props [name=level]', '1'); await p.locator('.tree [data-tag=ul]').click(); await p.click('[data-tool=up]'); await p.click('[data-do=undo]'); await ticked(p, '000001'); assert.deepEqual(p.errors, []);
});

test('a slip in a lesson’s check is said to whoever is writing it', async () => {
  const p = await open(LINK, { source: SOURCE.replace('page: typed', 'page: tpyed') }); await p.waitForSelector('[data-do=try-lesson]'); assert.match(await p.textContent('.step'), /check Site Builder can’t read: page is typed or built/); assert.deepEqual(p.errors, []);
});
