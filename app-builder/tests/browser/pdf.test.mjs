// Step 1 PDFs extension: Site Plan template, Table Pin pills, missing-PDF recovery card,
// and real PDF.js lazy-load + pin creation in a headless browser.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject, touchHere } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';

after(close);

// Minimal valid 1-page PDF (no external files needed)
function tinyPdfBytes() {
  const parts = [
    '%PDF-1.4\n',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj\n',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
    '5 0 obj << /Length 44 >> stream\nBT /F1 18 Tf 40 120 Td (Total $192.00) Tj ET\nendstream endobj\n',
  ];
  let out = parts[0];
  const offs = [0];
  for (let i = 1; i < parts.length; i++) { offs.push(out.length); out += parts[i]; }
  const xref = out.length;
  out += `xref\n0 ${parts.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offs.length; i++) out += `${String(offs[i]).padStart(10, '0')} 00000 n \n`;
  out += `trailer << /Size ${parts.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(out, 'latin1');
}

test('Site Plan Jobs: renders PDF viewer, Table Pin pills, missing-PDF prompt, and drops a pin on a real PDF', async () => {
  const project = buildTemplate('site-plan');
  const p = await page();
  p.setDefaultTimeout(10000);
  await openApp(p);
  await loadProject(p, project);
  await p.evaluate(() => window.__app.setTab('run'));

  const run = p.locator('.stage:not(.design)').last();
  const pdf = run.locator('[data-ab="widget:PlanPdf"]');
  const table = run.locator('[data-ab="widget:JobTable"]');

  // Toolbar defaults to Pan, has Pin, Box, zoom, page jump, and Open PDF
  await pdf.getByRole('button', { name: 'Pan', pressed: true }).waitFor();
  await pdf.getByRole('button', { name: 'Pin', exact: true }).waitFor();
  await pdf.getByRole('button', { name: 'Box' }).waitFor();
  await pdf.getByRole('button', { name: 'Open PDF' }).waitFor();

  // Table renders mark column as clean Pin pills
  assert.equal(await table.locator('.cell-mark', { hasText: 'Pin' }).count(), 2);

  // Open a real minimal PDF via the hidden file input -> PDF.js lazy-loads and renders canvas
  const bytes = tinyPdfBytes();
  await pdf.locator('input[type="file"]').setInputFiles({
    name: 'sample-plan.pdf',
    mimeType: 'application/pdf',
    buffer: bytes,
  });
  await p.waitForFunction(() => {
    const box = document.querySelector('.stage:not(.design) [data-ab="widget:PlanPdf"] .pdf-box');
    const c = box?.querySelector('canvas');
    return box?.dataset.pdfReady === 'true' && c && c.width > 0 && c.height > 0;
  });

  // Switch to Pin tool and tap the PDF overlay -> adds a 3rd row to JobTable
  await pdf.getByRole('button', { name: 'Pin', exact: true }).click();
  const overlay = pdf.locator('svg.pdf-overlay');
  const box = await overlay.boundingBox();
  assert.ok(box && box.width > 40 && box.height > 40);
  await p.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.55);
  await p.waitForFunction(() => document.querySelectorAll('.stage:not(.design) [data-ab="widget:JobTable"] tbody tr').length === 3);
  assert.equal(await table.locator('.cell-mark', { hasText: 'Pin' }).count(), 3);
});

test('Missing shared PDF ref shows clear recovery prompt without losing table rows', async () => {
  const project = buildTemplate('site-plan');
  const pdfObj = project.screens[0].objects.find((o) => o.kind === 'pdf');
  pdfObj.instances[0].file = 'media:9999ffff';
  const p = await page();
  p.setDefaultTimeout(10000);
  await openApp(p);
  await loadProject(p, project);
  await p.evaluate(() => window.__app.setTab('run'));

  const run = p.locator('.stage:not(.design)').last();
  const pdf = run.locator('[data-ab="widget:PlanPdf"]');
  const table = run.locator('[data-ab="widget:JobTable"]');

  await pdf.locator('.pdf-missing').getByText('PDF not on this device').waitFor();
  await pdf.getByRole('button', { name: 'Open local copy' }).waitFor();
  assert.equal(await table.locator('tbody tr').count(), 2);
});

// The Site Plan app running with a PDF open. rows(): its jobs. place(n): where mark n is on the screen
async function planWithPdf(opts = {}) {
  const p = await page(opts);
  p.setDefaultTimeout(10000);
  await openApp(p);
  await loadProject(p, buildTemplate('site-plan'));
  await p.evaluate(() => window.__app.setTab('run'));
  const pdf = p.locator('.stage:not(.design)').last().locator('[data-ab="widget:PlanPdf"]');
  const open = async (name = 'sample-plan.pdf') => {
    await pdf.locator('input[type="file"]').setInputFiles({ name, mimeType: 'application/pdf', buffer: tinyPdfBytes() });
    await pdf.locator('.pdf-box[data-pdf-ready="true"]').waitFor();
    await pdf.locator('.pdf-pin').first().waitFor();
  };
  await open();
  // jobs is remembered, so its rows are in this browser's storage once anything changes (a moment later)
  const rows = async () => {
    await p.waitForTimeout(400);
    return await p.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage[k]), t = v?.jobs?.value ?? v?.jobs ?? v?.value ?? v; if (Array.isArray(t) && t[0]?.mark) return t; } catch { /* not this one */ } } return null; }) || buildTemplate('site-plan').variables.find((v) => v.name === 'jobs').value;
  };
  const middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  return { p, pdf, open, rows, middle, paper: () => pdf.locator('svg.pdf-overlay').boundingBox() };
}

test('a pin is dragged to a new place in its own row, a wobble only chooses it, and a box slides', async () => {
  const { p, pdf, rows, middle, paper } = await planWithPdf();
  const page1 = await paper(), first = pdf.locator('.pdf-pin').first();
  let at = await middle(first);

  // 3 px is a tap
  await p.mouse.move(at.x, at.y); await p.mouse.down(); await p.mouse.move(at.x + 3, at.y); await p.mouse.up();
  assert.equal((await rows())[0].mark, 'pin:0.2800,0.3200');
  await p.getByText('Chosen: Door catches on floor', { exact: true }).waitFor();

  at = await middle(first);
  await p.mouse.move(at.x, at.y); await p.mouse.down();
  await p.mouse.move(at.x + page1.width * 0.1, at.y + page1.height * 0.1, { steps: 5 }); await p.mouse.up();
  const moved = await rows();
  assert.equal(moved.length, 2);
  const [, x, y] = /^pin:([\d.]+),([\d.]+)/.exec(moved[0].mark).map(Number);
  assert.ok(Math.abs(x - 0.38) < 0.01 && Math.abs(y - 0.42) < 0.01, moved[0].mark);
  assert.equal(moved[0].job, 'Door catches on floor');

  // a box away from the words, then slid onto them: read again as it's let go
  await pdf.getByRole('button', { name: 'Box' }).click();
  const on = async (u, v) => { const b = await paper(); return [b.x + b.width * u, b.y + b.height * v]; }; // asked each time: the bar under the page moves it a little
  await p.mouse.move(...await on(0.1, 0.7)); await p.mouse.down(); await p.mouse.move(...await on(0.7, 0.85), { steps: 5 }); await p.mouse.up();
  await pdf.locator('.pdf-draft-text', { hasText: 'no text in box' }).waitFor();
  await p.mouse.move(...await on(0.3, 0.78)); await p.mouse.down(); await p.mouse.move(...await on(0.3, 0.38), { steps: 5 }); await p.mouse.up();
  await pdf.locator('.pdf-draft-text', { hasText: 'Total $192.00' }).waitFor();
  await pdf.getByRole('button', { name: 'Confirm' }).click();
  assert.equal((await rows()).length, 3);
  assert.match((await rows())[2].mark, /^box:0\.\d+,0\.\d+,0\.6\d*,0\.1\d*@/);
});

test('marks stay with a PDF that is closed and opened again, under another name too', async () => {
  const { p, pdf, open } = await planWithPdf();
  await pdf.getByRole('button', { name: 'Pin', exact: true }).click();
  const b = await pdf.locator('svg.pdf-overlay').boundingBox();
  await p.mouse.click(b.x + b.width * 0.5, b.y + b.height * 0.8);
  await p.waitForFunction(() => document.querySelectorAll('.stage:not(.design) .pdf-pin').length === 3);
  await open('renamed.pdf');
  assert.equal(await pdf.locator('.pdf-pin').count(), 3);
});

test('on a touch screen: two fingers zoom while Pin is chosen and leave no pin, and a finger drags a pin', touchHere, async () => {
  const { p, pdf, rows, middle, paper } = await planWithPdf({ touch: true });
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  await pdf.getByRole('button', { name: 'Pin', exact: true }).click();
  const b = await paper(), cx = b.x + b.width / 2, cy = b.y + b.height * 0.7;
  await touch('touchStart', [cx - 30, cy]);
  await touch('touchStart', [cx - 30, cy], [cx + 30, cy]);
  for (const d of [36, 44, 52, 60]) await touch('touchMove', [cx - d, cy], [cx + d, cy]);
  await touch('touchEnd');
  await pdf.locator('.pdf-zoom', { hasText: '200%' }).waitFor();
  assert.equal(await pdf.locator('.pdf-pin').count(), 2);
  await p.waitForFunction((w) => document.querySelector('.stage:not(.design) svg.pdf-overlay').getBoundingClientRect().width > w * 1.8, b.width);

  await pdf.getByRole('button', { name: 'Fit' }).click();
  await p.waitForFunction((w) => document.querySelector('.stage:not(.design) svg.pdf-overlay').getBoundingClientRect().width < w * 1.1, b.width);
  await pdf.getByRole('button', { name: 'Pan' }).click();
  await p.waitForTimeout(300); // the marks are drawn after the page
  const at = await middle(pdf.locator('.pdf-pin').first());
  await touch('touchStart', [at.x, at.y]);
  for (const d of [8, 20, 40, 60]) await touch('touchMove', [at.x + d, at.y]);
  await touch('touchEnd');
  assert.notEqual((await rows())[0].mark, 'pin:0.2800,0.3200');
  assert.equal((await rows()).length, 2);
});
