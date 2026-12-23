// End-to-end test for Custom HTML blocks in real Chromium (from the built index.html).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromShare } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8127/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(view = [1366, 650]) {
  const ctx = await browser.newContext({ viewport: { width: view[0], height: view[1] } });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  await p.goto(URL_);
  return p;
}

test('Custom HTML block: add, render, pull CSS, flag mistakes, strip scripts, and keep sibling picking in step', async () => {
  const p = await open([1366, 650]);
  try {
    // Add a Custom HTML block, then a Heading below it (tests 1-to-1 preview element mapping)
    await p.locator('.add .tile[data-add=html]').click();
    const box = p.locator('.props textarea[name=html]');
    await box.waitFor({ state: 'visible' });
    assert.match(await p.locator('.props .html-ok').textContent(), /No mistakes spotted/);

    // Type multiple tags + a button class + a script tag (script must be stripped in preview)
    await box.fill('<h3>Note</h3>\n<p>Two siblings</p>\n<a class="button" href="#">Action</a>\n<script>window.__ran = true;</script>');
    await p.locator('.add .tile[data-add=heading]').click();

    // Preview shows the heading and strips <script>
    const frame = p.frameLocator('iframe[title="Preview of your page"]');
    assert.equal(await frame.locator('.custom-html h3').textContent(), 'Note');
    assert.equal(await frame.locator('.custom-html script').count(), 0);

    // Code tab -> style.css automatically pulled in .button rules
    await p.locator('#panel-code').click();
    await p.getByRole('tab', { name: 'css/style.css' }).click();
    assert.match(await p.locator('#code').textContent(), /\.button \{/);

    // Switch back to Outline, pick the Custom HTML block, type a mistake, verify calm check note
    await p.locator('#panel-outline').click();
    await p.locator('.tree [role=treeitem][data-tag="div.custom-html"]').click();
    await p.locator('.props textarea[name=html]').fill('<a herf="index.html">Home</a>');
    assert.match(await p.locator('.props .block-found').textContent(), /href/i);
    assert.match(await p.locator('.tree [role=treeitem][data-tag="div.custom-html"] .snip.warn').textContent(), /1 check/);

    // Fix the mistake -> check clears
    await p.locator('.props textarea[name=html]').fill('<a href="index.html">Home</a>');
    assert.match(await p.locator('.props .html-ok').textContent(), /No mistakes spotted/);

    // Sibling heading below it is still pickable cleanly
    await p.locator('.tree [role=treeitem][data-tag="h1"]').click();
    assert.equal(await p.locator('.props h2').textContent(), 'Heading');

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('A mistake in a block never takes the rest of the page with it: while typing, in the code, or in the export', async () => {
  const p = await open([1366, 650]);
  try {
    await p.locator('.add .tile[data-add=html]').click(); const box = p.locator('.props textarea[name=html]'); await box.waitFor({ state: 'visible' });
    await p.locator('.add .tile[data-add=heading]').click(); await p.keyboard.press('Escape');
    await p.locator('.tree [role=treeitem][data-tag="div.custom-html"]').click();
    const frame = p.frameLocator('iframe[title="Preview of your page"]'), heading = frame.locator('body h1'), typed = '<style>\n.x { color: red }\n</style>\n<div class="card"><b>Hi</b></div>\n<!-- note -->\n</div></section>';
    for (let i = 1; i <= typed.length; i++) { await box.fill(typed.slice(0, i)); assert.equal(await heading.count(), 1, typed.slice(0, i)); assert.ok(await heading.isVisible()); }
    await box.fill('<style>\n.x {'); assert.equal(await p.locator('.props .block-found li').count(), 1);
    assert.equal(await box.inputValue(), '<style>\n.x {'); await p.locator('#panel-code').click(); assert.match(await p.locator('#code').textContent(), /<\/style> <!-- added by Site Builder: this style wasn’t closed -->/);
    const [d] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]); assert.match(readFileSync(await d.path(), 'latin1'), /added by Site Builder/); // (text in the zip isn't squashed)
    assert.match(await p.locator('body').innerText(), /A Custom HTML block on Home has a mistake\. Site Builder kept it from breaking the page, but check it\./);
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    await p.locator('#panel-outline').click(); await p.locator('.tree [role=treeitem][data-tag="h1"]').click(); assert.equal(await p.locator('.props h2').textContent(), 'Heading'); assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
});

test('renaming a page warns about a Custom HTML link in Settings and on export', async () => {
  const p = await open();
  try {
    await p.click('[data-do=add-page]');
    await p.fill('[name=page-name]', 'Trail');
    await p.locator('.pages [data-page]').first().click();
    await p.click('.tile[data-add=html]');
    const html = '<a href="trail.html">Go</a>';
    await p.fill('.props textarea[name=html]', html);
    assert.match(await p.textContent('.block-check'), /No mistakes spotted/);
    await p.locator('.pages [data-page]').nth(1).click();
    await p.fill('[name=page-name]', 'Hills');
    await p.locator('.pages [data-page]').first().click();
    await p.click('.tree [data-tag="div.custom-html"]');
    assert.equal(await p.inputValue('.props textarea[name=html]'), html);
    assert.match(await p.textContent('.block-check'), /no file called trail\.html/i);
    await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
    assert.match(await p.textContent('[role=status]'), /One link won’t work: look on Home/);
  } finally {
    await p.context().close();
  }
});
