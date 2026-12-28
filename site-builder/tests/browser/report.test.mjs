import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { enabled, exercise, exerciseIdea, openReport } from '../../../shared/report/browser-checks.mjs';
import { VERSION } from '../../src/version.js';
import { decodeSite } from '../../src/core/share-link.js';
import { form, ideaForm } from '../../../shared/report/model.js';

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => b.close());
async function start(lesson = false, real = false) {
  const p = await b.newPage({ viewport: { width: 1366, height: 650 } });
  p.setDefaultTimeout(6000);
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const html = read('../../index.html');
  await p.route('http://localhost/**', r => r.fulfill({ contentType: 'text/html', body: real ? html : enabled(html) }));
  await p.route('https://tutorials.learningwaypoints.com/**', r => r.fulfill({ contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' }, body: read('../lessons/same-page-two-ways.json') }));
  await p.goto('http://localhost/' + (lesson ? '?lesson=code/site-builder/same-page-two-ways' : ''));
  return p;
}
test('Site Builder respects the form configuration', async () => {
  const p = await start(false, true);
  await p.click('[data-do=options]');
  assert.equal(await p.locator('[data-do=report-problem]').count(), form ? 1 : 0);
  assert.equal(await p.locator('[data-do=suggest-idea]').count(), ideaForm ? 1 : 0);
  await p.close();
});
test('Site Builder reviews and copies reports', async () => {
  const p = await start();
  await exercise(p, '[name=site-name]', '[data-do=preview]', 'Preview', decodeSite);
  await p.close();
});
test('Site Builder sends an idea', async () => {
  const p = await start();
  await exerciseIdea(p, '[name=site-name]', 'Site Builder', VERSION);
  await p.close();
});
test('Site Builder reports the current lesson and step', async () => {
  const p = await start(true);
  await p.locator('.step .dots button').nth(1).click();
  const d = await openReport(p);
  assert.match(await d.innerText(), /Same page, two ways/i);
  assert.match(await d.innerText(), /Step 2/);
  assert.equal(await p.locator('[data-do=suggest-idea]').count(), 0); // ideas aren't offered in a lesson
  await d.getByText('Cancel').click();
  assert.equal(await p.locator('.step .dots button').nth(1).getAttribute('aria-current'), 'step');
  await p.close();
});
