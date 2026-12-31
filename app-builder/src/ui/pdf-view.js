// Interactive PDF object (Step 1): lazy-loaded PDF.js legacy viewer with Pan/Zoom, jump-to-page,
// Pin & Box marks with adjustable 4-corner handles, digital text extraction, early cropped-image
// capture, fills: column picker + validation, and clear missing-file / CORS / browser messages.
import { h } from './dom.js';
import { fmt } from '../../../event-core/expr.js';
import { loadPdfJs } from './pdf-file.js';
import {
  PDF_LARGE_BYTES, formatMark, parseMark, markMatchesFile,
  resizeBoxCorner, extractTextInBox, parseFills, checkFillValue,
} from '../core/pdf.js';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export const pdfUi = ({ report, media }) => ({
  make: (design) => {
    if (design) {
      const box = h('div', { class: 'pdf-box pdf-design' },
        h('div', { class: 'pdf-design-title' }, 'PDF'),
        h('div', { class: 'pdf-design-meta' }, 'Choose a PDF or Marks table in Properties'));
      box._design = true;
      return box;
    }

    const fileName = h('span', { class: 'pdf-fname' }, 'No PDF');
    const toolBtn = (id, label, pressed = false) => h('button', {
      type: 'button', class: 'pdf-btn', 'data-tool': id, 'aria-pressed': String(pressed),
      onclick: (e) => { e.stopPropagation(); setTool(id); },
    }, label);
    const panBtn = toolBtn('pan', 'Pan', true);
    const pinBtn = toolBtn('pin', 'Pin', false);
    const boxBtn = toolBtn('box', 'Box', false);
    const fillsSel = h('select', { class: 'pdf-ctl', 'aria-label': 'Column to fill', hidden: true });
    const prevBtn = h('button', { type: 'button', class: 'pdf-btn', 'aria-label': 'Previous page', onclick: (e) => { e.stopPropagation(); goPage(el._page - 1); } }, '‹');
    const pageIn = h('input', { type: 'number', class: 'pdf-ctl pdf-pg', min: '1', value: '1', 'aria-label': 'Page number' });
    const pageOf = h('span', { class: 'pdf-of' }, 'of 1');
    const nextBtn = h('button', { type: 'button', class: 'pdf-btn', 'aria-label': 'Next page', onclick: (e) => { e.stopPropagation(); goPage(el._page + 1); } }, '›');
    const zOutBtn = h('button', { type: 'button', class: 'pdf-btn', 'aria-label': 'Zoom out', onclick: (e) => { e.stopPropagation(); setZoom(el._zoom - 0.2); } }, '−');
    const zLabel = h('span', { class: 'pdf-zoom' }, '100%');
    const zInBtn = h('button', { type: 'button', class: 'pdf-btn', 'aria-label': 'Zoom in', onclick: (e) => { e.stopPropagation(); setZoom(el._zoom + 0.2); } }, '+');
    const zFitBtn = h('button', { type: 'button', class: 'pdf-btn', onclick: (e) => { e.stopPropagation(); setZoom(1); } }, 'Fit');
    const fileInput = h('input', { type: 'file', accept: 'application/pdf,.pdf', hidden: true });
    const openBtn = h('button', { type: 'button', class: 'pdf-btn', onclick: (e) => { e.stopPropagation(); fileInput.click(); } }, 'Open PDF');

    const toolbar = h('div', { class: 'pdf-bar' },
      fileName, panBtn, pinBtn, boxBtn, fillsSel,
      prevBtn, pageIn, pageOf, nextBtn,
      zOutBtn, zLabel, zInBtn, zFitBtn, openBtn, fileInput);

    const alertEl = h('div', { class: 'pdf-alert', hidden: true, role: 'status' });
    const missingTitle = h('strong', {}, 'PDF not on this device');
    const missingWhy = h('p', {});
    const reattachBtn = h('button', { type: 'button', class: 'pdf-btn pdf-primary', onclick: (e) => { e.stopPropagation(); fileInput.click(); } }, 'Open local copy');
    const missingCard = h('div', { class: 'pdf-missing', hidden: true }, missingTitle, missingWhy, reattachBtn);

    const canvas = h('canvas', { class: 'pdf-canvas' });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'pdf-overlay pan-ok');
    svg.setAttribute('aria-label', 'PDF marks');
    const paper = h('div', { class: 'pdf-paper' }, canvas, svg);
    const viewport = h('div', { class: 'pdf-stage', tabindex: '0', 'aria-label': 'PDF page viewer' }, missingCard, paper);

    // Draft box confirmation bar (refine corners before confirming)
    const draftTitle = h('strong', {});
    const draftPreview = h('span', { class: 'pdf-draft-text' });
    const draftThumb = h('img', { class: 'pdf-thumb', alt: 'Cropped region', hidden: true });
    const draftWarn = h('span', { class: 'pdf-draft-warn', hidden: true });
    const confirmBtn = h('button', { type: 'button', class: 'pdf-btn pdf-primary', onclick: (e) => { e.stopPropagation(); confirmDraft(); } }, 'Confirm');
    const cancelBtn = h('button', { type: 'button', class: 'pdf-btn', onclick: (e) => { e.stopPropagation(); el._draft = null; paintOverlay(); paintDraftBar(); } }, 'Cancel');
    const draftBar = h('div', { class: 'pdf-draft', hidden: true }, draftTitle, draftPreview, draftThumb, draftWarn, confirmBtn, cancelBtn);

    const el = h('div', { class: 'pdf-box' }, toolbar, alertEl, viewport, draftBar);
    Object.assign(el, {
      _p: null, _doc: null, _docKey: '', _fileKey: '', _page: 1, _pageCount: 1, _zoom: 1,
      _tool: 'pan', _words: [], _draft: null, _drag: null, _renderToken: 0,
      _els: { fileName, panBtn, pinBtn, boxBtn, fillsSel, prevBtn, pageIn, pageOf, nextBtn, zLabel, openBtn, alertEl, missingCard, missingWhy, paper, canvas, svg, viewport, draftBar, draftTitle, draftPreview, draftThumb, draftWarn },
    });

    function showAlert(kind, msg) {
      if (!msg) { alertEl.hidden = true; return; }
      alertEl.className = `pdf-alert pdf-alert-${kind}`;
      alertEl.textContent = msg;
      alertEl.hidden = false;
    }

    function setTool(t) {
      el._tool = t;
      panBtn.setAttribute('aria-pressed', String(t === 'pan'));
      pinBtn.setAttribute('aria-pressed', String(t === 'pin'));
      boxBtn.setAttribute('aria-pressed', String(t === 'box'));
      svg.setAttribute('class', 'pdf-overlay ' + (t === 'pan' ? 'pan-ok' : 'drawing'));
      paintOverlay();
    }

    function setZoom(z) {
      el._zoom = clamp(Math.round(z * 100) / 100, 0.5, 2.5);
      zLabel.textContent = `${Math.round(el._zoom * 100)}%`;
      renderPage();
    }

    function goPage(n) {
      if (!el._doc) return;
      const target = clamp(Math.round(Number(n) || 1), 1, el._pageCount);
      if (target === el._page && el._renderedPage === target) return;
      el._page = target;
      el._draft = null;
      paintDraftBar();
      renderPage();
      report(el, { page: el._page, pageCount: el._pageCount });
    }

    pageIn.addEventListener('change', () => goPage(pageIn.value));
    fillsSel.addEventListener('change', () => {
      if (el._tool !== 'box') setTool('box');
      if (el._draft) { el._draft.fillField = fillsSel.value; refreshDraft(); }
    });

    fileInput.addEventListener('change', async () => {
      const f = fileInput.files?.[0];
      fileInput.value = '';
      if (!f) return;
      if (f.size > PDF_LARGE_BYTES) {
        showAlert('warn', `Large PDF (${(f.size / (1024 * 1024)).toFixed(1)} MB) — kept in this browser’s media store; exporting the app will include it.`);
      } else {
        showAlert('', '');
      }
      const ref = media.keepPdf ? await media.keepPdf(f) : URL.createObjectURL(f);
      el._localOverride = { src: media.pdf?.(ref)?.src || URL.createObjectURL(f), name: f.name, ref };
      el._docKey = ref;
      el._fileKey = f.name;
      openDocument(el._localOverride.src, f.name);
      report(el, { opened: { file: ref, name: f.name } });
    });

    async function openDocument(src, label) {
      const token = ++el._renderToken;
      missingCard.hidden = true;
      paper.hidden = false;
      fileName.textContent = label || 'Document.pdf';
      try {
        const lib = await loadPdfJs();
        if (token !== el._renderToken) return;
        const doc = await lib.getDocument({ url: src, isEvalSupported: false }).promise;
        if (token !== el._renderToken) return;
        el._doc = doc;
        el._pageCount = doc.numPages || 1;
        el._page = clamp(el._page || 1, 1, el._pageCount);
        pageIn.max = String(el._pageCount);
        pageOf.textContent = `of ${el._pageCount}`;
        await renderPage();
        report(el, { page: el._page, pageCount: el._pageCount });
      } catch (e) {
        if (token !== el._renderToken) return;
        el._doc = null;
        const msg = String(e?.message || e);
        if (/cors|network|fetch|failed to fetch/i.test(msg) && /^https?:\/\//i.test(src)) {
          showAlert('err', 'This website blocks apps from reading its PDF directly — download the PDF and open it from your device.');
        } else {
          showAlert('err', msg || 'Could not open this PDF.');
        }
      }
    }

    async function renderPage() {
      if (!el._doc) return;
      const token = ++el._renderToken;
      const pg = await el._doc.getPage(el._page);
      if (token !== el._renderToken) return;
      el._renderedPage = el._page;
      pageIn.value = String(el._page);
      prevBtn.disabled = el._page <= 1;
      nextBtn.disabled = el._page >= el._pageCount;

      const one = pg.getViewport({ scale: 1 });
      const rect = viewport.getBoundingClientRect();
      const fitScale = Math.max(0.25, Math.min(((rect.width || 480) - 24) / one.width, ((rect.height || 360) - 24) / one.height));
      const scale = fitScale * el._zoom;
      const view = pg.getViewport({ scale });
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const hi = pg.getViewport({ scale: scale * dpr });

      canvas.width = Math.round(hi.width);
      canvas.height = Math.round(hi.height);
      canvas.style.width = `${Math.round(view.width)}px`;
      canvas.style.height = `${Math.round(view.height)}px`;
      await pg.render({ canvasContext: canvas.getContext('2d'), viewport: hi }).promise;
      if (token !== el._renderToken) return;
      el.dataset.pdfReady = 'true';

      // Extract normalized digital text coordinates for this page (never invents text if scanned)
      try {
        const tc = await pg.getTextContent();
        el._words = (tc.items || []).filter((it) => it.str && it.str.trim()).map((it) => {
          const [vx, vy] = one.convertToViewportPoint(it.transform[4], it.transform[5]);
          const hPx = Math.hypot(it.transform[2], it.transform[3]) || 10;
          return { s: it.str.trim(), x: vx / one.width, y: (vy - hPx) / one.height, w: (it.width || 1) / one.width, h: hPx / one.height };
        });
      } catch {
        el._words = [];
      }
      paintOverlay();
    }

    function cropCanvas(box) {
      if (!canvas.width || !canvas.height) return '';
      const sx = Math.max(0, Math.floor(box.x * canvas.width));
      const sy = Math.max(0, Math.floor(box.y * canvas.height));
      const sw = Math.max(4, Math.min(canvas.width - sx, Math.ceil(box.w * canvas.width)));
      const sh = Math.max(4, Math.min(canvas.height - sy, Math.ceil(box.h * canvas.height)));
      const c = document.createElement('canvas');
      c.width = sw; c.height = sh;
      c.getContext('2d').drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
      try { return c.toDataURL('image/png'); } catch { return ''; }
    }

    function refreshDraft() {
      if (!el._draft) return;
      el._draft.words = extractTextInBox(el._words, el._draft);
      el._draft.crop = cropCanvas(el._draft);
      const fills = parseFills(el._p?.fills);
      const col = el._draft.fillField || fills[0] || '';
      if (col && fills.length) {
        const chk = checkFillValue(col, el._draft.words);
        el._draft.warn = chk.ok ? '' : chk.warning;
      } else {
        el._draft.warn = '';
      }
      paintDraftBar();
    }

    function paintDraftBar() {
      if (!el._draft) { draftBar.hidden = true; return; }
      draftBar.hidden = false;
      const fills = parseFills(el._p?.fills);
      const col = el._draft.fillField || fills[0] || '';
      draftTitle.textContent = el._draft.editingIndex != null
        ? 'Adjusting box:'
        : col ? `Box → ${col}:` : 'New box:';
      draftPreview.textContent = el._draft.words || (el._words.length ? '(no text in box)' : 'No digital text layer — saving cropped image');
      if (el._draft.crop) { draftThumb.src = el._draft.crop; draftThumb.hidden = false; } else { draftThumb.hidden = true; }
      if (el._draft.warn) { draftWarn.textContent = el._draft.warn; draftWarn.hidden = false; } else { draftWarn.hidden = true; }
    }

    function confirmDraft() {
      const d = el._draft;
      if (!d) return;
      const mark = formatMark({ kind: 'box', x: d.x, y: d.y, w: d.w, h: d.h, file: el._fileKey });
      const crop = d.crop && media.keepPicture ? media.keepPicture(d.crop) : d.crop;
      const fills = parseFills(el._p?.fills);
      const fillColumn = fills.length ? (d.fillField || fillsSel.value || fills[0]) : '';
      el._draft = null;
      paintDraftBar();
      paintOverlay();
      if (d.editingIndex != null) {
        report(el, { markUpdated: { rowIndex: d.editingIndex, page: d.page, mark, words: d.words, crop } });
      } else if (fillColumn) {
        report(el, { boxed: { page: d.page, mark, words: d.words, crop, fillColumn } });
      } else {
        report(el, { markAdded: { kind: 'box', page: d.page, mark, words: d.words, crop } });
      }
    }

    function paintOverlay() {
      const W = canvas.clientWidth || 1, H = canvas.clientHeight || 1;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.replaceChildren();
      const add = (tag, attrs, text) => {
        const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
        if (text != null) n.textContent = text;
        svg.append(n);
        return n;
      };
      const items = Array.isArray(el._p?.items) ? el._p.items : [];
      items.forEach((row, index) => {
        if (!row || typeof row !== 'object') return;
        const pg = Number(row.page ?? 1);
        if (pg !== el._page) return;
        const m = parseMark(row.mark);
        if (!m || !markMatchesFile(m, el._fileKey)) return;
        if (el._draft?.editingIndex === index) return;
        const sel = el._p?.selected === index;
        const badge = String(row.label || row.number || (index + 1));
        if (m.kind === 'pin') {
          const x = m.x * W, y = m.y * H;
          const fill = String(row.done || '').toLowerCase() === 'yes' ? '#1f8a5b' : '#cf3229';
          const g = add('g', { tabindex: '0', role: 'button', 'aria-label': `Pin ${badge}`, style: 'cursor:pointer' });
          if (sel) {
            const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            halo.setAttribute('cx', x); halo.setAttribute('cy', y - 22); halo.setAttribute('r', '18');
            halo.setAttribute('fill', 'none'); halo.setAttribute('stroke', '#2563eb'); halo.setAttribute('stroke-width', '3.5');
            g.append(halo);
          }
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', `M${x} ${y}c-5-9-13-13-13-22a13 13 0 0 1 26 0c0 9-8 13-13 22z`);
          path.setAttribute('fill', fill); path.setAttribute('stroke', sel ? '#1c2333' : '#fff'); path.setAttribute('stroke-width', sel ? '2.5' : '2');
          const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          txt.setAttribute('x', x); txt.setAttribute('y', y - 17); txt.setAttribute('text-anchor', 'middle');
          txt.setAttribute('fill', '#fff'); txt.setAttribute('font-size', badge.length > 2 ? '9.5' : '11'); txt.setAttribute('font-weight', '700');
          txt.textContent = badge.slice(0, 5);
          g.append(path, txt);
          const pick = (e) => { e.stopPropagation(); report(el, { markClicked: { rowIndex: index } }); };
          g.addEventListener('pointerdown', pick);
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
        } else {
          const x = m.x * W, y = m.y * H, w = m.w * W, hPx = m.h * H;
          const g = add('g', { tabindex: '0', role: 'button', 'aria-label': `Box ${badge}. Press Enter to adjust corners`, style: 'cursor:pointer' });
          const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          rect.setAttribute('x', x); rect.setAttribute('y', y); rect.setAttribute('width', w); rect.setAttribute('height', hPx);
          rect.setAttribute('fill', sel ? 'rgba(37,99,235,0.22)' : 'rgba(37,99,235,0.14)'); rect.setAttribute('stroke', '#2563eb');
          rect.setAttribute('stroke-width', sel ? '3.5' : '2'); rect.setAttribute('rx', '3');
          g.append(rect);
          const pick = (e) => {
            e.stopPropagation();
            report(el, { markClicked: { rowIndex: index } });
            el._draft = { x: m.x, y: m.y, w: m.w, h: m.h, page: el._page, editingIndex: index };
            refreshDraft();
            paintOverlay();
          };
          g.addEventListener('pointerdown', pick);
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
        }
      });

      // Active draft box with 4 adjustable corner handles (Decision 4a)
      if (el._draft && el._draft.page === el._page) {
        const d = el._draft;
        const x = d.x * W, y = d.y * H, w = d.w * W, hPx = d.h * H;
        add('rect', { x, y, width: w, height: hPx, fill: 'rgba(37,99,235,0.16)', stroke: '#2563eb', 'stroke-width': 2.5, 'stroke-dasharray': '5 3', rx: 3 });
        for (const [corner, cx, cy] of [['nw', x, y], ['ne', x + w, y], ['sw', x, y + hPx], ['se', x + w, y + hPx]]) {
          const c = add('circle', { cx, cy, r: 8, fill: '#fff', stroke: '#2563eb', 'stroke-width': 2.5, style: `cursor:${corner === 'nw' || corner === 'se' ? 'nwse-resize' : 'nesw-resize'}` });
          c.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            el._drag = { kind: 'handle', corner };
            try { svg.setPointerCapture(e.pointerId); } catch {}
          });
        }
      }
    }

    const ptOf = (e) => {
      const r = svg.getBoundingClientRect();
      return { x: clamp((e.clientX - r.left) / (r.width || 1), 0, 1), y: clamp((e.clientY - r.top) / (r.height || 1), 0, 1) };
    };

    svg.addEventListener('pointerdown', (e) => {
      if (e.button && e.pointerType === 'mouse') return;
      if (el._tool === 'pan' || !el._doc) return;
      const p = ptOf(e);
      if (el._tool === 'pin') {
        const mark = formatMark({ kind: 'pin', x: p.x, y: p.y, file: el._fileKey });
        report(el, { markAdded: { kind: 'pin', page: el._page, mark, words: '', crop: '' } });
        return;
      }
      if (el._tool === 'box') {
        el._drag = { kind: 'new', start: p };
        el._draft = { x: p.x, y: p.y, w: 0.001, h: 0.001, page: el._page, fillField: fillsSel.value || '' };
        try { svg.setPointerCapture(e.pointerId); } catch {}
      }
    });

    svg.addEventListener('pointermove', (e) => {
      if (!el._drag || !el._draft) return;
      const p = ptOf(e);
      if (el._drag.kind === 'new') {
        el._draft.x = Math.min(el._drag.start.x, p.x);
        el._draft.y = Math.min(el._drag.start.y, p.y);
        el._draft.w = Math.abs(p.x - el._drag.start.x);
        el._draft.h = Math.abs(p.y - el._drag.start.y);
      } else if (el._drag.kind === 'handle') {
        Object.assign(el._draft, resizeBoxCorner(el._draft, el._drag.corner, p));
      }
      paintOverlay();
    });

    svg.addEventListener('pointerup', () => {
      if (!el._drag) return;
      el._drag = null;
      if (el._draft && (el._draft.w < 0.015 || el._draft.h < 0.012)) {
        el._draft = null;
        paintDraftBar();
        paintOverlay();
        return;
      }
      refreshDraft();
      paintOverlay();
    });

    // Click-and-drag panning in Pan mode
    let panDrag = null;
    viewport.addEventListener('pointerdown', (e) => {
      if (el._tool !== 'pan' || e.button !== 0 || e.target.closest('button, g')) return;
      panDrag = { x: e.clientX, y: e.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
      viewport.classList.add('panning');
      try { viewport.setPointerCapture(e.pointerId); } catch {}
    });
    viewport.addEventListener('pointermove', (e) => {
      if (!panDrag) return;
      viewport.scrollLeft = panDrag.left - (e.clientX - panDrag.x);
      viewport.scrollTop = panDrag.top - (e.clientY - panDrag.y);
    });
    for (const ev of ['pointerup', 'pointercancel']) {
      viewport.addEventListener(ev, () => { panDrag = null; viewport.classList.remove('panning'); });
    }

    el.addEventListener('keydown', (e) => {
      if (e.target.matches('input, select, textarea')) return;
      if (e.key === 'Escape') {
        if (el._draft) { el._draft = null; paintDraftBar(); paintOverlay(); }
        else if (el._tool !== 'pan') setTool('pan');
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && el._p?.selected != null && el._p.selected >= 0) {
        e.preventDefault();
        report(el, { markDeleted: { rowIndex: el._p.selected } });
      } else if (e.key === '+' || e.key === '=') { setZoom(el._zoom + 0.2); }
      else if (e.key === '-') { setZoom(el._zoom - 0.2); }
    });

    el._openDocument = openDocument;
    el._goPage = goPage;
    el._paintOverlay = paintOverlay;
    el._showAlert = showAlert;
    return el;
  },

  read: (el) => el._value,

  write: (el, p) => {
    if (el._design) {
      const title = el.querySelector('.pdf-design-title');
      const meta = el.querySelector('.pdf-design-meta');
      if (title) title.textContent = p.file ? `PDF: ${p.file}` : 'PDF';
      const bits = [];
      if (p.source) bits.push(`marks: ${p.source}`);
      if (p.fills) bits.push(`fills: ${p.fills}`);
      if (meta) meta.textContent = bits.length ? bits.join(' · ') : 'Choose a PDF or Marks table in Properties';
      return;
    }

    el._p = p;
    const { fillsSel, openBtn, missingCard, missingWhy, paper, fileName } = el._els;
    openBtn.hidden = p.allowOpen === false;

    const fills = parseFills(p.fills);
    fillsSel.hidden = !fills.length;
    const fillsKey = fills.join(',');
    if (fillsSel._key !== fillsKey) {
      fillsSel._key = fillsKey;
      fillsSel.replaceChildren(...fills.map((c) => h('option', { value: c }, `Fill: ${c}`)));
    }

    // Jump to requested page from Show mark action
    if (p.gotoPage && p.gotoPage !== el._lastGotoSeq?.page) {
      el._lastGotoSeq = { page: p.gotoPage, seq: p.gotoSeq };
      el._goPage(p.gotoPage);
    }

    // Resolve PDF source unless locally overridden for the same file key
    const desired = String(p.file ?? '').trim();
    if (desired !== el._docKey) {
      el._docKey = desired;
      el._localOverride = null;
      const src = media.pdf ? media.pdf(desired) : { kind: 'none', why: 'No PDF chosen yet.' };
      if (src.kind === 'file' || src.kind === 'link') {
        el._fileKey = src.name || desired;
        el._showAlert('', '');
        el._openDocument(src.src, src.name || desired);
      } else if (src.kind === 'missing') {
        el._doc = null;
        fileName.textContent = src.name || 'Missing PDF';
        missingWhy.textContent = src.why;
        missingCard.hidden = false;
        paper.hidden = true;
      } else {
        el._doc = null;
        fileName.textContent = 'No PDF';
        missingCard.hidden = true;
        paper.hidden = true;
        el._showAlert('info', src.why || 'No PDF chosen yet.');
      }
    } else {
      el._paintOverlay();
    }
  },
});
