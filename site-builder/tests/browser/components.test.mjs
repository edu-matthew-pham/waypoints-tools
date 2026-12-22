// End-to-end test for My components in real Chromium (from the built index.html).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8126/site-builder/';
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

test('My components: save a card, add another copy, change shared look, detach, and undo', async () => {
  const p = await open([1366, 650]);
  try {
    // Load the Bush Club example
    await p.getByRole('button', { name: 'Start with an example' }).click();
    // Open the Card row in the outline and pick the first Card
    await p.locator('.tree [role=treeitem][data-tag="div.card-row"] .twist').click();
    await p.locator('.tree [role=treeitem][data-tag="article.card"]').first().click();

    // Save as my component: Event card
    await p.locator('[data-do=save-component]').click();
    await p.locator('input[name=comp-name]').fill('Event card');
    await p.locator('[data-do=save-component-confirm]').click();

    // Appears in Add -> My components and shows shared look controls
    const myTile = p.locator('.add .tile[data-component]', { hasText: 'Event card' });
    await myTile.waitFor({ state: 'visible' });
    assert.match(await p.locator('.comp-meta').textContent(), /\.event-card/);

    // Add a second copy from Add -> My components
    await myTile.click();
    assert.equal(await p.locator('.tree [role=treeitem][data-tag="article.card.event-card"]').count(), 2);
    assert.match(await p.locator('.comp-meta').textContent(), /used 2 times/);

    // Change shared look to Tinted + Centred and check style.css
    await p.locator('[data-comp-look="surface:tinted"]').click();
    await p.locator('[data-comp-look="align:centred"]').click();
    await p.locator('#panel-code').click();
    await p.getByRole('tab', { name: 'css/style.css' }).click();
    const css = await p.locator('#code').textContent();
    assert.match(css, /\.event-card \{/);
    assert.match(css, /background: var\(--soft\);/);
    assert.match(css, /text-align: center;/);

    // Detach one copy -> count drops to 1
    await p.locator('[data-do=detach-component]').click();
    await p.locator('#panel-outline').click();
    assert.equal(await p.locator('.tree [role=treeitem][data-tag="article.card.event-card"]').count(), 1);

    // Undo brings it back to 2
    await p.locator('[data-do=undo]').click();
    assert.equal(await p.locator('.tree [role=treeitem][data-tag="article.card.event-card"]').count(), 2);

    // Delete component keeps both cards as ordinary cards and removes My components tile
    await p.locator('[data-do=delete-component]').click();
    assert.equal(await p.locator('.add .tile[data-component]').count(), 0);
    assert.equal(await p.locator('.tree [role=treeitem][data-tag="article.card"]').count(), 4);

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});
