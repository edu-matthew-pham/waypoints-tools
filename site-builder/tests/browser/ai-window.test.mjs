// Create with text / AI, end to end: where it shows, the prompt, a reply with mistakes, the page pictures, and making the site.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromCreate, setReading } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromStarter } from '../../src/core/starters.js';
import { siteText } from '../../src/core/site-text.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), TOOL = 'http://127.0.0.1:8143/site-builder/', F = '```';
const lesson = JSON.stringify({ files: { 'lesson.md': `---\ntitle: Demo\n---\n\n## Build\n\n${F}step\ntool: site-builder\n${F}\n\nBuild.\n` } });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function start(url = TOOL, { width = 1366, height = 650 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route('**', (r) => (r.request().url().startsWith(TOOL) ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: lesson })));
  const p = await ctx.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(url); return p;
}
const clip = (p) => p.evaluate(() => navigator.clipboard.readText()), reply = '[name=ai-reply]', site = siteText(fromStarter('small-business'));
const h1 = (p) => p.frameLocator('iframe[title="Preview of your page"]').locator('h1').textContent();

test('AI is in Create at Everything only; elsewhere, in a lesson and on a locked link, there’s only Templates', async () => {
  const p = await start(), has = async (q) => [await q.isVisible('[data-do=create]'), await q.locator('.top > [data-do=templates]').count()];
  assert.deepEqual(await has(p), [true, 0]); await p.selectOption('[data-do=set]', '3'); assert.deepEqual(await has(p), [false, 1]); await p.click('[data-do=templates]'); assert.equal(await p.locator('.template').count(), 6); await p.keyboard.press('Escape'); await p.selectOption('[data-do=set]', '4'); assert.deepEqual(await has(p), [true, 0]);
  assert.deepEqual(await has(await start(TOOL + '?level=4&lock=1')), [false, 1]); const l = await start(TOOL + '?lesson=code/site-builder/demo'); await l.waitForSelector('.step .dots'); assert.deepEqual(await has(l), [false, 1]); assert.deepEqual([...p.errors, ...l.errors], []);
});

test('copy the prompt, paste a reply with mistakes, copy the errors, fix it, look, and make it', async () => {
  const p = await start(); await p.click('[data-do=example]'); await p.click('.tile[data-add=heading]'); await p.keyboard.press('Escape'); await fromCreate(p, 'ai');
  await p.fill('[name=ai-what]', 'A shop for honey'); await p.fill('[name=ai-who]', 'People who like toast'); await p.selectOption('[name=ai-style]', 'editorial'); await p.click('[data-do=ai-copy]'); await p.waitForFunction(() => document.querySelector('[data-do=ai-copy]').textContent === 'Copied');
  const prompt = await clip(p); for (const words of ['A shop for honey', 'People who like toast', 'Style: Editorial', '# Site Night Sky Club']) assert.ok(prompt.includes(words), words);
  await p.click('.ai summary'); await p.waitForFunction(() => document.querySelector('.ai details textarea').value); assert.equal(await p.inputValue('.ai details textarea'), prompt);
  await p.click('[data-do=ai-next]'); assert.match(await p.textContent('.ai'), /The site you have now goes into Recent/); await p.click('[data-do=ai-read]'); assert.match(await p.textContent('.ai-found'), /Paste the reply/);
  await p.fill(reply, `Here you go!\n\n${F}text\n${site.replace('Button to shop', 'Buton to shop').replace('Image river', 'Image bees')}${F}`); assert.equal(await p.isDisabled('[data-do=ai-make]'), true); await p.click('[data-do=ai-read]');
  assert.match(await p.textContent('.ai-bad'), /^2 lines can’t be read yet/); assert.match(await p.textContent('.ai-found li >> nth=0'), /There’s no part called Buton\. Did you mean Button\?/); assert.equal(await p.isDisabled('[data-do=ai-make]'), true); assert.equal(await p.isVisible('.ai-note'), true);
  await p.click('.ai-found li button >> nth=0'); assert.equal(await p.$eval(reply, (t) => t.value.slice(t.selectionStart, t.selectionEnd).trim()), '- Buton to shop.html: See the shop');
  await p.click('[data-do=ai-errors]'); await p.waitForFunction(() => document.querySelector('[data-do=ai-errors]').textContent === 'Copied'); assert.match(await clip(p), /couldn't read these lines[\s\S]*- Buton to shop[\s\S]*- Image bees/);
  await p.fill(reply, site.replace('shop.html#candles', 'shop.html#wax')); assert.equal(await p.locator('.ai-found li').count(), 0, 'typing clears what was found'); await p.click('[data-do=ai-read]');
  assert.match(await p.textContent('.ai-ok'), /Ready: “Hill Road Honey”, with 3 pages/); assert.deepEqual(await p.$$eval('.ai-pages figcaption', (l) => l.map((x) => x.textContent)), ['Home', 'Shop', 'Visit']); assert.equal(await p.frameLocator('.ai-pages iframe >> nth=1').locator('h1').textContent(), 'Shop'); assert.match(await p.textContent('.ai-found li.note'), /Nothing on shop\.html has the id wax/);
  const [drawn, frame] = await p.$eval('.ai-pages .thumb-page', (b) => [b.firstChild.getBoundingClientRect().width, b.clientWidth]); assert.ok(Math.abs(drawn - frame) < 2, `the page fills its frame: ${drawn} in ${frame}`); assert.ok(await p.$eval('.ai-pages .thumb-page', (b) => b.firstChild.getBoundingClientRect().height >= b.clientHeight), 'to the bottom as well');
  await p.click('[data-do=ai-make]'); assert.equal(await p.isVisible('.window.ai'), false); assert.match(await h1(p), /Honey from ten hives/); assert.match(await p.textContent('.message'), /Made Hill Road Honey\. The site you had is in Recent/); assert.equal(await p.inputValue('.site-name'), 'Hill Road Honey');
  await p.click('[data-do=undo]'); assert.match(await h1(p), /Bush Club/); assert.deepEqual(p.errors, []);
});

test('Include page events: the CSS comes with it, the prompt has events, and a reply with them makes a working page', async () => {
  const p = await start(); await fromCreate(p, 'ai');
  const css = '[name=ai-include-css]', events = '[name=ai-include-events]';
  await p.check(events); assert.deepEqual([await p.isChecked(css), await p.isDisabled(css)], [true, true]);
  await p.uncheck(events); assert.deepEqual([await p.isChecked(css), await p.isDisabled(css)], [false, false]);
  await p.check(events); await p.click('[data-do=ai-copy]');
  const prompt = await clip(p); assert.match(prompt, /Page events \(/); assert.match(prompt, /@classes:/);
  await p.click('[data-do=ai-next]'); await p.fill(reply, `${F}text\n# Site Hi\n- event text: 3\n# Page Home\n- Action button, id more-button: More\n- Text section, id more\n  - Paragraph: Here it is.\n\n## more-button clicked\n- Toggle more\n${F}`);
  await p.click('[data-do=ai-read]'); assert.match(await p.textContent('.ai-ok'), /with 1 page and 1 event\./);
  await p.click('[data-do=ai-make]'); assert.equal(await p.isVisible('.window.ai'), false); assert.deepEqual(p.errors, []);
});

test('nothing pasted can run or get out of its place', async () => {
  const p = await start(); await fromCreate(p, 'ai'); await p.click('[data-do=ai-tab-2]');
  await p.fill(reply, '# Site <img src=x onerror="window.bad=1">\n# Page <b>Home</b>\n- Heading 1: <script>window.bad=1</script>\n- Link to javascript:window.bad=1: Go'); await p.click('[data-do=ai-read]'); assert.match(await p.textContent('.ai-ok'), /<img src=x/); await p.click('[data-do=ai-make]');
  assert.equal(await h1(p), '<script>window.bad=1</script>'); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => window.bad), undefined); assert.equal(await p.locator('.window img').count(), 0); assert.deepEqual(p.errors, []);
});

test('its buttons can always be reached, on a small screen with larger text, and by keyboard', async () => {
  for (const [width, height] of [[1280, 600], [820, 1100], [390, 780]]) {
    const p = await start(TOOL, { width, height }); await setReading(p, 'large'); await fromCreate(p, 'ai');
    for (const which of ['copy', 'read']) { if (which === 'read') { await p.click('[data-do=ai-tab-2]'); await p.fill(reply, site); await p.click('[data-do=ai-read]'); } const b = await p.locator(which === 'read' ? '[data-do=ai-make]' : '[data-do=ai-copy]').boundingBox(); assert.ok(b.y + b.height <= height && b.x + b.width <= width, `${width} ${which} ${JSON.stringify(b)}`); assert.ok(await p.$eval('.window.ai', (w) => w.scrollWidth <= w.clientWidth), `${width} sideways`); }
    await p.focus('[data-do=ai-tab-2]'); await p.keyboard.press('ArrowLeft'); assert.equal(await p.isVisible('[name=ai-what]'), true); await p.keyboard.press('Escape'); assert.equal(await p.isVisible('.window.ai'), false); assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'create'); assert.deepEqual(p.errors, []); await p.context().close();
  }
});
