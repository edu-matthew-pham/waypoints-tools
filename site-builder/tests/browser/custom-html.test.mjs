// End-to-end test for Custom HTML blocks in real Chromium (from the built index.html).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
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
    await p.locator('.tree [role=treeitem][data-tag="h2"]').click();
    assert.equal(await p.locator('.props h2').textContent(), 'Heading');

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});
