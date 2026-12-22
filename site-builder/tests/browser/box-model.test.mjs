// End-to-end test for Layout & Box-model view (margin/padding/content + Grid & Flex overlays) in real Chromium.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8130/site-builder/';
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

test('Boxes toggle shows margin/padding/content overlays and Grid + Flex notes without touching exported code', async () => {
  const p = await open([1366, 650]);
  try {
    await p.getByRole('button', { name: 'Start with an example' }).click();

    // Off by default
    const boxesBtn = p.locator('[data-do=boxes]');
    assert.equal(await boxesBtn.getAttribute('aria-pressed'), 'false');

    // Turn Boxes on and pick the Card row (CSS Grid)
    await boxesBtn.click();
    assert.equal(await boxesBtn.getAttribute('aria-pressed'), 'true');
    await p.locator('.tree [role=treeitem][data-tag="div.card-row"]').click();

    // Overlay shows margin, content, and 3 grid track items; Settings shows Grid note
    assert.equal(await p.locator('.box-overlay .bm-margin').count(), 1);
    assert.equal(await p.locator('.box-overlay .bm-content').count(), 1);
    assert.equal(await p.locator('.box-overlay .bm-track').count(), 3);
    assert.match(await p.locator('.box-panel .bm-note').textContent(), /^Grid · \d+ columns? · gap \d+ px/);

    // Add a Navbar (Flexbox) and check Flex note + track outlines
    await p.locator('.add .tile[data-add=navbar]').click();
    assert.match(await p.locator('.box-panel .bm-note').textContent(), /^Flex · row · wraps/);
    assert.ok(await p.locator('.box-overlay .bm-track').count() >= 1);

    // Code tab never contains any box-model overlay classes
    await p.locator('#panel-code').click();
    const html = await p.locator('#code').textContent();
    assert.doesNotMatch(html, /bm-margin|box-overlay/);

    // Remembered across reload
    await p.reload();
    assert.equal(await p.locator('[data-do=boxes]').getAttribute('aria-pressed'), 'true');

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});
