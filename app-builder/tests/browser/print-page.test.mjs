// Print in a real browser: the invoice opens in its own window, waits for the logo, then prints (2.57.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';
import { checkProject } from '../../src/core/project.js';

after(close);

test('Print opens the invoice with its logo and prints it once', async () => {
  const r = readEventText(['# App T', '- event text: 3', '- extension export', '- table lines: what, cost (number)', '', '  | what | cost |', '  |---|---|', '  | Labour | 330 |', '', '# Screen Home',
    '- Rows: table; shows: lines; x: 20; y: 20', '- Go: button "Print"; x: 20; y: 300',
    '## Go clicked', '- Print Rows: title = "Tax invoice 7", from = "Sparky\\nABN 00", logo = Pictures.star, money = "cost", totals = "Total: {asMoney(330)}"'].join('\n'));
  assert.deepEqual(r.errors, []);
  const p = await page(); await openApp(p);
  await p.context().addInitScript(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
  await loadProject(p, checkProject(r.project));
  await p.evaluate(() => window.__app.setTab('run'));
  const [paper] = await Promise.all([p.context().waitForEvent('page'), p.locator('.stage:not(.design) [data-ab="widget:Go"]').click()]);
  await paper.getByRole('heading', { name: 'Tax invoice 7' }).waitFor({ timeout: 5000 });
  await paper.waitForFunction(() => window.__prints === 1, null, { timeout: 8000 });
  assert.equal(await paper.title(), 'Tax invoice 7');
  assert.ok(await paper.locator('.logo').evaluate((i) => i.naturalWidth > 0));
  assert.match(await paper.locator('body').innerText(), /Sparky\s+ABN 00[^]*Labour\s+\$330\.00[^]*Total\s+\$330\.00/);
  assert.deepEqual(p.errors, []);
});

test('Print a Container: a claim with its words, answers, table, chart, photo, signature and QR code on one page', async () => {
  const r = readEventText(['# App Claims', '- event text: 3', '- extension export', '- extension charts', '- extension codes', '- table items: what, cost (number), photo (picture)', '', '  | what | cost | photo |', '  |---|---|---|', '  | Sink | 1200 | star |', '  | Tap and fitting | 80.5 | heart |', '  | Labour, two days | 640 | |', '', '# Screen Home',
    '- PrintButton: button "Print"; x: 20; y: 8; width: 150; height: 40',
    '- ReportPanel: container; layout: free; x: 0; y: 56; width: 390; height: 780',
    '- Heading1: text "What happened"; style: heading; x: 10; y: 6; width: 340; height: 30; in: ReportPanel',
    '- Words: text input "The pipe under the sink burst overnight.\\nWe turned the water off at 6 am."; takes: "long"; label: "Details"; x: 10; y: 40; width: 360; height: 110; in: ReportPanel',
    '- NameInput: text input "Jo Example"; label: "Name"; x: 10; y: 160; width: 170; height: 66; in: ReportPanel',
    '- DateInput: text input "2027-01-05"; takes: "date"; label: "Date"; x: 200; y: 160; width: 170; height: 66; in: ReportPanel',
    '- Costs: table; shows: items; columns: "what, cost"; headings: "what: Item"; money: "cost"; summary: "cost: Total"; x: 10; y: 240; width: 360; height: 150; in: ReportPanel',
    '- CostChart: chart; shows: items; chartType: bar; xField: "what"; yField: "cost"; x: 10; y: 400; width: 230; height: 120; in: ReportPanel',
    '- Code: QR code "https://example.com/claim/7"; x: 260; y: 400; width: 110; height: 110; in: ReportPanel',
    '- Photos: photo gallery; shows: items; pictureField: "photo"; titleField: "what"; x: 10; y: 530; width: 360; height: 110; in: ReportPanel',
    '- SignHere: text "Signed"; x: 10; y: 650; width: 60; height: 30; in: ReportPanel',
    '- Signature: drawing; x: 80; y: 650; width: 290; height: 110; in: ReportPanel',
    '## PrintButton clicked', '- Print ReportPanel: title = "Claim 7", date = asDate("2027-01-05"), note = "Keep a copy."'].join('\n'));
  assert.deepEqual(r.errors, []);
  const p = await page(); await openApp(p);
  await p.context().addInitScript(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
  await loadProject(p, checkProject(r.project));
  await p.evaluate(() => window.__app.setTab('run'));
  const on = (name) => p.locator(`.stage:not(.design) [data-ab="widget:${name}"]`);
  await on('Signature').scrollIntoViewIfNeeded();
  const at = await on('Signature').boundingBox();
  await p.mouse.move(at.x + 30, at.y + 30); await p.mouse.down(); await p.mouse.move(at.x + 90, at.y + 60); await p.mouse.move(at.x + 150, at.y + 30); await p.mouse.up();
  const [paper] = await Promise.all([p.context().waitForEvent('page'), on('PrintButton').click()]);
  await paper.waitForFunction(() => window.__prints === 1, null, { timeout: 8000 });
  assert.match(await paper.locator('body').innerText(), /Claim 7\s+5 January 2027\s+What happened\s+Details\s+The pipe[^]*6 am\.\s+Name\s+Jo Example\s+Date\s+5 January 2027\s+Item\s+Cost\s+Sink\s+\$1,200\.00[^]*Total\s+\$1,920\.50[^]*Signed[^]*Keep a copy/);
  const box = (sel) => paper.locator(sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
  const name = await box('.field:has-text("Jo Example")'), date = await box('.field:has(b:text-is("Date"))');
  assert.ok(Math.abs(name[1] - date[1]) < 2 && date[0] > name[0] + name[2] - 1, 'the name and the date are side by side');
  assert.ok((await box('.chart svg'))[3] > 60 && (await box('.qr'))[3] > 60);
  assert.equal(await paper.evaluate(() => [...document.images].filter((i) => i.naturalWidth > 0).length), 3, 'two photos and the signature');
  assert.ok(await paper.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing goes past the edge');
  if (process.env.PAPER) await paper.pdf({ path: process.env.PAPER, preferCSSPageSize: true, format: 'A4' });
  assert.deepEqual(p.errors, []);
});

test('Printed page in Design: add it, fill it in, untick something, and preview it', async () => {
  const r = readEventText(['# App Claims', '- event text: 3', '# Screen Home',
    '- ReportPanel: container; layout: free; x: 0; y: 56; width: 390; height: 400',
    '- Num: text input "7"; label: "Number"; x: 10; y: 10; width: 200; height: 66; in: ReportPanel',
    '- HelpText: text "Ask at the desk"; x: 10; y: 90; width: 200; height: 30; in: ReportPanel',
    '- Pic: image; picture: Pictures.star; x: 10; y: 130; width: 80; height: 80; in: ReportPanel',
    '- PrintButton: button "Print"; x: 20; y: 8; width: 150; height: 40'].join('\n'));
  assert.deepEqual(r.errors, []);
  const p = await page(); await openApp(p);
  await loadProject(p, checkProject(r.project));
  await p.evaluate(() => { window.__app.setTab('design'); });
  const ab = (id) => p.locator(`[data-ab="${id}"]`);
  await p.getByText('ReportPanel', { exact: true }).first().click();
  await ab('add-behaviour').click(); await ab('behaviour:printedPage').click();
  const fill = async (name, words) => { await ab(`behaviour-printedPage:${name}`).fill(words); await ab(`behaviour-printedPage:${name}`).blur(); };
  await fill('title', 'Claim {Num.text}'); await fill('from', 'Jo Example\nABN 00');
  await ab('behaviour-printedPage:logo').selectOption('star');
  await ab('on-page:HelpText').uncheck();
  assert.equal(await ab('on-page:PrintButton').count(), 0);
  await ab('preview-page').click();
  const sheet = p.frameLocator('[data-ab="print-preview"]');
  await sheet.getByRole('heading', { name: 'Claim 7' }).waitFor({ timeout: 5000 });
  const words = await sheet.locator('body').innerText();
  assert.match(words, /Jo Example\s+ABN 00\s+Claim 7\s+Number\s+7/); assert.ok(!words.includes('Ask at the desk'));
  assert.equal(await sheet.locator('img').evaluateAll((all) => all.filter((i) => i.naturalWidth > 0).length), 2);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  await p.keyboard.press('Escape');
  if (process.env.SHOT2) { await ab('has-behaviour:printedPage').scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.SHOT2 }); }
  assert.deepEqual(p.errors, []);
});
