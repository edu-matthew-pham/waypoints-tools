import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, BASE, ROOT } from './helpers.mjs';
import { enabled, exercise, exerciseIdea, openReport } from '../../../shared/report/browser-checks.mjs';
import { VERSION } from '../../src/version.js';
import { decodeApp } from '../../src/core/share-link.js';
import { form, ideaForm } from '../../../shared/report/model.js';

after(close);
async function start(lesson = false) {
  const p = await page({ view: [1366,650], lessons: { 'code/apps/practice-tracker': 'practice-tracker' } });
  p.setDefaultTimeout(6000);
  const html = readFileSync(ROOT + 'index.html', 'utf8');
  await p.route(BASE + 'index.html**', r => r.fulfill({ contentType: 'text/html', body: enabled(html) }));
  await openApp(p, lesson ? '?lesson=code/apps/practice-tracker' : '');
  return p;
}

test('App Builder respects the form configuration', async () => {
  const p = await page();
  await openApp(p);
  await p.click('[data-ab=options]');
  assert.equal(await p.locator('[data-ab=report-problem]').count(), form ? 1 : 0);
  assert.equal(await p.locator('[data-ab=suggest-idea]').count(), ideaForm ? 1 : 0);
  await p.close();
});
test('App Builder reviews and copies reports', async () => {
  const p = await start();
  await exercise(p, '[data-ab=project-name]', '[data-ab="tab:events"]', 'Events', decodeApp);
  assert.deepEqual(p.errors, []);
  await p.close();
});
test('App Builder sends an idea, from Options or from Extensions', async () => {
  const p = await start();
  await exerciseIdea(p, '[data-ab=project-name]', 'App Builder', VERSION);
  await p.selectOption('[data-ab=level]', '4');
  await p.click('[data-ab=options]');
  await p.click('[data-ab=extensions]');
  await p.click('[data-ab=ext-idea]');
  await p.getByRole('dialog', { name: 'Suggest an idea' }).waitFor();
  assert.equal(await p.locator('dialog[open]').count(), 1);
  assert.deepEqual(p.errors, []);
  await p.close();
});
test('reporting during a locked step keeps the guide in place', async () => {
  const p = await start(true);
  await p.click('[data-ab="tutorial-step:2"]');
  await p.waitForSelector('body.tut-locked');
  await p.focus('[data-ab=options]');
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('.menu:visible [role^=menuitem]').count(), 1);
  await p.keyboard.press('Enter');
  const d = p.locator('dialog.problem-report');
  await d.getByLabel('What happened instead?').fill('Test');
  assert.match(await d.innerText(), /A practice tracker/);
  assert.match(await d.innerText(), /Step 2/);
  await d.getByText('Cancel').click();
  await p.waitForSelector('body.tut-locked [data-ab="tutorial-step:2"].on');
  assert.deepEqual(p.errors, []);
  await p.close();
});
test('a project with uploads offers a file link, never a partial project', async () => {
  const p = await start();
  await p.evaluate(() => { window.__app.S.project.assets = [{ name: 'PRIVATE PHOTO' }]; });
  const d = await openReport(p);
  await d.locator('[name=include]').check();
  await d.getByText(/This project needs a file/).waitFor();
  assert.ok(await d.getByText('Open Google Form').isDisabled());
  assert.equal(await d.getByLabel('Full link').inputValue(), '');
  assert.doesNotMatch(await d.innerText(), /PRIVATE PHOTO/);
  await d.locator('[name=include]').uncheck();
  assert.ok(await d.getByText('Open Google Form').isEnabled());
  await p.close();
});
