// Browser tests for the Templates gallery modal, ?template= links,
// Cards built-in pictures, and real MediaPipe classification on AI Shape Classifier.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { page, openApp, close, showTop, ROOT, BASE } from './helpers.mjs';

after(close);
const runTab = (p) => p.click("[data-ab='tab:run']");

const REPO_ROOT = join(ROOT, '..');
const MIME = {
  js: 'text/javascript',
  mjs: 'text/javascript',
  json: 'application/json',
  wasm: 'application/wasm',
  tflite: 'application/octet-stream',
};

async function routeTrainer(p) {
  await p.context().route(BASE + 'trainer/**', (r) => {
    const path = new URL(r.request().url()).pathname.slice(1);
    const file = join(REPO_ROOT, path);
    if (!existsSync(file) || statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: readFileSync(file), contentType: MIME[path.split('.').pop()] || 'application/octet-stream' });
  });
}

test('Templates modal renders every group and loads templates cleanly', async () => {
  const p = await page(); await openApp(p);
  await showTop(p, 'templates');
  await p.click("[data-ab='templates']");
  for (const tier of ['common', 'data', 'work', 'games', 'music', 'science', 'embeds', 'lessons']) {
    await p.click(`[data-ab='tpl-tier:${tier}']`);
    assert.ok(await p.locator('.tl-item').count() >= 1);
  }
  await p.click("[data-ab='tpl-tier:common']");
  await p.click("[data-ab='template:budget']");
  await p.waitForFunction(() => window.__app.S.project.name === 'Budget & Expense Tracker');
  await runTab(p);
  await p.waitForFunction(() => document.querySelectorAll('.view-run .w-chart svg rect').length === 5);
  assert.deepEqual(p.errors, []);
});

test('Recipe Box renders built-in pictures inside Cards', async () => {
  const p = await page(); await openApp(p, '?template=catalogue');
  await p.waitForFunction(() => window.__app.S.project.name === 'Recipe Box & Catalogue');
  await runTab(p);
  const pics = p.locator(".view-run [data-ab='widget:Grid'] img.card-pic");
  await pics.first().waitFor({ timeout: 5000 });
  assert.equal(await pics.count(), 6);
  assert.deepEqual(p.errors, []);
});

test('Memory Match and Jam Pad run in browser without errors', async () => {
  const p = await page(); await openApp(p, '?template=memory-match');
  await p.waitForFunction(() => window.__app.S.project.name === 'Memory Match');
  await runTab(p);
  await p.waitForFunction(() => document.querySelectorAll(".view-run [data-ab='widget:Tile']").length === 16);

  await showTop(p, 'templates');
  await p.click("[data-ab='templates']");
  await p.click("[data-ab='tpl-tier:music']");
  await p.click("[data-ab='template:jam-pad']");
  await p.waitForFunction(() => window.__app.S.project.name === 'Jam Pad');
  await runTab(p);
  await p.waitForFunction(() => document.querySelectorAll(".view-run [data-ab='widget:SequencerGrid'] .grd-cell").length === 32);
  assert.deepEqual(p.errors, []);
});

test('AI Shape Classifier loads pre-trained shapes-model.json and classifies a drawn circle with MediaPipe', { skip: process.env.BROWSER === 'firefox' ? 'the Firefox that tests use has no WebGL, which MediaPipe needs' : false }, async () => {
  const p = await page();
  await routeTrainer(p);
  await openApp(p, '?template=ai-shapes');
  await p.waitForFunction(() => window.__app.S.project.name === 'AI Shape Classifier' && window.__app.S.project.model?.classes?.length === 3);
  await runTab(p);

  const canvas = p.locator(".view-run [data-ab='widget:Pad'] canvas");
  await canvas.waitFor({ timeout: 5000 });
  const box = await canvas.boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const r = Math.min(box.width, box.height) * 0.3;

  await p.mouse.move(cx + r, cy);
  await p.mouse.down();
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    await p.mouse.move(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  await p.mouse.up();

  await p.click(".view-run [data-ab='widget:ClassifyButton']");
  await p.waitForFunction(() => /Looks like: Circle \(\d+%\)/.test(document.querySelector(".view-run [data-ab='widget:ResultText']")?.textContent || ''), null, { timeout: 25000 });
  assert.equal(await p.locator('.view-run .w-chart svg rect').count(), 3);
  assert.deepEqual(p.errors, []);
});

test('Wave 2 showcase: Kanban board, Data Logger line chart, and Branching Story Map tab', async () => {
  const p = await page(); await openApp(p, '?template=kanban');
  await p.waitForFunction(() => window.__app.S.project.name === 'Kanban Task Board');
  await runTab(p);
  await p.waitForFunction(() => document.querySelectorAll(".view-run [data-ab='widget:TodoCards'] .card-item").length === 3);
  await p.click(".view-run [data-ab='widget:TodoCards'] .card-item >> nth=0");
  await p.waitForFunction(() => document.querySelectorAll(".view-run [data-ab='widget:DoingCards'] .card-item").length === 2);

  await showTop(p, 'templates');
  await p.click("[data-ab='templates']");
  await p.click("[data-ab='tpl-tier:science']");
  await p.click("[data-ab='template:data-logger']");
  await p.waitForFunction(() => window.__app.S.project.name === 'Experiment Data Logger');
  await runTab(p);
  await p.waitForFunction(() => document.querySelectorAll('.view-run .w-chart svg polyline').length === 1);

  await showTop(p, 'templates');
  await p.click("[data-ab='templates']");
  await p.click("[data-ab='tpl-tier:data']");
  await p.click("[data-ab='template:story-guide']");
  await p.waitForFunction(() => window.__app.S.project.name === 'Trailhead Adventure');
  await p.click("[data-ab='tab:map']");
  await p.waitForFunction(() => document.querySelectorAll('.view-map .map-card').length === 5);
  assert.deepEqual(p.errors, []);
});

test('Wave 3 showcase: 2D Grid Studio, Custom Widget + Headless Embed postMessage', async () => {
  const p = await page(); await openApp(p, '?template=grid-studio');
  await p.waitForFunction(() => window.__app.S.project.name === '2D Grid Studio');
  await runTab(p);
  await p.waitForFunction(() => document.querySelectorAll(".view-run [data-ab='widget:CanvasGrid'] .grd-cell").length === 64);

  await showTop(p, 'templates');
  await p.click("[data-ab='templates']");
  await p.click("[data-ab='tpl-tier:embeds']");
  await p.click("[data-ab='template:custom-embed']");
  await p.waitForFunction(() => window.__app.S.project.name === 'Custom Widget & Headless Embed');
  await runTab(p);
  await p.click(".view-run [data-ab='widget:FactorButton']");
  await p.waitForFunction(() => /360 = 2 × 2 × 2 × 3 × 3 × 5/.test(document.querySelector(".view-run [data-ab='widget:FactorsText']")?.textContent || ''), null, { timeout: 5000 });
  assert.deepEqual(p.errors, []);
});

test('Refined Tabs & Container templates switch panels cleanly and preserve state in Run mode', async () => {
  const p = await page(); await openApp(p, '?template=toolkit');
  await p.waitForFunction(() => window.__app.S.project.name === 'Pocket Toolkit');
  await runTab(p);

  await p.click(".view-run [data-ab='widget:ToolTabs'] .tab-btn[data-tab='Units']");
  const unitInput = p.locator(".view-run [data-ab='widget:UnitInput'] input");
  await unitInput.waitFor({ state: 'visible', timeout: 5000 });
  await unitInput.fill('42');
  await p.click(".view-run [data-ab='widget:ToolTabs'] .tab-btn[data-tab='Grade']");
  await p.locator(".view-run [data-ab='widget:ScoreInput'] input").waitFor({ state: 'visible', timeout: 5000 });
  await p.click(".view-run [data-ab='widget:ToolTabs'] .tab-btn[data-tab='Units']");
  assert.equal(await unitInput.inputValue(), '42');

  await openApp(p, '?template=loan-tracker');
  await p.waitForFunction(() => window.__app.S.project.name === 'Gear Loan Tracker');
  await runTab(p);
  await p.click(".view-run [data-ab='widget:ViewTabs'] .tab-btn[data-tab='History']");
  await p.locator(".view-run [data-ab='widget:HistoryTable']").waitFor({ state: 'visible', timeout: 5000 });
  await p.click(".view-run [data-ab='widget:ViewTabs'] .tab-btn[data-tab='Faults & Export']");
  await p.locator(".view-run [data-ab='widget:ExcelButton']").waitFor({ state: 'visible', timeout: 5000 });
  assert.deepEqual(p.errors, []);
});

test('Make a Tune: keys played on the Piano join the tune, and Play tune marks each one', async () => {
  const p = await page(); await openApp(p, '?template=make-a-tune');
  await p.waitForFunction(() => window.__app.S.project.name === 'Make a Tune');
  await runTab(p);
  const w = (name) => p.locator(`.view-run [data-ab='widget:${name}']`), tune = async () => (await w('TuneText').innerText()).split(/\s+/).join(' ');
  assert.equal(await tune(), 'E D C D E E E');
  await w('ClearButton').click();
  for (const note of [60, 64]) { const key = w('Piano').locator(`[data-note="${note}"]`), b = await key.boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height * 0.85); await p.mouse.down(); await p.mouse.up(); }
  await p.waitForFunction(() => /^C\s+E$/.test(document.querySelector(".view-run [data-ab='widget:TuneText']").innerText.trim()), null, { timeout: 4000 }); // drawn on the next frame
  // lit for half a second, which waitFor can step over on a busy machine (it looks about that often): watch every frame
  const lit = p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Piano'] [data-note='64'].hi"), null, { timeout: 5000, polling: 'raf' });
  await w('PlayButton').click();
  await lit;
  assert.equal(await tune(), 'C E', 'playing it back adds nothing');
  assert.deepEqual(p.errors, []);
});
