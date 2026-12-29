// A lesson's steps beside the tool, end to end in real Chromium. The lesson here is made up, in the tutorials site's format.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { setReading } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), TOOL = 'http://127.0.0.1:8127/site-builder/', LINK = TOOL + '?lesson=code/site-builder/plants';
const F = '```', step = (title, config, body) => `## ${title}\n\n${F}step\n${config}\n${F}\n\n${body}\n\n`;
const LESSON = '---\ntitle: Plants\n---\nHello.\n\n' + step('Guess', 'check: { type: question, q: "How many?", options: ["1", "2"], answer: 1 }', 'Guess first.')
  + step('Make it yours', 'tool: { name: site-builder, starter: page.html#plant }\nhint: ["Only the words.", "Copy a whole `<li>` line."]\ncheck: { type: reflect, text: "Four things in the list." }', 'Change the words. Add one more `<li>`.\n\n- Keep them **short**')
  + step('Sketch it', 'check: { type: reflect, text: "Done." }', 'On paper.') + step('Build it', 'tool: site-builder', 'Press **+ Page**.\n\n| Outline | Code |\n|---|---|\n| A row | `<p>` |\n\n' + F + 'text\nPage\n\n    Heading\n' + F + '\n\nThen look.')
  + step('Move it', 'tool: { name: site-builder, done: "I moved the list." }', '<img src=x onerror="window.bad=1"> Press **↑**.');
const SOURCE = JSON.stringify({ title: 'Plants', files: { 'lesson.md': LESSON, 'page.html': '<!-- region: plant -->\n<h1>A plant</h1>\n<ul>\n  <li>Light</li>\n</ul>\n<!-- endregion -->' } });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open(url = LINK, { width = 1366, height = 650, reply = () => ({ contentType: 'application/json', body: SOURCE }), ctx } = {}) {
  ctx ||= await browser.newContext({ viewport: { width, height } });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await ctx.route('https://tutorials.learningwaypoints.com/**', (r) => { const a = reply(r); return a ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, ...a }) : r.abort(); });
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(url); return p;
}
const title = (p) => p.textContent('.step h2'), count = (p) => p.textContent('.step header b'), frame = (p) => p.frameLocator('iframe[title="Preview of your page"]'), wide = async (p, s) => Math.round((await p.locator(s).boundingBox())?.width ?? 0);

test('a lesson link opens its starter and shows only the steps done here, in its own words', async () => {
  const p = await open(); await p.waitForSelector('.step h2'); assert.equal(await title(p), 'Make it yours'); assert.equal(await count(p), 'Step 1 of 3');
  assert.equal(await p.inputValue('.typing'), '<h1>A plant</h1>\n<ul>\n  <li>Light</li>\n</ul>'); assert.equal(await frame(p).locator('h1').textContent(), 'A plant'); assert.equal(await p.textContent('.step .words p'), 'Change the words. Add one more <li>.'); assert.equal(await p.textContent('.step .tick'), 'Four things in the list.');
  assert.doesNotMatch(await p.textContent('.step'), /Guess|paper|How many/); assert.equal(await p.isDisabled('[data-do=step-back]'), true); assert.equal(await p.isDisabled('[data-do=undo]'), true, 'there’s nothing to undo yet');
  await p.click('[data-do=hint]'); assert.equal(await p.locator('.hints > div').count(), 1); await p.click('[data-do=another-hint]'); assert.match(await p.textContent('.hints'), /Only the words\.Copy a whole <li> line\./); assert.equal(await p.locator('[data-do=another-hint]').count(), 0);
  await p.click('[data-do=step-next]'); assert.equal(await title(p), 'Build it'); assert.equal(await p.locator('.hints').count(), 0); assert.deepEqual(await p.$$eval('.step table tr', (l) => l.map((r) => [...r.children].map((c) => c.textContent).join('|'))), ['Outline|Code', 'A row|<p>']); assert.equal(await p.textContent('.step pre'), 'Page\n\n    Heading'); assert.equal(await p.locator('.step .words > :last-child').textContent(), 'Then look.'); assert.equal(await p.textContent('.step .tick'), 'I’ve done this step.'); await p.waitForTimeout(450); // (a second press straight away is a double-click)
  await p.click('[data-do=step-next]'); assert.equal(await p.textContent('.step .tick'), 'I moved the list.'); assert.match(await p.textContent('.step .words'), /<img src=x/); assert.equal(await p.locator('.step img').count(), 0); assert.equal(await p.locator('[data-do=step-next]').count(), 0); assert.match(await p.textContent('.step footer'), /Last step/); assert.deepEqual(p.errors, []);
});

test('each task of a step is a step of its own, and one with only a question has a box to tick', async () => {
  const split = '---\ntitle: Two\n---\n' + step('Build it', 'tool: { name: site-builder, starter: page.html#plant }\nhint: "The whole step’s."\ntasks:\n  - check: { type: reflect, text: "Five things on Built." }\n  - { hint: "Fold it.", check: { type: number, q: "How many rows?", answer: 5 } }', 'Look at Home first.\n\n### Add the parts\n\nPress **+ Page**.\n\n### Compare them\n\nWhat’s the same?') + step('After', 'tool: site-builder', 'More.');
  const files = { ...JSON.parse(SOURCE).files, 'lesson.md': split }, ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } }), reply = () => ({ contentType: 'application/json', body: JSON.stringify({ files }) });
  let p = await open(LINK, { ctx, reply }); await p.waitForSelector('.step h2'); assert.equal(await count(p), 'Step 1 of 3'); assert.equal(await p.textContent('.step .part'), 'Build it'); assert.equal(await title(p), 'Add the parts'); assert.equal(await p.textContent('.step .words'), 'Look at Home first.Press + Page.'); assert.equal(await p.textContent('.step .tick'), 'Five things on Built.'); await p.check('[name=step-done]');
  await p.click('[data-do=step-next]'); assert.equal(await title(p), 'Compare them'); assert.equal(await p.textContent('.step .words'), 'What’s the same?'); assert.equal(await p.textContent('.step .tick'), 'I’ve done this step.'); assert.equal(await p.isChecked('[name=step-done]'), false); assert.doesNotMatch(await p.textContent('.step'), /How many/); await p.click('[data-do=hint]'); assert.equal(await p.textContent('.hints'), 'Fold it.'); await p.close();
  p = await open(LINK, { ctx, reply }); await p.waitForSelector('.step h2'); assert.equal(await title(p), 'Compare them'); assert.deepEqual(await p.$$eval('.dots .ok', (l) => l.length), 1); await p.click('[data-do=step-next]'); assert.equal(await p.locator('.step .part').count(), 0); assert.deepEqual(p.errors, []);
});

test('short numbered parts, with buttons drawn like the real ones and code that shows where to look', async () => {
  const body = 'Make it.\n1. Press **+ Page** and name it `Built`.\n2. Add a **Heading**, then open\n**Outline**. See **Home**.\n\n   ' + F + 'html find="</h2>"\n   <h2>Hi</h2>\n\n   <p>\n   ' + F + '\n\n   Then **look**:\n   - one\n   - two\n\n3. Set **Level 1**.\n\n- A dot\n\n4. Four\n\n**Finished?** Press **Save**.', reply = () => ({ contentType: 'application/json', body: JSON.stringify({ files: { ...JSON.parse(SOURCE).files, 'lesson.md': '---\ntitle: Parts\n---\n' + step('Do it', 'tool: { name: site-builder, starter: page.html#plant }\nhint: "Press **Undo**."', body) } }) });
  const p = await open(LINK, { reply }); await p.waitForSelector('.step h2');
  assert.deepEqual(await p.$$eval('.step .words > *', (l) => l.map((e) => e.localName + (e.getAttribute('start') || '') + (/l$/.test(e.localName) ? e.children.length : ''))), ['p', 'ol3', 'ul1', 'ol41', 'p']);
  const two = p.locator('.step .words > ol').first().locator(':scope > li').nth(1); assert.match(await two.textContent(), /^Add a Heading, then open Outline\. See Home\.<h2>Hi<\/h2>\n\n<p>Then look:onetwo$/); assert.equal(await two.locator('mark').textContent(), '</h2>');
  assert.deepEqual(await p.$$eval('.step .like-button', (l) => l.map((e) => e.textContent)), ['+ Page', 'Outline', 'Level 1', 'Save']); assert.deepEqual(await p.$$eval('.step .like-part', (l) => l.map((e) => e.textContent + (e.querySelector('.icon') ? ' has its icon' : ''))), ['Heading has its icon'], 'a part isn’t drawn as a button: it may be a row in the outline'); assert.equal(await p.locator('.step button.like-button').count(), 0, 'a picture of a button, not one to press');
  assert.equal(await p.$eval('.step ol[start="4"] > li', (e) => getComputedStyle(e.parentElement).counterReset), 'part 3'); await p.click('[data-do=hint]'); assert.equal(await p.textContent('.hints .like-button'), 'Undo'); assert.deepEqual(p.errors, []);
});
test('every name a lesson can use for a button is on a real one', async () => {
  const src = readFileSync(fileURLToPath(new URL('../../src/ui/lesson-buttons.js', import.meta.url)), 'utf8'), names = [...src.match(/new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]), seen = new Set(), p = await open(TOOL);
  const look = async () => { for (const t of await p.$$eval('button', (l) => l.map((b) => b.textContent.trim()))) seen.add(t); };
  await look(); await p.click('[data-do=example]'); await p.click('.tree [data-tag="section.hero"]'); await look(); await p.click('.tile[data-add=image]'); await look(); await p.click('[data-do=preview]'); await look(); await p.click('[data-do=preview]'); await p.click('[data-do=add-page]'); await look(); await p.click('[data-do=write]'); await look(); await p.context().close();
  // Templates is a button of its own in a lesson; elsewhere it's inside Create
  const q = await open(LINK); await q.waitForSelector('.step h2'); for (const t of await q.$$eval('.top button', (l) => l.filter((b) => b.offsetParent).map((b) => b.textContent.trim()))) seen.add(t); await q.context().close();
  assert.deepEqual(names.filter((n) => !seen.has(n)), []); assert.ok(names.length > 20);
});

test('the tick is always in view, however long the step', async () => {
  const long = '---\ntitle: Long\n---\n' + step('Build it', 'tool: { name: site-builder, starter: page.html#plant, done: "It has the same parts, in the same order." }', 'Words to read. '.repeat(200)), reply = () => ({ contentType: 'application/json', body: JSON.stringify({ files: { ...JSON.parse(SOURCE).files, 'lesson.md': long } }) });
  for (const [width, height] of [[1366, 650], [1280, 600]]) { const p = await open(LINK, { width, height, reply }); await p.waitForSelector('.step h2'); if (height === 600) await setReading(p, 'large'); const t = await p.locator('.step .tick').boundingBox(), f = await p.locator('.step footer').boundingBox(); assert.ok(t.y > 200 && t.y + t.height <= f.y + 1 && f.y + f.height <= height + 1); assert.ok(await p.$eval('.step main', (m) => m.scrollHeight > m.clientHeight)); }
});

test('the card is never over anything: in place of the settings on a typed page, beside them on a built one', async () => {
  const p = await open(); await p.waitForSelector('.step h2'); assert.equal(await p.isVisible('.right'), false); assert.equal(Math.round(await wide(p, '.step')), 301); assert.ok(await wide(p, '.left') > 470); assert.ok(await wide(p, '.middle') > 580);
  await p.click('[data-do=fold-step]'); assert.equal(await p.isVisible('.right'), true); assert.ok(await wide(p, '.step') <= 41); assert.match(await p.textContent('.step'), /Step 1 of 3: Make it yours/); await p.click('[data-do=fold-step]');
  await p.click('[data-do=look]'); assert.equal(await p.isVisible('.props [name=style]'), true, 'asking for the style folds the card'); await p.click('[data-do=fold-step]'); assert.equal(await p.isVisible('.right'), false); assert.equal(await title(p), 'Make it yours');
  await p.click('[data-do=add-page]'); await p.keyboard.type('Built'); assert.equal(await p.isVisible('.right'), true); await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.props [name=level]'), true); assert.equal(Math.round(await wide(p, '.step')), 301); assert.ok(await wide(p, '.scroller') > 430);
  const edges = await p.$$eval('.step, .left, .middle, .right', (l) => l.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; })); edges.reduce((a, b) => { assert.ok(b[0] >= a[1] - 1); return b; }); assert.equal(edges.at(-1)[1], 1366); assert.ok((await p.locator('.top').boundingBox()).height < 60);
  await p.click('[data-do=preview]'); assert.equal(await p.isVisible('.step h2'), true); await p.focus('[data-do=step-next]'); await p.keyboard.press('Escape'); assert.equal(await p.textContent('[data-do=preview]'), 'Back to editing', 'Escape in the card doesn’t leave Preview'); await p.click('[data-do=preview]');
  await p.click('#panel-code'); await p.click('[data-do=full]'); assert.equal(await p.isVisible('.step h2'), true); assert.deepEqual(p.errors, []);
});

test('each lesson keeps its own site, step and ticks, and never touches your own site', async () => {
  const own = await open(TOOL), ctx = own.context(); assert.equal(await own.locator('.step').count(), 0); await own.click('.tile[data-add=heading]'); await own.keyboard.press('Control+a'); await own.keyboard.type('Mine'); await own.keyboard.press('Escape');
  let p = await open(LINK, { ctx }); await p.waitForSelector('.step h2'); await p.fill('.typing', '<h1>Biscuit</h1>'); await p.check('[name=step-done]'); await p.click('[data-do=step-next]'); await p.close();
  p = await open(LINK, { ctx }); await p.waitForSelector('.step h2'); assert.equal(await title(p), 'Build it'); assert.equal(await p.inputValue('.typing'), '<h1>Biscuit</h1>'); assert.match(await p.getAttribute('.dots button', 'aria-label'), /Make it yours, done/); await p.click('.dots button'); assert.equal(await p.isChecked('[name=step-done]'), true);
  await p.click('[data-do=lesson-again]'); assert.equal(await p.inputValue('.typing'), '<h1>Biscuit</h1>', 'it asks first'); await p.click('[data-do=lesson-again]'); await p.waitForFunction(() => /A plant/.test(document.querySelector('.typing').value)); assert.equal(await p.isChecked('[name=step-done]'), false); await p.click('[data-do=file]'); assert.equal(await p.locator('[data-recent]').count(), 1); await p.click('[data-recent]'); assert.equal(await p.inputValue('.typing'), '<h1>Biscuit</h1>');
  await p.click('.leave'); await p.waitForSelector('.tree'); assert.equal(await p.locator('.step').count(), 0); assert.equal(await frame(p).locator('h1').textContent(), 'Mine'); assert.deepEqual(p.errors, []);
});

test('a lesson that can’t be opened says why and can be tried again, with saved work kept', async () => {
  let ok = false; const reply = () => (ok ? { contentType: 'application/json', body: SOURCE } : null), p = await open(LINK, { reply }); await p.waitForSelector('[data-do=try-lesson]'); assert.match(await p.textContent('.step'), /Check the internet connection/); await p.click('.tile[data-add=hero]');
  ok = true; await p.click('[data-do=try-lesson]'); await p.waitForSelector('.step h2'); assert.equal(await p.locator('.tree [data-tag="section.hero"]').count(), 1, 'what they made meanwhile stays');
  const q = await open(LINK, { reply: () => ({ status: 404, body: '' }) }); await q.waitForSelector('[data-do=try-lesson]'); assert.match(await q.textContent('.step'), /check the link/);
  const r = await open(TOOL + '?tutorial=https://example.com/lesson.md'); assert.match(await r.textContent('.message'), /only from Learning Waypoints/); assert.equal(await r.locator('.step').count(), 0); assert.deepEqual([...p.errors, ...q.errors, ...r.errors], []);
});

test('on a phone the card is a strip along the bottom, folded to start with', async () => {
  const p = await open(LINK, { width: 390, height: 780 }); await p.waitForSelector('.step.folded .dots'); const b = await p.locator('.step').boundingBox(); assert.ok(b.y + b.height <= 781 && b.height < 60 && b.width > 380); await p.click('[data-do=fold-step]'); assert.ok((await p.locator('.step').boundingBox()).height <= 391); assert.equal(await title(p), 'Make it yours'); assert.deepEqual(p.errors, []);
});

test('code to use has a Copy button, a shadow shows there’s more to read, and a message waits to be read', async () => {
  const body = 'Copy this:\n\n' + F + 'html\n<section class="hero">\n  <h1>Hello</h1>\n</section>\n' + F + '\n\nLike this:\n\n' + F + 'text\nPage\n  Hero\n' + F + '\n\nAnd ' + F + '\n\n' + 'Words to read. '.repeat(150), reply = () => ({ contentType: 'application/json', body: JSON.stringify({ files: { ...JSON.parse(SOURCE).files, 'lesson.md': '---\ntitle: Copy\n---\n' + step('Do it', 'tool: { name: site-builder, starter: page.html#plant }', body.replace('And ' + F, 'And')) } }) });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } }); await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:8127' }); const p = await open(LINK, { ctx, reply }); await p.waitForSelector('.step h2');
  assert.equal(await p.locator('[data-do=copy-code]').count(), 1); await p.click('[data-do=copy-code]'); await p.waitForFunction(() => document.querySelector('[data-do=copy-code]').textContent === 'Copied'); assert.equal(await p.evaluate(() => navigator.clipboard.readText()), '<section class="hero">\n  <h1>Hello</h1>\n</section>');
  assert.equal(await p.locator('.step main.more').count(), 1); await p.$eval('.step main', (m) => { m.scrollTop = m.scrollHeight; }); await p.waitForFunction(() => !document.querySelector('.step main.more'));
  await p.click('[data-do=add-page]'); await p.keyboard.press('Enter'); await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape'); await p.waitForTimeout(8000); assert.equal(await p.isVisible('.message'), true, 'still there'); await p.click('.step h2'); assert.equal(await p.isVisible('.message'), false); assert.deepEqual(p.errors, []);
});

test('the lesson starts beside the code, and ⇆ moves it to the other side and remembers', async () => {
  const p = await open(), order = () => p.$$eval('.step, .left, .middle', (l) => l.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map((e) => e.classList[0]).join()), dom = () => p.$$eval('.step, .left, .middle', (l) => l.map((e) => e.classList[0]).join());
  await p.waitForSelector('.step h2'); assert.equal(await order(), 'step,left,middle'); assert.equal(await dom(), 'step,left,middle', 'Tab goes the same way'); assert.equal(await p.textContent('[data-do=fold-step]'), '◂');
  const code = await wide(p, '.left'), pageW = await wide(p, '.middle'); await p.click('[data-do=swap-side]'); assert.equal(await order(), 'left,middle,step'); assert.equal(await dom(), 'left,middle,step'); assert.deepEqual([await wide(p, '.left'), await wide(p, '.middle')], [code, pageW], 'nothing gets smaller'); assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'swap-side'); assert.equal(await p.textContent('[data-do=fold-step]'), '▸');
  await p.reload(); await p.waitForSelector('.step h2'); assert.equal(await order(), 'left,middle,step'); await p.click('[data-do=preview]'); assert.ok(await wide(p, '.middle') > 1000); await p.click('[data-do=swap-side]'); assert.ok(await wide(p, '.middle') > 1000); assert.ok((await p.locator('.step').boundingBox()).x < 5 && (await p.locator('.middle').boundingBox()).x > 270); assert.deepEqual(p.errors, []);
});
