// The Records & Work templates: an entry with a photo goes in, goes in date order, and stays after a reload in a shared link.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, showTop, close, BASE } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';
import { encodePlay } from '../../src/core/share-link.js';
after(close);
const at = (p, n) => p.locator(`[data-ab="widget:${n}"]`);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

for (const id of ['case-timeline', 'changes-log']) test(`${id}: add with a photo on a phone, then reload`, async () => {
  const p = await page({ view: [390, 780] });
  await p.goto(BASE + 'index.html#play=' + await encodePlay(buildTemplate(id)));
  await at(p, 'AddButton').click();
  await at(p, 'DateInput').locator('input').fill('2026-01-02');
  await at(p, 'WhatInput').locator('input').fill('First of all');
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-ab="photo-choose"]').click()]);
  await chooser.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await at(p, 'NoPhotoButton').waitFor();
  await at(p, 'SaveButton').click();
  const look = async () => {
    const t = await at(p, 'EntryCards').innerText();
    assert.match(t, /First of all/); assert.ok(t.indexOf('First of all') < t.indexOf(id === 'changes-log' ? 'Assumed the soil' : 'Moved in'), 'in date order');
    assert.ok(await p.locator('[data-ab="widget:CardPhoto"] img').first().evaluate((e) => e.complete && e.naturalWidth > 0));
  };
  await at(p, 'EntryCards').getByText('First of all').waitFor(); await look();
  await p.reload(); await at(p, 'EntryCards').getByText('First of all').waitFor(); await look();
  await at(p, 'EntryCards').getByText('First of all').click(); // change it: the photo comes off
  await at(p, 'NoPhotoButton').click(); await at(p, 'PhotoButton').waitFor(); await at(p, 'SaveButton').click();
  await at(p, 'EntryCards').getByText('First of all').click(); await at(p, 'PhotoButton').waitFor();
  await at(p, 'RemoveButton').click(); // and the whole entry goes
  await at(p, 'AddButton').waitFor(); assert.equal(await at(p, 'EntryCards').getByText('First of all').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('Records & Work lists them, and a template in two groups is in both', async () => {
  const p = await page(); await openApp(p);
  await showTop(p, 'templates'); await p.click('[data-ab="templates"]');
  await p.click('[data-ab="tpl-tier:work"]');
  for (const id of ['case-timeline', 'changes-log', 'document-checklist', 'rental-condition', 'development-record', 'hire-desk', 'cool-room']) assert.equal(await p.locator(`[data-ab="template:${id}"]`).count(), 1, id);
  if (process.env.SHOTS) await p.screenshot({ path: '/tmp/gallery.png' });
  await p.click('[data-ab="tpl-tier:science"]');
  assert.equal(await p.locator('[data-ab="template:cool-room"]').count(), 1);
  await p.click('[data-ab="tpl-tier:work"]'); await p.click('[data-ab="template:changes-log"]');
  await p.waitForFunction(() => window.__app.S.project.name === 'Changes Log');
  assert.deepEqual(p.errors, []);
});
