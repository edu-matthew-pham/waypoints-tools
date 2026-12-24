// Pure data export & backup helpers (no DOM, runs in Node tests and browser).
// Reuses shared/zip.js (top of waypoints-tools) to build real multi-sheet .xlsx workbooks with zero external dependencies.
import { makeZip } from '../../../shared/zip.js';

const utf8 = (s) => new TextEncoder().encode(s);
const cellStr = (v) => (Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v));

// RFC-4180 CSV
export function tableToCsv(fields, rows) {
  const esc = (v) => {
    const s = cellStr(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [fields.map(esc).join(',')];
  for (const r of rows || []) lines.push(fields.map((f) => esc(r && typeof r === 'object' ? r[f] : '')).join(','));
  return lines.join('\r\n') + '\r\n';
}

const xmlEsc = (v) => String(v ?? '')
  .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function colRef(idx) {
  let s = '', n = idx + 1;
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function safeSheetName(name, used) {
  const base = String(name || 'Sheet').replace(/[:\\/?*[\]]/g, ' ').trim().slice(0, 31) || 'Sheet';
  let out = base, n = 2;
  while (used.has(out.toLowerCase())) { const suf = ` ${n++}`; out = base.slice(0, 31 - suf.length) + suf; }
  used.add(out.toLowerCase());
  return out;
}

function sheetXml(fields, rows) {
  const cols = fields.length ? fields : ['Value'];
  const allRows = [cols, ...(rows || []).map((r) => cols.map((f) => (r && typeof r === 'object' ? r[f] : '')))];
  const widths = cols.map((f, j) => Math.min(42, Math.max(12, ...allRows.slice(0, 200).map((row) => cellStr(row[j]).length + 3))));
  const rowsXml = allRows.map((row, i) => {
    const cells = row.map((v, j) => {
      const ref = `${colRef(j)}${i + 1}`;
      if (i > 0 && typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${i === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${xmlEsc(cellStr(v))}</t></is></c>`;
    }).join('');
    return `<row r="${i + 1}">${cells}</row>`;
  }).join('');
  const lastCol = colRef(cols.length - 1);
  return `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rowsXml}</sheetData><autoFilter ref="A1:${lastCol}${allRows.length}"/></worksheet>`;
}

// sheets: [{ name, fields, rows }] -> Uint8Array (.xlsx zip)
export function tablesToXlsx(sheets, date = new Date()) {
  const used = new Set();
  const list = (sheets || []).map((s, idx) => ({ ...s, sheetName: safeSheetName(s.name || `Sheet${idx + 1}`, used) }));
  const files = [
    {
      name: '[Content_Types].xml',
      bytes: utf8(`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${list.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    },
    {
      name: '_rels/.rels',
      bytes: utf8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    },
    {
      name: 'xl/workbook.xml',
      bytes: utf8(`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${list.map((s, i) => `<sheet name="${xmlEsc(s.sheetName)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      bytes: utf8(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${list.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    },
    {
      name: 'xl/styles.xml',
      bytes: utf8('<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF176149"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'),
    },
    ...list.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, bytes: utf8(sheetXml(s.fields, s.rows)) })),
  ];
  return makeZip(files, date);
}

// JSON backup of remembered variables/lists/tables (or all tables + variables if none are marked remember)
export function makeBackup(project, globals, now = new Date()) {
  const vars = (project?.variables || []).filter((v) => !v.source?.kind); // a table that reads a Google Sheet isn't the app's to save
  const picked = vars.some((v) => v.remember) ? vars.filter((v) => v.remember) : vars;
  const data = {};
  for (const v of picked) if (globals.has(v.name)) data[v.name] = structuredClone(globals.get(v.name));
  return JSON.stringify({
    format: 'appbuilder-backup',
    version: 1,
    app: project?.name || 'App',
    exportedAt: now.toISOString(),
    data,
  }, null, 2);
}

export function parseBackup(text, project) {
  let raw;
  try { raw = JSON.parse(String(text ?? '')); } catch { return { ok: false, error: 'Could not read JSON backup file.' }; }
  if (!raw || raw.format !== 'appbuilder-backup' || raw.version !== 1 || !raw.data || typeof raw.data !== 'object' || Array.isArray(raw.data)) {
    return { ok: false, error: 'Not a valid App Builder v1 backup file.' };
  }
  const byName = new Map((project?.variables || []).map((v) => [v.name, v]));
  const data = {};
  let count = 0;
  for (const [k, val] of Object.entries(raw.data)) {
    const def = byName.get(k);
    if (!def || def.source?.kind) continue;
    const expectArray = Array.isArray(def.value);
    if (Array.isArray(val) !== expectArray) continue;
    data[k] = structuredClone(val);
    count++;
  }
  return { ok: true, data, count };
}

export function tableToPrintHtml(title, fields, rows) {
  const esc = (v) => xmlEsc(cellStr(v));
  const head = fields.map((f) => `<th>${esc(f)}</th>`).join('');
  const body = (rows || []).length
    ? rows.map((r) => `<tr>${fields.map((f) => `<td>${esc(r && typeof r === 'object' ? r[f] : '')}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${Math.max(1, fields.length)}" class="empty">No rows</td></tr>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:system-ui,sans-serif;margin:24px;color:#1c2333}h1{font-size:18px;margin:0 0 12px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #d0d5dd;padding:7px 10px;text-align:left}th{background:#f2f4f7;font-weight:700}.empty{text-align:center;color:#667085}@media print{body{margin:0}}</style></head><body><h1>${esc(title)}</h1><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`;
}
