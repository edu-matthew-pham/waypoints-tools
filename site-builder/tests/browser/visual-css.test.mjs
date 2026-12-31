// End-to-end tests for Visual controls for CSS (Change its CSS) in real Chromium.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { add, exampleProject, packed, uid } from '../../src/core/tree.js';
import { createComponent } from '../../src/core/components.js';
import { applyComponentLook } from '../../src/core/component-looks.js';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const URL_ = 'http://127.0.0.1:8158/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(project, level = 4) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  await p.addInitScript((data) => {
    try { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', data); } catch {}
  }, JSON.stringify(packed(project)));
  await p.goto(`${URL_}?level=${level}`);
  return { p, ctx };
}

const frame = (p) => p.frameLocator('iframe[title="Preview of your page"]');

test('Visual CSS: edits an existing rule in place, preserves comments, syncs My components, and Undoes', async () => {
  const project = exampleProject();
  const card = project.pages[0].children.find((n) => n.type === 'cards').children[0];
  const comp = createComponent(project, card, 'Club banner', uid);
  project.customCss = applyComponentLook(project, comp, 'border', 'yes')
    .replace('border: 1px solid var(--line);', 'border: 2px solid #1f4e5f; /* keep me */');

  const { p, ctx } = await open(project, 3);
  try {
    await p.locator('.tree [role=treeitem][data-tag="div.card-row"] .twist').click();
    await p.locator('.tree [role=treeitem][data-tag="article.card.club-banner"]').first().click();

    // Auto-selects the component's named rule without asking "What should change?"
    await p.locator('.vc-table').waitFor({ state: 'visible' });
    assert.match(await p.locator('.vc-target').textContent(), /\.club-banner/);
    // Layout hides "Any property"
    assert.equal(await p.locator('.vc-any-row').count(), 0);

    // Change border width to 5px and colour to teal
    const widthInput = p.locator('[data-vc="border width type"]');
    await widthInput.fill('5');
    await widthInput.dispatchEvent('change');
    const colourInput = p.locator('[data-vc="border color type"]');
    await colourInput.fill('teal');
    await colourInput.dispatchEvent('change');

    const ruleText = await p.locator('[data-vc="code"]').inputValue();
    assert.match(ruleText, /border: 5px solid teal; \/\* keep me \*\//);
    assert.equal(await frame(p).locator('.club-banner').evaluate((e) => getComputedStyle(e).borderTopWidth), '5px');
    // My components Border row reflects hand-edited value
    assert.match(await p.locator('.comp-own').textContent(), /5px solid teal/);

    // Undo reverts colour change
    await p.locator('[data-do=undo]').click();
    assert.match(await p.locator('[data-vc="code"]').inputValue(), /border: 5px solid #1f4e5f;/);

    // Switching to Components hides Change its CSS
    await p.locator('[data-do=set]').selectOption('2');
    assert.equal(await p.locator('.vc').count(), 0);

    assert.deepEqual(p.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Visual CSS: starting with no CSS offers Every card / Just this card, Show dialog, and skips Every container', async () => {
  const project = exampleProject();
  add(project.pages[0], null, 'container');
  const { p, ctx } = await open(project, 4);
  try {
    await p.locator('.tree [role=treeitem][data-tag="div.card-row"] .twist').click();
    await p.locator('.tree [role=treeitem][data-tag="article.card"]').first().click();

    // Asks "What should change?"
    await p.locator('.vc-which').waitFor({ state: 'visible' });
    assert.equal(await p.locator('[data-vc="choice .card"]').count(), 1);
    assert.equal(await p.locator('[data-vc="choice new"]').count(), 1);

    // Choose "Every card" -> Show button lists 3 on 1 page and opens dialog
    await p.locator('[data-vc="choice .card"]').click();
    await p.locator('[data-vc="show"]').click();
    await p.locator('dialog.vc-all').waitFor({ state: 'visible' });
    assert.match(await p.locator('#vc-all-title').textContent(), /3 on 1 page/);
    await p.locator('dialog.vc-all button', { hasText: 'Close' }).click();

    // Choose again -> "Just this card": nothing written until a property is added, then class + rule arrive together
    await p.locator('[data-vc="which"]').click();
    await p.locator('[data-vc="name"]').fill('featured-card');
    await p.locator('[data-vc="choice new"]').click();
    assert.equal(await frame(p).locator('.featured-card').count(), 0);
    await p.locator('[data-vc="add padding"]').click();
    assert.equal(await frame(p).locator('.featured-card').count(), 1);
    assert.match(await p.locator('[data-vc="code"]').inputValue(), /\.featured-card \{[\s\S]*padding:/);

    // One Undo takes both the class and the rule back
    await p.locator('[data-do=undo]').click();
    assert.equal(await frame(p).locator('.featured-card').count(), 0);

    // Plain Container (bare <div>) must NOT offer "Every container"
    await p.locator('.tree [role=treeitem][data-tag="div"]').last().click();
    await p.locator('.vc-which').waitFor({ state: 'visible' });
    assert.equal(await p.locator('[data-vc="choice div"]').count(), 0);
    assert.equal(await p.locator('[data-vc="choice new"]').count(), 1);

    assert.deepEqual(p.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Visual CSS: Everything has Any property, Inline style label, unit menu, winning-rule warning, and event-linked variables', async () => {
  const project = exampleProject();
  const hero = project.pages[0].children.find((n) => n.type === 'hero');
  hero.props.classes = ['chosen'];
  project.customCss = '.chosen {\n  background: var(--chosen-background, gold);\n  padding: 2rem;\n}\n';
  project.pages[0].customCss = '.hero {\n  padding: 40px;\n}\n';

  const { p, ctx } = await open(project, 4);
  try {
    await p.locator('.tree [role=treeitem][data-tag^="section.hero"]').first().click();
    await p.locator('.vc-table').waitFor({ state: 'visible' });

    // Inline style fold has the new name
    assert.equal(await p.locator('.css-inline summary').textContent(), 'Inline style');

    // Winning-rule warning appears because Home's page CSS overrides .chosen padding
    await p.locator('.vc-loses').waitFor({ state: 'visible' });
    assert.match(await p.locator('.vc-loses').textContent(), /padding: 40px/);

    // Linked event variable shows note and preserves var(--chosen-background, ...) on edit
    assert.match(await p.locator('.vc-linked').textContent(), /An event changes this/);
    const bgType = p.locator('[data-vc="background type"]');
    assert.equal(await bgType.inputValue(), 'gold');
    await bgType.fill('teal');
    await bgType.dispatchEvent('change');
    assert.match(await p.locator('[data-vc="code"]').inputValue(), /background: var\(--chosen-background, teal\);/);

    // Everything has "Any property": add letter-spacing
    await p.locator('[data-vc="add"]').fill('letter-spacing');
    await p.locator('[data-vc="add value"]').fill('0.08em');
    await p.locator('[data-vc="add it"]').click();
    assert.match(await p.locator('[data-vc="code"]').inputValue(), /letter-spacing: 0\.08em;/);

    // Switch padding unit to expression -> calc(2rem)
    await p.locator('[data-vc="padding unit"]').click();
    await p.locator('.vc-table .menu:not([hidden]) [data-unit="expression"]').click();
    assert.match(await p.locator('[data-vc="code"]').inputValue(), /padding: calc\(2rem\);/);

    assert.deepEqual(p.errors, []);
  } finally {
    await ctx.close();
  }
});
