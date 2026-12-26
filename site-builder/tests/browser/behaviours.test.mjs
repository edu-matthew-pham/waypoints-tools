// Only one open, from Settings → Behaviours to a visitor's page.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { newProject, addAt, packed } from '../../src/core/tree.js';
import { addBehaviour } from '../../src/core/behaviours.js';
import { siteFiles } from '../../src/core/generate.js';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), TOOL = 'http://127.0.0.1:8154/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
function site() {
  const project = newProject();
  ['When do you open?', 'Can I bring a dog?', 'Is there parking?'].forEach((label, i) => { const d = addAt(project.pages[0], 'details', null, i); d.props.label = label; d.children[0].props.text = 'Answer ' + (i + 1); });
  return project;
}
async function open(project, { level = 3, touch = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, hasTouch: touch }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await ctx.route('**', (r) => (r.request().url().startsWith(TOOL) ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.abort()));
  await p.addInitScript((data) => { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', data); }, JSON.stringify(packed(project)));
  await p.goto(`${TOOL}?level=${level}`);
  const frame = p.frameLocator('iframe[title="Preview of your page"]');
  await frame.locator('details').first().waitFor();
  return { p, frame, errors, done: () => ctx.close(), pick: (n) => p.locator('[role=treeitem]').filter({ hasText: 'Show more' }).nth(n).click() };
}
const opened = (at) => at.locator('details').evaluateAll((all) => all.map((d) => d.open));
const names = (at) => at.locator('details').evaluateAll((all) => all.map((d) => d.getAttribute('name')));

test('add it, choose who shares it, change the class, undo, and remove it', async () => {
  const { p, frame, errors, done, pick } = await open(site());
  try {
    await pick(0);
    await p.click('[data-do=add-behaviour]');
    assert.deepEqual(await names(frame), Array(3).fill('questions'));
    assert.equal(await p.evaluate(() => document.activeElement.dataset.do), 'remove-behaviour');
    assert.match(await p.locator('.css-tag').innerText(), /name="questions"/);
    const ticks = p.locator('.beh-part input');
    assert.deepEqual(await ticks.evaluateAll((all) => all.map((x) => x.checked)), [true, true, true]);
    await ticks.nth(2).click();
    assert.deepEqual(await names(frame), ['questions', 'questions', null]);
    await p.fill('[name=behaviour-class]', 'faq'); await p.press('[name=behaviour-class]', 'Tab');
    assert.deepEqual(await names(frame), ['faq', 'faq', null]);
    await p.fill('[name=behaviour-class]', 'two words'); await p.press('[name=behaviour-class]', 'Tab');
    assert.deepEqual(await names(frame), ['faq', 'faq', null]);
    assert.equal(await p.inputValue('[name=behaviour-class]'), 'faq');
    await ticks.nth(1).click();
    assert.equal(await p.locator('[data-note=one]').count(), 1);
    await p.click('[data-do=undo]');
    assert.deepEqual(await names(frame), ['faq', 'faq', null]);
    await p.reload(); await frame.locator('details').first().waitFor();
    assert.deepEqual(await names(frame), ['faq', 'faq', null]);
    await pick(1);
    await p.click('[data-do=remove-behaviour]');
    assert.deepEqual(await names(frame), [null, null, null]);
    assert.deepEqual(errors, []);
  } finally { await done(); }
});

test('it is offered from Layout, and stays on a page in a lower set', async () => {
  const basic = await open(site(), { level: 1 });
  try { await basic.pick(0); assert.equal(await basic.p.locator('.behaviours').count(), 0); } finally { await basic.done(); }
  const project = site(); addBehaviour(project.pages[0], project.pages[0].children[0], 'onlyOneOpen');
  const has = await open(project, { level: 1 });
  try { await has.pick(0); assert.equal(await has.p.locator('[data-has=onlyOneOpen]').count(), 1); } finally { await has.done(); }
});

test('in Preview, opening one closes the others, by mouse, touch and keyboard', async () => {
  const project = site(); addBehaviour(project.pages[0], project.pages[0].children[0], 'onlyOneOpen');
  for (const touch of [false, true]) {
    const { p, frame, errors, done } = await open(project, { touch });
    try {
      await p.click('[data-do=preview]');
      const ask = (n) => frame.locator('summary').nth(n), press = (n) => (touch ? ask(n).tap() : ask(n).click());
      await press(0); assert.deepEqual(await opened(frame), [true, false, false]);
      await press(2); assert.deepEqual(await opened(frame), [false, false, true]);
      await ask(1).focus(); await p.keyboard.press('Enter'); assert.deepEqual(await opened(frame), [false, true, false]);
      await p.keyboard.press('Space'); assert.deepEqual(await opened(frame), [false, false, false]);
      assert.deepEqual(errors, []);
    } finally { await done(); }
  }
});

test('an exported page does it with JavaScript off', async () => {
  const project = site(), page = project.pages[0]; addBehaviour(page, page.children[0], 'onlyOneOpen');
  page.children[1].props.open = page.children[2].props.open = 'yes';
  const ctx = await browser.newContext({ javaScriptEnabled: false }), p = await ctx.newPage();
  try {
    await p.setContent(siteFiles(project)[0].text);
    assert.deepEqual(await opened(p), [false, true, false]);
    await p.locator('summary').first().click();
    assert.deepEqual(await opened(p), [true, false, false]);
  } finally { await ctx.close(); }
});
