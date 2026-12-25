import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { newNode, newProject, packed } from '../../src/core/tree.js';
import { newPageEvent } from '../../src/core/behaviour.js';
import { siteFiles } from '../../src/core/generate.js';
import { linkedCss } from '../../src/core/class-style.js';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const TOOL = 'http://127.0.0.1:8139/site-builder/';
const CSS_TEXT = '.chosen {\n  background: gold;\n  outline: 2px solid black;\n}\n';
const launch = () => chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const button = (text, anchor, classes = []) => { const n = newNode('actionButton'); Object.assign(n.props, { text, anchor, classes }); return n; };
const heading = (text, anchor, classes) => { const n = newNode('heading'); Object.assign(n.props, { text, anchor, classes }); return n; };
const chosen = { kind: 'class', value: 'chosen' };
const style = (more) => ({ type: 'classStyle', target: chosen, property: 'background', ...more });
const tips = { kind: 'class', value: 'tip' };

function fixture() {
  const project = newProject(), page = project.pages[0];
  const blue = button('Blue', 'blue'), pink = button('Pink', 'pink'), c = button('C', 'c', ['word']), f = button('F', 'f', ['word']),
    wrong = button('url(a.png)', 'wrong'), mark = button('Mark', 'mark'), wipe = button('Wipe', 'wipe');
  const one = heading('One', 'one', ['tip', 'chosen']), two = heading('Two', 'two', ['tip', 'card']);
  page.children = [blue, pink, c, f, wrong, mark, wipe, one, two];
  const each = newPageEvent(c.id, [style({ choices: [['C', 'khaki'], ['F', 'lightgreen']] })]);
  each.conds = [{ type: 'pressedAny', target: 'word' }];
  page.events = [newPageEvent(blue.id, [style({ value: 'lightblue' })]), newPageEvent(pink.id, [style({ value: 'pink' })]), each,
    newPageEvent(wrong.id, [style({})]),
    newPageEvent(mark.id, [{ type: 'changeClass', operation: 'add', stateClass: 'chosen big', target: tips }]),
    newPageEvent(wipe.id, [{ type: 'changeClass', operation: 'clear', target: tips }])];
  project.customCss = linkedCss(CSS_TEXT, [style({ value: 'pink' })]);
  return project;
}
const background = (root, id) => root.locator('#' + id).evaluate((el) => getComputedStyle(el).backgroundColor);
const GOLD = 'rgb(255, 215, 0)';
async function exercise(root) {
  await root.locator('#blue').waitFor({ state: 'visible' });
  assert.equal(await background(root, 'one'), GOLD);
  await root.locator('#blue').click();
  assert.equal(await background(root, 'one'), 'rgb(173, 216, 230)');
  await root.locator('#pink').click();
  assert.equal(await background(root, 'one'), 'rgb(255, 192, 203)');
  await root.locator('#f').click();
  assert.equal(await background(root, 'one'), 'rgb(144, 238, 144)');
  await root.locator('#c').click();
  assert.equal(await background(root, 'one'), 'rgb(240, 230, 140)');
  await root.locator('#wrong').click(); // its words are not a colour, and would load a file
  assert.equal(await background(root, 'one'), 'rgb(240, 230, 140)');
  // Parts that get the class later follow the look. Clear takes off what events add, and leaves what Design gave
  await root.locator('#mark').click();
  assert.equal(await background(root, 'two'), 'rgb(240, 230, 140)');
  assert.equal(await root.locator('.tip.chosen.big').count(), 2);
  await root.locator('#wipe').click();
  assert.equal(await root.locator('#one.tip.chosen:not(.big)').count(), 1);
  assert.equal(await root.locator('#two.tip.card:not(.chosen):not(.big)').count(), 1);
}
async function builder(browser, project) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (r) => (r.request().url().split(/[?#]/)[0] === TOOL ? r.fulfill({ contentType: 'text/html', body: HTML }) : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript((saved) => { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', saved); localStorage.setItem('site-builder.project.behaviour', 'on'); }, JSON.stringify(packed(project)));
  await page.goto(TOOL);
  return { context, page, errors };
}

test('class looks run in the export opened from a folder, and a reload goes back to the start', async () => {
  const browser = await launch(), out = mkdtempSync(join(tmpdir(), 'sb-looks-'));
  try {
    for (const file of siteFiles(fixture())) {
      if (file.text === undefined) continue;
      mkdirSync(dirname(join(out, file.name)), { recursive: true });
      writeFileSync(join(out, file.name), file.text);
    }
    const page = await browser.newPage(), errors = [], requests = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => requests.push(r.url()));
    await page.goto(pathToFileURL(join(out, 'index.html')).href);
    await exercise(page);
    await page.reload();
    assert.equal(await background(page, 'one'), GOLD);
    assert.deepEqual(requests.filter((u) => u.endsWith('a.png')), []);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); rmSync(out, { recursive: true, force: true }); }
});

test('in Behaviour: looks run, Restart goes back, and the class view outlines its parts', async () => {
  const browser = await launch();
  try {
    const { page, errors } = await builder(browser, fixture());
    await page.getByRole('tab', { name: 'Behaviour' }).click();
    const frame = page.frameLocator('iframe[title="Preview of your page"]');
    await exercise(frame);
    await page.locator('[data-do=behaviour-restart]').click();
    assert.equal(await background(frame, 'one'), GOLD);
    const chip = page.locator('.class-chips button[data-class=chosen]');
    await chip.click();
    assert.equal(await chip.getAttribute('aria-pressed'), 'true');
    await page.locator('.class-counts').getByText('1 part has it').waitFor();
    await page.locator('.class-counts').getByText('1 more could get it').waitFor();
    assert.equal(await page.locator('.class-outlines i.has').count(), 1);
    assert.equal(await page.locator('.class-outlines i.could').count(), 1);
    await frame.locator('#mark').click();
    await page.locator('.class-counts').getByText('2 parts have it').waitFor();
    await page.locator('.class-outlines i.has').nth(1).waitFor();
    await page.getByRole('tab', { name: 'Design' }).click();
    assert.equal(await page.locator('.class-outlines').count(), 0);
    // Why purple? reads a line with a variable
    await page.getByRole('treeitem').filter({ hasText: 'One' }).first().click();
    await page.locator('.css-why summary').click();
    await page.locator('.css-why select').selectOption('background-color');
    await page.locator('.css-why').getByText('the start value after the comma is used').waitFor();
    await page.locator('.css-why').getByText('Applies now').waitFor();
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('the table writes the starting look, a new one starts with more than colour, and one Undo takes it all back', async () => {
  const browser = await launch();
  try {
    const project = fixture();
    project.pages[0].events = [];
    project.customCss = '/* mine */\np {\n  color: black;\n}\n';
    const { page, errors } = await builder(browser, project);
    await page.getByRole('tab', { name: 'Behaviour' }).click();
    await page.locator('[data-do=add-event]').click();
    const box = page.locator('.behaviour-dialog');
    await box.getByLabel('Which Action button').selectOption({ label: 'Blue' });
    await box.getByLabel('Action', { exact: true }).selectOption('classStyle');
    await box.getByLabel('Class', { exact: true }).fill('picked');
    await box.getByRole('button', { name: '+ background' }).click();
    assert.equal(await box.getByLabel('outline of class picked').inputValue(), '2px solid black');
    await box.getByLabel('background of class picked').fill('khaki');
    await box.getByRole('button', { name: 'Remove outline from class picked' }).click();
    await box.getByText('Some people can’t see this colour change.').waitFor();
    await box.getByRole('button', { name: '+ outline' }).click();
    assert.equal(await box.getByText('Some people can’t see this colour change.').count(), 0);
    await box.getByLabel('Change it to').fill('url(x.png)');
    await box.getByText('isn’t right for background').waitFor();
    await box.getByLabel('Change it to').fill('lightblue');
    await box.locator('[data-do=save-event]').click();
    await box.waitFor({ state: 'detached' });
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('site-builder.project')));
    await page.waitForFunction(() => localStorage.getItem('site-builder.project').includes('--picked-background'));
    let is = await saved();
    assert.match(is.customCss, /^\/\* mine \*\/\np \{\n  color: black;\n\}\n\n\.picked \{\n  background: var\(--picked-background, khaki\);\n  outline: 2px solid black;\n\}\n$/);
    assert.equal(is.pages[0].events.length, 1);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await page.waitForFunction(() => !localStorage.getItem('site-builder.project').includes('--picked-background'));
    is = await saved();
    assert.equal(is.customCss, project.customCss);
    assert.equal(is.pages[0].events?.length || 0, 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
