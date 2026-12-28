// The AI chat extension and many pictures at once (2.46.0), in the receipts template: copy, download, paste, check, add pages
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';
import { readZip } from '../../../shared/zip.js';

after(close);
const ANSWER = `Here are the receipts.

\`\`\`csv
code,shop,date,category,total,unsure,why
"R1","Harbour Lane Coffee","2027-03-03","Stock",186.50,"no",
"R2","Bluegum Fuel","2027-03-04","Travel",72.54,"no",
"R3","Tin Shed Hardware","2027-03-05","Equipment",59.85,"no",
"R4","Rosa's Flower Stall","2027-03-07","Other",28,"yes","It is handwritten, and flowers could be stock."
"R5","Paper & Pine","2027-03-08","Office",,"yes","There is a mark over the total."
\`\`\`
`;
test('photos out, an answer back, and every receipt checked', async () => {
  const p = await page(); p.setDefaultTimeout(6000);
  await openApp(p); await loadProject(p, buildTemplate('receipts'));
  await p.evaluate(() => { window.__app.setTab('run'); window.__copied = []; navigator.clipboard.writeText = async (t) => { window.__copied.push(t); }; });
  const run = p.locator('.stage:not(.design)').last(), w = (n) => run.locator(`[data-ab="widget:${n}"]`), shot = async (n) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${n}.png` }); };
  const go = (n) => w('MainMenu').getByText(n, { exact: true }).click(), box1 = (n) => w(n).locator('input');
  await w('ReceiptGallery').locator('img').nth(4).waitFor(); await shot('receipts');
  const save = p.waitForEvent('download'); await w('DownloadButton').click();
  const pdf = readFileSync(await (await save).path());
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-'); assert.match(pdf.toString('latin1'), /\/Count 5/);
  if (process.env.SHOT) (await import('node:fs')).writeFileSync(`${process.env.SHOT}.pdf`, pdf);
  await w('CopyButton').click(); await p.getByText('Prompt copied, with 5 rows from categories and 5 rows from receipts').waitFor();
  assert.match(await p.evaluate(() => window.__copied[0]), /exactly:\ncode,shop,date,category,total,unsure,why/);
  if (process.env.SHOT) (await import('node:fs')).writeFileSync(`${process.env.SHOT}-prompt.txt`, await p.evaluate(() => window.__copied[0]));

  await w('PasteButton').click();
  const box = p.locator('[data-ab="chat-answer"]'), put = p.locator('[data-ab="chat-put"]'), found = p.locator('[data-ab="chat-found"]');
  assert.ok(await put.isDisabled());
  await box.fill(ANSWER.replace('"R2"', '"R9"')); await found.getByText('no "R9" in receipts').waitFor(); assert.ok(await put.isDisabled()); await shot('problem');
  await p.locator('[data-ab="chat-fix"]').click(); await found.getByText('Copied').waitFor();
  assert.match(await p.evaluate(() => window.__copied[1]), /R9[\s\S]*whole answer again/);
  await box.fill(ANSWER); await found.getByText('Found 5 new rows').waitFor(); assert.ok(!/null|undefined/.test(await found.textContent())); await shot('found');
  await put.click();
  await w('ReceiptTitle').getByText('Receipt R1').waitFor(); assert.equal(await box1('DateInput').inputValue(), '2027-03-03'); assert.equal(await w('CategoryPicker').locator('select').inputValue(), 'Stock'); await shot('check');
  for (const n of ['R2', 'R3', 'R4', 'R5']) { await w('ConfirmButton').click(); await w('ReceiptTitle').getByText(`Receipt ${n}`).waitFor(); }
  await w('ConfirmButton').click(); await w('CheckedBar').getByText('80%').waitFor(); await shot('unsure'); // an empty total holds it back
  await box1('TotalInput').fill('58.40'); await w('ConfirmButton').click(); await p.locator('.ab-toast').getByText('Every receipt is confirmed').waitFor();
  await go('Spending'); await w('TotalText').getByText('$405.29 spent').waitFor(); await shot('spending');
  await go('Categories'); await w('CategoryTable').getByText('Stock', { exact: true }).click(); await p.locator('.ab-toast').getByText('so it stays').waitFor();
  await box1('NameInput').fill('Rent'); await w('CoversInput').locator('textarea').fill('The shop and the storeroom'); await w('AddCategoryButton').click(); await w('CategoryTable').getByText('Rent', { exact: true }).waitFor(); await shot('categories');
  await w('CategoryTable').getByText('Rent', { exact: true }).click(); await w('CategoryTable').getByText('Rent', { exact: true }).waitFor({ state: 'detached' });

  // pasting again fills in the same rows
  await go('Receipts'); await w('PasteButton').click(); await box.fill(ANSWER); await found.getByText('Found 5 rows filled in').waitFor(); await p.keyboard.press('Escape'); await box.waitFor({ state: 'detached' });
  // more photos, in order of file name
  const png = (c) => p.evaluate((colour) => { const x = document.createElement('canvas'); x.width = 2400; x.height = 1200; const g = x.getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, 2400, 1200); return x.toDataURL('image/png').split(',')[1]; }, c);
  const pick = p.waitForEvent('filechooser'); await w('AddPhotosButton').click();
  const chooser = await pick; assert.ok(chooser.isMultiple());
  await chooser.setFiles([{ name: 'scan10.png', mimeType: 'image/png', buffer: Buffer.from(await png('#00f'), 'base64') }, { name: 'scan2.png', mimeType: 'image/png', buffer: Buffer.from(await png('#f00'), 'base64') }, { name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }]);
  await p.getByText('2 pictures added. One file wasn’t a picture').waitFor();
  await w('ReceiptGallery').getByText('R7').waitFor();
  const size = await w('ReceiptGallery').locator('img').nth(5).evaluate(async (i) => { await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 1, 1); return [i.naturalWidth, i.naturalHeight, g.getImageData(0, 0, 1, 1).data[0] > 200]; });
  assert.deepEqual(size, [1800, 900, true], 'scan2 is before scan10');
  await w('ClearButton').click(); await p.getByRole('button', { name: 'OK' }).click();
  await w('ReceiptsNote').getByText('0 receipts').waitFor();
  await w('DownloadButton').click(); await p.getByText('There are no pictures to download yet').waitFor();
});

test('a zip has a file for each picture, by the names in the table', async () => {
  const { readEventText } = await import('../../src/core/event-text-read.js');
  const r = readEventText('# App Zip\n\n- event text: 3\n- table album: code, photo (picture)\n\n  | code | photo |\n  |---|---|\n  | A | star |\n  | B | heart |\n\n# Screen Home\n\n- SaveButton: button "Save"; x: 24; y: 24\n\n## SaveButton clicked\n- Export pictures from album\n');
  assert.deepEqual(r.errors, []);
  const p = await page(); await openApp(p); await loadProject(p, r.project); await p.evaluate(() => window.__app.setTab('run'));
  const save = p.waitForEvent('download'); await p.locator('.stage:not(.design)').last().locator('[data-ab="widget:SaveButton"]').click();
  const zip = await readZip(new Uint8Array(readFileSync(await (await save).path())));
  assert.deepEqual([...zip.keys()], ['A.svg', 'B.svg']);
});
