// The guide page on its own (guide/index.html): it loads with its pictures, Show: Blocks · Text · Both hides one side
// and is remembered, a Try this app link opens that app in App Builder, and the Events tab links to the guide.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, BASE } from './helpers.mjs';

after(close);

test('the guide works on its own', async () => {
  const p = await page({ view: [1300, 900] });
  await p.goto(BASE + 'guide/index.html');
  assert.equal(await p.locator('h1').textContent(), 'Blocks and event text');
  assert.equal(await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).length), 0, 'no broken pictures');
  // Show: Text hides the block drawings, and stays after a reload
  await p.click(".wpt-et-nav .wpt-et-mode button[data-m='t']");
  assert.equal(await p.locator('.wpt-et-wrap').getAttribute('data-mode'), 't');
  assert.equal(await p.locator('#s-decide .wpt-et-sheet').isVisible(), false);
  await p.reload();
  assert.equal(await p.locator('.wpt-et-wrap').getAttribute('data-mode'), 't');
  // a section's Try this app opens that app in App Builder
  const href = await p.locator('#s-decide .wpt-et-app .wpt-et-try').getAttribute('href');
  await p.goto(new URL(href, BASE + 'guide/index.html').href);
  await p.waitForSelector("[data-ab='tab:design']");
  assert.equal(await p.locator("[data-ab='project-name']").inputValue(), 'Make decisions', 'the Make decisions app is open');
  assert.deepEqual(p.errors, []);
});

test('the Events tab links to the guide', async () => {
  const p = await page();
  await openApp(p);
  await p.click("[data-ab='tab:events']");
  const a = p.locator("[data-ab='blocks-guide']");
  assert.ok(await a.isVisible());
  // served here as /index.html, not /app-builder/, so it points at the live guide (as in a lesson's copy)
  assert.equal(await a.getAttribute('href'), 'https://tools.learningwaypoints.com/app-builder/guide/');
  assert.equal(await a.getAttribute('target'), '_blank');
});
