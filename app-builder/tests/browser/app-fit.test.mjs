// "Fit to what's in it": the setting, the line on Design, Run's note, and the player on a page of its own.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, loadProject, launch, ROOT } from './helpers.mjs';

after(close);
const PLAYER = readFileSync(ROOT + 'app-player.js', 'utf8');
const one = (kind, name, at) => ({ name, kind, instanceVars: [], instances: [{ id: name, x: 20, y: 20, w: 160, h: 48, text: name, visible: true, vars: {}, ...at }] });
const APP = {
  version: 4, name: 'Strip', device: 'wide', features: { level: 4 }, variables: [],
  screens: [{ id: 'main', name: 'Home', objects: [one('button', 'Say', { y: 160 }), one('button', 'Ask', { x: 200, y: 160 }), one('button', 'Drop', { x: 380, y: 160 }), one('text', 'Low', { y: 100 })],
    events: [
      { id: 'e1', conds: [{ type: 'onClicked', target: 'Say' }], actions: [{ type: 'askConfirm', tag: '"ok"', message: '"A message long enough to need two lines on a phone, or even three of them"' }], children: [] },
      { id: 'e2', conds: [{ type: 'onClicked', target: 'Ask' }], actions: [{ type: 'askInput', tag: '"name"', message: '"What is your name?"' }], children: [] },
      { id: 'e3', conds: [{ type: 'onClicked', target: 'Drop' }], actions: [{ type: 'setSize', target: 'Low', prop: 'y', value: '600' }], children: [] },
    ] }],
};

// The player in a frame of the given width, shaped as a site shapes it
async function framed(width, project) {
  const b = await launch(), ctx = await b.newContext({ viewport: { width, height: 700 } });
  const p = await ctx.newPage();
  p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
  await p.route('http://fit.test/**', (r) => {
    if (r.request().url().endsWith('app-player.js')) return r.fulfill({ contentType: 'application/javascript', body: PLAYER });
    const json = JSON.stringify(project).replace(/</g, '\\u003c');
    r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta name="viewport" content="width=device-width"><style>html,body{margin:0;height:100%}.app-player{width:100%;height:100%}</style><body><script type="application/json" data-app-player>${json}</script><script src="app-player.js"></script>` });
  });
  await p.goto('http://fit.test/');
  await p.locator('.stage').waitFor();
  return p;
}
const box = (p, sel) => p.locator(sel).first().boundingBox();

test('a fitted app fills a short frame with nothing cut off, and takes no focus on loading', async () => {
  const p = await framed(1000, { ...APP, fit: 16 });
  await p.setViewportSize({ width: 1000, height: Math.round(1000 * 224 / 1200) });
  await p.waitForTimeout(100);
  const stage = await box(p, '.stage');
  assert.ok(Math.abs(stage.width - 1000) < 2 && stage.y >= -1 && stage.y + stage.height <= 1000 * 224 / 1200 + 1, JSON.stringify(stage));
  assert.equal(await p.evaluate(() => document.activeElement === document.body), true);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('the same app without the setting plays at its usual size, and takes the keyboard', async () => {
  const p = await framed(900, APP);
  assert.equal(await p.locator('.play-fit').count(), 0);
  const stage = await box(p, '.stage');
  assert.ok(Math.abs(stage.width / stage.height - 1200 / 720) < 0.02);
  assert.equal(await p.evaluate(() => document.activeElement.classList.contains('stage')), true);
  await p.context().close();
});

test('on a phone, a message and a question in a short frame scroll to their buttons', async () => {
  const p = await framed(390, { ...APP, fit: 16 });
  await p.setViewportSize({ width: 390, height: Math.round(390 * 224 / 1200) });
  for (const name of ['Say', 'Ask']) {
    await p.locator(`[data-ab="widget:${name}"] button`).click();
    const ok = p.locator('.ab-dlg .btn.primary');
    await ok.scrollIntoViewIfNeeded();
    const at = await ok.boundingBox();
    assert.ok(at.y >= 0 && at.y + at.height <= 390 * 224 / 1200 + 1 && at.x + at.width <= 390, name + ' ' + JSON.stringify(at));
    await ok.click();
    assert.equal(await p.locator('.ab-dlg').count(), 0);
  }
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('the tick, the space, the line on Design, and Run’s note', async () => {
  const p = await page(); await openApp(p);
  await loadProject(p, structuredClone(APP));
  assert.equal(await p.locator('.fit-line:visible').count(), 0);
  await p.locator('[data-ab="prop:fit"]').check();
  assert.match(await p.locator('.fit-box').innerText(), /1200×224 instead of 1200×720/);
  await p.locator('.fit-line:visible').waitFor();
  await p.locator('[data-ab="prop:fit-space"]').fill('40');
  await p.locator('[data-ab="prop:fit-space"]').press('Tab');
  assert.match(await p.locator('.fit-box').innerText(), /1200×248/);

  await p.click("[data-ab='tab:run']");
  const stage = await box(p, '.view-run .stage');
  assert.ok(Math.abs(stage.width / stage.height - 1200 / 248) < 0.05, JSON.stringify(stage));
  assert.equal(await p.locator('.fit-past').count(), 0);
  await p.locator('.view-run [data-ab="widget:Drop"] button').click();
  await p.locator('.fit-past').waitFor();
  assert.match(await p.locator('.fit-past').innerText(), /^Low has gone past the bottom/);

  await p.click("[data-ab='tab:design']");
  await p.locator('[data-ab="prop:fit"]').uncheck();
  await p.locator('.fit-line').waitFor({ state: 'hidden' });
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
