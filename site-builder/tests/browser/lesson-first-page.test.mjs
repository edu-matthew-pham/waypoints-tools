// A pretend beginner in Make your first page (a copy of the lesson), from an empty page: one thing is ringed at a time, with words
// saying what to do there; each numbered part ticks itself; and the words a new thing comes with never count as theirs.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const HTML = read('../../index.html'), MD = read('../lessons/your-first-page.md'), TOOL = 'http://127.0.0.1:8127/site-builder/', LINK = TOOL + '?tutorial=https://raw.githubusercontent.com/edu-matthew-pham/waypoints-tutorials/main/content/code/site-builder/your-first-page/lesson.md';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open({ width = 1366, height = 650 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await ctx.route('https://raw.githubusercontent.com/**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/plain', body: MD }));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(LINK); await p.waitForSelector('.step .dots'); return p;
}
// Once it settles: the words beside the ring ('' for no ring), the numbered parts that are done, and what the panel says is left
const sees = async (p, wait = 1500) => { await p.waitForTimeout(wait); return p.evaluate(() => { const says = document.querySelector('.guide-says'); return [document.querySelector('.guide-ring').hidden ? '' : says.textContent, [...document.querySelectorAll('.step .words > ol > li')].map((l) => Number(l.classList.contains('ok'))).join(''), document.querySelector('.step .to-go')?.textContent ?? null]; }); };
// Is the ring round this? on the page (in its frame) or in the tool
const round = (p, sel, inPage) => p.evaluate(([s, on]) => {
  const f = document.querySelector('.sheet iframe'), e = (on ? f.contentDocument : document).querySelector(s).getBoundingClientRect(), at = on ? f.getBoundingClientRect() : { left: 0, top: 0 }, r = document.querySelector('.guide-ring').getBoundingClientRect();
  return Math.abs(at.left + e.left - r.left - 6) < 5 && Math.abs(at.top + e.top - r.top - 6) < 5;
}, [sel, inPage]);
const DONE = 'Done. Press Next when you’re ready.';

test('from empty to a list, doing only what the ring says', async () => {
  const p = await open();
  assert.deepEqual(await sees(p), ['Press Heading', '000', 'Your page needs a heading.']); assert.ok(await round(p, '.tile[data-add=heading]'));
  await p.click('.tile[data-add=heading]'); assert.deepEqual(await sees(p), ['Type what your page is about', '000', 'Type your own words in the heading.'], '“New heading” isn’t theirs'); assert.ok(await round(p, 'h1', true), 'the first heading is the main one');
  await p.keyboard.type('My'); assert.equal((await sees(p, 300))[0], 'Type what your page is about', 'still typing: the ring waits'); await p.keyboard.type(' dog Biscuit');
  assert.deepEqual(await sees(p), ['Press Paragraph', '100', '1 of 3 done. Next, a sentence.']); assert.ok(await round(p, '.tile[data-add=paragraph]'));
  await p.click('.tile[data-add=paragraph]'); assert.equal((await sees(p))[0], 'Type your own sentence'); assert.ok(await round(p, 'p', true)); await p.keyboard.type('He is very lazy.');
  assert.deepEqual(await sees(p), ['Press Image', '110', '2 of 3 done. Next, a picture.']); await p.click('.tile[data-add=image]'); assert.deepEqual(await sees(p), ['', '111', DONE]);
  await p.click('[data-do=step-next]'); assert.equal((await sees(p))[0], 'Press List'); await p.click('.tile[data-add=list]'); assert.deepEqual(await sees(p), ['Type your first thing', '00', 'Type your first thing over First item.']);
  await p.keyboard.type('Sleeps'); assert.deepEqual(await sees(p), ['Press Enter, then type the next one', '10', '1 of 2 done. 1 of 3 things in your list so far.']);
  await p.keyboard.press('Enter'); await p.keyboard.type('Cheese'); await p.keyboard.press('Enter'); await p.keyboard.type('Runs'); assert.deepEqual(await sees(p), ['', '11', DONE]);
  await p.click('[data-do=step-next]'); assert.deepEqual((await sees(p))[0], '', 'the free choice has no ring'); assert.equal(await p.locator('.step [name=step-done]').count(), 1); assert.equal(await p.locator('[data-do=guide]').count(), 0); assert.deepEqual(p.errors, []);
});

test('it says what’s so, not what was: undo, another order, words cleared, and leaving the words alone', async () => {
  const p = await open(); await p.click('.tile[data-add=image]'); await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape');
  assert.deepEqual(await sees(p), ['Type what your page is about', '001', '1 of 3 done. Type your own words in the heading.'], 'a picture first is fine'); assert.ok(await round(p, 'h1', true), 'ringed on the page with nothing being typed');
  const h = await p.frameLocator('.sheet iframe').first().locator('h1').boundingBox(); await p.mouse.dblclick(h.x + 20, h.y + 10); await p.keyboard.type('Rex'); assert.equal((await sees(p))[1], '101');
  await p.keyboard.press('Control+a'); await p.keyboard.press('Backspace'); assert.equal((await sees(p))[0], 'Press Paragraph', 'an empty box is still being typed in, so it doesn’t jump to adding another heading'); await p.keyboard.type('asdf'); assert.equal((await sees(p))[1], '101', 'their words are never judged');
  await p.click('[data-do=preview]'); assert.equal((await sees(p))[0], ''); await p.click('[data-do=preview]'); await p.click('[data-do=guide]'); assert.equal((await sees(p))[0], '', 'turned off'); await p.click('[data-do=guide]'); assert.equal((await sees(p))[0], 'Press Paragraph');
  assert.equal(await p.locator('.tree [data-tag=h1]').count(), 1); await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.tree [data-tag=h2]').count(), 1, 'the next heading starts a section'); assert.deepEqual(p.errors, []);
});
