// End-to-end test for Text section, Gallery, Table, and Form in real Chromium (from built index.html).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8129/site-builder/';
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

test('Text section, Gallery, Table, and Form: add, edit in Settings, and verify preview + code', async () => {
  const p = await open([1366, 650]);
  try {
    const frame = p.frameLocator('iframe[title="Preview of your page"]');

    // Text section
    await p.locator('.add .tile[data-add=section]').click();
    assert.equal(await frame.locator('section.text-section').count(), 1);

    // Gallery (+ Add an image button in Settings)
    await p.locator('.add .tile[data-add=gallery]').click();
    assert.equal(await frame.locator('.gallery img').count(), 3);
    await p.locator('.props button[data-add=image]').click();
    assert.equal(await frame.locator('.gallery img').count(), 4);

    // Table (add a row and edit a cell)
    await p.locator('.add .tile[data-add=table]').click();
    await p.locator('[data-do=table-add-row]').click();
    assert.equal(await frame.locator('.data-table tbody tr').count(), 3);
    await p.locator('.table-ed tbody tr').nth(2).locator('input').first().fill('Saturday');
    assert.equal(await frame.locator('.data-table tbody tr').nth(2).locator('td').first().textContent(), 'Saturday');

    // Form (add a field and change submit button text)
    await p.locator('.add .tile[data-add=form]').click();
    await p.locator('[data-do=form-add-field]').click();
    assert.equal(await frame.locator('.site-form label').count(), 4);
    await p.locator('.props input[name=submit]').fill('Join now');
    assert.equal(await frame.locator('.site-form button[type=submit]').textContent(), 'Join now');

    // Code tab has all four CSS sections
    await p.locator('#panel-code').click();
    await p.getByRole('tab', { name: 'css/style.css' }).click();
    const css = await p.locator('#code').textContent();
    assert.match(css, /\.text-section \{/);
    assert.match(css, /\.gallery \{/);
    assert.match(css, /\.data-table \{/);
    assert.match(css, /\.site-form \{/);

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});
