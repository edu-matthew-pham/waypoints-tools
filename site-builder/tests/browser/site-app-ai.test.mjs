// End-to-end browser tests for Part 3: combined site + app AI window, lazy app-ai.js?v=<VERSION>,
// trying the app inside the window, repairing one half, missing halves, mismatched names, making without app,
// Edit in App Builder & Replace, and exporting + running the app.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromCreate, fromShare } from './top-bar.mjs';
import { VERSION } from '../../src/version.js';
import { readZip } from '../../../shared/zip.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const APP_AI_JS = readFileSync(fileURLToPath(new URL('../../app-ai.js', import.meta.url)), 'utf8');
const PLAYER_JS = readFileSync(fileURLToPath(new URL('../../../app-builder/app-player.js', import.meta.url)), 'utf8');
const BASE = 'http://127.0.0.1:8149/';
const TOOL = BASE + 'site-builder/';
const F = '```';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open({ blockAppAi = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 760 },
    permissions: ['clipboard-read', 'clipboard-write'],
    acceptDownloads: true,
  });
  await ctx.addInitScript(() => { window.showSaveFilePicker = undefined; window.showOpenFilePicker = undefined; });
  const appAiRequests = [];
  await ctx.route(BASE + '**', (r) => {
    const url = r.request().url();
    if (url.startsWith(TOOL + 'app-ai.js')) {
      appAiRequests.push(url);
      if (blockAppAi) return r.abort();
      return r.fulfill({ contentType: 'application/javascript', body: APP_AI_JS });
    }
    if (url.startsWith(BASE + 'app-builder/app-player.js')) {
      return r.fulfill({ contentType: 'application/javascript', body: PLAYER_JS });
    }
    if (url.startsWith(TOOL)) {
      return r.fulfill({ contentType: 'text/html', body: HTML });
    }
    return r.abort();
  });
  const p = await ctx.newPage();
  p.errors = [];
  p.appAiRequests = appAiRequests;
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(TOOL);
  return p;
}

const clip = (p) => p.evaluate(() => navigator.clipboard.readText());

const GOOD_SITE = `# Site Street Tool Library
- style: Clean
- colours: Forest

# Every page
- Navbar
- Footer
  - Paragraph: Open Saturdays, 9 to 12.

# Page Home
- title: Street Tool Library
- Hero
  - Heading 1: Borrow tools on our street
  - Paragraph: Free tools for neighbours.
- App tool-finder: Find a tool to borrow

# Page How it works
- title: How it works
- Heading 1: How it works
- Paragraph: Pick a tool and bring it back clean.`;

const GOOD_APP = `# App Tool finder

- size: web
- variable loans = 0

---

# Screen Home

- Title: text "Tool finder"; x: 24; y: 24; width: 320; height: 36
- CountText: text "Borrowed: 0"; x: 24; y: 72; width: 320; height: 32
- BorrowBtn: button "Borrow hammer"; x: 24; y: 120; width: 220; height: 44

// Count each tool borrowed.
## BorrowBtn clicked
- loans += 1
- CountText.text = "Borrowed: {loans}"`;

const BROKEN_APP_READ = `# App Tool finder

- size: web

# Screen Home
- ToolCards: cards; x: 20; y: 20; width: 300; height: 200

## Screen starts
- ToolCards.shows = GardenTools`;

const BROKEN_APP_RUNTIME = `# App Tool finder

- size: web
- variable total = 0

# Screen Home
- AmountIn: text input; x: 20; y: 20; width: 200; height: 40
- AddBtn: button "Add"; x: 20; y: 80; width: 120; height: 40
- Msg: text ""; x: 20; y: 140; width: 240; height: 32

## AddBtn clicked
- total = round(AmountIn.text)
- Msg.text = "Total: {total}"`;

const combinedReply = (site, app) => [
  '- Made up: Saturday opening hours.',
  site ? `\n${F}text\n${site}\n${F}` : '',
  app ? `\n${F}markdown\n${app}\n${F}` : '',
].join('\n');

test('unticked: never loads app-ai.js and keeps site-only prompt unchanged', async () => {
  const p = await open();
  try {
    await fromCreate(p, 'ai');
    await p.fill('[name=ai-what]', 'A honey shop');
    await p.click('[data-do=ai-copy]');
    await p.waitForFunction(() => document.querySelector('[data-do=ai-copy]').textContent === 'Copied');
    const prompt = await clip(p);
    assert.doesNotMatch(prompt, /# Part 2/);
    assert.doesNotMatch(prompt, /- App tool-finder/);
    assert.equal(p.appAiRequests.length, 0, 'app-ai.js must not load when unticked');
    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('ticked: lazy-loads app-ai.js?v=<VERSION>, folds Screen size, and builds combined prompt', async () => {
  const p = await open();
  try {
    await fromCreate(p, 'ai');
    assert.equal(await p.isVisible('[name=ai-app-what]'), false);
    await p.check('[data-do=ai-include-app]');
    await p.waitForFunction(() => Boolean(window.__siteBuilderAppAi));
    assert.equal(p.appAiRequests.length, 1);
    assert.ok(p.appAiRequests[0].includes(`app-ai.js?v=${encodeURIComponent(VERSION)}`), p.appAiRequests[0]);

    // Screen size is folded away until App options is pressed
    assert.equal(await p.isVisible('[name=ai-app-device]'), false);
    await p.click('[data-do=ai-app-options]');
    assert.equal(await p.isVisible('[name=ai-app-device]'), true);
    await p.selectOption('[name=ai-app-device]', 'phone');
    await p.selectOption('[name=ai-colours]', 'night');
    await p.fill('[name=ai-what]', 'Street tool library');
    await p.fill('[name=ai-app-what]', 'Search tools and log loans');

    await p.click('[data-do=ai-copy]');
    await p.waitForFunction(() => document.querySelector('[data-do=ai-copy]').textContent === 'Copied');
    const prompt = await clip(p);
    assert.match(prompt, /# Part 1: The site \(Site Builder\)/);
    assert.match(prompt, /# Part 2: The app \(App Builder\)/);
    assert.match(prompt, /Search tools and log loans/);
    assert.match(prompt, /Screen size: `phone`/);
    assert.match(prompt, /Theme: `dark`/);
    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('full trip: auto-tick on # App paste, try app live in window, Make the site, Edit/Replace visible, export and run app', async () => {
  const p = await open();
  try {
    await fromCreate(p, 'ai');
    await p.click('[data-do=ai-tab-2]');
    // Box is unticked, but reply contains # App -> Read it should tick it and load app-ai.js automatically
    await p.fill('[name=ai-reply]', combinedReply(GOOD_SITE, GOOD_APP));
    await p.click('[data-do=ai-read]');

    await p.locator('[data-part=site] .ai-ok').waitFor({ state: 'visible' });
    await p.locator('[data-part=app] .ai-ok').waitFor({ state: 'visible' });
    assert.equal(await p.isChecked('[data-do=ai-include-app]'), true);
    assert.equal(await p.locator('[data-do=ai-make]').textContent(), 'Make the site');
    assert.equal(await p.isDisabled('[data-do=ai-make]'), false);

    // Try the app live inside the AI window BEFORE pressing Make the site
    const tryFrame = p.frameLocator('iframe.ai-app-frame');
    await tryFrame.locator('[data-ab="widget:BorrowBtn"]').waitFor({ state: 'visible' });
    assert.equal(await tryFrame.locator('[data-ab="widget:CountText"]').textContent(), 'Borrowed: 0');
    await tryFrame.locator('[data-ab="widget:BorrowBtn"]').click();
    await tryFrame.locator('[data-ab="widget:CountText"]').getByText('Borrowed: 1', { exact: true }).waitFor();

    // Make the site
    await p.click('[data-do=ai-make]');
    await p.locator('.window.ai').waitFor({ state: 'hidden' });
    assert.equal(await p.inputValue('.site-name'), 'Street Tool Library');

    // Clicking the App part in Outline shows Edit in App Builder and Replace…
    await p.locator('[role=treeitem][data-tag="iframe.app-frame"]').click();
    await p.locator('[data-do=edit-app]').waitFor({ state: 'visible' });
    await p.locator('[data-do=replace-app]').waitFor({ state: 'visible' });

    // Export website and run the exported app in a real page!
    const [dl] = await Promise.all([
      p.waitForEvent('download'),
      fromShare(p, 'export'),
    ]);
    const entries = await readZip(new Uint8Array(readFileSync(await dl.path())));
    assert.ok(entries.has('index.html'), 'export has index.html');
    assert.ok(entries.has('apps/app-player.js'), 'export has apps/app-player.js');
    assert.ok(entries.has('apps/tool-finder/index.html'), 'export has apps/tool-finder/index.html');
    const siteHtml = new TextDecoder().decode(entries.get('index.html'));
    assert.match(siteHtml, /src="apps\/tool-finder\/index\.html"/);

    // Load the exported app page and use it
    const appHtml = new TextDecoder().decode(entries.get('apps/tool-finder/index.html'));
    const exportedPlayer = new TextDecoder().decode(entries.get('apps/app-player.js'));
    const runPage = await p.context().newPage();
    const runErrors = [];
    runPage.on('pageerror', (e) => runErrors.push(e.message));
    await runPage.route('http://127.0.0.1:8199/**', (r) => {
      if (r.request().url().endsWith('/apps/app-player.js')) {
        return r.fulfill({ contentType: 'application/javascript', body: exportedPlayer });
      }
      return r.fulfill({ contentType: 'text/html', body: appHtml });
    });
    await runPage.goto('http://127.0.0.1:8199/apps/tool-finder/index.html');
    await runPage.locator('[data-ab="widget:BorrowBtn"]').waitFor({ state: 'visible' });
    await runPage.locator('[data-ab="widget:BorrowBtn"]').click();
    await runPage.waitForFunction(() => document.querySelector('[data-ab="widget:CountText"]')?.textContent === 'Borrowed: 1');
    assert.deepEqual(runErrors, []);
    await runPage.close();

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('small slips in the app are put right in the box, shown, and can be put back; a guess is only offered', async () => {
  const p = await open();
  try {
    await fromCreate(p, 'ai');
    await p.click('[data-do=ai-tab-2]');
    const slip = combinedReply(GOOD_SITE, GOOD_APP.replace('"Borrowed: {loans}"', '"Borrowed: " + loans'));
    await p.fill('[name=ai-reply]', slip);
    await p.click('[data-do=ai-read]');
    await p.locator('[data-part=app] .ai-ok').waitFor({ state: 'visible' });
    assert.match(await p.locator('[data-do=ai-mended]').textContent(), /I put right 1 small slip/);
    assert.match(await p.inputValue('[name=ai-reply]'), /"Borrowed: " & loans/);
    assert.equal(await p.locator('[data-do=ai-make]').textContent(), 'Make the site');
    await p.screenshot({ path: '/tmp/site-mended.png' });
    await p.click('[data-do=ai-put-back]');
    await p.locator('[data-part=app] .ai-bad').waitFor({ state: 'visible' });
    assert.equal(await p.inputValue('[name=ai-reply]'), slip);

    await p.fill('[name=ai-reply]', combinedReply(GOOD_SITE, GOOD_APP.replace('CountText.text =', 'CountTxt.text =')));
    await p.click('[data-do=ai-read]');
    await p.locator('[data-do=ai-maybe]').click();
    await p.locator('[data-part=app] .ai-ok').waitFor({ state: 'visible' });
    assert.match(await p.inputValue('[name=ai-reply]'), /- CountText\.text =/);
    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('broken app -> repair one half keeps site; Make the site without the app strips App; mismatched names & no App line', async () => {
  const p = await open();
  try {
    await fromCreate(p, 'ai');
    await p.check('[data-do=ai-include-app]');
    await p.click('[data-do=ai-tab-2]');

    // 1. Good site + broken app -> Copy errors highlighted (app only), Make the site without the app enabled
    await p.fill('[name=ai-reply]', combinedReply(GOOD_SITE, BROKEN_APP_READ));
    await p.click('[data-do=ai-read]');
    await p.locator('[data-part=site] .ai-ok').waitFor({ state: 'visible' });
    await p.locator('[data-part=app] .ai-bad').waitFor({ state: 'visible' });
    assert.equal(await p.locator('[data-do=ai-make]').textContent(), 'Make the site without the app');
    assert.equal(await p.isDisabled('[data-do=ai-make]'), false);
    assert.ok(await p.locator('[data-do=ai-errors]').evaluate((b) => b.classList.contains('main-button')));
    await p.click('[data-do=ai-errors]');
    await p.waitForFunction(() => document.querySelector('[data-do=ai-errors]').textContent === 'Copied');
    const errText = await clip(p);
    assert.match(errText, /App Builder could not read/);
    assert.doesNotMatch(errText, /Site Builder/);

    // 2. Repair reply with ONLY the fixed app -> keeps the good site from before!
    await p.fill('[name=ai-reply]', combinedReply('', GOOD_APP));
    await p.click('[data-do=ai-read]');
    await p.locator('[data-part=site] .ai-kept').waitFor({ state: 'visible' });
    await p.locator('[data-part=app] .ai-ok').waitFor({ state: 'visible' });
    assert.equal(await p.locator('[data-do=ai-make]').textContent(), 'Make the site');

    // 3. Mismatched names -> auto-connected with an amber note
    await p.fill('[name=ai-reply]', combinedReply(GOOD_SITE.replace('- App tool-finder:', '- App tool-search:'), GOOD_APP));
    await p.click('[data-do=ai-read]');
    await p.locator('[data-part=site] li.note').waitFor({ state: 'visible' });
    assert.match(await p.locator('[data-part=site] li.note').textContent(), /connected them automatically/);
    assert.equal(await p.locator('[data-do=ai-make]').textContent(), 'Make the site');

    // 4. Site with no App line -> placed at end of Home with a note
    const noApp = GOOD_SITE.replace('- App tool-finder: Find a tool to borrow\n', '');
    await p.fill('[name=ai-reply]', combinedReply(noApp, GOOD_APP));
    await p.click('[data-do=ai-read]');
    assert.match(await p.locator('[data-part=site] li.note').textContent(), /placed at the end of Home/);

    // 5. tryApp runtime warning -> Copy errors highlighted + Make it anyway enabled
    await p.fill('[name=ai-reply]', combinedReply(GOOD_SITE, BROKEN_APP_RUNTIME));
    await p.click('[data-do=ai-read]');
    await p.locator('[data-part=app] .ai-bad').waitFor({ state: 'visible' });
    assert.equal(await p.locator('[data-do=ai-make]').textContent(), 'Make it anyway');
    assert.equal(await p.isDisabled('[data-do=ai-make]'), false);
    assert.ok(await p.locator('[data-do=ai-errors]').evaluate((b) => b.classList.contains('main-button')));

    // 6. Make the site without the app -> strips App part cleanly
    await p.fill('[name=ai-reply]', combinedReply(GOOD_SITE, BROKEN_APP_READ));
    await p.click('[data-do=ai-read]');
    await p.locator('[data-part=app] .ai-bad').waitFor({ state: 'visible' });
    assert.equal(await p.locator('[data-do=ai-make]').textContent(), 'Make the site without the app');
    await p.click('[data-do=ai-make]');
    await p.locator('.window.ai').waitFor({ state: 'hidden' });
    assert.equal(await p.locator('[role=treeitem][data-tag="iframe.app-frame"]').count(), 0);

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('a site that names an app, pasted without it: asks for the app, keeps the site, then makes both', async () => {
  const p = await open();
  const site = GOOD_SITE.replace('- App tool-finder:', '- App tool-finder, wide:');
  try {
    await fromCreate(p, 'ai');
    await p.click('[data-do=ai-tab-2]');
    await p.fill('[name=ai-reply]', site);
    await p.click('[data-do=ai-read]');
    await p.locator('[data-part=app] .ai-bad').waitFor({ state: 'visible' });
    assert.equal(await p.isChecked('[data-do=ai-include-app]'), true);
    assert.match(await p.locator('[data-part=app]').textContent(), /Your site is ready, but its app “tool-finder” isn’t here yet/);
    assert.doesNotMatch(await p.locator('.ai-found').textContent(), /Leave it out/);
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    const ask = p.locator('[data-do=ai-errors]');
    assert.equal(await ask.textContent(), 'Ask AI for the app');
    await ask.click();
    await p.waitForFunction(() => document.querySelector('[data-do=ai-errors]').textContent === 'Copied');
    assert.match(await clip(p), /just the app[^]*App Builder Event Text syntax/);

    await p.fill('[name=ai-reply]', combinedReply('', GOOD_APP));
    assert.equal(await ask.textContent(), 'Copy errors for AI');
    await p.click('[data-do=ai-read]');
    await p.locator('[data-part=site] .ai-kept').waitFor({ state: 'visible' });
    await p.locator('[data-part=app] .ai-ok').waitFor({ state: 'visible' });
    await p.click('[data-do=ai-make]');
    await p.locator('.window.ai').waitFor({ state: 'hidden' });
    assert.equal(await p.locator('[role=treeitem][data-tag="iframe.app-frame"]').count(), 1);

    // A site without an app, after one ticked the box by itself, is only a site again
    await fromCreate(p, 'ai');
    await p.click('[data-do=ai-tab-2]');
    await p.fill('[name=ai-reply]', site.replace(/- App .*\n/, ''));
    await p.click('[data-do=ai-read]');
    await p.locator('.ai-found > .ai-ok').waitFor({ state: 'visible' });
    assert.equal(await p.isChecked('[data-do=ai-include-app]'), false);
    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('single-file fallback: if app-ai.js is unavailable, site-only works and ticking shows a calm message', async () => {
  const p = await open({ blockAppAi: true });
  try {
    await fromCreate(p, 'ai');
    await p.check('[data-do=ai-include-app]');
    await p.locator('.ai-app-box .ai-app-err').waitFor({ state: 'visible' });
    assert.match(await p.locator('.ai-app-box .ai-app-err').textContent(), /app-ai\.js beside this file/);
    // Unticking still works for site-only
    await p.uncheck('[data-do=ai-include-app]');
    await p.click('[data-do=ai-copy]');
    await p.waitForFunction(() => document.querySelector('[data-do=ai-copy]').textContent === 'Copied');
    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('CSS checkbox, safe review, unsafe paste and exact combined reply', async () => {
  const p = await open();
  const outside = [];
  p.context().on('request', r => { if (r.url().includes('example.test')) outside.push(r.url()); });
  const reply = name => readFileSync(new URL('../../../tests/evals/site-css-ai/'+name+'-reply.txt', import.meta.url), 'utf8');
  const css = '[name=ai-include-css]';
  try {
    await fromCreate(p, 'ai');
    assert.equal(await p.isChecked(css),false);
    await p.setViewportSize({width:1366,height:650});
    await p.fill('[name=ai-what]', 'Two-page chess club site. Purple heading on Home, green headings on Events, and a teal tournament heading on Events. Use a shared class, a page rule and an inline style. Add a Show more with a hint.');
    await p.fill('[name=ai-who]', 'Students interested in chess, want to find when the tournaments are on.');
    await p.check(css);
    await p.click('[data-do=ai-copy]');
    await p.waitForFunction(() => document.querySelector('[data-do=ai-copy]').textContent === 'Copied');
    assert.equal(await clip(p),readFileSync(new URL('../../../tests/evals/site-css-ai/css-prompt.txt',import.meta.url),'utf8'));
    if (process.env.CSS_EVIDENCE_DIR) await p.screenshot({path:process.env.CSS_EVIDENCE_DIR+'/copy-window.png'});
    await p.uncheck(css);
    await p.click('[data-do=ai-next]');
    const input = '[name=ai-reply]';
    await p.fill(input, reply('css').replace('color: purple;', 'background: url(https://example.test/pixel.png);'));
    await p.click('[data-do=ai-read]');
    assert.equal(await p.isDisabled('[data-do=ai-make]'),true);
    assert.equal(await p.locator('.ai-pages iframe').count(),0);
    await p.click('[data-do=ai-errors]');
    await p.waitForFunction(() => document.querySelector('[data-do=ai-errors]').textContent === 'Copied');
    assert.match(await clip(p), /line 12/);
    await p.fill(input,reply('css'));
    await p.click('[data-do=ai-read]');
    assert.equal(await p.isDisabled('[data-do=ai-make]'),false);
    const home = p.frameLocator('.ai-pages iframe >> nth=0'), events = p.frameLocator('.ai-pages iframe >> nth=1');
    const colour = (f,sel) => f.locator(sel).first().evaluate(e=>getComputedStyle(e).color);
    assert.equal(await colour(home,'h1'),'rgb(128, 0, 128)');
    assert.equal(await colour(events,'h1'),'rgb(0, 128, 0)');
    assert.equal(await colour(events,'#tournaments'),'rgb(0, 128, 128)');
    await p.locator('.ai-css-review summary').click();
    assert.match(await p.locator('.ai-css-review').textContent(), /Events \/ Heading/);
    await p.locator('.ai-css-source').last().scrollIntoViewIfNeeded();
    if (process.env.CSS_EVIDENCE_DIR) await p.screenshot({path:process.env.CSS_EVIDENCE_DIR+'/review-window.png'});
    await p.click('[data-do=ai-make]');
    assert.equal(await colour(p.frameLocator('iframe[title="Preview of your page"]'),'h1'),'rgb(128, 0, 128)');
    await fromCreate(p,'ai');
    await p.click('[data-do=ai-tab-1]');
    await p.fill('[name=ai-what]','School reading challenge site with bright orange rounded cards and a Show more section for reading tips.');
    await p.fill('[name=ai-who]','Students tracking books they have read.');
    await p.check(css); await p.check('[name=ai-include-app]');
    await p.fill('[name=ai-app-what]','One simple counter for books read, with an Add book button and Reset button.');
    await p.click('[data-do=ai-copy]');
    const expected=readFileSync(new URL('../../../tests/evals/site-css-ai/combined-prompt.txt',import.meta.url),'utf8');
    await p.waitForFunction(expected => navigator.clipboard.readText().then(text=>text===expected),expected);
    await p.click('[data-do=ai-tab-2]');
    await p.fill(input,reply('combined'));
    await p.click('[data-do=ai-read]');
    await p.waitForSelector('.ai-part[data-part=app] .ai-ok');
    assert.equal(await p.isDisabled('[data-do=ai-make]'),false);
    assert.match(await p.locator('.ai-css-review').textContent(),/2 site rules/);
    const card = p.frameLocator('.ai-pages iframe').locator('.reading-card').first();
    assert.equal(await card.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 157, 50)');
    assert.equal(await card.evaluate(e=>getComputedStyle(e).borderRadius),'24px');
    assert.equal(await p.frameLocator('.ai-pages iframe').locator('details').count(),1);
    const tryFrame = p.frameLocator('iframe.ai-app-frame');
    await tryFrame.locator('[data-ab="widget:AddBtn"]').waitFor({state:'visible'});
    await tryFrame.locator('[data-ab="widget:ResetBtn"]').click();
    await tryFrame.locator('[data-ab="widget:AddBtn"]').click();
    await tryFrame.locator('[data-ab="widget:CountLabel"]').getByText('Books read: 1', { exact: true }).waitFor();
    await tryFrame.locator('[data-ab="widget:ResetBtn"]').click();
    await tryFrame.locator('[data-ab="widget:CountLabel"]').getByText('Books read: 0', { exact: true }).waitFor();
    assert.deepEqual(outside,[]);
    assert.deepEqual(p.errors,[]);
  } finally { await p.context().close(); }
});
