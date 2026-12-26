// The Text tab in real Chromium, from the built index.html (npm run build first): the whole site as text, and changes going onto the page.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url)), HTML = readFileSync(at('../../index.html'), 'utf8'), URL_ = 'http://127.0.0.1:8127/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open({ site = null, query = '' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route(URL_ + '**', (r) => (/app-ai\.js/.test(r.request().url()) ? r.fulfill({ contentType: 'text/javascript', body: readFileSync(at('../../app-ai.js'), 'utf8') }) : r.fulfill({ contentType: 'text/html', body: HTML })));
  if (site) await ctx.addInitScript((s) => { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', s); }, site);
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(URL_ + query);
  if (!site) await p.click('[data-do=example]'); return p;
}
const box = '#text-panel .text-typing', text = (p) => p.inputValue(box), frame = (p) => p.frameLocator('iframe[title="Preview of your page"]'), found = (p) => p.textContent('#text-panel .found');
const change = async (p, from, to) => { const t = await text(p); assert.ok(t.includes(from), from); await p.fill(box, t.replace(from, to)); };
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('site-builder.project')));
const twinkle = readFileSync(at('../../plans/app-size-stage-5/learn-twinkle.site.json'), 'utf8');

test('the site is there as text, and a change goes onto the page, keeps the parts and can be undone', async () => {
  const p = await open(); await p.click('#panel-text'); await p.waitForFunction((b) => document.querySelector(b).value.startsWith('# Site Bush Club'), box);
  const before = await saved(p), was = await text(p); await change(p, 'Come outside with Bush Club', 'Out you go'); await frame(p).locator('h1:text-is("Out you go")').waitFor();
  assert.deepEqual((await saved(p)).pages[0].children.map((n) => n.id), before.pages[0].children.map((n) => n.id));
  await p.click('.top [data-do=undo]'); await frame(p).locator('h1:text-is("Come outside with Bush Club")').waitFor(); await p.waitForFunction(([b, t]) => document.querySelector(b).value === t, [box, was]);
  await p.fill('.site-name', 'Creek Club'); await p.waitForFunction((b) => document.querySelector(b).value.startsWith('# Site Creek Club'), box);
  await p.click('[data-do=text-copy]'); assert.equal(await p.evaluate(() => navigator.clipboard.readText()), await text(p)); assert.deepEqual(p.errors, []);
});
test('a line that can’t be read is listed, and the page stays until it’s fixed', async () => {
  const p = await open(); await p.click('#panel-text'); await change(p, '- Card row', '- Crad row'); await p.waitForSelector('#text-panel .found li'); assert.match(await found(p), /Line \d+.*Did you mean Card row\?/); assert.match(await p.textContent('#text-panel [aria-live]'), /1 line to fix\. The page stays as it was/);
  assert.equal(await frame(p).locator('.card-row').count(), 1); assert.equal(await p.locator('#text-panel .row-line.to-fix').count(), 1);
  await p.fill('.site-name', 'Creek Club'); await p.waitForSelector('[data-do=text-site]'); assert.match(await text(p), /Crad row/, 'their text isn’t written over');
  await p.click('[data-do=text-site]'); await p.waitForFunction((b) => /# Site Creek Club[^]*- Card row/.test(document.querySelector(b).value), box); assert.equal(await p.isVisible('#text-panel .found'), false); assert.deepEqual(p.errors, []);
});
test('a click on a line picks its part, and picking a part marks its line', async () => {
  const p = await open(); await p.click('#panel-text'); const row = p.locator('#text-panel .row-line', { hasText: '- Card row' }); await row.scrollIntoViewIfNeeded(); const r = await row.boundingBox(); await p.mouse.click(r.x + 60, r.y + 6);
  assert.equal(await p.textContent('.props h2'), 'Card row'); assert.equal(await p.locator('#text-panel .row-line.on').count(), 1);
  const top = await frame(p).locator('.card h2').first().boundingBox(); await p.mouse.click(top.x + 30, top.y + 8); await p.waitForFunction(() => /Heading 2: Grow/.test(document.querySelector('#text-panel .row-line.on')?.textContent)); assert.deepEqual(p.errors, []);
});
test('Tab indents, Enter starts another line, and Ctrl+Z takes back what isn’t on the page yet', async () => {
  const p = await open(); await p.click('#panel-text'); await p.fill(box, '# Site A\n# Page Home\n- List'); await p.focus(box); await p.keyboard.press('Control+End'); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.keyboard.type('One'); await p.keyboard.press('Enter'); await p.keyboard.type('Two');
  assert.equal(await text(p), '# Site A\n# Page Home\n- List\n  - One\n  - Two'); await frame(p).locator('li:text-is("Two")').waitFor();
  await p.keyboard.press('Enter'); await p.keyboard.press('Shift+Tab'); await p.keyboard.type('Nope'); await p.waitForSelector('#text-panel .found li'); await p.keyboard.press('Control+z'); assert.ok(!(await text(p)).includes('Nope')); assert.deepEqual(p.errors, []);
});
test('page events, and the app under the site: one change to both', async () => {
  const p = await open({ site: twinkle }); await p.click('#panel-text'); await p.waitForFunction((b) => document.querySelector(b).value.includes('## class verse-chord clicked'), box);
  await change(p, '"C" = "gold"', '"C" = "pink"'); await p.waitForFunction(() => localStorage.getItem('site-builder.project').includes('"pink"'));
  await p.check('[data-do=text-apps]'); await p.waitForFunction((b) => document.querySelector(b).value.includes('\n# App Piano chord finder'), box); const was = (await saved(p)).apps[0];
  await p.fill(box, (await text(p)).replaceAll('showChord', 'playChord')); await p.waitForFunction(() => JSON.parse(localStorage.getItem('site-builder.project')).apps[0].messages.listens[0] === 'playChord');
  const now = await saved(p); assert.equal(now.apps[0].slug, was.slug); assert.notEqual(now.apps[0].data, was.data); assert.ok(JSON.stringify(now.pages[0].events).includes('playChord')); assert.equal(await p.isVisible('#text-panel .found'), false);
  await p.click('.top [data-do=undo]'); await p.waitForFunction((b) => document.querySelector(b).value.includes('param showChord') && !document.querySelector(b).value.includes('playChord'), box); assert.deepEqual(p.errors, []);
});
test('pictures a text needs are listed with their descriptions, and can be added or stood in for', async () => {
  const p = await open(), png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await p.click('#panel-text'); await p.fill(box, '# Site Dogs\n# Page Home\n- Image my-dog.png: My dog at the beach\n- Image: A cat, asleep\n- Image bird.jpg, decoration:\n'); await p.waitForSelector('.text-needs li:nth-child(3)'); assert.match(await found(p), /my-dog\.png: My dog at the beach.*A cat, asleep/); assert.match(await p.textContent('#text-panel [aria-live]'), /3 pictures to add/);
  const [picker] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=text-add-all]')]); await picker.setFiles([{ name: 'My dog.png', mimeType: 'image/png', buffer: png }, { name: 'a-cat-asleep.png', mimeType: 'image/png', buffer: png }]); await p.waitForFunction(() => document.querySelectorAll('.text-needs li').length === 1);
  assert.match(await text(p), /- Image my-dog\.png: My dog at the beach\n- Image a-cat-asleep\.png: A cat, asleep\n/); await p.click('[data-do=text-drawing]'); await frame(p).locator('img').nth(2).waitFor({ state: 'attached' });
  assert.deepEqual((await saved(p)).pages[0].children.map((n) => n.props.picture), ['upload:my-dog.png', 'upload:a-cat-asleep.png', 'river']);
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=text-download]')]); assert.equal(file.suggestedFilename(), 'dogs-text.zip'); assert.ok(readFileSync(await file.path()).includes('images/my-dog.png')); assert.deepEqual(p.errors, []);
});
test('an event that lost its part says so, and the tab is only at Everything', async () => {
  const p = await open({ site: twinkle }); const site = await saved(p) || JSON.parse(twinkle); site.pages[0].events[0].conds[0].target = 'gone';
  await p.evaluate((s) => localStorage.setItem('site-builder.project', JSON.stringify(s)), site); await p.reload(); await p.click('#panel-text'); await p.waitForSelector('[data-do=text-behaviour]'); assert.match(await found(p), /An event on Home needs fixing in Behaviour first/); await p.click('[data-do=text-behaviour]'); assert.equal(await p.getAttribute('#app', 'data-view'), 'behaviour');
  const q = await open({ query: '?level=3' }); assert.equal(await q.isVisible('#panel-text'), false); const l = await open({ query: '?lock=1' }); assert.equal(await l.isVisible('#panel-text'), false); assert.deepEqual([...p.errors, ...q.errors], []);
});
test('full screen, and the arrow keys between the tabs', async () => {
  const p = await open(); await p.click('#panel-text'); await p.click('[data-do=full]'); assert.equal(await p.getAttribute('#app', 'data-view'), 'code'); assert.ok(await p.isVisible(box)); assert.ok((await p.locator(box).boundingBox()).width > 900);
  await p.click('[data-do=full]'); assert.equal(await p.getAttribute('#app', 'data-view'), 'edit'); await p.focus('#panel-text'); await p.keyboard.press('ArrowRight'); assert.ok(await p.isVisible('#outline-panel')); await p.keyboard.press('ArrowLeft'); assert.ok(await p.isVisible(box)); assert.deepEqual(p.errors, []);
});
