// Development Record on a phone: an activity, what was learned, the totals, both printed logs, the spreadsheet, and a saved copy.
// SHOTS=<folder> saves a picture of each step, and the log as a PDF.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTemplate } from '../../src/templates.js';
import { encodePlay } from '../../src/core/share-link.js';
import { page, close, BASE } from './helpers.mjs';
after(close);
const at = (p, n) => p.locator(`[data-ab="widget:${n}"]`), shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, n + '.png') }); };
const press = (p, n) => at(p, n).locator('button').or(at(p, n).and(p.locator('button'))).first().click();
const fill = (p, n, words) => at(p, n).locator('input, textarea').first().fill(words), menu = (p, n) => at(p, 'MainMenu').getByText(n, { exact: true }).click();
const openLink = async (p) => { p.setDefaultTimeout(8000); await p.context().addInitScript(() => { window.__prints = 0; window.print = () => { window.__prints++; }; }); await p.goto(BASE + 'index.html#play=' + await encodePlay(buildTemplate('development-record'))); await at(p, 'ActivityCards').waitFor(); };
const print = async (p, button) => { const [paper] = await Promise.all([p.context().waitForEvent('page'), press(p, button)]); await paper.waitForFunction(() => window.__prints === 1, null, { timeout: 8000 }); return paper; };
const long = 'People remember one clear thing to do next. '.repeat(12) + 'The end.';

test('an activity, what was learned, the totals, the printed log and a saved copy', async () => {
  const p = await page({ view: [390, 800], dpr: process.env.SHOTS ? 2 : 1 }); await openLink(p);
  await at(p, 'TitleText').getByText('6.5 of 20 hours').waitFor(); await shot(p, 'dr-1-record');
  await press(p, 'AddButton'); await fill(p, 'TitleInput', 'Lab safety day'); await fill(p, 'HoursInput', '2.5');
  for (const s of ['Know your field', 'Work with other people']) await at(p, 'StandardTicks').getByText(s, { exact: true }).click();
  await shot(p, 'dr-2-activity'); await fill(p, 'LearnedInput', long); await at(p, 'SaveButton').scrollIntoViewIfNeeded(); await shot(p, 'dr-3-learned');
  await fill(p, 'LinkInput', 'certificate.pdf'); await press(p, 'SaveButton'); await p.getByText('That isn’t a web link').waitFor(); await fill(p, 'LinkInput', 'https://example.com/certificate'); await press(p, 'SaveButton');
  await at(p, 'TitleText').getByText('9 of 20 hours').waitFor();
  await at(p, 'ProgressFilter').getByText('To write up').click(); await at(p, 'ActivityCards').getByText('Lab safety day').waitFor({ state: 'detached' }); await at(p, 'ActivityCards').getByText('Talk on giving clear feedback (example)').waitFor();

  // their own standards, pasted in, and their name
  await menu(p, 'Set up'); await fill(p, 'NameInput', 'Sam Example'); await fill(p, 'NumberInput', '12345'); await shot(p, 'dr-4-setup'); await press(p, 'StandardsButton'); await fill(p, 'PasteInput', 'Keep people safe\nAssess, give feedback and report'); await press(p, 'AddStandardsButton');
  await at(p, 'StandardTable').getByText('Assess / give feedback and report').waitFor(); await shot(p, 'dr-5-standards'); await press(p, 'StandardsBack'); await press(p, 'KindsButton'); await shot(p, 'dr-6-kinds');
  await menu(p, 'Record'); await press(p, 'AddButton'); await at(p, 'StandardTicks').getByText('Assess / give feedback and report').scrollIntoViewIfNeeded(); await shot(p, 'dr-9-more');

  // the totals, and a page with and without what was learned
  await menu(p, 'Report'); await at(p, 'KindTotals').getByText('4 of 5').waitFor(); await shot(p, 'dr-7-report');
  const log = await print(p, 'PrintLogButton'), plain = await log.locator('body').innerText(); await log.close();
  for (const w of ['Professional development record', 'Sam Example', 'Registration number: 12345', 'Total: 9 hours', 'Lab safety day', 'Know your field, Work with other people']) assert.ok(plain.includes(w), w);
  assert.ok(!plain.includes('People remember')); assert.ok(!plain.includes('First aid refresher'), 'still to come');
  const full = await print(p, 'PrintAllButton'); assert.ok((await full.locator('body').innerText()).includes(long)); assert.match(await full.locator('body').innerText(), /To try: Cut our handover list to one page\.\s+How it went: People use it now\./);
  assert.equal(await full.evaluate(() => [...document.querySelectorAll('td, th')].some((c) => c.scrollWidth > c.clientWidth + 1)), false, 'every word fits'); if (process.env.SHOTS) { await full.pdf({ path: join(process.env.SHOTS, 'example.pdf'), format: 'A4' }); await full.screenshot({ path: join(process.env.SHOTS, 'dr-8-page.png'), fullPage: true }); } await full.close();
  const [sheet] = await Promise.all([p.waitForEvent('download'), press(p, 'SheetButton')]); assert.match(readFileSync(await sheet.path(), 'utf8'), /Lab safety day,2\.5,/);

  // kept after a reload, and a saved copy opens in a browser that has never seen it
  await menu(p, 'Set up'); const [file] = await Promise.all([p.waitForEvent('download'), press(p, 'BackupButton')]), copy = readFileSync(await file.path());
  await p.reload(); await at(p, 'TitleText').getByText('9 of 20 hours').waitFor(); await at(p, 'CopyText').getByText('Last copy saved').waitFor();
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(p.errors, []);
  const q = await page({ view: [390, 800] }); await q.context().route('https://example.com/**', (r) => r.fulfill({ contentType: 'text/html', body: 'certificate' })); await openLink(q); await menu(q, 'Set up'); const [c] = await Promise.all([q.waitForEvent('filechooser'), press(q, 'RestoreButton')]); await c.setFiles({ name: 'copy.json', mimeType: 'application/json', buffer: copy }); await q.getByRole('button', { name: 'Restore' }).click();
  await at(q, 'TitleText').getByText('9 of 20 hours').waitFor(); await at(q, 'ActivityCards').getByText('Lab safety day').click(); assert.equal(await at(q, 'LearnedInput').locator('textarea').or(at(q, 'LearnedInput').and(q.locator('textarea'))).first().inputValue(), long); const [tab] = await Promise.all([q.context().waitForEvent('page'), press(q, 'OpenButton')]); await tab.waitForURL('https://example.com/certificate', { waitUntil: 'commit' }); assert.deepEqual(q.errors, []);
});
