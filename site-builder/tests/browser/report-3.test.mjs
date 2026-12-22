// What the third test report found: sites lost from Recent or moved into a lesson, Preview beside a lesson, and typing on the page.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8'), TOOL = 'http://127.0.0.1:8133/site-builder/', PLANTS = TOOL + '?lesson=code/site-builder/plants', EMPTY = TOOL + '?lesson=code/site-builder/empty';
const lesson = (title, tool) => JSON.stringify({ files: { 'lesson.md': `---\ntitle: "${title}"\n---\nHello.\n\n## Do it\n\n\`\`\`step\ntool: ${tool}\n\`\`\`\n\nChange the words.\n`, 'page.html': '<h1>A plant</h1>\n<p>Green.</p>' } });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
const start = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 } }), errors = [];
  await ctx.route('**', (r) => { const u = r.request().url(); return u.startsWith(TOOL) ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: /empty/.test(u) ? lesson('What’s inside?', 'site-builder') : lesson('Plants', '{ name: site-builder, starter: page.html }') }); });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); return { p, errors };
};
const go = async (p, url) => { await p.goto(url); await p.waitForSelector(url === TOOL ? '.tree' : '.step h2'); };
const recent = async (p) => { await p.click('[data-do=recent]'); const l = await p.$$eval('.menu:not([hidden]) button', (b) => b.map((x) => x.textContent.split(' · ')[0])); await p.keyboard.press('Escape'); return l; };
const heading = async (p, words) => { await p.click('.tile[data-add=heading]'); await p.keyboard.type(words); await p.keyboard.press('Escape'); };
const template = async (p, i) => { await p.click('[data-do=templates]'); await p.locator('.template button').nth(i).click(); };
const says = (p) => p.textContent('.message'), page = (p) => p.frameLocator('.sheet iframe').first(), words = (p, s) => page(p).locator(s).allTextContents();
const twice = async (p, sel) => { const f = await p.locator('.sheet iframe').first().boundingBox(), r = await page(p).locator(sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return [b.x + 20, b.y + b.height / 2]; }); await p.mouse.dblclick(f.x + r[0], f.y + r[1]); };

test('looking through every template, refreshing as they go, never pushes out their own site', async () => {
  const { p, errors } = await start(); await go(p, TOOL); await heading(p, 'My real work');
  for (let i = 0; i < 6; i++) { await template(p, i); if (i % 2) await go(p, TOOL); }
  for (let i = 0; i < 6; i++) await template(p, i % 2);
  assert.deepEqual(await recent(p), ['My siteMy real work']); assert.doesNotMatch(await says(p), /in Recent/);
  const hint = async () => { await p.click('[data-do=templates]'); const t = await p.textContent('.window .hint'); await p.click('[data-do=close-templates]'); return t; };
  assert.doesNotMatch(await hint(), /Recent/); await heading(p, 'Mine now'); assert.match(await hint(), /goes into Recent/); await template(p, 3); assert.match(await says(p), /The site you had is in Recent/); assert.equal((await recent(p)).length, 2); // changed, so it's theirs
  await p.click('[data-do=new]'); await p.click('[data-do=example]'); await p.click('[data-do=new]'); assert.equal((await recent(p)).length, 2);
  await p.click('[data-do=undo]'); assert.match((await words(p, 'h1'))[0], /Bush Club/); assert.deepEqual(errors, []);
});

test('a lesson has its own Recent, so their own sites stay out of it', async () => {
  const { p, errors } = await start(); await go(p, TOOL); await heading(p, 'My club'); await p.click('[data-do=new]'); await heading(p, 'Second');
  await go(p, PLANTS); assert.deepEqual(await recent(p), []); await p.click('[data-do=recent]'); assert.match(await p.textContent('.menu:not([hidden])'), /Nothing yet.*Only this lesson’s sites are here\. Your own are in Recent when you leave/); await p.keyboard.press('Escape');
  await p.fill('.typing', '<h1>Biscuit</h1>'); await p.click('[data-do=new]'); assert.deepEqual(await recent(p), ['PlantsBiscuit']);
  await p.click('.leave'); await p.waitForSelector('.tree'); assert.deepEqual(await words(p, 'h1'), ['Second']); assert.deepEqual(await recent(p), ['My siteMy club']);
  await go(p, PLANTS); await p.click('[data-do=recent]'); await p.click('.menu:not([hidden]) button'); await p.waitForFunction(() => document.querySelector('.typing')?.value.includes('Biscuit')); assert.deepEqual(errors, []);
});

test('a lesson’s site has its name, and New there says how to get its page back', async () => {
  const { p, errors } = await start(), name = () => p.inputValue('.top input'); await go(p, PLANTS); assert.equal(await name(), 'Plants');
  await p.click('[data-do=new]'); assert.match(await says(p), /^New site\. To get the lesson’s page back, press Undo or choose Start the lesson again\./); assert.equal(await name(), 'Plants');
  await p.click('[data-do=undo]'); assert.equal(await p.inputValue('.typing'), '<h1>A plant</h1>\n<p>Green.</p>');
  await p.click('[data-do=new]'); await go(p, PLANTS); assert.equal(await p.isVisible('.typing'), false); await p.click('[data-do=lesson-again]'); await p.click('[data-do=lesson-again]'); await p.waitForSelector('.typing'); assert.equal(await name(), 'Plants');
  const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => { delete window.showSaveFilePicker; document.querySelector('[data-do=save]').click(); })]); assert.equal(d.suggestedFilename(), 'plants.site.json');
  await go(p, EMPTY); assert.equal(await name(), 'What’s inside?'); await heading(p, 'Hi'); await p.click('[data-do=new]'); assert.doesNotMatch(await says(p), /lesson’s page/); assert.equal(await name(), 'What’s inside?'); // it opens empty, so there's no page to get back
  await go(p, TOOL); await p.click('[data-do=new]'); assert.equal(await name(), 'My site'); assert.doesNotMatch(await says(p), /lesson/); assert.deepEqual(errors, []);
});

test('beside a lesson, a typed page’s Preview and Full screen use all the width there is', async () => {
  const { p } = await start(), wide = async (s) => Math.round((await p.locator(s).boundingBox()).width); await go(p, PLANTS); const before = [await wide('.left'), await wide('.middle')];
  await p.click('[data-do=preview]'); assert.deepEqual([await wide('.middle'), await wide('.step')], [1086, 280]); await p.keyboard.press('Escape');
  await p.click('[data-do=full]'); assert.deepEqual([await wide('.left'), await wide('.step')], [1086, 280]); await p.click('[data-do=fold-step]'); assert.deepEqual([await wide('.left'), await wide('.step')], [1326, 40]);
  await p.click('[data-do=fold-step]'); await p.click('[data-do=full]'); assert.deepEqual([await wide('.left'), await wide('.middle')], before);
});

test('double-clicking selects only the words a thing came with; their own are added to', async () => {
  const { p, errors } = await start(); await go(p, TOOL); await p.click('[data-do=example]'); await twice(p, '.hero p'); await p.keyboard.type(' Meet at the back gate.'); await p.keyboard.press('Escape');
  assert.equal((await words(p, '.hero p'))[0], 'We walk, draw and look after the bush behind the school, every Thursday at lunch. Meet at the back gate.');
  await p.click('[data-do=new]'); await p.click('.tile[data-add=hero]'); await twice(p, '.hero h1'); await p.keyboard.type('Rex'); await p.keyboard.press('Escape'); assert.deepEqual(await words(p, 'h1'), ['Rex']);
  await twice(p, '.hero h1'); await p.keyboard.type(' the dog'); await p.keyboard.press('Escape'); assert.deepEqual(await words(p, 'h1'), ['Rex the dog']); assert.deepEqual(errors, []);
});

test('a new list opens ready to type, Enter goes to its second item and then makes more', async () => {
  const { p, errors } = await start(); await go(p, TOOL); await p.click('.tile[data-add=list]');
  assert.match(await p.textContent('.tree [aria-selected=true]'), /List item/); assert.equal(await p.inputValue('.props [name=text]'), 'First item'); assert.match(await says(p), /Added: List/); // the same thing is picked everywhere
  for (const w of ['Food', 'Water', 'Love', 'Walks']) { await p.keyboard.type(w); if (w !== 'Walks') await p.keyboard.press('Enter'); }
  assert.deepEqual(await words(p, 'li'), ['Food', 'Water', 'Love', 'Walks']);
  await heading(p, 'After'); assert.deepEqual(await page(p).locator('body > *').evaluateAll((l) => l.map((e) => e.tagName)), ['UL', 'H1']); // what's added next goes after the list
  await twice(p, 'li'); await p.keyboard.press('Enter'); await p.keyboard.type('Treats'); await p.keyboard.press('Escape'); assert.deepEqual(await words(p, 'li'), ['Food', 'Treats', 'Water', 'Love', 'Walks']); assert.deepEqual(errors, []);
});
