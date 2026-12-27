// A pretend student in A button that changes the page (a copy of it, with the site it opens): the first lesson that uses page events.
// They run one, find the CSS behind its class, change that, then add an event of their own.
import test, { after } from 'node:test';
import { pickTarget } from './pick-target.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const HTML = read('../../index.html'), LESSON = read('../lessons/button-changes-page.md'), SITE = read('../lessons/button-changes-page.site.json');
const TOOL = 'http://127.0.0.1:8127/site-builder/', REPO = 'https://raw.githubusercontent.com/edu-matthew-pham/waypoints-tutorials/main/content/code/site-builder/button/';
const DONE = 'Done. Press Next when you’re ready.';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(lesson = LESSON) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 650 } });
  await context.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await context.route(REPO + '**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: r.request().url().includes('starter.site.json') ? SITE : lesson }));
  const p = await context.newPage();
  p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(TOOL + '?tutorial=' + REPO + 'lesson.md'); await p.waitForSelector('.step .dots');
  return p;
}
const says = async (p) => { await p.waitForTimeout(1200); return p.textContent('.to-go'); };
const mark = (p) => p.evaluate(() => { const s = document.querySelector('.guide-says'); return s.hidden ? '' : s.textContent; });
const next = async (p) => { await p.waitForTimeout(450); await p.click('[data-do=step-next]'); };
const press = (p, words) => p.frameLocator('iframe[title="Preview of your page"]').locator('button.button', { hasText: words }).click();
async function addEvent(p, label, name, part) {
  await p.click('[data-do=add-event]');
  await p.getByLabel('Words on the button').fill(label);
  await pickTarget(p, 'What to change', { name: part });
  await p.getByLabel('Action', { exact: true }).selectOption({ label: 'Add class' });
  await p.getByLabel('Class', { exact: true }).fill(name);
  await p.click('[data-do=save-event]');
}

test('they run an event, find its CSS, change it, and add an event of their own', async () => {
  const p = await open();
  // 1. Press the button
  assert.match(await says(p), /Open Events/); assert.equal(await mark(p), 'Open Events');
  await p.click('[data-workspace=behaviour]');
  assert.match(await says(p), /^1 of 3 done/); assert.equal(await mark(p), 'Press this button');
  await press(p, 'Highlight what to bring');
  assert.match(await says(p), /Choose an answer/);
  await p.click('[data-do=ask-1]'); assert.equal(await says(p), DONE);
  // 2. Find where the gold comes from
  await next(p); assert.match(await says(p), /press highlight/); assert.equal(await mark(p), 'Press highlight');
  await p.click('.class-chips [data-class=highlight]'); assert.match(await says(p), /Choose an answer/);
  await p.click('[data-do=behaviour-restart]'); await p.waitForTimeout(300); assert.match(await p.textContent('.class-counts'), /0 parts have it/);
  await press(p, 'Highlight what to bring'); await p.waitForTimeout(300); assert.match(await p.textContent('.class-counts'), /1 part has it/);
  await p.click('[data-do=ask-1]'); assert.equal(await says(p), DONE);
  // 3. Change the look
  await next(p); await says(p); assert.equal(await mark(p), 'Find gold here');
  await p.click('.class-card button');
  const css = p.locator('.css-wide textarea'), was = await css.inputValue();
  await css.fill(''); assert.match(await says(p), /change gold/, 'taking the rule away isn’t changing it');
  await css.fill(was.replace('gold', 'lightgreen')); assert.match(await says(p), /^1 of 3 done\. Choose an answer/);
  await p.click('[data-do=ask-2]'); assert.match(await says(p), /^2 of 3 done/); assert.equal(await mark(p), 'Now try the button');
  await p.click('[data-workspace=behaviour]'); await press(p, 'Highlight what to bring'); assert.equal(await says(p), DONE);
  // 4. Make your own button. Another class, or the wrong kind of part, isn't what was asked for
  await next(p); await says(p); assert.equal(await mark(p), 'Add an event');
  await addEvent(p, 'Highlight where to meet', 'heighlight', 'Where to meet'); assert.match(await says(p), /^Press \+ Add event/);
  await p.click('[data-do=undo]'); await addEvent(p, 'Highlight where to meet', 'highlight', 'Where to meet');
  assert.match(await says(p), /^3 of 5 done\. Press your new button/);
  await press(p, 'Highlight where to meet'); assert.match(await says(p), /Choose an answer/);
  await p.click('[data-do=ask-0]'); assert.equal(await says(p), DONE);
  assert.deepEqual(p.errors, []);
});
test('the lesson, the events and the page sit side by side, whichever side the lesson is on', async () => {
  const p = await open(); await p.click('[data-workspace=behaviour]');
  for (const side of ['left', 'right']) {
    const at = await p.evaluate(() => ['.step', '.behaviour-panel', '.sheet'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.right]; }).sort((a, b) => a[0] - b[0]));
    assert.ok(at[0][1] <= at[1][0] + 1 && at[1][1] <= at[2][0] + 1, `${side}: ${JSON.stringify(at)}`);
    await p.click('[data-do=swap-side]');
  }
});
test('a lesson that doesn’t say events: true has no new events', async () => {
  const p = await open(LESSON.replace(/^ {2}events: true\n/m, ''));
  assert.equal(await p.locator('[data-workspace=behaviour]').isVisible(), false);
  await p.click('[data-do=options]'); await p.click('[data-do=toggle-behaviour]');
  assert.equal(await p.locator('.behaviour-row').count(), 1); assert.equal(await p.locator('[data-do=add-event]').count(), 0);
});
