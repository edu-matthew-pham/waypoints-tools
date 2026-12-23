// Accessibility tips in the Outline strip and Settings, plus Hide and the Options toggle.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8133/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(URL_);
  return p;
}

test('a clean page stays quiet; all four tips appear, jump to their part, show inline in Settings, and clear as fixed', async () => {
  const p = await open();
  await p.click('[data-do=example]');
  assert.equal(await p.isVisible('.tips-bar'), false, 'example site has no tips');
  assert.equal(await p.locator('.prop-tip').count(), 0);

  // Create a fresh page with all four kinds of tip
  await p.click('[data-do=add-page]');
  await p.keyboard.type('Tips');
  await p.keyboard.press('Enter');

  // 1. Skipped heading level (Level 1 -> Level 3)
  await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape');
  await p.selectOption('.props [name=level]', '1');
  await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape');
  await p.selectOption('.props [name=level]', '3');

  // 2. Link with no words
  await p.click('.tile[data-add=link]'); await p.keyboard.press('Escape');
  await p.fill('.props [name=text]', '');

  // 3. Picture with no description
  await p.click('.tile[data-add=image]');
  await p.fill('.props [name=alt]', '');

  // 4. Form with an unlabelled box
  await p.click('.tile[data-add=form]');
  await p.locator('.props .form-ed-row input[type=text]').first().fill('');

  assert.equal(await p.isVisible('.tips-bar'), true);
  assert.equal(await p.locator('.tips-list button').count(), 4);
  assert.deepEqual(
    await p.$$eval('.tips-list button', (l) => l.map((b) => b.dataset.tipKind)),
    ['heading-level', 'link-text', 'image-alt', 'form-label'],
  );

  // Clicking a tip selects its part, focuses the matching Settings box, and shows the inline tip
  await p.click('.tips-list [data-tip-kind=link-text]');
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('name')), 'text');
  assert.match(await p.textContent('.prop-tip'), /Add words to this link/);
  // Fixing it clears the inline tip live while still focused in Settings
  await p.fill('.props [name=text]', 'More info');
  assert.equal(await p.locator('.prop-tip').count(), 0);
  assert.equal(await p.locator('.tips-list button').count(), 3);

  // Keyboard activation (Enter) on a tip focuses its matching Settings box too
  await p.focus('.tips-list [data-tip-kind=heading-level]');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('name')), 'level');
  assert.match(await p.textContent('.prop-tip'), /Use Level 2/);
  await p.selectOption('.props [name=level]', '2');
  assert.equal(await p.locator('.tips-list button').count(), 2);

  // Fix image alt by marking decorative (focus lands in alt box first)
  await p.click('.tips-list [data-tip-kind=image-alt]');
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('name')), 'alt');
  assert.match(await p.textContent('.prop-tip'), /Just decoration/);
  await p.check('.props [name=decorative]');
  assert.equal(await p.locator('.tips-list button').count(), 1);

  // Fix form label -> focuses the blank field label box, and strip hides once fixed
  await p.focus('.tips-list [data-tip-kind=form-label]');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Field 1 label');
  assert.match(await p.textContent('.prop-tip'), /Add a label to box 1/);
  await p.locator('.props .form-ed-row input[type=text]').first().fill('Your name');
  assert.equal(await p.isVisible('.tips-bar'), false);
  assert.equal(await p.locator('.prop-tip').count(), 0);
  assert.ok((await p.locator('.top').boundingBox()).height < 62, 'top bar stays one line');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Hide turns tips off, persists across reload, and Options turns them back on', async () => {
  const p = await open();
  await p.click('.tile[data-add=link]'); await p.keyboard.press('Escape');
  await p.fill('.props [name=text]', '');
  assert.equal(await p.isVisible('.tips-bar'), true);
  assert.equal(await p.locator('.prop-tip').count(), 1);

  await p.click('[data-do=hide-tips]');
  assert.equal(await p.isVisible('.tips-bar'), false);
  assert.equal(await p.locator('.prop-tip').count(), 0);
  assert.match(await p.textContent('[role=status]'), /Tips hidden\. Turn them back on in Options\./);

  await p.reload();
  assert.equal(await p.isVisible('.tips-bar'), false, 'stays hidden after reload');

  await p.click('[data-do=options]');
  assert.equal(await p.getAttribute('[data-do=toggle-tips]', 'aria-checked'), 'false');
  await p.click('[data-do=toggle-tips]');
  assert.equal(await p.isVisible('.tips-bar'), true, 'back on from Options');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('tips are hidden during lessons by default, and shown when a lesson sets tips: true', async () => {
  const makeLesson = (extra = '') => JSON.stringify({
    title: 'Try tips',
    files: {
      'lesson.md': `---\ntitle: Try tips\n---\n\n## Build\n\n\`\`\`step\ntool: { name: site-builder${extra} }\n\`\`\`\n\nAdd a link.\n`,
    },
  });
  for (const [label, extra, expected] of [['default lesson', '', false], ['lesson with tips: true', ', tips: true', true]]) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } });
    await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
    await ctx.route('https://tutorials.learningwaypoints.com/**', (r) =>
      r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: makeLesson(extra) }));
    const p = await ctx.newPage();
    p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
    await p.goto(URL_ + '?lesson=code/site-builder/try-tips');
    await p.waitForSelector('.step h2');
    await p.click('.tile[data-add=link]'); await p.keyboard.press('Escape');
    await p.fill('.props [name=text]', '');
    assert.equal(await p.isVisible('.tips-bar'), expected, label + ' strip');
    assert.equal(await p.locator('.prop-tip').count(), expected ? 1 : 0, label + ' inline tip');
    assert.deepEqual(p.errors, []);
    await ctx.close();
  }
});

test('activating a tip inside a folded card unfolds it in the outline and focuses its Settings box', async () => {
  const p = await open();
  await p.click('.tile[data-add=cards]');
  // Open all, clear alt on first card's image, then fold all again
  await p.click('[data-do=fold-all]');
  await p.locator('.tree [data-tag=img]').first().click();
  await p.fill('.props [name=alt]', '');
  await p.click('[data-do=fold-all]');
  assert.equal(await p.locator('.tree [data-tag=img]').count(), 0, 'image is folded away');

  await p.click('.tips-list [data-tip-kind=image-alt]');
  assert.ok((await p.locator('.tree [data-tag=img]').count()) >= 1, 'card unfolded in outline');
  assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('name')), 'alt', 'cursor is in Description box');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
