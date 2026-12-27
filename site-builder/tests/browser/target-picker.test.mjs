// What an event is about, with the icon for its kind: on the events, and in the window of tiles where you choose it.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { newProject, newNode } from '../../src/core/tree.js';
import { newPageEvent } from '../../src/core/behaviour.js';
import { pickTarget, targetNow } from './pick-target.mjs';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), TOOL = 'http://127.0.0.1:8171/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

function site(extra = 0) {
  const project = newProject(), page = project.pages[0], add = (type, props) => { const n = newNode(type); Object.assign(n.props, props); page.children.push(n); return n; };
  page.children = [];
  const go = add('actionButton', { text: 'What do I bring?', anchor: 'go' }), other = add('actionButton', { text: 'Where do I go?', anchor: 'other' });
  const bring = add('heading', { text: 'What to bring', anchor: 'bring', classes: ['topic'] }), part = add('section', { anchor: 'part' });
  for (let i = 0; i < extra; i++) add('heading', { text: 'Heading number ' + i, anchor: 'h' + i });
  project.values = [{ name: 'visits', start: 0 }]; project.valuesKey = 'k1';
  page.events = [newPageEvent(go.id, [{ type: 'changeClass', operation: 'add', target: { kind: 'part', value: bring.id }, stateClass: 'on' },
    { type: 'changeClass', operation: 'toggle', target: { kind: 'class', value: 'topic' }, stateClass: 'on' }, { type: 'siteValue', name: 'visits', op: '+=', value: 1 }])];
  return { project, go, other, bring, part };
}
async function open(project, width = 1366) {
  const context = await browser.newContext({ viewport: { width, height: 768 } }), p = await context.newPage();
  p.setDefaultTimeout(8000); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
  await context.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await context.addInitScript((s) => { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', JSON.stringify(s)); }, project);
  await p.goto(TOOL); await p.click('[data-do=options]'); await p.click('[data-do=toggle-behaviour]');
  await p.locator('.behaviour-row').first().waitFor();
  return p;
}
const tiles = (p) => p.$$eval('.target-tile', (els) => els.filter((e) => e.offsetParent).map((e) => e.dataset.value));

test('each name on an event has the icon for its kind, and the kind in words', async () => {
  const { project } = site(), p = await open(project);
  assert.deepEqual(await p.$$eval('.behaviour-row .act-on', (els) => els.map((e) => [e.querySelector('.icon').title, e.textContent.trim()])),
    [['Action button', 'What do I bring?'], ['Heading', 'What to bring'], ['Class', 'class topic'], ['Site value', 'Site.visits']]);
  await p.getByRole('button', { name: 'What do I bring? is clicked (action button)', exact: true }).waitFor();
  await p.getByRole('button', { name: 'Change action 1: Add class on to What to bring (heading)', exact: true }).waitFor();
  assert.deepEqual(p.errors, []); await p.context().close();
});

test('choosing with the keyboard: Escape closes only the tiles, and the choice is read back', async () => {
  const { project, bring, other } = site(), p = await open(project);
  await p.click('[data-do=add-event]');
  assert.equal(await targetNow(p, 'When this happens'), 'new');
  await p.click('[data-target="When this happens"]');
  assert.deepEqual(await tiles(p), ['new', 'button ' + other.id], 'a button that has an event isn’t offered twice');
  await p.keyboard.press('Escape');
  await p.locator('.target-window').waitFor({ state: 'detached' }); assert.ok(await p.locator('.behaviour-dialog').isVisible());
  await pickTarget(p, 'When this happens', 'button ' + other.id);
  assert.equal(await p.getByLabel('Words on the button', { exact: true }).count(), 0);
  await p.locator('[data-target="What to change"]').press('Enter');
  await p.locator(`.target-tile[data-value="part ${bring.id}"]`).press('Enter');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.target), 'What to change');
  await p.getByRole('button', { name: 'What to change What to bring Heading Change', exact: true }).waitFor();
  await p.click('[data-target="What to change"]');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.value), 'part ' + bring.id, 'it opens at what’s chosen');
  await p.locator('.target-tile[data-value="site visits"]').click();
  await p.locator('[data-do=save-event]').click();
  await p.locator('.behaviour-dialog').waitFor({ state: 'detached' });
  const events = await p.evaluate(() => JSON.parse(localStorage.getItem('site-builder.project')).pages[0].events);
  assert.deepEqual(events[1].actions[0], { type: 'siteValue', name: 'visits', op: '+=', value: 1 });
  assert.equal(events[1].conds[0].target, other.id);
  assert.deepEqual(p.errors, []); await p.context().close();
});

test('a long page has a search, Pick on page works from the tiles, and a phone shows the whole name', async () => {
  const { project, part } = site(14), p = await open(project, 390);
  await p.click('[data-do=add-event]'); await p.click('[data-target="What to change"]');
  await p.getByLabel('Search', { exact: true }).fill('number 13');
  assert.equal((await tiles(p)).length, 1);
  await p.getByLabel('Search', { exact: true }).fill('zzz'); await p.getByText('Nothing matches.').waitFor();
  await p.getByLabel('Search', { exact: true }).fill('text section'); assert.deepEqual(await tiles(p), ['part ' + part.id]);
  await p.locator('.target-window').getByRole('button', { name: '◎ Pick on page' }).click();
  await p.locator('.behaviour-picker').waitFor(); await p.getByRole('button', { name: 'Cancel picking' }).click();
  await pickTarget(p, 'What to change', { name: 'What to bring' });
  assert.ok(await p.$eval('[data-target="What to change"] .target-name', (e) => e.scrollWidth <= e.clientWidth + 1 && e.clientWidth > 60));
  assert.ok(await p.$eval('.behaviour-dialog', (e) => e.scrollWidth <= e.clientWidth + 1));
  assert.deepEqual(p.errors, []); await p.context().close();
});
