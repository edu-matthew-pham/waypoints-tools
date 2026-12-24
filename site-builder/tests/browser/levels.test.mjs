// Site Builder levels: the four sets, the switch, ?level= / &lock=1, lessons, and keeping existing parts working.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromFile, setReading } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const TOOL = 'http://127.0.0.1:8127/site-builder/';
const LESSON_LINK = TOOL + '?lesson=code/site-builder/levels-demo';
const F = '```';
const makeLesson = (levelLine) => JSON.stringify({
  title: 'Demo',
  files: {
    'lesson.md': `---\ntitle: Demo\n---\n\n## Build\n\n${F}step\ntool: { name: site-builder${levelLine} }\n${F}\n\nAdd a heading.\n`,
  },
});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(url = TOOL, { width = 1366, height = 650, source = makeLesson(', level: 1'), ctx } = {}) {
  ctx ||= await browser.newContext({ viewport: { width, height } });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await ctx.route('https://tutorials.learningwaypoints.com/**', (r) =>
    r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: source }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(url);
  return p;
}

const visibleTiles = (p) => p.$$eval('.add .tile:not([hidden])', (l) => l.map((b) => b.dataset.layout || b.dataset.add));
const visibleGroups = (p) => p.$$eval('.add h3:not([hidden])', (l) => l.map((h) => h.textContent));

test('plain address shows Everything, and switching sets updates Add, preview tools, props, and AI slot without folding Add', async () => {
  const p = await open();
  assert.equal(await p.inputValue('[data-do=set]'), '4');
  assert.equal(await p.locator('[data-slot=ai]').getAttribute('hidden'), null, 'AI slot is open at Everything');
  assert.deepEqual(await visibleGroups(p), ['Elements', 'Components', 'Side by side']);
  assert.equal(await p.isVisible('[data-do=outlines]'), true);
  assert.equal(await p.isVisible('[data-do=boxes]'), true);

  // Add a Hero, then pick Page and add two Paragraphs so we can check My component, Box model, and Put in a row
  await p.click('.tile[data-add=hero]');
  await p.locator('.tree [data-tag=body]').click();
  await p.click('.tile[data-add=paragraph]');
  await p.keyboard.press('Escape');
  await p.click('.tile[data-add=paragraph]');
  await p.keyboard.press('Escape');
  assert.equal(await p.isVisible('.box-panel'), true);
  assert.equal(await p.isVisible('.props .side'), true);
  await p.locator('.tree [data-tag="section.hero"]').click();
  assert.equal(await p.isVisible('[data-do=save-component]'), true);

  // Switch to Basics: clicking the select must not fold Add
  await p.selectOption('[data-do=set]', '1');
  assert.equal(await p.evaluate(() => document.querySelector('.add').open), true, 'Add stays open');
  assert.deepEqual(await visibleGroups(p), ['Elements']);
  assert.deepEqual(await visibleTiles(p), ['heading', 'paragraph', 'image', 'list', 'link', 'button', 'details']);
  assert.equal(await p.isVisible('[data-do=outlines]'), false);
  assert.equal(await p.isVisible('[data-do=boxes]'), false);
  assert.equal(await p.locator('[data-do=save-component]').count(), 0);
  await p.locator('.tree [data-tag=p]').last().click();
  assert.equal(await p.locator('.box-panel').count(), 0);
  assert.equal(await p.locator('.props .side').count(), 0);
  assert.notEqual(await p.locator('[data-slot=ai]').getAttribute('hidden'), null, 'AI slot hidden on Basics');

  // Switch to Components: adds Components group, Outlines, and My component, still no Layout tools
  await p.selectOption('[data-do=set]', '2');
  assert.deepEqual(await visibleGroups(p), ['Elements', 'Components']);
  assert.equal(await p.isVisible('.tile[data-add=hero]'), true);
  assert.equal(await p.isVisible('.tile[data-add=table]'), false);
  assert.equal(await p.isVisible('[data-do=outlines]'), true);
  assert.equal(await p.isVisible('[data-do=boxes]'), false);
  assert.equal(await p.locator('.box-panel').count(), 0);
  assert.equal(await p.locator('.props .side').count(), 0);
  await p.locator('.tree [data-tag="section.hero"]').click();
  assert.equal(await p.isVisible('[data-do=save-component]'), true);

  // Switch to Layout: adds Side by side, Table, Form, Boxes, Box model, Put in a row; still no Custom HTML or AI
  await p.selectOption('[data-do=set]', '3');
  assert.deepEqual(await visibleGroups(p), ['Elements', 'Components', 'Side by side']);
  assert.equal(await p.isVisible('.tile[data-add=table]'), true);
  assert.equal(await p.isVisible('.tile[data-layout=columns2]'), true);
  assert.equal(await p.isVisible('.tile[data-add=html]'), false);
  assert.equal(await p.isVisible('[data-do=boxes]'), true);
  await p.locator('.tree [data-tag=p]').last().click();
  assert.equal(await p.isVisible('.box-panel'), true);
  assert.equal(await p.isVisible('.props .side'), true);
  assert.notEqual(await p.locator('[data-slot=ai]').getAttribute('hidden'), null);

  // New on the plain address resets to Everything
  await fromFile(p, 'new');
  assert.equal(await p.inputValue('[data-do=set]'), '4');
  assert.equal(await p.isVisible('.tile[data-add=html]'), true);
  assert.deepEqual(p.errors, []);
});

test('on Basics, existing Card row, List and Row still let students add a card, list item or column, and + menu only offers Basics', async () => {
  const p = await open();
  // Build a page with a Card row, a List, and a 2-column Row, then switch down to Basics
  await p.click('.tile[data-add=cards]');
  await p.click('.tile[data-add=list]');
  await p.keyboard.press('Escape');
  await p.click('.tile[data-layout=pictureText]');
  await p.selectOption('[data-do=set]', '1');

  // Card row: still shows and can add a card
  await p.locator('.tree [data-tag="div.card-row"]').click();
  await p.click('.props [data-add=card]');
  assert.equal(await p.locator('.tree [data-tag="article.card"]').count(), 4);

  // List: still shows and can add a list item
  await p.locator('.tree [data-tag=ul]').click();
  await p.click('.props [data-add=item]');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.tree [data-tag=li]').count(), 3);

  // Row: still shows and its + slot offers Column on Basics
  await p.locator('.tree [data-tag="div.row"]').click();
  assert.equal(await p.isVisible('.props [data-do=unrow]'), true);
  const frame = p.frameLocator('iframe[title="Preview of your page"]');
  const first = await frame.locator('.row > *').nth(0).boundingBox();
  const second = await frame.locator('.row > *').nth(1).boundingBox();
  await p.mouse.move((first.x + first.width + second.x) / 2, first.y + first.height / 2);
  await p.waitForSelector('.plus:not([hidden])');
  await p.click('.plus');
  const rowChoices = await p.$$eval('.slotmenu [data-slot-add]', (l) => l.map((b) => b.dataset.slotAdd));
  assert.ok(rowChoices.includes('column'), `Column should be offered inside an existing row on Basics, got: ${rowChoices.join(', ')}`);
  await p.click('.slotmenu [data-slot-add=column]');
  assert.equal(await p.locator('.tree [data-tag="div.column"]').count(), 2);

  // Hovering the gap between things on Basics shows + and only offers Basics parts
  await fromFile(p, 'new');
  await p.selectOption('[data-do=set]', '1');
  await p.click('.tile[data-add=heading]');
  await p.keyboard.press('Escape');
  await p.click('.tile[data-add=paragraph]');
  await p.keyboard.press('Escape');
  const box = await p.locator('.cover').boundingBox();
  const h2 = await p.frameLocator('iframe[title="Preview of your page"]').locator('h1').boundingBox();
  const para = await p.frameLocator('iframe[title="Preview of your page"]').locator('p').boundingBox();
  await p.mouse.move(box.x + 80, (h2.y + h2.height + para.y) / 2);
  await p.waitForSelector('.plus:not([hidden])');
  await p.click('.plus');
  const slotChoices = await p.$$eval('.slotmenu [data-slot-add]', (l) => l.map((b) => b.dataset.slotAdd));
  assert.deepEqual(slotChoices, ['heading', 'paragraph', 'image', 'list', 'link', 'button', 'details']);
  assert.deepEqual(p.errors, []);
});

test('?level= and &lock=1 work as agreed, and the switch stays for a typed page', async () => {
  const p = await open(TOOL + '?level=2');
  assert.equal(await p.inputValue('[data-do=set]'), '2');
  assert.equal(await p.isVisible('[data-do=set]'), true);
  await p.selectOption('[data-do=set]', '4');
  assert.equal(await p.inputValue('[data-do=set]'), '4');
  await fromFile(p, 'new');
  assert.equal(await p.inputValue('[data-do=set]'), '2', 'New goes back to the address set');

  // A typed page has no Add, but the switch stays, so the top bar doesn't jump
  const before = await p.locator('[data-do=undo]').boundingBox();
  await p.click('[data-do=write]');
  assert.equal(await p.isVisible('.add'), false);
  assert.equal(await p.isVisible('[data-do=set]'), true);
  assert.equal((await p.locator('[data-do=undo]').boundingBox()).x, before.x);
  assert.deepEqual(p.errors, []);

  // Locked link hides the switch and the AI slot even at Everything
  const locked = await open(TOOL + '?level=4&lock=1');
  assert.equal(await locked.isVisible('[data-do=set]'), false);
  assert.notEqual(await locked.locator('[data-slot=ai]').getAttribute('hidden'), null);
  assert.deepEqual(locked.errors, []);
});

test('a lesson sets the starting set, remembers a change on reload, resets on New, and rejects an unknown level', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } });
  let p = await open(LESSON_LINK, { ctx, source: makeLesson(', level: 1') });
  await p.waitForSelector('.step h2');
  assert.equal(await p.inputValue('[data-do=set]'), '1');
  assert.notEqual(await p.locator('[data-slot=ai]').getAttribute('hidden'), null, 'AI slot hidden in a lesson');

  // Student switches up to Components; reload keeps it; AI slot stays hidden even at Everything
  await p.selectOption('[data-do=set]', '4');
  assert.notEqual(await p.locator('[data-slot=ai]').getAttribute('hidden'), null);
  await p.selectOption('[data-do=set]', '2');
  await p.close();

  p = await open(LESSON_LINK, { ctx, source: makeLesson(', level: 1') });
  await p.waitForSelector('.step h2');
  assert.equal(await p.inputValue('[data-do=set]'), '2', 'manual switch kept across reload');

  await fromFile(p, 'new');
  assert.equal(await p.inputValue('[data-do=set]'), '1', 'New in a lesson goes back to the lesson’s set');
  assert.deepEqual(p.errors, []);

  // Bad level in a lesson stops it opening with a clear message
  const bad = await open(LESSON_LINK, { source: makeLesson(', level: 9') });
  await bad.waitForSelector('[data-do=try-lesson]');
  assert.match(await bad.textContent('.step'), /level “9”/);
});

test('fits 1366 × 650 without wrapping the top bar, including with Easier reading', async () => {
  const p = await open(TOOL + '?level=1', { width: 1366, height: 650 });
  const topHeight = await p.$eval('.top', (el) => el.getBoundingClientRect().height);
  assert.ok(topHeight < 60, `top bar should stay on one line, got ${topHeight}px`);
  const summaryHeight = await p.$eval('.add summary', (el) => el.getBoundingClientRect().height);
  assert.ok(summaryHeight < 46, `Add summary row should stay on one line, got ${summaryHeight}px`);
  await setReading(p, 'large');
  const largeTop = await p.$eval('.top', (el) => el.getBoundingClientRect().height);
  assert.ok(largeTop < 70, `top bar should stay on one line in Easier reading, got ${largeTop}px`);
  assert.deepEqual(p.errors, []);
});
