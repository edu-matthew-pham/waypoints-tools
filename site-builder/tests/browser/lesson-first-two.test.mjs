// A pretend beginner in the first two lessons (copies of them): Type your first page, from an empty page, then Same page, two ways, which
// carries on from it. One thing is pointed at, with words; each part ticks itself; what's left is always said.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromFile } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), 'utf8');
const HTML = read('../../index.html'), TOOL = 'http://127.0.0.1:8127/site-builder/', REPO = 'https://raw.githubusercontent.com/edu-matthew-pham/waypoints-tutorials/main/content/code/site-builder/';
const FILES = { 'type-your-first-page/lesson.md': read('../lessons/type-your-first-page.md'), 'same-page-two-ways/lesson.md': read('../lessons/built-second.md'), 'same-page-two-ways/page.html': read('../lessons/built-second.html') };
const FIRST = TOOL + '?tutorial=' + REPO + 'type-your-first-page/lesson.md', SECOND = TOOL + '?tutorial=' + REPO + 'same-page-two-ways/lesson.md', DONE = 'Done. Press Next when you’re ready.';
const PAGE = '<h1>My dog Biscuit</h1>\n<p>He is lazy.</p>\n<img src="images/plant.svg" alt="A plant">\n<ul>\n  <li>Sleeps</li>\n  <li>Cheese</li>\n  <li>Runs</li>\n</ul>';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open(url, { ctx } = {}) {
  if (!ctx) {
    ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } }); await ctx.addInitScript(() => { delete window.showSaveFilePicker; delete window.showOpenFilePicker; });
    await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML })); await ctx.route(REPO + '**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'text/plain', body: FILES[r.request().url().slice(REPO.length)] }));
  }
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(url); await p.waitForSelector('.step .dots'); return p;
}
// Once it settles: what's pointing (ring, line or nothing), its words, the parts that are done, and what the panel says is left
const sees = async (p, wait = 1600) => { await p.waitForTimeout(wait); return p.evaluate(() => { const on = (s) => !document.querySelector(s).hidden; return [on('.guide-ring') ? 'ring' : on('.guide-line') ? 'line' : '', on('.guide-says') ? document.querySelector('.guide-says').textContent : '', [...document.querySelectorAll('.step .words > ol > li')].map((l) => Number(l.classList.contains('ok'))).join(''), document.querySelector('.step .to-go')?.textContent ?? null]; }); };
const round = (p, sel, inPage) => p.evaluate(([s, on]) => {
  const f = document.querySelector('.sheet iframe'), e = (on ? f.contentDocument : document).querySelector(s).getBoundingClientRect(), at = on ? f.getBoundingClientRect() : { left: 0, top: 0 }, r = document.querySelector('.guide-ring').getBoundingClientRect();
  return Math.abs(at.left + e.left - r.left - 6) < 5 && Math.abs(at.top + e.top - r.top - 6) < 5;
}, [sel, inPage]);
const next = (p) => p.click('[data-do=step-next]'), step = (p, i) => p.locator('.dots button').nth(i).click(), messages = (p) => p.textContent('.found');
const add = async (p, text) => { await p.focus('.typing'); await p.keyboard.press('Control+End'); await p.keyboard.type(text); };

test('Lesson 1: from an empty page, a line at a time, to a saved page', async () => {
  const p = await open(FIRST); assert.equal(await p.inputValue('.typing'), ''); assert.equal(await p.locator('[data-do=build-instead]').count(), 0, 'no way round the typing');
  assert.deepEqual(await sees(p), ['ring', 'Type your heading here', '', 'Type your heading in the code box.']); assert.ok(await round(p, '.yours'));
  await add(p, '<h1>My dog'); assert.equal((await sees(p))[3], 'Now close your heading with </h1>.', 'not until it’s closed'); await p.keyboard.type(' Biscuit</h1>'); assert.deepEqual(await sees(p), ['', '', '', DONE]);
  await next(p); assert.deepEqual((await sees(p)).slice(0, 2), ['line', 'Your sentence goes on a new line']); await add(p, '\n<p>He is lazy.'); assert.deepEqual(await sees(p), ['', '', '', 'Your paragraph needs its end tag.'], 'they’ve found the place, and a browser would forgive this one'); await p.keyboard.type('</p>'); assert.equal((await sees(p))[3], DONE);
  await next(p); assert.equal((await sees(p))[0], 'line'); await add(p, '\n<img src="images/plant.svg" alt="A plant">'); assert.equal((await sees(p))[3], DONE);
  await next(p); await add(p, '\n<ul>\n  <li>Sleeps</li>\n</ul>'); assert.deepEqual(await sees(p), ['line', 'The next one goes here', '10', '1 of 2 done. 1 of 3 things in your list so far.']);
  await p.keyboard.press('ArrowUp'); await p.keyboard.press('End'); await p.keyboard.type('\n<li>Cheese'); assert.equal((await sees(p))[3], '1 of 2 done. 2 of 3 things in your list so far.', 'its end tag was added'); await p.keyboard.type('</li>\n<li>Runs</li>'); assert.deepEqual(await sees(p), ['', '', '11', DONE]);

  // Lose a closing tag: they say what changed before the message says why
  await next(p); assert.deepEqual(await sees(p), ['ring', 'Delete this', '000', 'Delete the </h1> at the end of your heading.']); assert.equal(await p.locator('.ask').count(), 0, 'no question yet');
  await p.fill('.typing', (await p.inputValue('.typing')).replace('</h1>', '')); assert.deepEqual(await sees(p), ['', '', '100', '1 of 3 done. Choose an answer.']); assert.doesNotMatch(await messages(p), /h1/, 'the message waits'); assert.equal(await p.locator('.inside-mark').count(), 0);
  await p.click('[data-do=ask-1]'); assert.match(await p.textContent('.answer'), /Look under your heading/); assert.equal((await sees(p))[2], '100'); await p.reload(); await p.waitForSelector('.ask'); await p.click('[data-do=ask-0]'); assert.deepEqual((await sees(p)).slice(2), ['110', '2 of 3 done. Read the message under your code. What does it say is missing?']); assert.match(await messages(p), /<h1> is never closed/);
  await p.reload(); await p.waitForSelector('.ask'); assert.equal((await sees(p))[2], '110', 'a refresh keeps the answer'); await p.fill('.typing', (await p.inputValue('.typing')).replace('Biscuit', 'Biscuit</h1>')); assert.deepEqual((await sees(p)).slice(2), ['111', DONE]);

  await next(p); assert.equal((await sees(p))[1], 'Press Preview'); await p.click('[data-do=preview]'); assert.deepEqual((await sees(p)).slice(0, 3), ['ring', 'Press Back to editing', '100']); await p.keyboard.press('Escape'); assert.deepEqual((await sees(p)).slice(0, 3), ['ring', 'Press Save', '110'], 'Escape comes back too');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=save]')]); assert.deepEqual((await sees(p)).slice(2), ['111', 'Done.']); assert.match(await p.textContent('.step footer'), /All done/);

  // The same browser: Lesson 2 opens with it. Another one: the example, until they open their file
  const q = await open(SECOND, { ctx: p.context() }); assert.match(await q.inputValue('.typing'), /My dog Biscuit<\/h1>\n<p>He is lazy/); assert.equal(await q.locator('.bring').count(), 0); assert.equal(await q.inputValue('.site-name'), 'Same page, two ways');
  const r = await open(SECOND); assert.match(await r.textContent('.bring'), /isn’t in this browser/); const [c] = await Promise.all([r.waitForEvent('filechooser'), fromFile(r, 'open')]); await c.setFiles(await d.path().then((path) => ({ name: 'mine.site.json', mimeType: 'application/json', buffer: readFileSync(path) })));
  await r.waitForFunction(() => /He is lazy/.test(document.querySelector('.typing').value)); assert.equal(await r.locator('.bring').count(), 0); assert.doesNotMatch(await r.textContent('.message'), /from a lesson/); assert.equal((await sees(r))[1], 'Press + Page'); assert.deepEqual([...p.errors, ...q.errors, ...r.errors], []);
});

test('Lesson 2: the same page from parts, then what’s underneath, and a look', async () => {
  const p = await open(SECOND); await p.fill('.typing', PAGE); assert.deepEqual((await sees(p)).slice(0, 3), ['ring', 'Press + Page', '00']); await p.click('[data-do=add-page]'); assert.deepEqual((await sees(p)).slice(0, 3), ['ring', 'Name it Built', '10']); await p.keyboard.type('Trips'); assert.match((await sees(p, 2200))[3], /Name your new page Built/); await p.fill('[name=page-name]', 'Built'); await p.keyboard.press('Enter'); assert.equal((await sees(p, 2200))[3], DONE);
  await next(p); assert.equal((await sees(p))[1], 'Press Heading'); assert.ok(await round(p, '.tile[data-add=heading]')); await p.click('.tile[data-add=heading]'); assert.deepEqual(await sees(p), ['ring', 'Type your heading', '000', 'Type your own words in the heading.'], '“New heading” isn’t theirs'); assert.ok(await round(p, 'h1', true));
  await p.keyboard.type('My'); assert.equal((await sees(p, 300))[1], 'Type your heading', 'still typing: it waits'); await p.keyboard.type(' dog'); assert.deepEqual((await sees(p)).slice(1, 3), ['Press Paragraph', '100']);
  await p.keyboard.press('Control+a'); await p.keyboard.press('Backspace'); assert.deepEqual((await sees(p)).slice(1, 3), ['Press Paragraph', '100'], 'cleared to type again: it doesn’t ask for another heading'); await p.keyboard.type('asdf'); assert.equal((await sees(p))[2], '100', 'never judged');
  await p.click('.tile[data-add=image]'); assert.equal((await sees(p))[2], '100', 'adding a default picture alone does not count'); await p.locator('.props [value=river]').locator('xpath=ancestor::label[1]').click(); assert.equal((await sees(p))[2], '101', 'choosing the default counts and another order is fine'); await p.click('.tile[data-add=paragraph]'); assert.equal((await sees(p))[1], 'Type your sentence'); await p.keyboard.type('Lazy.'); assert.deepEqual((await sees(p)).slice(2), ['111', DONE]);
  await next(p); assert.equal((await sees(p))[1], 'Press List'); await p.click('.tile[data-add=list]'); for (const w of ['Sleeps', 'Cheese']) { await p.keyboard.type(w); await p.keyboard.press('Enter'); } assert.deepEqual((await sees(p)).slice(1), ['Press Enter, then type the next one', '10', '1 of 2 done. 2 of 3 things in your list so far.']); await p.keyboard.type('Runs'); assert.equal((await sees(p))[3], DONE);

  await next(p); assert.equal((await sees(p))[1], 'Open Code'); await p.click('#panel-code'); assert.equal((await sees(p))[2], '10'); await p.click('[data-do=ask-0]'); assert.equal((await sees(p))[3], DONE);
  await next(p); assert.equal((await sees(p))[1], 'Open Outline'); await p.click('#panel-outline'); await p.click('[data-do=ask-0]'); assert.equal((await sees(p))[3], DONE);
  await next(p); assert.equal((await sees(p))[1], 'Press Style'); await p.click('[data-do=look]'); assert.deepEqual((await sees(p)).slice(0, 3), ['ring', 'Try Editorial', '100']); assert.ok(await p.locator('.guide-says').evaluate(e => e.getBoundingClientRect().bottom <= innerHeight), 'label stays in the viewport'); await p.check('.looks.style [value=editorial]', { force: true }); assert.match((await sees(p))[3], /Choose an answer/); await p.locator('.pages [data-page]').first().click(); await p.click('[data-do=ask-0]'); assert.equal((await sees(p))[3], DONE);
  await next(p); assert.deepEqual((await sees(p)).slice(0, 2), ['', '']); assert.equal(await p.locator('[name=step-done]').count(), 1, 'the free choice is theirs to tick'); assert.deepEqual(p.errors, []);
});

test('the box sits under the words when they’re short, and stays in view when they’re long', async () => {
  const p = await open(SECOND), gap = () => p.evaluate(() => { const b = (s) => document.querySelector('.step ' + s).getBoundingClientRect(), box = document.querySelector('.step .to-go, .step .tick').getBoundingClientRect(); return [box.top - b('.words').bottom, b('footer').bottom - innerHeight, b('main').scrollHeight]; });
  await p.setViewportSize({ width: 1366, height: 800 }); await step(p, 6); const [under, foot] = await gap(); assert.ok(under >= 0 && under < 30, `straight under: ${under}`); assert.ok(Math.abs(foot) < 2);
  await p.setViewportSize({ width: 1366, height: 420 }); await step(p, 5); const m = await p.evaluate(() => { const main = document.querySelector('.step main'); return [main.scrollHeight > main.clientHeight, ...['.to-go', 'footer'].map((s) => document.querySelector('.step ' + s).getBoundingClientRect().bottom <= innerHeight + 1)]; }); assert.deepEqual(m, [true, true, true]); assert.deepEqual(p.errors, []);
});

test('saving, Preview and Style count only while their step is open, and turning the guide off hides every mark', async () => {
  const p = await open(FIRST); await p.fill('.typing', PAGE); await p.click('[data-do=preview]'); await p.click('[data-do=preview]'); await Promise.all([p.waitForEvent('download'), p.click('[data-do=save]')]); await step(p, 5); assert.equal((await sees(p))[2], '000');
  await step(p, 4); assert.equal((await sees(p))[0], 'ring'); await p.click('[data-do=guide]'); assert.equal((await sees(p))[0], ''); await p.fill('.typing', PAGE.split('\n').slice(0, 2).join('\n')); await step(p, 4); assert.equal((await sees(p))[0], ''); await p.click('[data-do=guide]'); assert.equal((await sees(p))[0], 'ring'); assert.deepEqual(p.errors, []);
});

test('A slip in their code: the panel says which, the ring moves to it, and Hint can show the line put right', async () => {
  const p = await open(FIRST), type = async (html) => { await p.fill('.typing', ''); await p.focus('.typing'); await p.keyboard.insertText(html); }, slip = () => p.textContent('.to-go'), lit = (name) => p.evaluate((n) => [...(CSS.highlights.get(n) || [])].map(String), name);
  await type('<h1>Biscuit</h2>'); await p.waitForTimeout(1300); assert.match(await slip(), /^Line 10: This starts as <h1> but ends with <\/h2>/, 'at the first pause: it can’t be half typed'); assert.equal(await p.textContent('.guide-says'), 'Make this </h1>');
  await p.click('[data-do=hint]'); assert.equal(await p.locator('.fix-line').count(), 0); await p.click('[data-do=show-me]'); assert.deepEqual(await p.locator('.fix-line code').allTextContents(), ['<h1>Biscuit</h2>', '<h1>Biscuit</h1>']); assert.equal(await p.inputValue('.typing'), '<h1>Biscuit</h2>', 'theirs to change'); assert.deepEqual(await lit('tag-alone'), ['<h1>', '</h2>']);
  await type('<h1>Biscuit</h1>'); assert.equal((await sees(p))[3], DONE); assert.equal(await p.locator('.hints').count(), 0); assert.deepEqual(await lit('tag-alone'), []); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200); assert.deepEqual(await lit('tag-pair'), ['</h1>', '<h1>'].sort());
  await next(p); await type('<h1>Biscuit<p>He is lazy.</p></h1>'); await p.waitForTimeout(1300); assert.match(await slip(), /can’t go inside a heading/, 'a sentence in the heading isn’t done');
  await type('<h1>Biscuit</h1>\nHe is lazy.'); await p.waitForTimeout(1300); assert.doesNotMatch(await slip(), /inside a tag/, 'they may not have finished'); await p.waitForTimeout(2700); assert.match(await slip(), /write <p>He is lazy\.<\/p>/);
  await p.fill('.typing', '<hl>x</hl>'); assert.deepEqual(await p.locator('.yours .c-wrong').allTextContents(), ['<hl', '</hl']); assert.deepEqual(p.errors, []); await p.context().close();
});

test('Steps in any order: a skipped list doesn’t stop the next one, and a step that needs earlier work says so, with a way back', async () => {
  const p = await open(FIRST), at = (i) => p.locator('.dots button').nth(i).click(), dots = () => p.$$eval('.dots button', (l) => l.map((b) => +b.classList.contains('ok')).join('')), left = () => p.textContent('.to-go'), type = (t) => p.fill('.typing', t);
  await type('<h1>Biscuit</h1>'); await sees(p); await at(4); assert.match(await p.textContent('.bring'), /needs a sentence under your heading/); assert.equal((await sees(p))[0], '', 'nothing pointed at until it’s there'); assert.equal(await p.isDisabled('[data-do=step-next]'), false);
  await p.click('[data-do=uses-step]'); assert.equal(await p.textContent('.step h2'), 'Add a sentence'); await add(p, '\n<p>He is lazy.</p>'); assert.equal((await sees(p))[3], DONE);
  await at(4); assert.equal(await p.locator('.bring').count(), 0); await type('<h1>Biscuit\n<p>He is lazy.</p>'); await sees(p); assert.match(await messages(p), /answer the question/); await p.click('[data-do=ask-0]'); assert.match(await messages(p), /<h1> is never closed/);
  await p.click('[data-do=where-here]'); assert.equal(await p.isVisible('.typing'), true, 'without leaving the code'); assert.match(await messages(p), /suggestion/); assert.ok(await p.locator('.spot').count() > 0);
  await type('<h1>Biscuit</h1>\n<p>He is lazy.</p>'); assert.equal((await sees(p))[3], DONE); assert.equal(await dots(), '110010', 'the two that were skipped aren’t ticked');
  // The tag already gone when they get there, and a list that isn't right yet
  const q = await open(FIRST); await q.fill('.typing', '<h1>Biscuit\n<p>He is lazy.</p>'); await q.waitForTimeout(900); assert.match(await messages(q), /never closed/, 'nothing is held back in other steps'); await q.locator('.dots button').nth(4).click(); assert.equal((await sees(q))[2], '100'); assert.equal(await q.locator('.ask').count(), 1);
  await q.locator('.dots button').nth(3).click(); await q.fill('.typing', PAGE.replace('Runs</li>', 'Runs')); assert.match((await sees(q))[3], /needs its end tag, <\/li>/); await q.fill('.typing', PAGE); assert.equal((await sees(q))[3], DONE);
  await q.fill('.typing', PAGE.replace('Runs</li>', 'Runs')); await q.evaluate(() => document.activeElement.blur()); await sees(q, 4000); assert.match(await q.textContent('.to-go'), /needs its end tag/, 'not done any more, as it’s still open'); await q.fill('.typing', PAGE); await sees(q); await next(q); await q.locator('.dots button').nth(3).click(); await q.fill('.typing', PAGE.replace('Runs</li>', 'Runs')); await sees(q, 4500); assert.equal(await q.textContent('.to-go'), 'You finished this step, but line 16 needs fixing now.'); await q.click('[data-do=hint]'); assert.match(await q.textContent('.hints'), /add <\/li>/);
  assert.deepEqual([...p.errors, ...q.errors], []); await p.context().close(); await q.context().close();
});

test('Done is live while the step is open, half a line never counts, and a double-click on Next goes on once', async () => {
  const p = await open(FIRST), left = () => p.textContent('.to-go'), title = () => p.textContent('.step h2'), T = '<h1>A</h1>\n<p>b</p>';
  await p.locator('[data-do=step-next]').dblclick(); assert.equal(await title(), 'Add a sentence'); await p.waitForTimeout(450); await p.fill('.typing', T); assert.equal((await sees(p))[3], DONE); await next(p); assert.equal(await title(), 'Add a picture');
  await p.focus('.typing'); await p.keyboard.press('Control+End'); await p.keyboard.type('\n<img src="ima'); await p.waitForTimeout(1200); assert.doesNotMatch(await left(), /Done|finished/); await p.keyboard.type('ges/rivr.svg" alt="Water">'); await p.waitForTimeout(1200); assert.doesNotMatch(await left(), /Done/, 'a picture that isn’t there');
  await p.waitForTimeout(2600); assert.match(await left(), /Did you mean images\/river\.svg/); await p.fill('.typing', T + '\n<img src="images/river.svg" alt="">'); assert.match((await sees(p))[3], /what your picture shows/); await p.fill('.typing', T + '\n<img src="images/river.svg" alt="Water">'); assert.equal((await sees(p))[3], DONE);
  await p.fill('.typing', T + '\n<img src="images/rive.svg" alt="Water">'); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(1500); assert.match(await left(), /^Line 12: /, 'broken while it’s open: not done'); await p.fill('.typing', T + '\n<img src="images/river.svg" alt="Water">'); assert.equal((await sees(p))[3], DONE);
  await next(p); await p.fill('.typing', T); await p.waitForTimeout(900); assert.equal(await p.locator('.dots .ok').count(), 3, 'kept once they’ve gone on'); assert.deepEqual(p.errors, []); await p.context().close();
});
test('End tags: typed by hand for the first two, then added, and never twice or put back', async () => {
  const p = await open(FIRST), html = () => p.inputValue('.typing'), key = (k) => p.keyboard.press(k), type = (t) => p.keyboard.type(t); await p.focus('.typing');
  await type('<h1>A'); assert.equal(await html(), '<h1>A', 'theirs to type'); await type('</h1>'); await p.locator('.dots button').nth(3).click(); await p.focus('.typing'); await key('Control+End');
  await type('\n<ul>'); assert.equal(await html(), '<h1>A</h1>\n<ul></ul>'); await key('Enter'); await type('<li>One'); await key('Enter'); await type('<li>Two</li>'); await key('Enter'); await type('<li>Three'); assert.equal(await html(), '<h1>A</h1>\n<ul>\n  <li>One</li>\n  <li>Two</li>\n  <li>Three</li>\n</ul>'); assert.equal((await sees(p))[3], DONE);
  await key('ArrowDown'); await key('End'); await type('\n<p>x</p>'); assert.match(await html(), /\n<p>x<\/p>$/, 'typed as well: only one'); await key('Backspace'); await key('Backspace'); await key('Backspace'); await key('Backspace'); await type('y'); assert.match(await html(), /<p>xy$/, 'one they delete stays away');
  await key('Enter'); await type('<img src="images/river.svg" alt="x"><br>'); assert.match(await html(), /<br>$/); await p.click('[data-do=undo]'); await p.click('[data-do=options]'); await p.click('[data-do=end-tags]'); await p.focus('.typing'); await key('Control+End'); await type('<p>'); assert.match(await html(), /<p>$/, 'off in Options');
  assert.equal(await p.isVisible('[data-do=choose-image-full]'), true); assert.deepEqual(p.errors, []); await p.context().close();
});
