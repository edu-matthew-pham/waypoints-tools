// Summary note after turning a typed page into parts (src/ui/convert-note.js).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const STYLE = readFileSync(fileURLToPath(new URL('../../src/style.css', import.meta.url)), 'utf8');
const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const TOOL = 'http://127.0.0.1:8127/site-builder/';
const F = '```';
const makeLesson = (extra = '') => JSON.stringify({
  title: 'Demo',
  files: {
    'lesson.md': `---\ntitle: Demo\n---\n\n## Write\n\n${F}step\ntool: { name: site-builder, starter: page.html#s${extra} }\n${F}\n\nType here.\n`,
    'page.html': '<!-- region: s -->\n<h1>Hello</h1>\n<p>World</p>\n<!-- endregion -->',
  },
});
const out = await build({
  entryPoints: [fileURLToPath(new URL('../../src/ui/convert-note.js', import.meta.url))],
  bundle: true, format: 'iife', globalName: 'CN', write: false,
});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function mount(report) {
  const p = await browser.newPage({ viewport: { width: 320, height: 600 } });
  await p.setContent(`<!DOCTYPE html><html><head><style>${STYLE}</style></head><body><section class="right"><div class="props"></div></section></body></html>`);
  await p.addScriptTag({ content: out.outputFiles[0].text });
  await p.evaluate((rep) => {
    const s = document.createElement('style');
    s.textContent = CN.CONVERT_NOTE_CSS;
    document.head.append(s);
    window.events = [];
    const note = CN.convertNote(rep, {
      onPick: (id) => window.events.push(['pick', id]),
      onBack: () => window.events.push(['back']),
      onDismiss: () => { window.events.push(['dismiss']); note.remove(); },
    });
    document.querySelector('.props').append(note);
  }, report);
  return p;
}

test('shows kept Custom HTML items, mistakes, pictures needing alt text, and wires Pick / Back / Dismiss', async () => {
  const p = await mount({
    fromName: 'Home',
    parts: 4,
    kept: [
      { id: 'h1', line: 2, tag: 'h1', reason: 'has its own class (.big-title)', mistake: false },
      { id: 'h2', line: 6, tag: 'h2', reason: 'This <h2> tag was opened but never closed.', mistake: true },
    ],
    needsAlt: [
      { id: 'img1', line: 9, picture: 'forest' },
    ],
  });

  const text = await p.textContent('.convert-note');
  assert.match(text, /Turned Home into parts\./);
  assert.match(text, /Home is still here/);
  assert.match(text, /isn’t in the navbar’s menu yet/);
  assert.match(text, /2 bits stayed as Custom HTML/);
  assert.match(text, /\.big-title/);
  assert.match(text, /never closed/);
  assert.match(text, /Fix a mistake on Home/);
  assert.match(text, /1 picture needs a description/);
  assert.equal(await p.locator('.convert-mistake').count(), 1);

  await p.click('[data-pick-part=h1]');
  await p.click('[data-pick-part=img1]');
  await p.click('[data-do=convert-back]');
  await p.click('[data-do=convert-dismiss]');
  assert.deepEqual(await p.evaluate(() => window.events), [['pick', 'h1'], ['pick', 'img1'], ['back'], ['dismiss']]);
  assert.equal(await p.locator('.convert-note').count(), 0);
  await p.close();
});

test('shows a clean message when everything matched with nothing left over', async () => {
  const p = await mount({ fromName: 'Home', parts: 5, kept: [], needsAlt: [] });
  const text = await p.textContent('.convert-note');
  assert.match(text, /everything matched/);
  assert.match(text, /isn’t in the navbar’s menu yet/);
  assert.equal(await p.locator('.convert-list').count(), 0);
  assert.equal(await p.locator('[data-do=convert-back]').textContent(), 'Go back to Home');
  assert.equal(await p.locator('[data-do=convert-dismiss]').isVisible(), true);
  await p.close();
});

test('says clearly when nothing matched Site Builder parts', async () => {
  const p = await mount({
    fromName: 'Copied',
    parts: 0,
    kept: [{ id: 'h1', line: 1, tag: 'header', reason: 'no matching part', mistake: false }],
    needsAlt: [],
  });
  const text = await p.textContent('.convert-note');
  assert.match(text, /None of Copied matched Site Builder’s parts/);
  assert.match(text, /1 bit stayed as Custom HTML/);
  await p.close();
});

async function openApp(url = TOOL, source = makeLesson()) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } });
  await ctx.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await ctx.route('https://tutorials.learningwaypoints.com/**', (r) =>
    r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: source }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(url);
  return { ctx, p };
}

test('end-to-end: Turn into parts button, note, menu exclusion, Go back, Dismiss, and one-step Undo', async () => {
  const { ctx, p } = await openApp();
  // Not shown on a built page
  assert.equal(await p.locator('[data-do=turn-into-parts]').count(), 0);

  // Switch to a typed page with a mix of convertible parts, a custom class, and a missing alt
  await p.click('[data-do=write]');
  assert.equal(await p.isVisible('[data-do=turn-into-parts]'), true);
  const typed = '<section class="hero">\n  <h1 class="big">Club</h1>\n  <p>Welcome!</p>\n</section>\n<img src="images/forest.svg">';
  await p.fill('.typing', typed);
  await p.click('[data-do=turn-into-parts]');

  // New built page opens beside Home, out of the menu, with the summary note
  assert.equal(await p.locator('nav [data-page]').count(), 2);
  assert.equal(await p.locator('nav [data-page][aria-current=page]').textContent(), 'Home (parts)');
  assert.equal(await p.isVisible('.convert-note'), true);
  assert.match(await p.textContent('.convert-note'), /1 bit stayed as Custom HTML/);
  assert.match(await p.textContent('.convert-note'), /\.big/);
  assert.match(await p.textContent('.convert-note'), /1 picture needs a description/);

  // New page has menu: false in the saved project, and Home is untouched
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('site-builder.project')));
  assert.equal(saved.pages[0].html, typed, 'typed page is untouched');
  assert.equal(saved.pages[1].menu, false, 'new page is left out of the menu');

  // Clicking an item in the note picks that node in the outline
  await p.locator('.convert-note [data-list=needs-alt] button').click();
  assert.equal(await p.locator('.props h2').textContent(), 'Image');

  // Return to This page, test Go back and Dismiss
  await p.click('[data-settings=page]');
  await p.click('[data-do=convert-back]');
  assert.equal(await p.locator('nav [data-page][aria-current=page]').textContent(), 'Home');
  await p.locator('nav [data-page]').nth(1).click();
  await p.click('[data-do=convert-dismiss]');
  assert.equal(await p.locator('.convert-note').count(), 0);

  // One Undo removes the new page and returns to Home in a single step
  await p.click('[data-do=undo]');
  assert.equal(await p.locator('nav [data-page]').count(), 1);
  assert.equal(await p.locator('nav [data-page][aria-current=page]').textContent(), 'Home');
  assert.equal(await p.inputValue('.typing'), typed);
  assert.deepEqual(p.errors, []);
  await ctx.close();
});

test('end-to-end: hidden in lessons by default, shown when a lesson asks for turnIntoParts: true', async () => {
  const { ctx: c1, p: p1 } = await openApp(TOOL + '?lesson=code/site-builder/demo', makeLesson());
  await p1.waitForSelector('.step h2');
  await p1.click('[data-do=fold-step]'); // show right panel if needed on narrow screens
  assert.equal(await p1.locator('[data-do=turn-into-parts]').count(), 0, 'hidden in a normal lesson');
  assert.deepEqual(p1.errors, []);
  await c1.close();

  const { ctx: c2, p: p2 } = await openApp(TOOL + '?lesson=code/site-builder/demo-on', makeLesson(', turnIntoParts: true'));
  await p2.waitForSelector('.step h2');
  await p2.click('[data-do=fold-step]');
  assert.equal(await p2.isVisible('[data-do=turn-into-parts]'), true, 'shown when lesson sets turnIntoParts: true');
  assert.deepEqual(p2.errors, []);
  await c2.close();
});
