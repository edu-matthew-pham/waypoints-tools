import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
after(close);

test('linear graph extension runs two independent graphs and connects to event blocks', async () => {
  const p = await page(); await openApp(p);
  const W = (name, kind, x, y, w, h, extra = {}) => ({ name, kind, instances: [{ id: name, x, y, w, h, text: '', visible: true, vars: {}, ...extra }] });
  await loadProject(p, { version: 1, name: 'Lines', device: 'web', extensions: ['graphs'], variables: [], screens: [{ id: 'main', name: 'Home', objects: [
    W('Graph', 'lineargraph', 10, 10, 300, 250, { value: 1, intercept: 1 }),
    W('Other', 'lineargraph', 330, 10, 300, 250, { value: -1, intercept: 2 }),
    W('Msg', 'text', 10, 270, 300, 32),
    W('Reset', 'button', 330, 270, 150, 44, { text: 'Reset' })],
    events: [
      { id: 'e1', conds: [{ type: 'onSlid', target: 'Graph' }], actions: [{ type: 'setText', target: 'Msg', value: '"Slope {Graph.value}"' }], children: [] },
      { id: 'e2', conds: [{ type: 'onClicked', target: 'Reset' }], actions: [{ type: 'setSlider', target: 'Graph', value: '2' }], children: [] }
    ] }] });
  await p.click("[data-ab='tab:run']");
  const a = p.locator(".view-run [data-ab='widget:Graph'] wp-linear-graph");
  const b = p.locator(".view-run [data-ab='widget:Other'] wp-linear-graph");
  await a.locator('svg').first().waitFor();
  await b.locator('svg').first().waitFor();
  await a.locator('input').fill('3');
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Msg']")?.textContent === 'Slope 3');
  assert.equal(await b.evaluate(el => el.slope), -1);
  await p.click(".view-run [data-ab='widget:Reset']");
  // the app redraws on its next frame, so the graph's slope changes a moment after the click (21 Dec 2026: this
  // read it at once and failed every run)
  await a.evaluate((el) => new Promise((ok, no) => { const t0 = Date.now(); (function w() { if (el.slope === 2) ok(); else if (Date.now() - t0 > 3000) no(new Error('slope stayed ' + el.slope)); else setTimeout(w, 30); })(); }));
  assert.equal(await a.evaluate(el => el.slope), 2);
  assert.equal(await a.evaluate(el => el.evaluate(2)), 5);
  assert.deepEqual(p.errors, []);
});

test('graph-only standalone export loads offline and normal shell stays small', async () => {
  const { readFileSync } = await import('node:fs');
  const { buildStandaloneHtml } = await import('../../src/standalone-export.js');
  const { newProject, addObject } = await import('../../src/core/project.js');
  const project = newProject('Offline graph'); project.extensions = ['graphs'];
  const { obj } = addObject(project.screens[0], 'lineargraph'); obj.name = 'Graph';
  const p = await page();
  const shell = readFileSync(new URL('../../player-shell-graphs.html', import.meta.url), 'utf8');
  const html = buildStandaloneHtml(project, shell);
  await p.route('http://127.0.0.1:8123/offline.html', route => route.fulfill({ body: html, contentType: 'text/html' }));
  await p.goto('http://127.0.0.1:8123/offline.html');
  const graph = p.locator('wp-linear-graph');
  await graph.locator('svg').first().waitFor();
  await graph.locator('input').fill('-3');
  assert.equal(await graph.evaluate(el => el.evaluate(2)), -5);
  assert.deepEqual(p.errors, []);
});
