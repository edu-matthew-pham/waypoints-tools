// Site Builder in real Chromium, from the built index.html (npm run build first).
// Run: npm run test:browser (needs `npx playwright install chromium` once; CHROMIUM_PATH uses another copy).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromCreate, fromFile, fromShare, setReading, readingNow } from './top-bar.mjs';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readZip } from '../../../shared/zip.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8124/site-builder/'; // never contacted: answered below
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open({ folded = false, example = false, view = [1366, 768], query = '' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: view[0], height: view[1] }, acceptDownloads: true });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage();
  p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  await p.goto(URL_ + query);
  if (example) await p.click('[data-do=example]');
  if (!folded) await p.click('[data-do=fold-all]'); // most tests read the whole outline
  return p;
}
const item = (p, text) => p.locator(`[role=treeitem][data-text*="${text}" i], [role=treeitem]:has(.what:text-is("${text}"))`).first(); // by its whole text, or its name
const outline = (p) => p.$$eval('[role=treeitem]', (r) => r.map((x) => x.getAttribute('aria-level') + ' ' + x.querySelector('.what').textContent));
const picked = (p) => p.$eval('[role=treeitem][aria-selected=true]', (r) => r.querySelector('.what').textContent + '|' + r.dataset.text);
const codeText = (p) => p.$$eval('#code .line .t', (l) => l.map((x) => x.textContent).join('\n') + '\n');
const marked = (p) => p.$$eval('#code .line.on .t', (l) => l.map((x) => x.textContent.trim()));
const message = (p) => p.textContent('[role=status]');
const frame = (p) => p.frameLocator('.sheet iframe');

test('build a page from the three components, then find it again after a refresh', async () => {
  const p = await open();
  for (const c of ['hero', 'cards', 'footer']) await p.click(`.tile[data-add=${c}]`);
  assert.deepEqual((await outline(p)).filter((r) => r.startsWith('2')), ['2 Hero', '2 Card row', '2 Footer']);
  await item(p, 'Say what your site is about').click();
  await p.fill('.props [name=text]', 'My <great> site');
  assert.equal(await frame(p).locator('h1').textContent(), 'My <great> site');
  assert.match(await codeText(p), /<h1>My &lt;great&gt; site<\/h1>/);
  await p.reload();
  assert.equal(await frame(p).locator('h1').textContent(), 'My <great> site');
  assert.deepEqual(p.errors, []);
});

test('picking is in step: outline, preview and code, each way', async () => {
  const p = await open({ example: true });
  await item(p, 'Grow').click();
  assert.deepEqual(await marked(p), ['<h2>Grow</h2>']);
  await p.click('[data-tab=code]');
  await p.locator('#code .line', { hasText: 'Component: Footer' }).click();
  assert.match(await picked(p), /^Footer/);
  // a click in the preview, on the hero's button: picks it and doesn't follow the link
  await p.locator('.scroller').evaluate((s) => { s.scrollTop = 0; });
  const b = await frame(p).locator('a.button').boundingBox();
  await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  assert.equal(await picked(p), 'Button|See what we do');
  assert.deepEqual(await marked(p), ['<a class="button" href="#what-we-do">See what we do</a>']);
  await p.click('[data-file=css]');
  assert.ok((await marked(p)).includes('.button {'));
  await p.locator('#code .line', { hasText: '.card-row {' }).click();
  assert.match(await picked(p), /^Card row/);
  assert.deepEqual(p.errors, []);
});

test('the keyboard alone: walk, move up, down, in and out, delete, undo', async () => {
  const p = await open({ example: true });
  await item(p, 'Page').click();
  for (const k of ['ArrowDown', 'ArrowDown']) await p.keyboard.press(k);
  assert.equal(await picked(p), 'Heading|Come outside with Bush Club');
  await p.keyboard.press('Shift+ArrowDown');
  assert.deepEqual((await outline(p)).slice(1, 5), ['2 Hero', '3 Paragraph', '3 Heading', '3 Button']);
  await p.keyboard.press('Shift+ArrowLeft');
  assert.deepEqual((await outline(p)).slice(1, 5), ['2 Hero', '3 Paragraph', '3 Button', '2 Heading']);
  assert.equal(await p.evaluate(() => document.activeElement.querySelector('.what')?.textContent), 'Heading', 'focus stays on what moved');
  await p.keyboard.press('Shift+ArrowRight');
  assert.deepEqual((await outline(p)).slice(1, 5), ['2 Hero', '3 Paragraph', '3 Button', '3 Heading']);
  const before = await outline(p);
  await p.keyboard.press('Delete');
  assert.equal((await outline(p)).length, before.length - 1);
  await p.keyboard.press('Control+z');
  assert.deepEqual(await outline(p), before);
  await p.keyboard.press('Home'); await p.keyboard.press('Shift+ArrowUp');
  assert.match(await message(p), /Pick something/);
  assert.deepEqual(p.errors, []);
});

const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('site-builder.project')).pages[0]);
// Press on a, move to a point, and read what the label says will happen
async function carry(p, from, x, y, { shift = false } = {}) {
  await p.mouse.move(from.x, from.y); await p.mouse.down();
  await p.mouse.move(from.x + 8, from.y + 8); await p.mouse.move(x, y, { steps: 2 });
  if (shift) await p.keyboard.down('Shift');
  return p.$eval('.ghost', (g) => ({ text: g.children[1].textContent, where: g.dataset.where, target: g.dataset.target }));
}
async function letGo(p, { shift = false } = {}) { await p.mouse.up(); if (shift) await p.keyboard.up('Shift'); await p.waitForTimeout(60); }
const middle = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
const centre = async (l) => middle(await l.boundingBox());

test('dragging in the outline: into a card, or beside with Shift, and a wrong place says why', async () => {
  const p = await open({ example: true, view: [1366, 1100] });
  const card = p.locator('[role=treeitem][data-tag="article.card"]').first(), tile = (t) => p.locator(`.tile[data-add=${t}]`);
  const at = await centre(card);
  // a plain drag goes into a card; a list can't be beside a card, so with Shift it's beside the whole card row
  assert.equal((await carry(p, await centre(tile('list')), at.x, at.y)).text, 'Inside Card “Grow”');
  assert.equal(await p.textContent('.ghost small'), 'Hold Shift: beside Card row');
  await p.keyboard.down('Shift');
  assert.equal(await p.textContent('.ghost span'), 'Before Card row');
  await p.keyboard.up('Shift'); await letGo(p);
  assert.deepEqual((await outline(p)).slice(6, 13), ['3 Card', '4 Image', '4 Heading', '4 Paragraph', '4 List', '5 List item', '5 List item']);
  // a heading from one card to another
  const to = await item(p, 'Record').boundingBox();
  await carry(p, await centre(item(p, 'Grow')), to.x + 80, to.y + to.height - 4); await letGo(p);
  assert.equal(await picked(p), 'Heading|Grow');
  assert.match(await codeText(p), /<h2>Record<\/h2>\n\s+<h2>Grow<\/h2>/);
  // Shift, somewhere it can't go
  const before = await outline(p), h1 = await centre(item(p, 'Come outside'));
  assert.match((await carry(p, await centre(tile('hero')), h1.x, h1.y, { shift: true })).text, /A hero is a whole section/);
  await letGo(p, { shift: true });
  assert.deepEqual(await outline(p), before);
  assert.match(await message(p), /A hero is a whole section/);
  assert.deepEqual(p.errors, []);
});

test('dragging in the preview: what lands is always what the label said', async () => {
  const p = await open({ example: true, view: [1500, 1700] });
  // a second button and a link beside the first, and an empty card, so side-by-side and empty places are swept too
  await item(p, 'See what we do').click();
  await p.click('.tile[data-add=button]'); await p.click('.tile[data-add=link]'); await p.click('.tile[data-layout=pictureText]');
  await p.locator('[role=treeitem][data-tag="article.card"]').last().click();
  for (let i = 0; i < 3; i++) { await item(p, ['A river', 'Explore', 'Take a longer'][i]).click(); await p.keyboard.press('Delete'); }
  await p.locator('.scroller').evaluate((s) => { s.scrollTop = 0; });
  const area = await p.locator('.cover').boundingBox(), start = JSON.stringify(await saved(p)), seen = { before: 0, after: 0, inside: 0, none: 0 };
  const sources = [p.locator('.tile[data-add=paragraph]'), p.locator('.tile[data-layout=columns2]'), p.locator('.handle', { hasText: /^Column$/ }).first(), p.locator('.tile[data-add=hero]'), p.locator('.handle', { hasText: /^Card$/ }).first(), p.locator('.handle', { hasText: 'Footer' })];
  let n = 0;
  for (const shift of [false, true]) for (const source of sources) for (let fy = 0.03; fy < 1; fy += 0.085) {
    const fx = [0.07, 0.31, 0.5, 0.74, 0.95][n++ % 5], from = await centre(source);
    const said = await carry(p, from, area.x + area.width * fx, area.y + area.height * fy, { shift });
    await letGo(p, { shift });
    const now = await saved(p), where = `${said.text} (shift ${shift}, ${fx.toFixed(2)}, ${fy.toFixed(2)})`;
    if (!said.where) { assert.equal(JSON.stringify(now), start, where); seen.none++; continue; }
    seen[said.where]++;
    const list = (parent) => { for (const k of parent.children || []) { if (k.id === said.target) return { siblings: parent.children, node: k }; const r = list(k); if (r) return r; } return null; };
    const { siblings, node } = list(now), id = await p.$eval('[role=treeitem][aria-selected=true]', (r) => r.dataset.id);
    const landed = said.where === 'inside' ? node.children.at(-1) : siblings[siblings.indexOf(node) + (said.where === 'after' ? 1 : -1)];
    assert.equal(landed?.id, id, where);
    if (JSON.stringify(now) !== start) await p.click('[data-do=undo]');
    assert.equal(JSON.stringify(await saved(p)), start, 'undone: ' + where);
  }
  assert.ok(seen.before > 5 && seen.after > 5 && seen.inside > 5, JSON.stringify(seen));
  assert.deepEqual(p.errors, []);
});

test('the drop line is upright between things side by side and flat between stacked ones, and follows wrapping', async () => {
  const p = await open({ example: true, view: [1700, 1300] });
  const shape = async () => { const b = await p.locator('.dropmark').boundingBox(); return b.height > b.width ? 'upright' : 'flat'; };
  const card = (n) => frame(p).locator('.card').nth(n).boundingBox(), handle = p.locator('.handle', { hasText: /^Card$/ }).last();
  let b = await card(0);
  assert.match((await carry(p, await centre(handle), b.x + b.width - 6, b.y + 60)).text, /^After Card/); assert.equal(await shape(), 'upright');
  await p.keyboard.press('Escape'); await letGo(p);
  assert.match(await message(p), /Put back/);
  const h = await frame(p).locator('h1').boundingBox();
  await carry(p, await centre(p.locator('.tile[data-add=button]')), h.x + 50, h.y + 4); assert.equal(await shape(), 'flat');
  await p.keyboard.press('Escape'); await letGo(p);
  // a narrow window: one card per row, so the same drag is now above and below
  await p.setViewportSize({ width: 1010, height: 1900 }); await p.waitForTimeout(150);
  b = await card(0);
  await carry(p, await centre(handle), b.x + b.width / 2, b.y + b.height - 6); assert.equal(await shape(), 'flat');
  await p.keyboard.press('Escape'); await letGo(p);
  assert.deepEqual(p.errors, []);
});

test('rows: drag in a layout, fill its columns, and it stacks on a narrow screen', async () => {
  const p = await open({ example: true, view: [1700, 1300] });
  const tile = (s) => centre(p.locator(`.tile${s}`)), hero = await frame(p).locator('.hero').boundingBox();
  assert.equal((await carry(p, await tile('[data-layout=columns2]'), hero.x + 200, hero.y + hero.height - 8)).text, 'After Hero'); await letGo(p);
  assert.equal(await p.locator('.bare').count(), 2);
  for (const [n, what] of [[0, 'image'], [0, 'paragraph']]) { // always the first empty one left
    const to = await centre(p.locator('.bare').nth(n));
    assert.equal((await carry(p, await tile(`[data-add=${what}]`), to.x, to.y)).text, 'Inside Column'); await letGo(p);
  }
  assert.deepEqual((await outline(p)).slice(5, 10), ['2 Row', '3 Column', '4 Image', '3 Column', '4 Paragraph']);
  const box = (n) => frame(p).locator('.column').nth(n).boundingBox();
  let [a, b] = [await box(0), await box(1)];
  assert.ok(b.x > a.x + a.width - 1 && Math.abs(a.y - b.y) < 1, 'side by side');
  await p.setViewportSize({ width: 1010, height: 1300 }); await p.waitForTimeout(150);
  [a, b] = [await box(0), await box(1)];
  assert.ok(Math.abs(a.x - b.x) < 1 && b.y > a.y + a.height - 1, 'stacked');
  // three columns are three across on an ordinary school laptop
  await p.setViewportSize({ width: 1366, height: 768 }); await fromFile(p, 'new'); await p.click('.tile[data-layout=columns3]');
  const tops = await frame(p).locator('.column').evaluateAll((l) => l.map((c) => c.getBoundingClientRect().top));
  assert.deepEqual(tops, [tops[0], tops[0], tops[0]]);
  assert.deepEqual(p.errors, []);
});

test('rows: put two things that are already there side by side, and undo that', async () => {
  const p = await open({ view: [1500, 900] });
  await p.click('.tile[data-add=image]'); await p.click('.tile[data-add=paragraph]');
  assert.match(await p.textContent('.flow'), /^Block/);
  await p.click('[data-row-with=above]');
  assert.deepEqual(await outline(p), ['1 Page', '2 Row', '3 Image', '3 Paragraph']);
  await item(p, 'Write something').click();
  assert.match(await p.textContent('.flow'), /puts it beside its neighbours/);
  await p.locator('[role=treeitem][data-tag="div.row"]').click(); await p.click('[data-do=unrow]');
  assert.deepEqual(await outline(p), ['1 Page', '2 Image', '2 Paragraph']);
  await p.click('.tile[data-add=button]');
  assert.match(await p.textContent('.flow'), /^Inline/);
  assert.deepEqual(p.errors, []);
});

test('adding the first of something says its rules joined style.css, and shows them', async () => {
  const p = await open();
  await p.click('.tile[data-layout=columns2]');
  assert.match(await message(p), /Added the row rules to style\.css\./);
  await p.click('[data-do=see-css]');
  assert.equal(await p.getAttribute('[data-file=css]', 'aria-selected'), 'true');
  assert.ok((await marked(p)).includes('.row {'));
  assert.equal(await message(p), '');
  await p.click('.tile[data-layout=columns3]');
  assert.match(await message(p), /No new CSS: it shares the row rules\./);
  await p.click('[data-do=undo]'); await p.click('[data-do=undo]');
  assert.match(await message(p), /^Undone\. Took the row rules out of style\.css/);
  assert.equal(await p.isVisible('[data-do=see-css]'), false);
  assert.deepEqual(p.errors, []);
});

test('what is dragged is picked from the moment it lifts, everywhere, and the preview stays put', async () => {
  const p = await open({ example: true }); // the hero is taller than what's left of the window, so picking it could scroll
  await p.locator('.scroller').evaluate((s) => { s.scrollTop = 150; });
  const from = await centre(p.locator('.handle', { hasText: 'Card row' }));
  await carry(p, from, from.x - 60, from.y + 60);
  assert.equal(await picked(p), 'Card row|');
  assert.equal(await p.textContent('.pickbox'), 'Card row'); assert.ok((await marked(p)).includes('<!-- Component: Card row -->'));
  assert.equal(await p.locator('.scroller').evaluate((s) => s.scrollTop), 150);
  assert.ok(await p.locator('body.moving').count());
  await p.keyboard.press('Escape'); await letGo(p);
  assert.equal(await picked(p), 'Card row|', 'still picked, put back'); assert.equal(await p.locator('body.moving').count(), 0);
  // from Add, it's the tile that shows; what was picked isn't the thing moving
  const t = await centre(p.locator('.tile[data-add=image]'));
  await carry(p, t, 700, 400);
  assert.equal(await p.textContent('.tile.lifted'), 'Image'); assert.equal(await p.locator('body.moving').count(), 0);
  await p.keyboard.press('Escape'); await letGo(p);
  assert.deepEqual(p.errors, []);
});

test('the outline starts folded and short: big pieces, card headings, alt text marked, missing alt text flagged', async () => {
  const p = await open({ example: true, folded: true });
  assert.deepEqual(await outline(p), ['1 Page', '2 Hero', '2 Card row', '2 Footer']);
  const row = p.locator('[role=treeitem]', { hasText: 'Card row' });
  await row.locator('.twist').click();
  assert.deepEqual(await p.$$eval('[aria-level="3"] .snip', (l) => l.map((x) => x.textContent)), ['Grow', 'Record', 'Explore']);
  // picking something inside, in the preview, opens the way to it
  const h = await centre(frame(p).locator('h1')); await p.mouse.click(h.x, h.y);
  const heading = p.locator('.tree [aria-selected=true]');
  assert.equal(await heading.locator('.snip').textContent(), 'Come…'); assert.equal(await heading.locator('code').textContent(), 'h1');
  assert.match(await heading.getAttribute('aria-label'), /^Heading, Come outside with Bush Club, h1$/);
  await p.click('[data-do=fold-all]');
  await item(p, 'Fir trees').click();
  assert.equal(await p.locator('.tree [aria-selected=true] .snip.alt').textContent(), 'altFir trees…');
  await p.fill('.props [name=alt]', '');
  assert.equal(await p.locator('.tree [aria-selected=true] .snip.warn').textContent(), 'No description');
  await p.check('.props [name=decorative]');
  assert.equal(await p.locator('.tree [aria-selected=true] .snip').textContent(), 'decoration'); assert.equal(await p.locator('.snip.warn').count(), 0);
  await p.click('[data-do=fold-all]');
  assert.equal((await outline(p)).length, 4);
  await item(p, 'Hero').hover(); assert.equal(await p.isVisible('.hintbox'), true);
  assert.deepEqual(p.errors, []);
});

test('changing words on the page: double-click, type, and one undo; Escape keeps them too', async () => {
  const p = await open({ example: true, view: [1500, 1400] });
  const on = async (sel) => { const c = await centre(frame(p).locator(sel).first()); await p.mouse.dblclick(c.x, c.y); };
  await on('h1');
  assert.equal(await p.inputValue('.editor'), 'Come outside with Bush Club');
  await p.keyboard.press('Control+a'); await p.keyboard.type('Join us <today>'); // (their own words open with the caret at the end)
  assert.equal(await p.inputValue('.props [name=text]'), 'Join us <today>', 'properties follow'); assert.match(await codeText(p), /<h1>Join us &lt;today&gt;<\/h1>/);
  const [box, at] = [await p.locator('.editor').boundingBox(), await frame(p).locator('h1').boundingBox()];
  assert.ok(Math.abs(box.x - at.x) < 1 && Math.abs(box.y - at.y) < 1 && Math.abs(box.height - at.height) < 1, 'laid over the words');
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('.editor').count(), 0); assert.equal(await picked(p), 'Heading|Join us <today>');
  await p.keyboard.press('Control+z');
  assert.equal(await frame(p).locator('h1').textContent(), 'Come outside with Bush Club');
  await on('a.button'); await p.keyboard.press('Control+a'); await p.keyboard.type('Look'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.editor').count(), 0);
  assert.equal(await frame(p).locator('a.button').textContent(), 'Look'); await p.keyboard.press('Control+z');
  assert.equal(await frame(p).locator('a.button').textContent(), 'See what we do');
  // clicking somewhere else finishes, and dragging inside the box selects words rather than moving the heading
  await on('.card p'); await p.keyboard.press('Control+a'); await p.keyboard.type('New words'); const f = await frame(p).locator('.hero').boundingBox();
  await p.mouse.click(f.x + 6, f.y + f.height - 6);
  assert.equal(await p.locator('.editor').count(), 0); assert.equal(await frame(p).locator('.card p').first().textContent(), 'New words');
  assert.equal(await frame(p).locator('.card p').first().evaluate((e) => getComputedStyle(e).visibility), 'visible');
  await on('.card img'); assert.equal(await p.locator('.editor').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('Easier reading changes the builder, is remembered, and never touches the page', async () => {
  const p = await open({ example: true });
  const html = await codeText(p), size = () => p.locator('.tree .what').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const small = await p.$$eval('#app *', (l) => Math.min(...l.filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))));
  assert.ok(small >= 12.99, 'smallest text ' + small);
  const was = await size(), page = await frame(p).locator('h1').evaluate((e) => getComputedStyle(e).letterSpacing);
  await setReading(p, 'large cream'); await p.reload();
  assert.ok(await size() > was + 2); assert.equal(await readingNow(p), 'large cream');
  assert.equal(await codeText(p), html); assert.equal(await frame(p).locator('h1').evaluate((e) => getComputedStyle(e).letterSpacing), page);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(p.errors, []);
});

test('a drag shows in both places at once: the outline and the preview', async () => {
  const p = await open({ example: true, view: [1500, 900] });
  const both = async () => [await p.locator('.tree [data-drop]').getAttribute('data-drop'), await p.locator('.tree [data-drop]').getAttribute('data-tag'), await p.isVisible('.dropmark')];
  // from the preview
  const h = await frame(p).locator('h1').boundingBox();
  await carry(p, await centre(p.locator('.tile[data-add=image]')), h.x + 60, h.y + 4);
  assert.deepEqual(await both(), ['before', 'h1', true]);
  await p.keyboard.down('Shift'); assert.deepEqual(await both(), ['inside', 'section.hero', true]); await p.keyboard.up('Shift');
  await p.keyboard.press('Escape'); await letGo(p);
  assert.equal(await p.locator('.tree [data-drop]').count(), 0); assert.equal(await p.isVisible('.dropmark'), false);
  // from the outline, to something further down the page: the preview brings it into view
  await p.locator('[data-tag="footer.site-footer"]').scrollIntoViewIfNeeded();
  const f = await centre(p.locator('[data-tag="footer.site-footer"]'));
  await carry(p, await centre(p.locator('.tile[data-add=image]')), f.x, f.y + 6);
  const [line, view] = [await p.locator('.dropmark').boundingBox(), await p.locator('.scroller').boundingBox()];
  assert.ok(line.y >= view.y && line.y <= view.y + view.height, 'the line is in view');
  await p.keyboard.press('Escape'); await letGo(p);
  // folded: the outline shows the thing it would go in
  await p.click('[data-do=fold-all]'); await p.locator('.scroller').evaluate((s) => { s.scrollTop = 0; });
  await carry(p, await centre(p.locator('.tile[data-add=image]')), h.x + 60, h.y + 4);
  assert.deepEqual(await both(), ['inside', 'section.hero', true]);
  await p.keyboard.press('Escape'); await letGo(p);
  assert.deepEqual(p.errors, []);
});

test('the last tab is remembered, Outline or Code, and the keys still work from the page on either', async () => {
  const p = await open({ example: true }), shows = async () => [await p.isVisible('.tree'), await p.isVisible('#code'), await p.isVisible('.tile[data-add=hero]')];
  assert.deepEqual(await shows(), [true, false, true]); assert.equal(await p.isVisible('[data-do=full]'), false);
  await p.click('[data-tab=code]'); assert.deepEqual(await shows(), [false, true, true]);
  await p.reload(); assert.deepEqual(await shows(), [false, true, true]);
  // picked on the page: its lines are marked, the tab stays, and Shift + arrows and Delete work
  const b = await frame(p).locator('.hero h1').boundingBox(); await p.mouse.click(b.x + 10, b.y + 8);
  assert.deepEqual(await shows(), [false, true, true]); const [line] = await marked(p); assert.match(line, /^<h1>/);
  assert.ok(await p.locator('#code .line.on').evaluate((l) => { const a = l.getBoundingClientRect(), c = l.parentElement.getBoundingClientRect(); return a.top >= c.top && a.bottom <= c.bottom; }));
  await p.keyboard.press('Shift+ArrowDown'); await says(p, /Moved down/); await p.keyboard.press('Delete'); await says(p, /Deleted: Heading/); assert.ok(!(await codeText(p)).includes(line));
  await p.click('[data-tab=outline]'); await p.keyboard.press('ArrowRight'); assert.deepEqual(await shows(), [false, true, true]); await p.keyboard.press('ArrowLeft'); assert.deepEqual(await shows(), [true, false, true]);
  await fromFile(p, 'new'); await p.click('.tile[data-add=hero]'); await p.click('[data-do=see-css]'); assert.deepEqual(await shows(), [false, true, true]); assert.ok((await marked(p)).includes('.hero {'));
  // typing one page opens Code there, not on the others; its own outline is only for looking (typed-outline.test.mjs)
  await p.click('[data-tab=outline]'); await p.click('[data-do=add-page]'); await p.click('[data-do=write]');
  assert.equal(await p.isVisible('.typing'), true); assert.equal(await p.isVisible('[data-tab=outline]'), true); assert.equal(await p.isVisible('.tile[data-add=hero]'), false);
  await p.click('[data-file=css]'); assert.equal(await p.isVisible('.typing'), false); assert.match(await codeText(p), /\.hero \{/); await p.click('[data-file=html]'); assert.equal(await p.isVisible('.typing'), true);
  await p.click('.pages [data-page] >> nth=0'); assert.deepEqual(await shows(), [true, false, true]);
  assert.deepEqual(p.errors, []);
});

test('on a school laptop the outline has room, more so with Add folded', async () => {
  const p = await open({ example: true }), rows = () => p.$$eval('[role=treeitem]', (l) => { const t = document.querySelector('.tree').getBoundingClientRect(); return l.filter((r) => r.getBoundingClientRect().bottom <= t.bottom + 1).length; });
  const before = await rows(); assert.ok(before >= 7, before + ' rows showing'); // (11 with an ordinary font; fewer with the wide one on GitHub's machines)
  await p.click('.add summary'); assert.ok(await rows() >= before + 5);
  await p.reload(); assert.equal(await p.isVisible('.tile'), false, 'remembered');
  assert.deepEqual(p.errors, []);
});

test('+ slots: add exactly there, with only what can go there; none of it in the code', async () => {
  const p = await open({ example: true });
  const hero = await frame(p).locator('.hero').boundingBox();
  await p.mouse.move(hero.x + hero.width / 2, hero.y + hero.height + 14); await p.click('.plus');
  assert.ok(!(await p.locator('[data-slot-add=card]').count()) && await p.locator('[data-slot-add=footer]').count());
  await p.click('[data-slot-add=heading]');
  await p.keyboard.press('Enter'); // it opened for typing
  assert.deepEqual((await outline(p)).filter((r) => r[0] === '2'), ['2 Hero', '2 Heading', '2 Card row', '2 Footer']);
  // between the cards: only a card
  const [a, b] = [await frame(p).locator('.card').nth(0).boundingBox(), await frame(p).locator('.card').nth(1).boundingBox()];
  await p.mouse.move((a.x + a.width + b.x) / 2, a.y + 40); await p.locator('.plus').waitFor(); await p.click('.plus');
  assert.deepEqual(await p.$$eval('.slotmenu button', (l) => l.map((x) => x.textContent)), ['Card']);
  await p.keyboard.press('Enter');
  assert.equal(await picked(p), 'Card|');
  assert.equal((await saved(p)).children[2].children.length, 4);
  assert.match(await codeText(p), /<h2>Grow<\/h2>[\s\S]*<h2>New card<\/h2>[\s\S]*<h2>Record<\/h2>/);
  assert.doesNotMatch(await codeText(p), /Drop something|handle|dropmark|min-height/);
  assert.deepEqual(p.errors, []);
});

test('outlines: an empty container can be dropped into, and the switch is remembered', async () => {
  const p = await open();
  await p.click('.tile[data-add=footer]'); await item(p, 'Made by me').click(); await p.keyboard.press('Delete');
  assert.equal(await p.textContent('.bare'), 'Drop something here');
  const box = await centre(p.locator('.bare'));
  assert.equal((await carry(p, await centre(p.locator('.tile[data-add=link]')), box.x, box.y)).text, 'Inside Footer'); await letGo(p);
  assert.deepEqual(await outline(p), ['1 Page', '2 Footer', '3 Link']);
  await p.click('[data-do=outlines]');
  assert.equal(await p.locator('.mark, .handle').count(), 0);
  await p.reload();
  assert.equal(await p.getAttribute('[data-do=outlines]', 'aria-pressed'), 'false');
  assert.deepEqual(p.errors, []);
});

test('after picking in the preview, the keys work: Shift + arrows move it, Delete removes it', async () => {
  const p = await open({ example: true });
  await frame(p).locator('h1').evaluate(() => {}); // loaded
  const h = await centre(frame(p).locator('h1'));
  await p.mouse.click(h.x, h.y);
  await p.keyboard.press('Shift+ArrowDown');
  assert.deepEqual((await outline(p)).slice(1, 5), ['2 Hero', '3 Paragraph', '3 Heading', '3 Button']);
  await p.keyboard.press('Delete');
  assert.deepEqual((await outline(p)).slice(1, 4), ['2 Hero', '3 Paragraph', '3 Button']);
});

// A page with a touch screen. log: the touch and pointer events it saw, to say what happened if a test fails on another machine
const touchHere = { skip: process.env.BROWSER ? 'only Chromium lets a test send raw touches' : false };
async function openTouch() {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, hasTouch: true });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage(); p.setDefaultTimeout(5000); await p.goto(URL_); await p.tap('[data-do=example]'); await p.tap('[data-do=fold-all]');
  await p.evaluate(() => { window.__log = []; for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'contextmenu', 'scroll', 'blur'])
    addEventListener(t, (e) => window.__log.push(`${Math.round(performance.now())} ${t}${e.cancelable ? '' : ' (fixed)'}${document.querySelector('.ghost') ? ' ghost' : ''}`), true); });
  const cdp = await ctx.newCDPSession(p);
  return { p, touch: (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] }), log: () => p.evaluate(() => window.__log.join('\n')) };
}
test('by touch: a quick swipe scrolls, it does not drag', touchHere, async () => {
  const { p, touch } = await openTouch(), before = await outline(p);
  const from = await centre(p.locator('.tile[data-add=paragraph]')), to = await centre(frame(p).locator('h1'));
  await touch('touchStart', from); await touch('touchMove', { x: from.x + 40, y: from.y + 40 }); await touch('touchMove', to); await touch('touchEnd');
  await p.waitForTimeout(100);
  assert.equal(await p.locator('.ghost').count(), 0); assert.deepEqual(await outline(p), before);
  await p.context().close();
});
test('by touch: press and hold, then drag', touchHere, async () => {
  const { p, touch, log } = await openTouch(), before = await outline(p);
  const from = await centre(p.locator('.tile[data-add=paragraph]')), to = await centre(frame(p).locator('h1'));
  await touch('touchStart', from); await p.waitForTimeout(600);
  assert.equal(await p.locator('.ghost').count(), 1, 'held: the drag has started\n' + await log());
  await touch('touchMove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }); await touch('touchMove', to);
  assert.equal(await p.locator('.ghost').count(), 1, 'still dragging\n' + await log());
  assert.match(await p.textContent('.ghost span'), /^(Before|After) Heading/);
  await touch('touchEnd'); await p.waitForTimeout(80);
  assert.equal((await outline(p)).length, before.length + 1, await log());
  await p.context().close();
});

test('typing in a box is one undo step; a used id is refused', async () => {
  const p = await open({ example: true });
  await item(p, 'Come outside').click();
  await p.fill('.props [name=text]', ''); await p.type('.props [name=text]', 'Hello there');
  await p.keyboard.press('Control+z');
  assert.equal(await p.inputValue('.props [name=text]'), 'Come outside with Bush Club');
  await p.locator('[role=treeitem][data-tag="section.hero"]').click();
  await p.fill('.props [name=anchor]', 'What we do'); await p.keyboard.press('Tab');
  assert.match(await message(p), /already used/);
  assert.equal(await p.inputValue('.props [name=anchor]'), '');
  assert.deepEqual(p.errors, []);
});

test('changing the picture changes its built-in description, but not one the student wrote', async () => {
  const p = await open({ example: true });
  await item(p, 'Fir trees').click();
  await p.check('.props [value=planet]', { force: true });
  assert.equal(await p.inputValue('.props [name=alt]'), 'A planet with a ring');
  await p.fill('.props [name=alt]', 'My planet');
  await p.check('.props [value=book]', { force: true });
  assert.equal(await p.inputValue('.props [name=alt]'), 'My planet');
  assert.match(await codeText(p), /src="images\/book\.svg" alt="My planet"/);
});

test('the download is the code view exactly, and opens from a folder', async () => {
  const p = await open({ example: true });
  const html = await codeText(p);
  await p.click('[data-tab=code]'); await p.click('[data-file=css]');
  const css = await codeText(p);
  const [d] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
  assert.equal(d.suggestedFilename(), 'bush-club-website.zip');
  const files = await readZip(new Uint8Array(readFileSync(await d.path()))), text = (n) => new TextDecoder().decode(files.get(n));
  assert.equal(text('index.html'), html); assert.equal(text('css/style.css'), css);
  const dir = mkdtempSync(join(tmpdir(), 'site-'));
  try {
    for (const [n, bytes] of files) { mkdirSync(dirname(join(dir, n)), { recursive: true }); writeFileSync(join(dir, n), bytes); }
    for (const width of [1200, 375]) {
      const site = await browser.newPage({ viewport: { width, height: 700 } }), failed = [];
      site.on('requestfailed', (r) => failed.push(r.url())); site.on('console', (m) => m.type() === 'error' && failed.push(m.text()));
      await site.goto(pathToFileURL(join(dir, 'index.html')).href);
      const seen = await site.evaluate(() => ({ hero: getComputedStyle(document.querySelector('.hero')).backgroundColor, images: [...document.images].map((i) => i.naturalWidth), wide: document.documentElement.scrollWidth }));
      assert.equal(seen.hero, 'rgb(238, 244, 243)'); assert.deepEqual(seen.images, [640, 640, 640]);
      assert.ok(seen.wide <= width, 'no sideways scrolling at ' + width);
      await site.click('a.button'); assert.match(site.url(), /#what-we-do$/);
      assert.deepEqual(failed, []);
      await site.close();
    }
  } finally { rmSync(dir, { recursive: true }); }
});

test('a damaged saved site starts a new one and is kept aside', async () => {
  const p = await open();
  await p.evaluate(() => localStorage.setItem('site-builder.project', '{oops'));
  await p.reload();
  assert.match(await message(p), /couldn’t be opened/);
  assert.equal(await p.evaluate(() => localStorage.getItem('site-builder.project.unreadable')), '{oops');
  await p.click('.tile[data-add=hero]');
  assert.equal(await frame(p).locator('.hero').count(), 1);
});

test('choose a style and colours, make them yours, undo, and find them again', async () => {
  const p = await open({ example: true });
  const heroLook = () => frame(p).locator('.hero').evaluate((el) => { const s = getComputedStyle(el); return [s.backgroundColor, s.color, s.borderRadius]; });
  await item(p, 'Grow').click();
  await p.click('[data-do=look]');
  const html = await codeText(p);
  assert.equal(await p.locator('.props [name=accent]').count(), 0); // Clean doesn't use it
  await p.check('.props [name=style][value=playful]', { force: true });
  assert.equal(await p.locator('.props [name=accent]').count(), 1);
  assert.deepEqual(await heroLook(), ['rgb(31, 78, 95)', 'rgb(255, 255, 255)', '12px']);
  assert.equal(await codeText(p), html);
  assert.match(await message(p), /^Style: Playful\. Only the top of style\.css changed/);
  await p.click('[data-do=see-css]'); assert.match(await codeText(p), /--radius: 12px;/);
  await p.check('.props [name=colours][value=night]', { force: true });
  await p.fill('.props [name=primary]', '#ffee00');
  const drawn = (id) => p.$eval(`[data-sketch=${id}] .s-hero`, (el) => getComputedStyle(el).backgroundColor);
  assert.deepEqual([await drawn('playful'), await drawn('editorial')], ['rgb(255, 238, 0)', 'rgba(0, 0, 0, 0)']); // the sketches follow the colours
  await p.selectOption('.props [name=corners]', 'round');
  assert.deepEqual(await heroLook(), ['rgb(255, 238, 0)', 'rgb(0, 0, 0)', '20px']);
  await p.reload();
  assert.deepEqual(await heroLook(), ['rgb(255, 238, 0)', 'rgb(0, 0, 0)', '20px']);
  await p.click('[data-do=look]');
  assert.equal(await p.inputValue('.props [name=primary]'), '#ffee00');
  await p.check('.props [name=colours][value=ocean]', { force: true });
  await p.fill('.props [name=primary]', '#ffee00');
  assert.match(await p.textContent('[data-note=links]'), /hard to read/);
  await p.click('[data-do=undo]');
  await p.fill('.props [name=background]', '#101010');
  assert.deepEqual(await frame(p).locator('body').evaluate((el) => { const s = getComputedStyle(el); return [s.backgroundColor, s.color]; }), ['rgb(16, 16, 16)', 'rgb(255, 255, 255)']);
  assert.match(await p.textContent('[data-note=links]'), /hard to spot/);
  await p.click('[data-do=undo]');
  assert.deepEqual(await heroLook(), ['rgb(31, 78, 95)', 'rgb(255, 255, 255)', '20px']);
  assert.equal(await p.inputValue('.props [name=primary]'), '#1f4e5f');
  assert.deepEqual(p.errors, []);
});

test('changed colours or style say so, and one button goes back', async () => {
  const p = await open({ example: true });
  await p.click('[data-do=look]');
  const seen = (s) => p.isVisible(`.props ${s}`);
  await p.check('.props [name=colours][value=solarized]', { force: true });
  assert.ok(!(await seen('[data-changed=colours]')) && !(await seen('[data-back=colours]')));
  await p.fill('.props [name=background]', '#ffffff'); await p.selectOption('.props [name=corners]', 'round');
  assert.equal(await p.textContent('.props label:has([value=solarized])'), 'Solarizedchanged');
  assert.ok(await seen('[data-changed=colours]') && await seen('[data-changed=style]'));
  await p.click('.props [data-back=colours]');
  assert.equal(await p.inputValue('.props [name=background]'), '#fdf6e3');
  assert.ok(!(await seen('[data-back=colours]')) && await seen('[data-back=style]')); // the other half is left alone
  await p.click('.props [data-back=style]');
  assert.ok(!(await seen('[data-back=style]')));
  assert.deepEqual(p.errors, []);
});

// Chrome's own Save and Open boxes can't be used in a test, so these stand in for them, or take them away
const noPickers = (p) => p.addInitScript(() => { window.showSaveFilePicker = undefined; window.showOpenFilePicker = undefined; });
const fakePickers = (p) => p.addInitScript(() => {
  window.disk = {}; window.asked = 0; window.next = null;
  const handle = (name) => ({ name, queryPermission: async () => 'granted', getFile: async () => new File([window.disk[name]], name),
    createWritable: async () => { if (window.broken) throw new Error('gone'); let t = ''; return { write: async (x) => { t += x; }, close: async () => { window.disk[name] = t; } }; } });
  window.showSaveFilePicker = async (o) => { window.asked++; if (window.next === 'cancel') throw new DOMException('', 'AbortError'); return handle(window.next || o.suggestedName); };
  window.showOpenFilePicker = async () => [handle(window.next)];
});
const reopen = async (p, setup) => { await setup(p); await p.reload(); };
const says = (p, re) => p.waitForFunction((r) => new RegExp(r).test(document.querySelector('[role=status]').textContent), re.source);
const h1 = (p) => frame(p).locator('h1').textContent();

test('Save downloads a file, Open brings it back, and a wrong file changes nothing', async () => {
  const p = await open({ example: true }); await reopen(p, noPickers);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=save]')]);
  assert.equal(d.suggestedFilename(), 'bush-club.site.json');
  assert.equal(await p.textContent('.saved'), 'Saved: bush-club.site.json'); await p.click('[data-do=file]'); assert.equal(await p.isVisible('[data-do=open]'), true); assert.equal(await p.isVisible('[data-do=save-as]'), false, 'there’s no file to save beside'); await p.keyboard.press('Escape');
  const file = readFileSync(await d.path());
  await fromFile(p, 'new'); await says(p, /New site\./);
  await p.click('.tile[data-add=heading]');
  const pickFile = async (name, buffer) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), fromFile(p, 'open')]); await c.setFiles({ name, mimeType: 'application/json', buffer }); };
  await pickFile('site.zip', Buffer.from('PK\u0003\u0004')); await says(p, /exported website/);
  assert.equal(await frame(p).locator('h1').textContent(), 'New heading');
  await pickFile('bush-club.site.json', file); await says(p, /Opened Bush Club/);
  assert.match(await h1(p), /Bush Club/); assert.equal(await p.textContent('.saved'), 'Saved: bush-club.site.json');
  await p.click('[data-do=undo]'); assert.equal(await frame(p).locator('h1').textContent(), 'New heading');
  assert.deepEqual(p.errors, []);
});

test('Save asks once, then updates the same file, and Undo after Open never saves over the other one', async () => {
  const p = await open({ example: true }); await reopen(p, fakePickers);
  const disk = (n) => p.evaluate((k) => window.disk[k], n), title = async (t) => { await p.click('[data-id=""]'); if (await p.isVisible('[data-do=tab-words]')) await p.click('[data-do=tab-words]'); await p.fill('.props [name=title]', t); };
  await p.evaluate(() => { window.next = 'cancel'; }); await p.keyboard.press('Control+s');
  assert.equal(await p.textContent('.saved'), 'Kept in this browser');
  await p.evaluate(() => { window.next = 'a.site.json'; }); await p.click('[data-do=save]'); await says(p, /Saved to a\.site\.json/);
  assert.ok((await p.locator('.top').boundingBox()).height < 60, 'the top bar stays on one line at laptop width');
  await title('Second'); assert.equal(await p.textContent('.saved'), 'Changed since you saved');
  await p.keyboard.press('Control+s'); await p.waitForFunction(() => /"Second"/.test(window.disk['a.site.json']));
  assert.equal(await p.evaluate(() => window.asked), 2);
  await p.evaluate(() => { window.next = 'b.site.json'; }); await fromFile(p, 'save-as'); await says(p, /Saved to b\.site\.json/);
  await title('Third');
  await p.evaluate(() => { window.next = 'a.site.json'; }); await fromFile(p, 'open'); await says(p, /Opened/);
  await p.click('[data-do=undo]'); await p.click('[data-do=save]'); await p.waitForFunction(() => /"Third"/.test(window.disk['b.site.json']));
  assert.match(await disk('a.site.json'), /"Second"/); // the opened file is untouched
  await p.evaluate(() => { window.broken = true; }); await title('Fourth'); await p.click('[data-do=save]'); await says(p, /couldn’t be saved to/);
  assert.equal(await p.textContent('.saved'), 'Changed since you saved');
  assert.deepEqual(p.errors, []);
});

test('Recent keeps the last five sites, and opening one swaps it with this one', async () => {
  const p = await open();
  await p.click('[data-do=file]'); assert.match(await p.textContent('.menu:not([hidden])'), /Nothing yet/); await p.keyboard.press('Escape'); assert.equal(await p.locator('.menu:not([hidden])').count(), 0);
  for (let i = 1; i <= 7; i++) { await p.click('.tile[data-add=heading]'); await p.click('[data-id=""]'); await p.fill('.site-name', 'Site ' + i); await fromFile(p, 'new'); }
  const names = () => p.$$eval('.menu strong', (l) => l.map((x) => x.textContent));
  await p.reload(); await p.click('[data-do=file]');
  assert.deepEqual(await names(), ['Site 7', 'Site 6', 'Site 5', 'Site 4', 'Site 3']);
  for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowDown'); // past New and Open
  await p.keyboard.press('Enter'); // Site 6; the empty one isn't kept
  await p.click('[data-id=""]'); assert.equal(await p.inputValue('.site-name'), 'Site 6');
  await p.click('[data-do=file]'); assert.deepEqual(await names(), ['Site 7', 'Site 5', 'Site 4', 'Site 3']);
  await p.click('[data-recent="3"]'); await p.click('[data-do=file]');
  assert.deepEqual(await names(), ['Site 6', 'Site 7', 'Site 5', 'Site 4']);
  await p.keyboard.press('Escape'); assert.equal(await p.locator('.menu:not([hidden])').count(), 0);
  assert.deepEqual(p.errors, []);
});

const typing = (p) => p.getByLabel('Your HTML', { exact: true });
async function write(view) { const p = await open({ view }); await p.click('[data-do=write]'); return p; }

test('write a page by hand: live page, locked lines round it, and exactly that in the download', async () => {
  const p = await write();
  assert.equal(await h1(p), 'My page'); assert.equal(await p.isVisible('.tree'), false);
  assert.match(await p.textContent('.fixed'), /<!DOCTYPE html>/);
  const mine = '<h1>My cat</h1>\n<p>She is <strong>big</strong>.</p>\n<img src="images/plant.svg" alt="Her plant">';
  await typing(p).fill(mine);
  assert.equal(await h1(p), 'My cat'); assert.equal(await frame(p).locator('strong').textContent(), 'big');
  assert.equal(await frame(p).locator('img').evaluate((i) => i.naturalWidth > 0), true);
  await p.waitForFunction(() => /No common mistakes/.test(document.querySelector('.found').textContent));
  const [d] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
  const files = new Map((await readZip(new Uint8Array(readFileSync(await d.path())))).map?.((f) => [f.name, f.bytes]) ?? await readZip(new Uint8Array(readFileSync(await d.path()))));
  assert.ok(new TextDecoder().decode(files.get('index.html')).includes('<body>\n' + mine + '\n</body>')); assert.ok(files.has('images/plant.svg'));
  await p.reload(); assert.equal(await typing(p).inputValue(), mine); assert.equal(await h1(p), 'My cat');
  await p.click('[data-do=look]'); await p.check('.props [name=colours][value=night]', { force: true });
  assert.equal(await frame(p).locator('body').evaluate((b) => getComputedStyle(b).backgroundColor), 'rgb(20, 32, 43)');
  assert.equal(await typing(p).inputValue(), mine);
  await fromFile(p, 'new'); assert.equal(await p.isVisible('.tree'), true); assert.equal(await p.isVisible('.writing'), false);
  assert.deepEqual(p.errors, []);
});

test('writing: the letters sit exactly under the caret, keys, undo in steps, and mistakes with a way to them', async () => {
  const p = await write();
  const long = '<p>' + 'word '.repeat(60) + '</p>';
  await typing(p).fill(['<h1>A</h1>', long, '', '  <p>end</p>'].join('\n'));
  // the drawn lines and the text box wrap alike: the box needs no more height than the lines have
  const fits = () => p.evaluate(() => { const t = document.querySelector('.typing'), s = document.querySelector('.shade'); return Math.abs(t.scrollHeight - s.offsetHeight); });
  assert.ok(await fits() <= 1); await setReading(p, 'large'); assert.ok(await fits() <= 1); await setReading(p, '');
  await typing(p).press('Control+End'); await typing(p).press('Enter'); await p.keyboard.type('<b>x');
  assert.match(await typing(p).inputValue(), /\n {2}<p>end<\/p>\n {2}<b>x<\/b>$/, 'the end tag is added'); for (let i = 0; i < 4; i++) await p.keyboard.press('Delete');
  await p.click('.found button'); assert.match(await p.textContent('.found'), /Line 14 <b> is never closed/);
  assert.equal(await p.evaluate(() => { const t = document.querySelector('.typing'); return t.value.slice(t.selectionStart, t.selectionEnd); }), '  <b>x');
  assert.equal(await p.textContent('.row-line.look .n'), '14');
  await p.keyboard.press('Control+z'); assert.match(await typing(p).inputValue(), /end<\/p>/); assert.doesNotMatch(await typing(p).inputValue(), /<b>x/);
  await typing(p).fill('<p>a</p>'); await typing(p).press('Home'); await p.keyboard.press('Tab'); assert.equal(await typing(p).inputValue(), '  <p>a</p>');
  await p.keyboard.press('Shift+Tab'); assert.equal(await typing(p).inputValue(), '<p>a</p>');
  await p.keyboard.press('Escape'); await p.keyboard.press('Tab'); assert.equal(await typing(p).evaluate((t) => t === document.activeElement), false);
  assert.deepEqual(p.errors, []);
});

test('nothing typed by hand can run, load from elsewhere, or break the preview', async () => {
  const p = await open({ query: '?web-pictures=off' }); await p.click('[data-do=write]');
  const sent = new Set(), web = (r) => /^http/.test(r.url()) && !r.url().startsWith(URL_);
  p.on('request', (r) => web(r) && sent.add(r.url())); // ones the preview's own rule stops are reported too, as failed for that reason
  p.on('requestfailed', (r) => web(r) && r.failure().errorText === 'csp' && sent.delete(r.url()));
  await typing(p).fill(['<script>parent.hacked = 1</script><img src="x" alt="a" onerror="parent.hacked = 1"><svg onload="parent.hacked = 1"></svg>', '<iframe src="https://example.com"></iframe><meta http-equiv="refresh" content="0;url=https://example.com">',
    '<link rel="stylesheet" href="https://example.com/a.css"><img src="https://example.com/b.png" srcset="https://example.com/c.png" alt="b"><style>@import "https://example.com/d.css"; body { background: url(https://example.com/e.png) }</style>', '</body></html><h1>Still here</h1><video src="https://example.com/v.mp4" autoplay></video>'].join('\n'));
  await p.waitForTimeout(500);
  assert.equal(await h1(p), 'Still here'); assert.equal(await p.evaluate(() => window.hacked), undefined); assert.deepEqual([...sent], []);
  await typing(p).fill('<h1>And after</h1>'); assert.equal(await h1(p), 'And after');
});

const tabs = (p) => p.$$eval('.pages [data-page]', (l) => l.map((b) => (b.getAttribute('aria-current') === 'page' ? '*' : '') + b.textContent));
const clickIn = async (p, sel) => { const b = await frame(p).locator(sel).boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };

test('two pages, one built and one typed, linked both ways, tried out and exported', async () => {
  const p = await open({ example: true });
  await p.click('[data-do=add-page]'); await p.keyboard.type('About us'); // the name is ready to be typed over
  assert.deepEqual(await tabs(p), ['Home', '*About us']); assert.equal(await p.textContent('.props .file'), 'about-us.html');
  assert.equal(await p.inputValue('.props [name=title]'), 'About us'); assert.equal(await p.isVisible('[data-do=example]'), false);
  await p.click('[data-do=write]'); assert.equal(await h1(p), 'About us');
  await typing(p).fill('<nav>\n  <a href="index">Home</a>\n  <a href="about-us.html">About</a>\n</nav>\n<h1>About us</h1>');
  await p.waitForFunction(() => /no file called index\. Did you mean index\.html/.test(document.querySelector('.found').textContent));
  await clickIn(p, 'nav a >> nth=0'); await says(p, /Did you mean index\.html/); assert.deepEqual(await tabs(p), ['Home', '*About us']);
  await typing(p).fill((await typing(p).inputValue()).replace('"index"', '"index.html"'));
  assert.equal(await frame(p).locator('nav').evaluate((n) => getComputedStyle(n).display), 'flex');
  await clickIn(p, 'nav a >> nth=0'); assert.deepEqual(await tabs(p), ['*Home', 'About us']); assert.match(await h1(p), /Bush Club/); assert.equal(await p.isVisible('.tree'), true);
  // the button on Home goes to the new page, picked from the list
  await item(p, 'See what we do').click(); await p.selectOption('.props [name=place]', 'about-us.html'); assert.equal(await p.inputValue('.props [name=href]'), 'about-us.html');
  await clickIn(p, '.hero a'); assert.deepEqual(await tabs(p), ['*Home', 'About us']); // building: a click picks
  await p.click('[data-do=preview]'); assert.equal(await p.isVisible('.mark'), false); assert.equal(await p.isVisible('.tree'), false);
  await clickIn(p, '.hero a'); assert.deepEqual(await tabs(p), ['Home', '*About us']); assert.equal(await p.isVisible('.writing'), false);
  await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.writing'), true);
  await p.click('.pages [data-page] >> nth=1'); await p.fill('.props [name=page-name]', 'Our team'); await p.press('.props [name=page-name]', 'Tab');
  await says(p, /A link typed by hand still goes to about-us\.html/);
  await p.click('.pages [data-page] >> nth=0'); await item(p, 'See what we do').click(); assert.equal(await p.inputValue('.props [name=href]'), 'our-team.html');
  const [d] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]); await says(p, /One link won’t work: look on Our team/);
  const dir = mkdtempSync(join(tmpdir(), 'site-')); // open it from a folder and click through
  try {
    const got = await readZip(new Uint8Array(readFileSync(await d.path())));
    for (const [n, bytes] of got) { mkdirSync(dirname(join(dir, n)), { recursive: true }); writeFileSync(join(dir, n), bytes); }
    const site = await browser.newPage(); await site.goto(pathToFileURL(join(dir, 'index.html')).href);
    await site.click('.hero a'); assert.match(site.url(), /our-team\.html$/); await site.click('nav a >> nth=0'); assert.match(site.url(), /index\.html$/); await site.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
  assert.deepEqual(p.errors, []);
});

test('Undo goes to the page it changes; delete, copy, move and refresh', async () => {
  const p = await open({ example: true });
  await p.click('.tile[data-add=heading]'); await p.click('[data-do=add-page]'); await p.keyboard.type('Two'); await p.click('.tile[data-add=paragraph]');
  await p.click('.pages [data-page] >> nth=0'); await p.click('[data-do=undo]'); assert.deepEqual(await tabs(p), ['Home', '*Two']); assert.equal(await frame(p).locator('p').count(), 0);
  await p.click('[data-do=undo]'); await p.click('[data-do=undo]'); assert.deepEqual(await tabs(p), ['*Home']);
  await p.click('[data-do=redo]'); await p.click('[data-do=redo]'); assert.deepEqual(await tabs(p), ['Home', '*Two']);
  await p.reload(); assert.deepEqual(await tabs(p), ['Home', '*Two']);
  await p.click('[data-do=page-copy]'); assert.deepEqual(await tabs(p), ['Home', 'Two', '*Two copy']);
  await p.click('[data-do=page-left]'); assert.deepEqual(await tabs(p), ['Home', '*Two copy', 'Two']); assert.equal(await p.isDisabled('[data-do=page-left]'), true);
  await p.click('[data-do=page-delete]'); await says(p, /Deleted Two copy/); assert.deepEqual(await tabs(p), ['Home', '*Two']);
  await p.click('.pages [data-page] >> nth=0'); assert.equal(await p.locator('[data-do=page-delete]').count(), 0);
  assert.deepEqual(p.errors, []);
});

const words = (p, sel) => frame(p).locator(sel).allTextContents();
test('typing straight after adding goes into the new thing, and Enter and Backspace work as in a document', async () => {
  const p = await open();
  await p.click('.tile[data-add=heading]'); await p.keyboard.type('My first web page'); await p.keyboard.press('Enter');
  assert.deepEqual(await words(p, 'h1'), ['My first web page']);
  await p.click('.tile[data-add=paragraph]'); await p.keyboard.type('One'); await p.keyboard.press('Enter'); await p.keyboard.type('Twoo'); await p.keyboard.press('Backspace');
  assert.deepEqual(await words(p, 'p'), ['One', 'Two']);
  for (let i = 0; i < 2; i++) await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('Enter'); assert.deepEqual(await words(p, 'p'), ['One', 'T', 'wo']); // splits where the caret is
  await p.keyboard.press('End'); await p.keyboard.press('Enter'); assert.equal((await words(p, 'p')).length, 4);
  await p.keyboard.press('Backspace'); await p.keyboard.type('!'); assert.deepEqual(await words(p, 'p'), ['One', 'T', 'wo!']); // back into the one before
  await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); assert.deepEqual(await words(p, 'p'), ['One', 'T', 'wo!']); // an empty one is the end
  await p.keyboard.press('Backspace'); assert.deepEqual(await words(p, 'p'), ['One', 'T', 'wo!']); // in the outline now: Backspace deletes nothing
  await p.click('.tile[data-add=list]'); await item(p, 'First item').dblclick(); await frame(p).locator('li').first().waitFor();
  const li = await frame(p).locator('li').last().boundingBox(); await p.mouse.dblclick(li.x + 20, li.y + 8); await p.keyboard.press('End'); await p.keyboard.press('Enter'); await p.keyboard.type('Third');
  assert.deepEqual(await words(p, 'li'), ['First item', 'Second item', 'Third']);
  assert.deepEqual(p.errors, []);
});

test('several lines pasted in become several paragraphs, and something with no words can still be found', async () => {
  const p = await open();
  await p.click('.tile[data-add=paragraph]');
  await p.locator('.editor').evaluate((el) => { const d = new DataTransfer(); d.setData('text/plain', 'What to bring:\n\u2022\tA hat\n\n\u2022\tWater'); const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clipboardData', { value: d }); el.dispatchEvent(e); });
  assert.deepEqual(await words(p, 'p'), ['What to bring:', 'A hat', 'Water']); await p.keyboard.press('Escape');
  await p.click('.tile[data-add=heading]'); await p.keyboard.type('New heading'); await p.keyboard.press('Escape');
  assert.deepEqual(await words(p, 'h1'), ['New heading']);
  await item(p, 'New heading').click(); await p.fill('.props [name=text]', '');
  assert.ok((await frame(p).locator('h1').boundingBox()).height > 20); assert.match(await codeText(p), /<h1><\/h1>/);
  assert.deepEqual(p.errors, []);
});

test('two tabs: neither one loses the other’s site', async () => {
  const a = await open(), b = await a.context().newPage(); await b.goto(URL_);
  await b.click('.tile[data-add=hero]'); await b.click('[data-id=""]'); await b.fill('.site-name', 'Site B');
  await a.click('.tile[data-add=paragraph]'); await a.keyboard.type('From A'); await says(a, /open in another tab too\. That tab’s site is in Recent/); await says(b, /look for this site in Recent/);
  await b.fill('.site-name', 'Site B2'); await a.keyboard.type('!'); // each goes on working, and each keeps one place in Recent
  await b.reload(); assert.deepEqual(await words(b, 'p'), ['From A!']);
  await b.click('[data-do=file]'); assert.deepEqual((await b.$$eval('.menu strong', (l) => l.map((x) => x.textContent))).slice(0, 1), ['Site B2']);
  await b.click('[data-recent="0"]'); assert.equal(await frame(b).locator('.hero').count(), 1);
});

test('a heading or a row can be linked to, and pictures typed any way are in the download', async () => {
  const p = await open({ example: true });
  await item(p, 'Grow').click(); const card = await item(p, 'Grow').getAttribute('data-id'); assert.ok(card);
  await p.click('[role=treeitem][data-tag=h2] >> nth=0'); await p.fill('.props [name=anchor]', 'Growing things'); await p.keyboard.press('Tab');
  assert.match(await codeText(p), /<h2 id="growing-things">Grow<\/h2>/);
  await item(p, 'See what we do').click(); await p.selectOption('.props [name=place]', '#growing-things'); assert.match(await codeText(p), /href="#growing-things"/);
  await p.fill('.props [name=href]', 'google.com'); assert.match(await p.textContent('[data-note=link]'), /Did you mean https:\/\/google\.com/);
  await fromFile(p, 'new'); await p.click('[data-do=write]');
  await typing(p).fill('<img src=images/hills.svg alt=Hills><img alt="a > b" src="images/plant.svg"><img src="./images/book.svg" alt="">');
  assert.deepEqual(await frame(p).locator('img').evaluateAll((l) => l.map((i) => i.naturalWidth > 0)), [true, true, true]);
  const [d] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]), got = await readZip(new Uint8Array(readFileSync(await d.path())));
  for (const n of ['hills', 'plant', 'book']) assert.ok(got.has(`images/${n}.svg`), n);
  assert.deepEqual(p.errors, []);
});

test('Preview and full screen: phone and tablet widths, Escape, and back to where you were', async () => {
  const p = await open({ example: true }); await item(p, 'See what we do').click();
  const wide = async (sel) => (await p.locator(sel).boundingBox()).width, focused = () => p.evaluate(() => document.activeElement.dataset.do || document.activeElement.className);
  await p.click('[data-tab=code]'); await p.click('[data-do=full]'); assert.ok(await wide('#code') > 1300); assert.equal(await p.isVisible('.sheet'), false); assert.deepEqual(await marked(p), ['<a class="button" href="#what-we-do">See what we do</a>']);
  await p.click('[data-do=full]'); assert.ok(await wide('#code') < 600); await p.click('[data-do=full]'); await p.keyboard.press('Escape'); assert.ok(await wide('#code') < 600); assert.equal(await focused(), 'full');
  await p.click('[data-do=preview]'); assert.equal(await p.isVisible('#code'), false); assert.ok(await wide('.sheet') > 1300); assert.equal(await p.isVisible('.pickbox'), false); assert.equal(await p.isVisible('[data-do=add-page]'), false); assert.equal(await p.textContent('.pages'), 'Home');
  await p.click('[data-width=phone]'); assert.equal(await wide('.sheet'), 375);
  const cards = await frame(p).locator('.card').evaluateAll((l) => new Set(l.map((c) => c.getBoundingClientRect().left)).size); assert.equal(cards, 1, 'stacked, as on a phone');
  await p.click('[data-width=tablet]'); assert.equal(await wide('.sheet'), 768);
  await p.keyboard.press('Escape'); assert.equal(await focused(), 'preview'); assert.equal(await picked(p), 'Button|See what we do'); assert.ok(await wide('.sheet') < 700); assert.equal(await p.isVisible('.pickbox'), true);
  await p.click('[data-do=preview]'); assert.equal(await p.textContent('[data-do=preview]'), 'Back to editing'); await p.click('[data-do=preview]'); assert.equal(await p.isVisible('#code'), true);
  // typing: the first Escape leaves the box, the second leaves full screen; Tab goes back to indenting
  await fromFile(p, 'new'); await p.click('[data-do=write]'); await p.click('[data-do=full]'); assert.ok(await wide('.typing') > 1300); await typing(p).click();
  await p.keyboard.press('Escape'); assert.equal(await focused(), 'full'); assert.ok(await wide('.typing') > 1300); await typing(p).press('Home'); await p.keyboard.press('Tab'); assert.equal(await focused(), 'typing');
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); assert.ok(await wide('.typing') < 600); assert.equal(await p.isVisible('.sheet'), true);
  await typing(p).fill(''); await p.click('[data-do=build-instead]'); await p.click('[data-tab=outline]'); assert.equal(await p.isVisible('[data-do=write]'), true);
  assert.deepEqual(p.errors, []);
});

test('dropping: into a column that has something, after a hero, and the label says what Shift would do', async () => {
  const p = await open(); await p.click('.tile[data-layout=columns2]'); await p.click('.tile[data-add=image]'); await p.click('[role=treeitem][data-tag="div.row"]'); await p.click('.tile[data-add=heading]'); await p.keyboard.press('Enter');
  const drag = async (sel, to, shift) => { const t = await p.locator(sel).boundingBox(); await p.mouse.move(t.x + 20, t.y + 10); await p.mouse.down(); await p.mouse.move(to[0], to[1], { steps: 6 }); if (shift) await p.keyboard.down('Shift'); await p.waitForTimeout(60); const said = await p.locator('.ghost').innerText(); await p.mouse.up(); if (shift) await p.keyboard.up('Shift'); await p.waitForTimeout(60); return said; };
  const at = async (sel, dx, dy) => { const b = await frame(p).locator(sel).boundingBox(); return [b.x + b.width * dx, b.y + b.height * dy]; };
  const said = await drag('.tile[data-add=paragraph]', await at('.column >> nth=1', 0.5, 0.8)); assert.match(said, /After Heading[\s\S]*Hold Shift: beside Column/);
  assert.equal((await saved(p)).children[0].children.length, 2); assert.deepEqual((await saved(p)).children[0].children[1].children.map((n) => n.type), ['heading', 'paragraph']);
  assert.match(await drag('.tile[data-layout=columns2]', await at('.column >> nth=1', 0.5, 0.8)), /After Row[\s\S]*Hold Shift: inside Column/); assert.equal((await saved(p)).children.length, 2);
  await p.click('[role=treeitem][data-id=""]'); await p.click('.tile[data-add=hero]'); await p.click('.tile[data-add=footer]'); await p.click('.tile[data-add=image]');
  assert.deepEqual((await saved(p)).children.map((n) => n.type), ['row', 'row', 'hero', 'image', 'footer']);
  assert.deepEqual(p.errors, []);
});

test('the navbar and one footer on a five-page portfolio: made in the tool, tried, undone, saved and exported', async () => {
  const p = await open(); await reopen(p, noPickers);
  const [c] = await Promise.all([p.waitForEvent('filechooser'), fromFile(p, 'open')]); await c.setFiles(fileURLToPath(new URL('../starters/portfolio.site.json', import.meta.url))); await says(p, /Opened Ari/);
  await p.click('.pages [data-page] >> nth=1'); await p.click('.tile[data-add=navbar]');
  const links = () => frame(p).locator('nav a').allTextContents();
  assert.deepEqual(await links(), ['Ari’s work', 'Home', 'Trail map', 'Reading corner', 'Planet game', 'About']);
  for (const i of [1, 2, 3]) await p.locator('.props [data-menu]').nth(i).uncheck();
  assert.deepEqual(await links(), ['Ari’s work', 'Home', 'About']); assert.match(await p.locator('[role=treeitem][data-tag="nav.navbar"]').textContent(), /every page/);
  await p.click('[role=treeitem][data-tag="footer.site-footer"]'); await p.check('.props [name=shared]'); await says(p, /Now on every page you build\. It took the place of 4 other footers/);
  await p.click('.pages [data-page] >> nth=4'); assert.deepEqual(await links(), ['Ari’s work', 'Home', 'About']); assert.equal(await frame(p).locator('[aria-current=page]').textContent(), 'About');
  const words_ = await frame(p).locator('footer p').boundingBox(); await p.mouse.dblclick(words_.x + 30, words_.y + 8); await p.keyboard.press('Control+a'); await p.keyboard.type('By Ari'); await p.keyboard.press('Escape');
  await p.mouse.dblclick(words_.x + 30, words_.y + 8); await p.keyboard.press('Control+a'); await p.keyboard.type('By Ari, 2027'); await p.click('.pages [data-page] >> nth=0');
  assert.equal(await frame(p).locator('footer p').textContent(), 'By Ari, 2027');
  await p.click('[data-do=preview]'); await clickIn(p, 'nav a >> nth=2'); assert.match(await h1(p), /About me/); await clickIn(p, 'nav a >> nth=0'); assert.match(await h1(p), /I’m Ari/); await p.keyboard.press('Escape');
  await p.reload(); assert.deepEqual(await links(), ['Ari’s work', 'Home', 'About']); assert.equal(await frame(p).locator('footer p').textContent(), 'By Ari, 2027');
  await p.click('[role=treeitem][data-tag="nav.navbar"]'); await p.keyboard.press('Delete'); assert.equal(await frame(p).locator('nav').count(), 0); await p.click('.pages [data-page] >> nth=2'); assert.equal(await frame(p).locator('nav').count(), 0);
  await p.click('[data-do=undo]'); assert.equal(await frame(p).locator('nav').count(), 1);
  await p.click('.pages [data-page] >> nth=2'); assert.equal(await frame(p).locator('nav').count(), 1);
  await p.click('[data-do=add-page]'); assert.equal(await frame(p).locator('nav').count(), 1); assert.equal(await p.isVisible('[data-do=write]'), true); await p.click('[data-do=write]'); assert.equal(await frame(p).locator('nav').count(), 0); assert.match(await p.textContent('.props'), /Type your own menu with <nav>/); await p.click('[data-do=undo]'); await p.click('[data-do=undo]');
  const [d] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]), dir = mkdtempSync(join(tmpdir(), 'nav-'));
  try {
    for (const [n, bytes] of await readZip(new Uint8Array(readFileSync(await d.path())))) { mkdirSync(dirname(join(dir, n)), { recursive: true }); writeFileSync(join(dir, n), bytes); }
    const site = await browser.newPage({ viewport: { width: 375, height: 700 } }); await site.goto(pathToFileURL(join(dir, 'planet-game.html')).href);
    await site.click('nav >> text=About'); assert.match(site.url(), /about\.html$/); assert.ok(await site.evaluate(() => document.documentElement.scrollWidth) <= 375); await site.click('.navbar-name'); assert.match(site.url(), /index\.html$/); await site.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
  assert.deepEqual(p.errors, []);
});

test('the Navbar tile, dragged anywhere, lands at the top; a second one isn’t added; nothing lands above it', async () => {
  const p = await open({ example: true });
  const drag = async (from, to, at) => { const a = await p.locator(from).boundingBox(), b = await to.boundingBox(); await p.mouse.move(a.x + 20, a.y + 10); await p.mouse.down(); await p.mouse.move(a.x + 40, a.y + 30); const y = b.y + (at === 'top' ? 3 : Math.min(b.height / 2, 200)); await p.mouse.move(b.x + b.width / 2, y - 4); await p.mouse.move(b.x + b.width / 2, y); await p.mouse.up(); };
  const tags = () => frame(p).locator('body > *').evaluateAll((l) => l.map((e) => e.className || e.localName));
  const before = await tags();
  await drag('.tile[data-add=navbar]', frame(p).locator('.card').first()); assert.deepEqual(await tags(), ['navbar', ...before]);
  await drag('.tile[data-add=navbar]', frame(p).locator('.card').first()); assert.deepEqual(await tags(), ['navbar', ...before]);
  await drag('.tile[data-add=heading]', frame(p).locator('.navbar'), 'top'); assert.deepEqual(await tags(), ['navbar', 'h2', ...before]);
  const q = await open();
  const a = await q.locator('.tile[data-add=navbar]').boundingBox(), b = await q.locator('.sheet').boundingBox(); await q.mouse.move(a.x + 20, a.y + 10); await q.mouse.down(); await q.mouse.move(b.x + 200, b.y + 100); await q.mouse.move(b.x + 210, b.y + 120); await q.mouse.up();
  assert.equal(await frame(q).locator('nav.navbar').count(), 1); assert.deepEqual([...p.errors, ...q.errors], []);
});

test('Templates: a window of finished sites; opening one keeps the site you had, and it’s an ordinary site', async () => {
  const p = await open({ example: true }); await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape'); // changed, so it’s theirs to keep
  await fromCreate(p, 'templates'); assert.equal(await p.locator('.template').count(), 9); assert.match(await p.textContent('.window'), /goes into Recent/);
  await p.frameLocator('.thumb-page iframe >> nth=6').getByText('App: Linear graph explorer').waitFor();
  await p.frameLocator('.thumb-page iframe >> nth=1').locator('h1', { hasText: 'Night Sky Club' }).waitFor();
  assert.ok(await p.evaluate(() => { const w = document.querySelector('.window'); return w.scrollWidth <= w.clientWidth; })); assert.ok((await p.locator('.top').boundingBox()).height < 60);
  await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.window'), false); assert.match(await h1(p), /Bush Club/);
  await fromCreate(p, 'templates'); await p.click('[data-template=portfolio]'); await says(p, /Opened the Portfolio template\. The site you had is in Recent/); assert.deepEqual(await tabs(p), ['*Home', 'Trail map', 'Reading corner', 'Planet game', 'About']);
  await p.click('[data-do=preview]'); await clickIn(p, 'nav a >> nth=2'); assert.match(await h1(p), /About me/); await p.keyboard.press('Escape');
  await p.click('[data-do=undo]'); assert.match(await h1(p), /Bush Club/);
  await fromFile(p, 'new'); await fromCreate(p, 'templates'); assert.doesNotMatch(await p.textContent('.window'), /Recent/); // nothing to keep
  assert.deepEqual(p.errors, []);
});

const chosen = async (p) => p.$eval('.editor', (t) => t.value.slice(0, t.selectionStart) + '|' + t.value.slice(t.selectionStart, t.selectionEnd) + '|' + t.value.slice(t.selectionEnd));
const select = (p, text) => p.$eval('.editor', (t, s) => { const i = t.value.indexOf(s); t.focus(); t.setSelectionRange(i, i + s.length); }, text);
async function sentenceOn(p, text) { await p.click('.tile[data-add=heading]'); await p.keyboard.press('Enter'); await p.click('.tile[data-add=paragraph]'); await p.keyboard.type(text); }
const inP = (p) => frame(p).locator('p').first().evaluate((e) => e.innerHTML);

test('bold, italic and a link while typing: symbols as you type, finished after, tags in the code', async () => {
  const p = await open(); await sentenceOn(p, 'Meet every Thursday. Read our guide first.');
  assert.equal(await p.isVisible('.fbar'), false); await select(p, 'every Thursday'); await p.locator('.fbar').waitFor();
  const bar = await p.locator('.fbar').boundingBox(), ed = await p.locator('.editor').boundingBox(); assert.ok(bar.y + bar.height <= ed.y + 2 && bar.x > ed.x, 'above the words');
  await p.click('[data-format=bold]'); assert.equal(await chosen(p), 'Meet **|every Thursday|**. Read our guide first.'); await p.click('[data-format=bold]'); assert.equal(await chosen(p), 'Meet |every Thursday|. Read our guide first.');
  await p.keyboard.press('Control+b'); await p.keyboard.press('Control+i'); assert.equal(await chosen(p), 'Meet ***|every Thursday|***. Read our guide first.'); await p.keyboard.press('Control+i');
  await select(p, 'our guide'); await p.click('[data-format=link]'); assert.equal(await p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Goes to'); assert.match(await codeText(p), /Read our guide first/); // nothing yet
  await p.selectOption('.linkbox select', '?'); await p.keyboard.type('google.com'); assert.match(await p.textContent('.linkbox .hint'), /Did you mean https:\/\/google\.com/); await p.fill('.linkbox input', 'https://example.com/a (b)'); await p.keyboard.press('Enter');
  assert.equal(await chosen(p), 'Meet **every Thursday**. Read [|our guide|](https://example.com/a%20%28b%29) first.'); assert.equal(await p.isVisible('.linkbox'), false);
  // on the page: symbols now, finished when it's left, and symbols again when it's opened
  assert.match(await inP(p), /\*\*every Thursday\*\*/); await p.keyboard.press('Control+End'); await p.keyboard.press('Enter'); await p.keyboard.press('Backspace'); await p.locator('.scroller').click({ position: { x: 300, y: 500 } }); assert.equal(await p.locator('.editor').count(), 0);
  assert.match(await inP(p), /^Meet <strong>every Thursday<\/strong>\. Read <a href="https:\/\/example\.com\/a%20%28b%29">our guide<\/a>/);
  assert.match(await codeText(p), /<p>Meet <strong>every Thursday<\/strong>\. Read <a href="https:\/\/example\.com\/a%20%28b%29">our guide<\/a>/);
  await p.locator('[role=treeitem][data-tag=p]').first().click(); await p.click('[data-tab=code]'); assert.deepEqual(await p.$$eval('.line.on .from-md', (l) => l.map((x) => x.textContent)), ['<strong>', '</strong>', '<a href="https://example.com/a%20%28b%29">', '</a>']); assert.equal(await p.textContent('.line.on .t'), '  ' + (await codeText(p)).match(/<p>Meet.*<\/p>/)[0]);
  const s = await frame(p).locator('p strong').boundingBox(); await p.mouse.dblclick(s.x + 10, s.y + 8); assert.match(await p.inputValue('.editor'), /\*\*every Thursday\*\*/);
  // take the link off; Escape keeps that, and Undo takes the whole edit back
  await select(p, 'our guide'); await p.keyboard.press('Control+k'); await p.click('[data-format=unlink]'); assert.match(await chosen(p), /Read \|our guide\| first/); await p.keyboard.press('Escape'); assert.match(await inP(p), /Read our guide first/); await p.click('[data-do=undo]'); assert.match(await inP(p), /our guide<\/a>/);
  assert.deepEqual(p.errors, []);
});

test('sentences: Enter in the middle of bold, the settings box, list items, and what doesn’t get a bar', async () => {
  const p = await open(); await sentenceOn(p, 'One **two three** four'); await p.$eval('.editor', (t) => { const i = t.value.indexOf('three'); t.setSelectionRange(i, i); }); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
  assert.deepEqual(await frame(p).locator('p').evaluateAll((l) => l.map((e) => e.innerHTML)), ['One <strong>two</strong>', '<strong>three</strong> four']);
  const box = p.locator('.props [name=text]'); await box.fill('See [home](index.html) and [x](nope.html)'); assert.match(await p.textContent('[data-note=links]'), /no file called nope\.html/); assert.equal(await frame(p).locator('p').last().evaluate((e) => e.innerHTML), 'See <a href="index.html">home</a> and <a href="nope.html">x</a>');
  await box.evaluate((t) => t.setSelectionRange(0, 3)); await p.keyboard.press('Control+b'); assert.equal(await box.inputValue(), '**See** [home](index.html) and [x](nope.html)');
  assert.match(await p.textContent('.md-help'), /MarkdownHTML\*\*wow\*\*<strong>wow<\/strong>/); await p.click('.md-help summary'); await p.reload(); await p.locator('[role=treeitem][data-tag=p]').first().click(); assert.equal(await p.isVisible('.md-help table'), false);
  assert.match(await p.locator('[role=treeitem][data-tag=p]').last().textContent(), /See home/);
  await p.click('[role=treeitem][data-tag=h1]'); assert.equal(await p.locator('.md-help').count(), 0); await p.keyboard.press('Enter'); const b = await frame(p).locator('h1').boundingBox(); await p.mouse.dblclick(b.x + 10, b.y + 8); assert.equal(await p.locator('.fbar').count(), 0); await p.keyboard.press('Escape');
  await p.click('.tile[data-add=list]'); const li = await frame(p).locator('li').first().boundingBox(); await p.mouse.dblclick(li.x + 10, li.y + 8); await p.keyboard.press('Control+a'); await p.keyboard.press('Control+i'); assert.equal(await p.isVisible('.fbar'), true); await p.keyboard.press('Enter');
  assert.match(await frame(p).locator('li').first().evaluate((e) => e.innerHTML), /^<em>.*<\/em>$/); await p.keyboard.press('Escape');
  assert.deepEqual(p.errors, []);
});
