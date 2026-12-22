// The ring that shows where to go, followed through a copy of Lesson 1.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const HTML = read('../../index.html'), SOURCE = read('../lessons/same-page-two-ways.json'), TOOL = 'http://127.0.0.1:8127/site-builder/', LINK = TOOL + '?lesson=code/site-builder/same-page-two-ways';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open({ width = 1366, height = 650, source = SOURCE, ctx } = {}) {
  ctx ||= await browser.newContext({ viewport: { width, height } });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await ctx.route('https://tutorials.learningwaypoints.com/**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: source }));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(LINK); await p.waitForSelector('.step'); return p;
}
// Waits until the ring is round the thing (the part of it in sight), and that part of the step is lit
const round = (p, sel, part) => p.waitForFunction(([sel, part]) => {
  const ring = document.querySelector('.guide-ring'), it = [...document.querySelectorAll(sel)].find((e) => e.checkVisibility()); if (!ring || ring.hidden || !it) return false;
  const a = ring.getBoundingClientRect(), b = it.getBoundingClientRect(), lit = [...document.querySelectorAll('.step .words > ol > li')].findIndex((l) => l.classList.contains('now')) + 1;
  return lit === part && Math.abs(a.left + 6 - Math.max(b.left, 7)) < 8 && Math.abs(a.top + 6 - Math.max(b.top, 7)) < 45 && a.right <= innerWidth && a.bottom <= innerHeight && a.bottom <= b.bottom + 12;
}, [sel, part], { timeout: 12000 }).catch(() => assert.fail(`the ring isn’t round ${sel}, for part ${part}`));
const gone = (p) => p.waitForFunction(() => document.querySelector('.guide-ring').hidden, null, { timeout: 5000 });
const step = (p, i) => p.locator('.dots button').nth(i).click(), tab = (p, i) => p.locator('nav [data-page]').nth(i).click();
const change = async (p, from, to) => { const t = await p.inputValue('.typing'); assert.ok(t.includes(from), from); await p.fill('.typing', t.replace(from, to)); };

test('building a page: the ring goes from + Page to all the elements to the level, and shows the way back', async () => {
  const p = await open(); await round(p, '.typing', 1); await p.click('.typing'); await gone(p); await p.click('.step h2'); await step(p, 1);
  await round(p, '[data-do=add-page]', 1); await p.click('[data-do=add-page]'); await round(p, '.add .tiles', 2); await p.keyboard.type('Mine'); await p.keyboard.press('Enter');
  await tab(p, 0); await round(p, 'nav [data-page]:nth-of-type(2)', 2); await tab(p, 1); await round(p, '.add .tiles', 2); await p.click('[data-do=preview]'); await round(p, '[data-do=preview]', 2); await p.click('[data-do=preview]');
  await p.click('.add summary'); await round(p, '.add summary', 2); await p.click('.add summary');
  for (const part of ['heading', 'paragraph', 'image', 'heading', 'list']) { await p.click(`.tile[data-add=${part}]`); await p.keyboard.press('Escape'); }
  await round(p, '.add .tiles', 2); await p.locator('.tree [data-tag=ul]').click(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await p.click('[data-tool=copy]'); await p.click('[data-tool=copy]');
  await round(p, '.tree', 3); await p.locator('.tree [data-tag=h2]').first().click(); await round(p, '.props .field:has([name=level])', 3); await p.selectOption('.props [name=level]', '1'); await gone(p); assert.equal(await p.locator('.step li.now').count(), 0); assert.equal(await p.locator('.step .tick.ok').count(), 1);

  await step(p, 5); await round(p, '.tree [data-tag=ul]', 1); assert.equal(await p.getAttribute('.step li.now', 'aria-current'), 'step'); await p.locator('.tree [data-tag=ul]').click(); await round(p, '[data-tool=up]', 2); await p.click('[data-tool=up]');
  await round(p, '#panel-code', 3); await p.click('#panel-code'); await gone(p); assert.equal(await p.locator('.step .words > ol > li').nth(2).getAttribute('aria-current'), 'step', 'time to look first'); await round(p, '[data-do=undo]', 4); await p.click('[data-do=undo]'); await gone(p); assert.equal(await p.locator('.step .tick.ok').count(), 1); assert.deepEqual(p.errors, []);
});

test('on a typed page it waits for a pause, never says which line, and goes back to the code', async () => {
  const p = await open(); await step(p, 4); await round(p, '.typing', 1);
  await p.evaluate(() => { const t = document.querySelector('.typing'), i = t.value.indexOf('</h2>') + 5; t.focus(); t.setSelectionRange(i, i); }); for (let i = 0; i < 5; i++) { await p.keyboard.press('Backspace'); await p.waitForTimeout(150); assert.equal(await p.locator('.step .words > ol > li').first().getAttribute('aria-current'), 'step'); }
  await round(p, '#panel-outline', 2); await p.click('#panel-outline'); await gone(p); await round(p, '#panel-code', 3); await p.click('#panel-code'); await round(p, '.typing', 3); await change(p, '<h2>What it needs', '<h2>What it needs</h2>'); await gone(p); await p.waitForSelector('.step .tick.ok'); assert.deepEqual(p.errors, []);
});

test('it can be turned off, stays off, and is out of the way when the panel is folded', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 600 } }); let p = await open({ ctx }); await round(p, '.typing', 1); await p.selectOption('[data-do=reading]', 'large');
  const foot = await p.$$eval('.step footer > *', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.top, r.height]; })); assert.equal(foot.length, 3); assert.ok(foot[0][1] <= foot[1][0] && foot[1][1] <= foot[2][0] && foot[2][1] <= 1280 && foot.every((f) => f[3] < 45));
  await p.click('[data-do=fold-step]'); await gone(p); await p.click('[data-do=fold-step]'); await round(p, '.typing', 1);
  await p.click('[data-do=guide]'); await gone(p); assert.equal(await p.textContent('[data-do=guide]'), 'Guide: off'); assert.equal(await p.locator('.step li.now').count(), 0); assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'guide'); await p.close();
  p = await open({ ctx }); await p.waitForSelector('[data-do=guide]'); await p.waitForTimeout(500); assert.equal(await p.locator('.guide-ring').isVisible(), false); await step(p, 1); await p.click('[data-do=add-page]'); await p.click('[data-do=guide]'); await round(p, '.add .tiles', 2); // turned on part way: it starts from where they are
  await step(p, 2); assert.equal(await p.locator('[data-do=guide]').count(), 0, 'a step with nowhere to point has no button'); await gone(p); assert.deepEqual(p.errors, []);
});

test('a slip in a guide is said to whoever is writing it', async () => {
  const p = await open({ source: SOURCE.replace('at: Level', 'at: Levle') }); await p.waitForSelector('[data-do=try-lesson]'); assert.match(await p.textContent('.step'), /no place called “Levle”/);
});
