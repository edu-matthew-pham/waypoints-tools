// One chosen, from Settings → Behaviours to a visitor's page, with a page event that shows what fits the choice.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { packed } from '../../src/core/tree.js';
import { readSiteText } from '../../src/core/site-text-read.js';
import { siteFiles } from '../../src/core/generate.js';
import { encodeSite } from '../../src/core/share-link.js';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), TOOL = 'http://127.0.0.1:8154/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
const site = ({ behaviour = true, event = true, start = 'all' } = {}) => {
  const button = (id, words) => `  - Action button, id ${id}-button: ${words}\n${behaviour ? `    @classes: choices${start === id ? ' chosen' : ''}\n` : ''}`;
  const r = readSiteText(`# Site Clubs
- css:
  .club { display: none; }
  .club.showing { display: block; }
# Page Home
- title: Home
${behaviour ? '- class choices: behaviour OneChosen\n' : ''}- Container
${button('all', 'All')}${button('sport', 'Sport')}${button('art', 'Art')}- Container
  @classes: club sport showing
  - Paragraph: Running
- Container
  @classes: club art showing
  - Paragraph: Painting
- Action button, id pick-button: Pick art
${event ? '## class choices clicked\n- Match class showing to button.text: "All" = class club, "Sport" = class sport, "Art" = class art\n## pick-button clicked\n- Add class chosen to art-button\n' : ''}`);
  assert.deepEqual(r.errors, []); return r.project;
};
async function open(project, { level = 3, touch = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, hasTouch: touch }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await ctx.route('**', (r) => (r.request().url().startsWith(TOOL) ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.abort()));
  await p.addInitScript((data) => { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', data); }, JSON.stringify(packed(project)));
  await p.goto(`${TOOL}?level=${level}`);
  const frame = p.frameLocator('iframe[title="Preview of your page"]'); await frame.locator('button').first().waitFor();
  return { p, frame, errors, done: () => ctx.close() };
}
const state = (at) => at.locator('button.choices').evaluateAll((all) => all.map((b) => `${b.classList.contains('chosen')} ${b.getAttribute('aria-pressed')}`));
const on = (n) => [0, 1, 2].map((i) => (i === n ? 'true true' : 'false false'));
const showing = (at) => at.locator('.club').evaluateAll((all) => all.filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.textContent.trim()));

test('add it, choose who has it and which starts chosen, then undo and remove it', async () => {
  const { p, frame, errors, done } = await open(site({ behaviour: false, event: false }));
  try {
    await p.locator('[role=treeitem]').filter({ hasText: 'Sport' }).first().click();
    await p.click('[data-behaviour=oneChosen]');
    assert.equal(await frame.locator('button.choices').count(), 3);
    const ticks = p.locator('.beh-part');
    assert.deepEqual(await ticks.allInnerTexts(), ['All', 'Sport', 'Art', 'Pick art']);
    assert.deepEqual(await ticks.locator('input').evaluateAll((all) => all.map((x) => x.checked)), [true, true, true, false]);
    await p.selectOption('[name=starts-chosen]', { label: 'Art' });
    assert.equal(await frame.locator('.chosen').innerText(), 'Art');
    await p.selectOption('[name=starts-chosen]', { label: 'All' });
    assert.deepEqual(await frame.locator('.chosen').allInnerTexts(), ['All']);
    await p.click('[data-do=undo]');
    assert.deepEqual(await frame.locator('.chosen').allInnerTexts(), ['Art']);
    await p.click('[data-tab=code]'); await p.click('#tab-chosen'); assert.match(await p.locator('#code').innerText(), /bindOneChosen\(document, \["choices"\]\)/);
    await p.click('[data-do=remove-behaviour]');
    assert.equal(await frame.locator('.chosen').count(), 0);
    assert.equal(await p.locator('#tab-chosen').isHidden(), true);
    assert.deepEqual(errors, []);
  } finally { await done(); }
});

test('in Preview, by mouse, touch and keyboard, with an event showing what fits', async () => {
  for (const touch of [false, true]) {
    const { p, frame, errors, done } = await open(site(), { touch });
    try {
      await p.click('[data-do=preview]');
      const button = (n) => frame.locator('button.choices').nth(n);
      assert.deepEqual(await state(frame), on(0));
      await (touch ? button(2).tap() : button(2).click()); assert.deepEqual(await state(frame), on(2)); assert.deepEqual(await showing(frame), ['Painting']);
      await (touch ? button(2).tap() : button(2).click()); assert.deepEqual(await state(frame), on(2), 'pressing it again keeps it');
      await button(1).focus(); await p.keyboard.press('Enter'); assert.deepEqual(await state(frame), on(1)); assert.deepEqual(await showing(frame), ['Running']);
      await frame.locator('#pick-button').click(); await frame.locator('#sport-button[aria-pressed=false]').waitFor(); assert.deepEqual(await state(frame), on(2), 'an event can choose one');
      assert.deepEqual(errors, []);
    } finally { await done(); }
  }
});

test('it works with no events at all, in Preview and in an exported site', async () => {
  const project = site({ event: false, start: '' });
  const { p, frame, done } = await open(project);
  try { await p.click('[data-do=preview]'); assert.deepEqual(await state(frame), on(-1)); await frame.locator('button.choices').nth(1).click(); assert.deepEqual(await state(frame), on(1)); } finally { await done(); }
  for (const made of [project, site()]) {
    const ctx = await browser.newContext(), page = await ctx.newPage(), files = siteFiles(made), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await ctx.route('**', (r) => { const f = files.find((x) => r.request().url().endsWith('/' + x.name)); return f ? r.fulfill({ contentType: f.name.endsWith('.css') ? 'text/css' : f.name.endsWith('.js') ? 'text/javascript' : 'text/html', body: f.text }) : r.abort(); });
    try {
      await page.goto('http://site.test/index.html');
      await page.locator('button.choices').nth(2).click(); assert.deepEqual(await state(page), on(2));
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
});

test('a site shared by link does it too', async () => {
  const ctx = await browser.newContext(), p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await ctx.route('**', (r) => (r.request().url().startsWith(TOOL) ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.abort()));
  try {
    await p.goto(`${TOOL}#view=${await encodeSite(site())}`);
    const at = p.frameLocator('iframe'); await at.locator('#sport-button').click();
    assert.deepEqual(await state(at), on(1)); assert.deepEqual(await showing(at), ['Running']);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
