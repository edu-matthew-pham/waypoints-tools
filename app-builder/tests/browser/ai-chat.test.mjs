// The AI chat extension and many pictures at once (2.46.0), in the marking template: copy, download, paste, check, add pages
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';
import { readZip } from '../../../shared/zip.js';

after(close);
const ANSWER = `Here are the marks.

\`\`\`csv
code,question,reads,suggested,reason,unsure
"S1",1,"7/8",1,"Correct.","no"
"S1",2,"25% of 40 = 10, 40 - 10 = $30",2,"Finds 10 and takes it off.","no"
"S1",3,"0.4 because it is the same as 0.40",2,"Uses place value.","no"
"S2",1,"4/12",0,"Added the tops and the bottoms.","no"
"S2",2,"25% of $40 is $10, so it costs $10",1,"Finds the discount but not the price.","no"
"S5",2,,,"The writing is smudged.","yes"
\`\`\`
`;
test('pages out, an answer back, and every mark checked', async () => {
  const p = await page(); p.setDefaultTimeout(6000);
  await openApp(p); await loadProject(p, buildTemplate('mark-class-set'));
  await p.evaluate(() => { window.__app.setTab('run'); window.__copied = []; navigator.clipboard.writeText = async (t) => { window.__copied.push(t); }; });
  const run = p.locator('.stage:not(.design)').last(), w = (n) => run.locator(`[data-ab="widget:${n}"]`), shot = async (n) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${n}.png` }); };
  const go = (n) => w('MainMenu').getByText(n, { exact: true }).click();
  await shot('questions');
  await go('Pages'); await w('PageGallery').locator('img').nth(4).waitFor(); await shot('pages');
  const save = p.waitForEvent('download'); await w('DownloadButton').click();
  const pdf = readFileSync(await (await save).path());
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-'); assert.match(pdf.toString('latin1'), /\/Count 5/);
  if (process.env.SHOT) (await import('node:fs')).writeFileSync(`${process.env.SHOT}.pdf`, pdf);
  await w('CopyButton').click(); await p.getByText('Prompt copied, with 3 rows from questions and 5 rows from pages').waitFor();
  assert.match(await p.evaluate(() => window.__copied[0]), /exactly:\ncode,question,reads,suggested,reason,unsure/);

  await w('PasteButton').click();
  const box = p.locator('[data-ab="chat-answer"]'), put = p.locator('[data-ab="chat-put"]'), found = p.locator('[data-ab="chat-found"]');
  assert.ok(await put.isDisabled());
  await box.fill(ANSWER.replace('"S2",1', '"S9",1')); await found.getByText('no "S9" in pages').waitFor(); assert.ok(await put.isDisabled()); await shot('problem');
  await p.locator('[data-ab="chat-fix"]').click(); await found.getByText('Copied').waitFor();
  assert.match(await p.evaluate(() => window.__copied[1]), /S9[\s\S]*whole answer again/);
  await box.fill(ANSWER); await found.getByText('Found 6 new rows').waitFor(); assert.ok(!/null|undefined/.test(await found.textContent())); await shot('found');
  await put.click();
  await w('AnswerTitle').getByText('S1, question 1').waitFor(); await shot('check');
  await w('ConfirmButton').click(); await w('AnswerTitle').getByText('S1, question 2').waitFor();
  assert.equal(await w('MarkInput').locator('input').inputValue(), '2');
  await w('MarkInput').locator('input').fill('3'); await w('ConfirmButton').click(); await p.getByText('That question is only out of 2').waitFor();
  await w('MarkInput').locator('input').fill('1'); await w('ConfirmButton').click(); await w('AnswerTitle').getByText('S1, question 3').waitFor();
  await go('Results'); await w('ResultsNote').getByText('2 of 6 marks checked').waitFor(); await shot('results');

  // pasting again fills in the same rows, and leaves the teacher's marks
  await go('Pages'); await w('PasteButton').click(); await box.fill(ANSWER); await found.getByText('Found 6 rows filled in').waitFor(); await p.keyboard.press('Escape'); await box.waitFor({ state: 'detached' });
  // more pages, in order of file name
  const png = (c) => p.evaluate((colour) => { const x = document.createElement('canvas'); x.width = 2400; x.height = 1200; const g = x.getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, 2400, 1200); return x.toDataURL('image/png').split(',')[1]; }, c);
  const pick = p.waitForEvent('filechooser'); await w('AddPagesButton').click();
  const chooser = await pick; assert.ok(chooser.isMultiple());
  await chooser.setFiles([{ name: 'scan10.png', mimeType: 'image/png', buffer: Buffer.from(await png('#00f'), 'base64') }, { name: 'scan2.png', mimeType: 'image/png', buffer: Buffer.from(await png('#f00'), 'base64') }, { name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }]);
  await p.getByText('2 pictures added. One file wasn’t a picture').waitFor();
  await w('PageGallery').getByText('S7').waitFor();
  const size = await w('PageGallery').locator('img').nth(5).evaluate(async (i) => { await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 1, 1); return [i.naturalWidth, i.naturalHeight, g.getImageData(0, 0, 1, 1).data[0] > 200]; });
  assert.deepEqual(size, [1800, 900, true], 'scan2 is before scan10');
  await w('ClearPagesButton').click(); await p.getByRole('button', { name: 'OK' }).click();
  await w('PagesNote').getByText('0 pages').waitFor();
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
