// Site values in the built index.html: making one, Show when, words and events in the tool; then a visitor's journey through the
// exported pages, opened from a folder, and through a shared link.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readSiteText } from '../../src/core/site-text-read.js';
import { siteFiles } from '../../src/core/generate.js';
import { packed } from '../../src/core/tree.js';
import { encodeSite } from '../../src/core/share-link.js';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), TOOL = 'http://127.0.0.1:8163/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

const find = (id) => `  - Card
    - Heading 3: The ${id}
    - Paragraph: Latin for ${id}
      @show when: Site.expert == true
    - Action button, id found-${id}: I found the ${id}
      @show when: Site.${id} == false
    - Paragraph: Found the ${id}
      @show when: Site.${id} == true
`;
const { project: SITE } = readSiteText(`# Site Trail
- event text: 3
- style: Clean
- colours: Forest
- value expert = false
- value found = 0 (remembered)
- value frog = false (remembered)
- value fern = false (remembered)

# Every page
- Navbar

# Page Home
- title: Trail
- Heading 1: Trail
- Paragraph: You have found {Site.found} of 2.
- Paragraph: All found
  @show when: Site.found >= 2
- Action button, id expert-on: Turn on expert mode
  @show when: Site.expert == false
- Action button, id expert-off: Turn off expert mode
  @show when: Site.expert == true
- Action button, id again: Forget my finds

## expert-on clicked
- Site.expert = true

## expert-off clicked
- Site.expert = false

## again clicked
- Reset Site

# Page Explore
- title: Explore
- Heading 1: Explore
- Card row
${find('frog')}${find('fern')}
## found-frog clicked
- Site.frog = true
- Site.found += 1

## found-fern clicked
- Site.fern = true
- Site.found += 1
`);

async function open(project, url = TOOL) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), p = await context.newPage();
  p.setDefaultTimeout(8000); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
  await context.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  if (project) await context.addInitScript((s) => { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', JSON.stringify(s)); }, packed(project));
  await p.goto(url);
  return Object.assign(p, { frame: p.frameLocator('iframe[title="Preview of your page"]'), saved: () => p.evaluate(() => JSON.parse(localStorage.getItem('site-builder.project'))) });
}
const shown = (root, text) => root.getByText(text, { exact: true }).waitFor(), gone = (root, text) => root.getByText(text, { exact: true }).waitFor({ state: 'hidden' });
// The same journey wherever the site runs
async function journey(root, go) {
  await shown(root, 'You have found 0 of 2.'); await gone(root, 'All found');
  await root.getByRole('button', { name: 'Turn on expert mode' }).click();
  await shown(root, 'Turn off expert mode'); await gone(root, 'Turn on expert mode');
  assert.equal(await root.locator(':focus').textContent(), 'Turn off expert mode', 'the keyboard goes to the button that took its place');
  await go('Explore'); await shown(root, 'Latin for frog');
  await root.getByRole('button', { name: 'I found the frog' }).click(); await shown(root, 'Found the frog'); await gone(root, 'I found the frog');
  await root.getByRole('button', { name: 'I found the fern' }).click();
  await go('Home'); await shown(root, 'You have found 2 of 2.'); await shown(root, 'All found'); await shown(root, 'Turn off expert mode');
}

test('making a value, renaming it, and where it’s used', async () => {
  const p = await open(SITE), site = p.locator('.which').getByText('Whole site');
  await site.click(); await p.click('[data-do=add-value]'); await p.keyboard.type('team'); await p.keyboard.press('Tab');
  await p.locator('[data-value-row=team] select').first().selectOption('text'); await p.fill('[data-value-row=team] .sv-start input', 'Red');
  assert.deepEqual((await p.saved()).values.at(-1), { name: 'team', start: 'Red' });
  await p.fill('[data-value-name=team]', 'two words'); await p.keyboard.press('Tab');
  assert.equal(await p.inputValue('[data-value-name=team]'), 'team', 'a name is one word');
  await p.fill('[data-value-name=found]', 'seen'); await p.keyboard.press('Tab');
  const text = JSON.stringify((await p.saved()).pages); assert.ok(text.includes('{Site.seen}') && !text.includes('Site.found') && !text.includes('"name":"found"'));
  await p.click('[data-value-row=seen] .sv-x'); assert.equal((await p.saved()).values.length, 5, 'one that’s used isn’t deleted');
  await p.click('[data-value-row=team] .sv-x'); assert.equal((await p.saved()).values.length, 4);
  await p.click('[data-do=undo]'); assert.equal((await p.saved()).values.length, 5);
  assert.deepEqual(p.errors, []); await p.context().close();
});

test('Show when, a value in words, and an event, made by hand on a site with none', async () => {
  const { project } = readSiteText('# Site Plain\n- style: Clean\n- colours: Ocean\n\n# Page Home\n- title: Plain\n- Paragraph: Hello\n- Action button, id go: Go\n');
  const p = await open(project), row = (text) => p.locator('[role=treeitem]').filter({ hasText: text });
  await row('Hello').click(); assert.equal(await p.locator('.sv-when').count(), 0, 'no Show when until the site has a value');
  await p.locator('.which').getByText('Whole site').click(); await p.click('.sv > summary'); await p.click('[data-do=add-value]'); await p.keyboard.type('count'); await p.keyboard.press('Tab');
  await p.locator('[data-value-row=count] select').first().selectOption('number');
  await row('Hello').click(); await p.selectOption('.sv-put select', 'count'); await p.waitForFunction(() => document.querySelector('.props textarea').value.includes('{Site.count}'));
  await p.selectOption('[data-when=name]', 'count'); await p.selectOption('[data-when=op]', '<'); await p.fill('[data-when=value]', '2');
  assert.deepEqual((await p.saved()).pages[0].children[0].props.showWhen, { name: 'count', op: '<', value: 2 });
  await p.locator('.sv-badge', { hasText: 'count < 2' }).waitFor();
  // Typed on the page: the words show as typed, then the value again
  await p.frame.getByText('Hello').dblclick({ force: true }); await p.keyboard.press('Escape');
  assert.doesNotMatch(await p.frame.locator('p').first().textContent(), /Site\./);
  await p.click('button:has-text("Options")'); await p.getByText('Show Behaviour', { exact: true }).click(); await p.click('[data-do=add-event]');
  const d = p.locator('dialog[open]');
  if (await d.locator('option', { hasText: /^Go$/ }).count()) await d.locator('select').filter({ has: p.locator('option', { hasText: /^Go$/ }) }).first().selectOption({ label: 'Go' });
  await d.locator('select').filter({ has: p.locator('option[value=siteValue]') }).first().selectOption('siteValue');
  await d.locator('select[aria-label="Do what"]').selectOption('+='); await d.getByRole('button', { name: 'Save event' }).click();
  await p.frame.getByRole('button', { name: 'Go' }).click(); await p.locator('[data-now=count]', { hasText: '1' }).waitFor(); assert.ok(await p.frame.locator('p').first().isVisible());
  await p.frame.getByRole('button', { name: 'Go' }).click(); await p.frame.locator('p').first().waitFor({ state: 'hidden' });
  assert.deepEqual(p.errors, []); await p.context().close();
});

test('in Preview the values follow the visitor, and a new visit keeps only the remembered ones', async () => {
  const p = await open(SITE); await p.click('[data-do=preview]');
  const go = async (name) => { await p.frame.getByRole('link', { name }).click({ force: true }); await p.frame.getByRole('heading', { level: 1, name: name === 'Home' ? 'Trail' : name }).waitFor(); };
  await journey(p.frame, go);
  await p.click('[data-do=new-visit]'); await shown(p.frame, 'You have found 2 of 2.'); await shown(p.frame, 'Turn on expert mode');
  await p.click('[data-do=values-restart]'); await shown(p.frame, 'You have found 0 of 2.');
  assert.deepEqual(p.errors, []); await p.context().close();
});

test('the exported site, from a folder: pages share them, tabs agree, and nothing hidden shows first', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'site-values-')); const at = (f) => pathToFileURL(join(dir, f)).href;
  for (const f of siteFiles(SITE)) { mkdirSync(dirname(join(dir, f.name)), { recursive: true }); writeFileSync(join(dir, f.name), f.text); }
  try {
    const context = await browser.newContext(), p = await context.newPage(), errors = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(at('index.html'));
    await journey(p, async (name) => { await p.getByRole('link', { name }).click(); await p.waitForURL(name === 'Home' ? /index/ : /explore/); });
    const other = await context.newPage(); await other.goto(at('explore.html'));
    await shown(other, 'Found the frog'); await gone(other, 'Latin for frog'); // another visit: expert mode is off, and the finds are kept
    await other.goto(at('index.html')); await other.getByRole('button', { name: 'Forget my finds' }).click();
    await shown(p, 'You have found 0 of 2.'); await shown(p, 'Turn off expert mode'); // the first tab hears about the remembered ones only
    // With scripts off, everything shows
    const still = await browser.newContext({ javaScriptEnabled: false }), q = await still.newPage(); await q.goto(at('explore.html'));
    assert.ok(await q.getByText('Latin for frog').isVisible() && await q.getByText('Found the frog', { exact: true }).isVisible());
    // With storage refused, the page still works
    const locked = await browser.newContext(), r = await locked.newPage();
    await locked.addInitScript(() => { for (const k of ['sessionStorage', 'localStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('no', 'SecurityError'); } }); });
    r.on('pageerror', (e) => errors.push(e.message)); await r.goto(at('index.html')); await gone(r, 'All found'); await r.getByRole('button', { name: 'Turn on expert mode' }).click(); await shown(r, 'Turn off expert mode');
    assert.deepEqual(errors, []); await context.close(); await still.close(); await locked.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a shared link runs them too, and stores nothing', async () => {
  const p = await open(null, TOOL + '#view=' + await encodeSite(SITE)), root = p.frameLocator('[data-sb=view-frame]');
  await journey(root, async (name) => { await root.getByRole('link', { name }).click(); });
  assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  assert.deepEqual(p.errors, []); await p.context().close();
});
