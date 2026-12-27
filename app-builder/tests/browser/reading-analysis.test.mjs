import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { page, openApp, close, BASE } from './helpers.mjs';
import { buildStandaloneHtml } from '../../src/standalone-export.js';
import { buildTemplate, templateById } from '../../src/templates.js';
after(close);

async function exercise(p, prefix = '') {
  const frame = p.frameLocator(prefix + "[data-ab='widget:Reading'] iframe");
  const reading = frame.locator('reading-analysis');
  const feedback = p.locator(prefix + "[data-ab='widget:Feedback']");
  const choose = text => frame.locator('.reading .ra-t').filter({ hasText: text }).click();
  const check = () => frame.locator('simple-toolbar-button#check').locator('button').click();
  await choose('The library opened on Tuesday.');
  await check();
  await feedback.getByText('Try again', { exact: true }).waitFor();
  await p.locator(prefix + "[data-ab='widget:Attempts']").getByText('Attempts: 1', { exact: true }).waitFor();
  await p.locator(prefix + "[data-ab='widget:RetryButton']").click();
  await choose('The school used less mains water during the following month.');
  await check();
  await feedback.getByText('Correct', { exact: true }).waitFor();
  assert.equal(await reading.evaluate(e => e.isCorrect()), true);
  const isolation = await reading.evaluate(() => {
    let storage = false, parentRead = false;
    try { localStorage.setItem('probe', '1'); storage = true; } catch {}
    try { void parent.document.title; parentRead = true; } catch {}
    return { storage, parentRead };
  });
  assert.deepEqual(isolation, { storage: false, parentRead: false });
  assert.deepEqual(p.errors, []);
}

test('optional reading template loads, answers and responds to retry without external assets', async () => {
  const p = await page({ view: [1450, 1000] });
  const external = [], blocked = [];
  p.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(BASE)) external.push(r.url()); });
  p.on('console', m => { if (m.type() === 'error' && m.text().includes('Content Security Policy')) blocked.push(m.text()); });
  await p.context().route('https://**', r => r.abort());
  await openApp(p, '?template=reading-analysis');
  await p.click("[data-ab='tab:run']");
  await p.click("[data-ab='run-fullscreen']");
  await p.context().setOffline(true);
  await exercise(p, '.view-run ');
  assert.deepEqual(external, []);
  assert.deepEqual(blocked, []);
});

test('reading template exported as single HTML starts and works offline from disk', async () => {
  const p = await page({ view: [1450, 1000] });
  await p.context().route('https://**', r => r.abort());
  const project = buildTemplate('reading-analysis');
  templateById('reading-analysis').prepare(project, readFileSync(new URL('../../templates/reading-analysis.html', import.meta.url), 'utf8'));
  const shell = readFileSync(new URL('../../player-shell.html', import.meta.url), 'utf8');
  const dir = mkdtempSync(join(tmpdir(), 'wp-reading-'));
  try {
    const file = join(dir, 'reading.html');
    writeFileSync(file, buildStandaloneHtml(project, shell));
    await p.context().setOffline(true);
    await p.goto(pathToFileURL(file).href);
    await exercise(p);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('linear explorer template connects slider and buttons', async () => {
  const p = await page({ view: [1450, 1000] }); await openApp(p, '?template=linear-explorer');
  await p.click("[data-ab='tab:run']");
  const graph = p.locator(".view-run [data-ab='widget:Graph'] wp-linear-graph");
  await graph.locator('input').fill('3');
  await p.locator(".view-run [data-ab='widget:Result']").getByText('Slope: 3').waitFor();
  await p.locator(".view-run [data-ab='widget:FlatButton']").click();
  // the graph takes the new slope on the app's next frame, not at once (21 Dec 2026: read at once, it failed some runs)
  await graph.evaluate((el) => new Promise((ok, no) => { const t0 = Date.now(); (function w() { if (el.slope === 0) ok(); else if (Date.now() - t0 > 3000) no(new Error('slope stayed ' + el.slope)); else setTimeout(w, 30); })(); }));
  assert.equal(await graph.evaluate(e => e.slope), 0);
  assert.deepEqual(p.errors, []);
});

test('instrument sound lab triggers playback actions and changes feedback', async () => {
  const p = await page(); await openApp(p, '?template=instrument-lab');
  await p.click("[data-ab='tab:run']");
  await p.locator(".view-run [data-ab='widget:PlayButton']").click();
  await p.locator(".view-run [data-ab='widget:NoteInfo']").getByText('Piano, MIDI note 60').waitFor();
  await p.locator(".view-run [data-ab='widget:ElectronicButton']").click();
  await p.locator(".view-run [data-ab='widget:DrumInfo']").getByText('Electronic kick').waitFor();
  assert.deepEqual(p.errors, []);
});
