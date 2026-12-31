// Pure PDF mark, region, and validation helpers (no DOM, Node-testable).
//
// Marks live in normal table rows using:
//   - a normal `page` (number) column
//   - a single `mark` column storing compact page-relative geometry:
//       "pin:0.3450,0.2710"                 or "pin:0.3450,0.2710@plan"
//       "box:0.1200,0.2400,0.3000,0.0600"   or "box:0.1200,0.2400,0.3000,0.0600@inv1"
// Keeping coordinates page-relative (0..1) ensures marks stay aligned across zoom, pan, and device sizes.

export const PDF_LARGE_BYTES = 10 * 1024 * 1024; // 10 MB gentle warning (not a hard block)
const MIN_BOX_W = 0.015;
const MIN_BOX_H = 0.012;

const clamp01 = (n) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
const r4 = (n) => Math.round(clamp01(n) * 10000) / 10000;
const fmt4 = (n) => r4(n).toFixed(4);

export function formatMark(m) {
  if (!m || (m.kind !== 'pin' && m.kind !== 'box')) return '';
  const tag = m.file ? `@${String(m.file).trim()}` : '';
  if (m.kind === 'pin') return `pin:${fmt4(m.x)},${fmt4(m.y)}${tag}`;
  const x = clamp01(m.x);
  const y = clamp01(m.y);
  const w = Math.min(1 - x, Math.max(MIN_BOX_W, Number.isFinite(m.w) ? m.w : MIN_BOX_W));
  const h = Math.min(1 - y, Math.max(MIN_BOX_H, Number.isFinite(m.h) ? m.h : MIN_BOX_H));
  return `box:${fmt4(x)},${fmt4(y)},${fmt4(w)},${fmt4(h)}${tag}`;
}

// A mark slid across its page by dx, dy (page-relative). Its size stays the same and it stops at the page's edges.
export function moveMark(m, dx, dy) {
  const x = r4(Math.min(1 - (m.w || 0), Math.max(0, m.x + dx))), y = r4(Math.min(1 - (m.h || 0), Math.max(0, m.y + dy)));
  return { ...m, x, y };
}

export function parseMark(v) {
  if (!v) return null;
  if (typeof v === 'object' && (v.kind === 'pin' || v.kind === 'box')) {
    return {
      kind: v.kind,
      x: clamp01(Number(v.x)),
      y: clamp01(Number(v.y)),
      ...(v.kind === 'box' ? { w: clamp01(Number(v.w)), h: clamp01(Number(v.h)) } : {}),
      file: v.file ? String(v.file) : '',
    };
  }
  const s = String(v).trim();
  const m = /^(pin|box):([0-9.]+),([0-9.]+)(?:,([0-9.]+),([0-9.]+))?(?:@(.+))?$/.exec(s);
  if (!m) return null;
  const kind = m[1];
  const x = Number(m[2]), y = Number(m[3]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (kind === 'pin') return { kind: 'pin', x: clamp01(x), y: clamp01(y), file: (m[6] || '').trim() };
  const w = Number(m[4]), h = Number(m[5]);
  if (!Number.isFinite(w) || !Number.isFinite(h)) return null;
  return { kind: 'box', x: clamp01(x), y: clamp01(y), w: clamp01(w), h: clamp01(h), file: (m[6] || '').trim() };
}

export function markLabel(v) {
  const m = parseMark(v);
  if (!m) return '';
  return m.kind === 'pin' ? 'Pin' : 'Box';
}

// currentFile: what the open PDF is known by, one name or several (its name in the app, its link or reference, the
// PDF's own id, its file name), so a mark is found again however the same PDF was opened.
export function markMatchesFile(v, currentFile = '') {
  const m = parseMark(v);
  if (!m) return false;
  const known = [currentFile].flat().map((f) => String(f ?? '').trim()).filter(Boolean);
  return !m.file || !known.length || known.includes(m.file);
}

export function resizeBoxCorner(box, corner, pt) {
  const x = clamp01(pt.x), y = clamp01(pt.y);
  let left = clamp01(box.x), top = clamp01(box.y);
  let right = clamp01(box.x + box.w), bottom = clamp01(box.y + box.h);
  if (corner.includes('n')) top = Math.min(bottom - MIN_BOX_H, y);
  if (corner.includes('s')) bottom = Math.max(top + MIN_BOX_H, y);
  if (corner.includes('w')) left = Math.min(right - MIN_BOX_W, x);
  if (corner.includes('e')) right = Math.max(left + MIN_BOX_W, x);
  return { kind: 'box', x: r4(left), y: r4(top), w: r4(right - left), h: r4(bottom - top), ...(box.file ? { file: box.file } : {}) };
}

// Extract digital text items inside a page-relative box, sorted top-to-bottom then left-to-right.
// Never invents text when the page has no text layer.
export function extractTextInBox(words, box) {
  if (!Array.isArray(words) || !words.length || !box) return '';
  const hits = words.filter((item) => {
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    const centerIn = cx >= box.x && cx <= box.x + box.w && cy >= box.y && cy <= box.y + box.h;
    if (centerIn) return true;
    const ox = Math.max(0, Math.min(box.x + box.w, item.x + item.w) - Math.max(box.x, item.x));
    const oy = Math.max(0, Math.min(box.y + box.h, item.y + item.h) - Math.max(box.y, item.y));
    return ox > 0.01 && oy > 0.008 && (ox * oy) / Math.max(1e-6, item.w * item.h) >= 0.35;
  });
  hits.sort((a, b) => (Math.abs(a.y - b.y) > 0.012 ? a.y - b.y : a.x - b.x));
  return hits.map((h) => String(h.s || '').trim()).filter(Boolean).join(' ');
}

export function parseFills(s) {
  return String(s ?? '').split(',').map((x) => x.trim()).filter(Boolean);
}

// Check extracted text before writing into a target column, flagging likely slips without silently discarding data.
export function checkFillValue(columnName, value, columnType = 'text') {
  const v = String(value ?? '').trim();
  if (!v) return { ok: false, warning: 'No digital text was found inside this box. If you confirm, what’s already in the column stays.' };
  if (columnType === 'number') {
    const cleaned = v.replace(/[$,\s]/g, '');
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
      return { ok: false, warning: `"${v}" doesn’t look like a number for ${columnName}. Adjust the box: only a number can go in ${columnName}.` };
    }
    return { ok: true, warning: '' };
  }
  const lower = String(columnName || '').toLowerCase();
  if (/(^|_)date$/.test(lower) && !/\d{1,2}\s+[A-Za-z]{3,}|\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}/.test(v)) {
    return { ok: false, warning: `"${v}" doesn’t look like a date for ${columnName}. Adjust the box corners or confirm anyway.` };
  }
  if (/(total|amount|price|cost|gst|tax)/.test(lower) && !/^-?\$?\s*\d[\d,]*(\.\d{1,2})?$/.test(v)) {
    return { ok: false, warning: `"${v}" doesn’t look like an amount for ${columnName}. Adjust the box corners or confirm anyway.` };
  }
  return { ok: true, warning: '' };
}

export function isExternalPdfUrl(v) {
  const s = String(v ?? '').trim();
  return /^https?:\/\//i.test(s);
}
