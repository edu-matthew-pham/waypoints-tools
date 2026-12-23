// A pretend student in Lesson 1's Build your page (a copy of the lesson). They do only what the lit part says, inside the ring,
// and wander off at every part: another page, Preview, Undo, a folded panel, Add scrolled away. The ring must be round the right
// thing or not there at all, and must never change their work or get in the way.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { setReading } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const HTML = read('../../index.html'), SOURCE = read('../lessons/same-page-two-ways.json'), TOOL = 'http://127.0.0.1:8127/site-builder/', LINK = TOOL + '?lesson=code/site-builder/same-page-two-ways';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open({ width = 1366, height = 650, source = SOURCE, ctx } = {}) {
  ctx ||= await browser.newContext({ viewport: { width, height } });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await ctx.route('https://tutorials.learningwaypoints.com/**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: source }));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(LINK); await p.waitForSelector('.step .dots, [data-do=try-lesson]'); return p;
}
const PLUS = '[data-do=add-page]', ADD = '.add .tiles', LEVEL = '.props .field:has([name=level])', NAME = '.props [name=page-name]', THIS = '.which [data-settings=page]', ROWS = '.tree';
// After the screen settles: which thing the ring is round ('' for none), and which part is lit (0 for none)
async function sees(p) {
  await p.waitForTimeout(450);
  return p.evaluate((all) => {
    const lit = [...document.querySelectorAll('.step .words > ol > li')].findIndex((l) => l.classList.contains('now')) + 1, ring = document.querySelector('.guide-ring'); if (ring.hidden) return ['', lit];
    const r = ring.getBoundingClientRect(), is = all.find((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return e.checkVisibility() && Math.abs(b.left - r.left - 6) < 3 && r.top + 6 >= b.top - 3 && r.bottom - 6 <= b.bottom + 3; }));
    return [is || 'something else', lit];
  }, [PLUS, NAME, THIS, ADD, LEVEL, ROWS]);
}
const site = (p) => p.evaluate(() => localStorage.getItem('site-builder.lesson.code/site-builder/same-page-two-ways'));
const go = async (p, i) => p.locator('nav [data-page]').nth(i).click();

// Everywhere a student might go, and back. ring: what should be ringed where they were
async function wander(p, ring, part) {
  const was = await site(p), back = async (why) => assert.deepEqual(await sees(p), [ring, part], `back from ${why}, part ${part}`);
  await back('nowhere');
  if (await p.locator('nav [data-page]').count() > 1) { await go(p, 0); assert.deepEqual(await sees(p), ['', part], 'on Home: no ring, the part still lit'); await go(p, 1); await sees(p); if (ring === LEVEL) await p.locator('.tree [data-tag=h2]').first().click(); await back('another page'); }
  await p.click('[data-do=preview]'); assert.deepEqual(await sees(p), ['', part], 'in Preview'); await p.click('[data-do=preview]'); await back('Preview');
  await p.click('[data-do=fold-step]'); assert.deepEqual(await sees(p), ['', 0], 'panel folded'); await p.click('[data-do=fold-step]'); await back('a folded panel');
  await p.click('[data-do=templates]').catch(() => {}); await sees(p); await p.keyboard.press('Escape'); await back('the templates');
  assert.equal(await site(p), was, 'the ring never changes their work');
}

test('a pretend student builds the page by the ring and the words, wandering off at every part', async () => {
  const p = await open(); assert.deepEqual(await sees(p), ['', 0], 'other steps have no guide yet'); assert.equal(await p.locator('[data-do=guide]').count(), 0); await p.locator('.dots button').nth(1).click();
  await wander(p, PLUS, 1); await p.click(PLUS);

  // Still part 1: the page needs its name. The ring stays while they type it, and doesn't go on for a page still called Page 2
  await wander(p, NAME, 1); await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape'); assert.deepEqual(await sees(p), [THIS, 1], 'something else is picked, so the box is behind This page'); await p.click(THIS); assert.deepEqual(await sees(p), [NAME, 1]);
  await p.click('[data-do=undo]'); assert.deepEqual(await sees(p), [NAME, 1]); await p.click('[data-do=undo]'); assert.deepEqual(await sees(p), [PLUS, 1], 'undoing the page: + Page again, and never a second page'); await p.click(PLUS);
  await p.fill(NAME, ''); assert.deepEqual(await sees(p), [NAME, 1], 'no name at all'); await p.keyboard.type('B'); assert.deepEqual(await sees(p), [NAME, 1], 'one letter in'); await p.keyboard.type('uilt'); assert.deepEqual(await sees(p), [NAME, 1]); await p.waitForTimeout(1500);

  // Part 2. The ring is round all the elements, the same whatever comes next. Which one is the student's to work out from Home
  await wander(p, ADD, 2);
  await p.click('[data-do=undo]'); assert.deepEqual(await sees(p), [NAME, 1], 'undoing the name goes back to it'); while (await p.locator('nav [data-page]').count() > 1) await p.click('[data-do=undo]'); assert.deepEqual(await sees(p), [PLUS, 1], 'undoing the page goes back further'); while (await p.isEnabled('[data-do=redo]')) await p.click('[data-do=redo]'); if (await p.getAttribute('nav [data-page]:nth-of-type(2)', 'aria-current') !== 'page') await go(p, 1); assert.deepEqual(await sees(p), [ADD, 2]);
  for (const part of ['heading', 'paragraph', 'image', 'heading', 'list']) { assert.deepEqual(await sees(p), [ADD, 2], `before ${part}`); await p.locator(ADD).first().locator(`[data-add=${part}]`).click(); await p.keyboard.press('Escape'); if (part === 'heading') await p.selectOption('.props [name=level]', '2'); }
  await p.$eval('.add', (a) => { a.scrollTop = a.scrollHeight; }); assert.deepEqual(await sees(p), ['', 2], 'Add scrolled away'); assert.ok(await p.$eval('.add', (a) => a.scrollTop > 0), 'it isn’t scrolled back for them'); await p.$eval('.add', (a) => { a.scrollTop = 0; }); assert.deepEqual(await sees(p), [ADD, 2]);
  await p.$eval('.add', (a) => { const t = a.querySelector('.tiles').getBoundingClientRect(); a.scrollTop = t.bottom - a.getBoundingClientRect().top - 18; }); assert.deepEqual(await sees(p), ['', 2], 'only a sliver of it left in sight'); await p.$eval('.add', (a) => { a.scrollTop = 0; });
  await p.click('.add summary'); assert.deepEqual(await sees(p), ['', 2], 'Add folded'); await p.click('.add summary');
  await p.locator('.tree [data-tag=ul]').click(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.click('[data-tool=copy]'); await p.click('[data-tool=copy]');

  // Part 3. With a list item picked there's no Level to see, so the lesson's second place is ringed: the rows
  await wander(p, ROWS, 3); await p.click('#panel-code'); assert.deepEqual(await sees(p), ['', 3], 'on the Code tab'); await p.click('#panel-outline');
  await p.locator('.tree [data-tag=h2]').first().click(); await wander(p, LEVEL, 3);
  await p.evaluate((s) => { const box = document.querySelector('.right'); box.style.alignSelf = 'start'; box.style.height = document.querySelector(s).getBoundingClientRect().top - box.getBoundingClientRect().top + 14 + 'px'; }, LEVEL); assert.notEqual((await sees(p))[0], LEVEL, 'only a sliver of it in sight'); await p.evaluate(() => { document.querySelector('.right').removeAttribute('style'); }); assert.deepEqual(await sees(p), [LEVEL, 3]);
  await p.locator('.tree [data-tag=img]').click(); await p.click('[data-tool=delete]'); assert.deepEqual(await sees(p), [ADD, 2], 'a part they delete is wanted again'); await p.click('[data-do=undo]'); await p.locator('.tree [data-tag=h2]').first().click(); assert.deepEqual(await sees(p), [LEVEL, 3]);
  await p.selectOption('.props [name=level]', '1'); assert.deepEqual(await sees(p), ['', 0]); assert.equal(await p.locator('.step .to-go.ok').count(), 1);
  await p.click('[data-do=undo]'); assert.deepEqual(await sees(p), ['', 0], 'the tick stays, so there’s nothing left to point at'); assert.deepEqual(p.errors, []);
});

test('nothing is locked: another order, other parts and typing all work while the ring is up', async () => {
  const p = await open(); await p.locator('.dots button').nth(1).click(); await p.click(PLUS); await p.keyboard.type('Mine'); await p.keyboard.press('Enter');
  await p.click('.tile[data-add=hero]'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.tree [data-tag="section.hero"]').count(), 1); await p.click('.tile[data-add=list]'); await p.keyboard.press('Escape'); await p.fill('.site-name', 'Mine'); assert.equal(await p.inputValue('.site-name'), 'Mine');
  assert.equal(await p.$eval('.guide-ring', (r) => getComputedStyle(r).pointerEvents), 'none'); assert.deepEqual((await sees(p))[1], 2); await go(p, 0); await p.fill('.typing', '<h1>Rex</h1>'); await p.click('[data-do=step-next]'); assert.deepEqual(await sees(p), ['', 0]); assert.deepEqual(p.errors, []);
});

test('it can be turned off and stays off, and fits a small screen with Easier reading', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 600 } }); let p = await open({ ctx }); await setReading(p, 'large'); await p.locator('.dots button').nth(1).click(); assert.deepEqual(await sees(p), [PLUS, 1]);
  const foot = await p.$$eval('.step footer > *', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.height]; })); assert.ok(foot.length === 3 && foot[0][1] <= foot[1][0] && foot[1][1] <= foot[2][0] && foot[2][1] <= 1280 && foot.every((f) => f[2] < 45));
  await p.click('[data-do=guide]'); assert.deepEqual(await sees(p), ['', 0]); assert.equal(await p.textContent('[data-do=guide]'), 'Guide: off'); assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'guide'); await p.close();
  p = await open({ ctx }); assert.deepEqual(await sees(p), ['', 0]); await p.click(PLUS); await p.keyboard.type('Mine'); await p.click('[data-do=guide]'); assert.deepEqual((await sees(p))[1], 2, 'turned on part way, it starts from where they are'); assert.deepEqual(p.errors, []);
});

test('a part about one kind of page isn’t pointed to on the other, even if the place is there', async () => {
  const p = await open({ source: SOURCE.replace('page: built, at: Add', 'page: typed, at: Add') }); await p.locator('.dots button').nth(1).click(); await p.click(PLUS); await p.keyboard.type('Mine'); await p.click('.step h2'); assert.equal(await p.locator(ADD).first().isVisible(), true); assert.deepEqual(await sees(p), ['', 2]);
});

test('a slip in a guide is said to whoever is writing it', async () => {
  const p = await open({ source: SOURCE.replace('at: [Level', 'at: [Levle') }); await p.waitForSelector('[data-do=try-lesson]'); assert.match(await p.textContent('.step'), /no place called “Levle”/);
});
