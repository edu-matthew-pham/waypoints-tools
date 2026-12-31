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

test('My components: buttons write Your CSS, stay hidden in Components set, and show Your own after hand edits', async () => {
  const p = await open([1366, 650]);
  try {
    await p.goto(URL_ + '?level=2');
    await p.getByRole('button', { name: 'Start with an example' }).click();
    await p.locator('.tree [role=treeitem][data-tag="div.card-row"] .twist').click();
    await p.locator('.tree [role=treeitem][data-tag="article.card"]').first().click();

    await p.locator('[data-do=save-component]').click();
    await p.locator('input[name=comp-name]').fill('Club banner');
    await p.locator('[data-do=save-component-confirm]').click();
    await p.locator('[data-comp-look="border:yes"]').click();

    // In Components set, Your CSS does not appear just because a button wrote a rule
    await p.locator('[data-do=look]').click();
    assert.equal(await p.locator('.css-fold').count(), 0);

    // Switch to Layout -> Your CSS has the rule; hand-edit border to 3px solid teal
    await p.locator('[data-do=set]').selectOption('3');
    if (!await p.locator('.css-fold').evaluate((e) => e.open)) await p.locator('.css-fold summary').click();
    const cssBox = p.locator('.css-fold textarea');
    assert.match(await cssBox.inputValue(), /\.club-banner \{[\s\S]*border: 1px solid var\(--line\);/);
    await cssBox.fill('/* My component: Club banner */\n.club-banner {\n  border: 3px solid teal;\n  padding: 2rem;\n}\n');

    // Back on the card: Border shows "Your own: 3px solid teal" and clicking Border: Show replaces only border
    await p.locator('.tree [role=treeitem][data-tag="article.card.club-banner"]').first().click();
    assert.match(await p.locator('.comp-own').textContent(), /Your own: 3px solid teal/);
    assert.equal(await p.locator('[data-comp-look="border:yes"]').getAttribute('aria-checked'), 'false');
    await p.locator('[data-comp-look="border:yes"]').click();
    assert.equal(await p.locator('[data-comp-look="border:yes"]').getAttribute('aria-checked'), 'true');
    assert.equal(await p.locator('.comp-own').count(), 0);

    await p.locator('[data-do=look]').click();
    const after = await p.locator('.css-fold textarea').inputValue();
    assert.match(after, /border: 1px solid var\(--line\);/);
    assert.match(after, /padding: 2rem;/);
    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});
