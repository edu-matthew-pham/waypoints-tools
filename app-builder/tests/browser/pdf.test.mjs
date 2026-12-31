// Step 1 PDFs extension: Site Plan template, Table Pin pills, missing-PDF recovery card,
// and real PDF.js lazy-load + pin creation in a headless browser.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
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
