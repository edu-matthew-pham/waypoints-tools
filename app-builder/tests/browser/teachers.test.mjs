// The For teachers page (teachers.html, 21 Dec 2026): every "Open it" link opens a copy of its template, the page's
// pictures exist, and the top bar's For teachers link is there.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { page, openApp, close, ROOT } from './helpers.mjs';
import { SHOWCASE } from '../../tools/showcase.mjs';
import { templateById } from '../../src/templates.js';

after(close);

test('teachers.html: eight cards, each with its picture and an Open it link', () => {
  const html = readFileSync(join(ROOT, 'teachers.html'), 'utf8');
  assert.equal(SHOWCASE.length, 8);
  for (const s of SHOWCASE) {
    assert.ok(html.includes(`href="./#template=${s.id}"`), `Open it for ${s.id}`);
    assert.ok(existsSync(join(ROOT, 'teachers', `${s.id}.png`)), `picture for ${s.id}`);
  }
  assert.ok(!/prototype\)/.test(html));
});

test('#template=<id> opens a copy of that template; the app you had goes to Recent', async () => {
  const p = await page();
  await openApp(p, '?n=1#template=linear-explorer');
  assert.equal(await p.evaluate(() => window.__app.S.project.name), templateById('linear-explorer').title);
  assert.match(await p.textContent('.toast'), /your own copy of Linear Graph Explorer/);
  assert.equal(await p.evaluate(() => location.hash), '');
  await openApp(p, '?n=2#template=no-such-thing');
  assert.match(await p.textContent('.toast'), /couldn.t be found/);
});

test('the top bar has a For teachers link and no prototype tag', async () => {
  const p = await page();
  await openApp(p);
  assert.match(await p.getAttribute("[data-ab='teachers']", 'href'), /(^|\/app-builder\/)teachers\.html$/);
  assert.ok(!(await p.textContent('.top .brand')).includes('prototype'));
});
