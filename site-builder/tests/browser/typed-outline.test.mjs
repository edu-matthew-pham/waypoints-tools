// The Outline tab of a page typed by hand, in real Chromium, from the built index.html (npm run build first).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { setReading } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8124/site-builder/'; // never contacted: answered below
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function typing(html, view = [1366, 768]) {
  const ctx = await browser.newContext({ viewport: { width: view[0], height: view[1] } });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  await p.goto(URL_); await p.click('[data-do=write]'); await p.fill('.typing', html); await p.evaluate(() => document.activeElement.blur());
  return p;
}
const MARK = '[data-tab=outline] .inside-mark';
const rows = (p) => p.$$eval('.typed-outline .thing', (l) => l.map((x) => { let d = 0; for (let e = x.closest('.made'); e; e = e.parentElement.closest('.made')) d++; return d + ' ' + x.querySelector('code').textContent; }));
const caught = (p) => p.$$eval('.typed-outline .caught .thing code', (l) => l.map((x) => x.textContent));
const chosen = (p) => p.$eval('.typing', (b) => b.value.slice(b.selectionStart, b.selectionEnd));
const settled = (p) => p.waitForTimeout(900);

const LESSON = '<h1>Looking after a pothos</h1>\n<p>A pothos is hard to kill.</p>\n<h2>What it needs</h2>\n<ul>\n  <li>Some light</li>\n  <li>Water once a week</li>\n</ul>';
const TWO = '<section>\n  <h1>Chess Club</h1>\n  <p>Tuesdays</p>\n\n<section>\n  <h2>Where</h2>\n  <p>Room 12</p>\n</section>\n<footer>\n  <p>Me</p>\n</footer>';

test('good HTML: what’s inside what, no mark, no box, and a row goes to its line', async () => {
  const p = await typing(LESSON); await settled(p);
  assert.equal(await p.locator(MARK).count(), 0); assert.equal(await p.locator('.see').count(), 0); assert.equal(await p.isVisible('.typing'), true, 'it never opens by itself');
  await p.click('[data-tab=outline]'); assert.equal(await p.isVisible('.typing'), false);
  assert.deepEqual(await rows(p), ['1 h1', '1 p', '1 h2', '1 ul', '2 li', '2 li']); assert.equal(await p.locator('.caught').count(), 0);
  assert.equal(await p.locator('.typed-outline [draggable], .typed-outline input').count(), 0);
  await p.click('.typed-outline .thing >> text=Water once a week'); assert.equal(await p.isVisible('.typing'), true); assert.equal((await chosen(p)).trim(), '<li>Water once a week</li>');
  assert.deepEqual(p.errors, []);
});

test('a missing </h2>: a mark, a way there from the message, the list in a box, and all gone once it’s fixed', async () => {
  const p = await typing(LESSON.replace('</h2>', '')); await settled(p);
  assert.equal(await p.isVisible('.typing'), true, 'it never switches by itself'); assert.equal(await p.isVisible(MARK), true);
  await p.click('.found li button >> nth=0'); assert.equal(await chosen(p), '<h2>What it needs'); // the message still goes to the line
  await p.click('[data-do=see-outline]'); assert.equal(await p.isVisible('.typing'), false);
  assert.equal(await p.textContent('.caught > p'), 'This heading isn’t closed, so everything in this box is inside it.'); assert.equal(await p.evaluate(() => document.activeElement.textContent.startsWith('This heading')), true);
  assert.deepEqual(await caught(p), ['ul', 'li', 'li']); assert.equal(await p.textContent('.snippet'), '12<h2>What it needsno </h2>');
  await p.click('.snippet button'); assert.equal(await chosen(p), '<h2>What it needs');
  await p.fill('.typing', LESSON); await settled(p); assert.equal(await p.locator(MARK).count(), 0); assert.equal(await p.locator('.see').count(), 0);
  await p.click('[data-tab=outline]'); assert.equal(await p.locator('.caught').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('a missing </section>: the page looks fine, so the outline says it, and names both', async () => {
  const p = await typing(TWO); await settled(p);
  assert.match(await p.textContent('.found li >> nth=0'), /^Lines 10 and 14 One of these <section>s is never closed\./); assert.equal(await p.locator('.shade .look').count(), 2);
  await p.click('[data-do=see-outline]'); assert.match(await p.textContent('.caught > p'), /^One of these two sections isn’t closed, so the second one is inside the first\.$/);
  assert.deepEqual(await caught(p), ['section', 'h2', 'p', 'footer', 'p']); assert.deepEqual(await p.$$eval('.snippet em', (l) => l.map((x) => x.textContent)), ['opened', 'opened', 'only one is closed']);
  assert.deepEqual(p.errors, []);
});

test('where could it go? Only when asked; two choices when either could be meant; the student types it', async () => {
  const p = await typing(TWO); await settled(p); assert.equal(await p.locator('.spot').count(), 0); await p.click('[data-do=see-outline]'); assert.equal(await p.locator('.spots').count(), 0);
  await p.click('[data-do=where]'); assert.equal(await p.isVisible('.typing'), true); assert.equal(await p.inputValue('.typing'), TWO, 'nothing is typed for them');
  assert.deepEqual(await p.$$eval('.spots strong', (l) => l.map((x) => x.textContent)), ['Meant to be side by side?', 'Meant to be one inside the other?']); assert.equal(await p.locator('.spot').count(), 2); assert.match(await p.textContent('.spots'), /Only a suggestion/);
  await p.keyboard.type('</sec'); assert.equal(await p.locator('.spot').count(), 0, 'the lines may have moved'); await settled(p); assert.equal(await p.isVisible('.spots'), true, 'the words stay while they type');
  await p.keyboard.type('tion>'); await settled(p); assert.equal(await p.locator('.spots').count(), 0); assert.equal(await p.locator(MARK).count(), 0); assert.equal(await p.inputValue('.typing'), TWO.replace('</p>\n\n<section>', '</p>\n</section>\n<section>'));
  // the other choice
  await p.click('[data-do=undo]'); await p.fill('.typing', TWO); await p.evaluate(() => document.activeElement.blur()); await settled(p); await p.click('[data-do=see-outline]'); await p.click('[data-do=where]'); await p.click('.spots button >> nth=1');
  await p.keyboard.press('Enter'); await p.keyboard.type('</section>'); await settled(p); assert.equal(await p.locator(MARK).count(), 0); assert.ok((await p.inputValue('.typing')).endsWith('</footer>\n</section>'));
  assert.deepEqual(p.errors, []);
});

test('where could it go? a heading, no clue, another page, and a closing tag that was only mistyped', async () => {
  const p = await typing(LESSON.replace('</h2>', '')); await settled(p); await p.click('[data-do=see-outline]'); await p.click('[data-do=where]');
  await p.keyboard.type('</h2>'); await settled(p); assert.equal(await p.inputValue('.typing'), LESSON); assert.equal(await p.locator('.spots').count(), 0);
  const flat = '<section>\n<h1>Club</h1>\n<p>a</p>\n<div>\n<p>b</p>\n</div>'; await p.fill('.typing', flat); await p.evaluate(() => document.activeElement.blur()); await settled(p); await p.click('[data-do=see-outline]'); await p.click('[data-do=where]');
  assert.match(await p.textContent('.spots'), /no clear clue.*Indenting/); assert.equal(await p.locator('.spot').count(), 0);
  await p.click('[data-do=add-page]'); await p.click('.pages [data-page] >> nth=0'); await settled(p); assert.equal(await p.locator('.spots').count(), 0);
  await p.click('[data-tab=code]'); await p.fill('.typing', '<article>\n<p>a</p>\n</aritcle>\n<p>b</p>'); await p.evaluate(() => document.activeElement.blur()); await settled(p); await p.click('[data-do=see-outline]'); assert.equal(await p.locator('[data-do=where]').count(), 0); // the message already says what to fix
  assert.deepEqual(p.errors, []);
});

test('mistakes that move nothing get no mark; what the browser added or repeated says so', async () => {
  const p = await typing('<ul>\n<li>a\n<li>b\n</ul>\n<img src="images/river.svg">\n<table>\n<tr><td>x</td></tr>\n</table>'); await settled(p);
  assert.match(await p.textContent('.found'), /<\/li>/); assert.equal(await p.locator(MARK).count(), 0); assert.equal(await p.locator('.see').count(), 0);
  await p.click('[data-tab=outline]'); assert.match(await p.textContent('.typed-outline'), /Table body.*added by the browser/); assert.equal(await p.locator('.typed-outline div.thing').count(), 1); // no line to go to
  await p.click('[data-tab=code]'); await p.fill('.typing', '<p>One <b>two</p>\n<p>Three</p>'); await settled(p); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(2600);
  assert.equal(await p.isVisible(MARK), true); await p.click('[data-tab=outline]'); assert.match(await p.textContent('.typed-outline'), /This <b> isn’t closed, so the browser repeats it.*repeated by the browser/);
  assert.deepEqual(p.errors, []);
});

test('no mark while the line is still being typed; the outline is up to date when opened; other pages have their own', async () => {
  const p = await typing(LESSON); await p.click('.typing'); await p.keyboard.press('Control+Home'); await p.keyboard.type('<div>'); await settled(p);
  assert.equal(await p.locator(MARK).count(), 0, 'still on that line');
  await p.click('[data-tab=outline]'); assert.equal((await rows(p))[0], '1 div'); assert.equal(await p.isVisible(MARK), true);
  await p.click('[data-do=add-page]'); assert.equal(await p.locator(MARK).count(), 0); assert.equal(await p.isVisible('.tree'), true); assert.equal(await p.isVisible('.typed-outline'), false);
  await p.click('.pages [data-page] >> nth=0'); await settled(p); assert.equal(await p.isVisible('.typed-outline'), true); assert.equal(await p.isVisible(MARK), true);
  await p.reload(); await settled(p); assert.equal(await p.isVisible('.typed-outline'), true, 'the tab is remembered'); assert.equal((await rows(p))[0], '1 div');
  assert.deepEqual(p.errors, []);
});

test('what’s typed is only ever shown as text, and Undo is followed', async () => {
  const p = await typing('<h1><img src=x onerror="document.title=1">Hi &lt;b&gt;</h1>\n<div class="<b>x">y'); await settled(p); await p.click('[data-tab=outline]');
  assert.equal(await p.locator('.typed-outline img, .typed-outline .words b').count(), 0); assert.match(await p.textContent('.typed-outline'), /Hi <b>/); assert.notEqual(await p.title(), '1');
  await p.click('[data-do=undo]'); await settled(p); assert.ok(!(await rows(p)).some((r) => /div/.test(r)));
  await p.click('[data-tab=code]'); await p.fill('.typing', ''); await settled(p); await p.click('[data-tab=outline]'); assert.match(await p.textContent('.typed-outline'), /Nothing here yet/);
  assert.deepEqual(p.errors.filter((e) => !/Blocked script|onerror|inline event handler|Content Security Policy|Refused/.test(e)), []);
});

test('it fits a school laptop and a projector, deep down too', async () => {
  for (const [w, h, big] of [[1366, 650], [1280, 720, true]]) {
    const p = await typing(TWO.replace('Room 12', '<ul><li>One<ul><li>Two<ul><li>A long line of words that goes on for a while</li></ul></li></ul></li></ul>'), [w, h]);
    if (big) await setReading(p, 'large');
    await settled(p); await p.click('[data-do=see-outline]');
    const wide = await p.$eval('.typed-outline', (e) => [e.scrollWidth, e.clientWidth]); assert.ok(wide[0] <= wide[1] + 1, wide.join(' in '));
    const px = await p.$eval('.typed-outline .thing b', (e) => parseFloat(getComputedStyle(e).fontSize)); assert.ok(px >= (big ? 20 : 15.5), px + 'px');
    assert.equal(await p.isVisible('.caught > p'), true); assert.deepEqual(p.errors, []);
  }
});
