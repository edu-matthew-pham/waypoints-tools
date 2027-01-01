// How each component looks: its picker icon and how it is drawn on the stage.
// Keyed by the ids in core/components.js. Icons are tiny inline SVGs (trusted, static) that use currentColor.
import { h } from './dom.js';
import { makePiano, writePiano } from './piano.js';
import { registerLinearGraph } from '../shared/linear-graph.js';
import { dataUrlToBytes, isPictureValue, isSoundValue, refRange } from '../core/media.js';
import { dropdownChoice, dropdownOptions, progressOf, tabNames, tickedFrom } from '../core/components.js';
import { blanksBox } from './blanks-box.js';
import { heldText } from '../core/input-kinds.js';
import { choicesOf } from '../core/pick-list.js';
import { pickUi } from './stage-pick.js';
import { doesMore, headingsOf, isMoney, shownAs, summaryOf, summaryValue } from '../core/table-view.js';
import { colourValue } from '../core/colour.js';
import { fmt } from '../../../event-core/expr.js';
import { codeBoxUi } from './code-box.js';
import { mapUi } from './map-view.js';
import { calendarUi } from './calendar-view.js';
import { formattedUi } from './formatted-view.js';
import { sensorUi } from './sensor-view.js';
import { qrUi, scannerUi } from './scan-view.js';
import { pdfUi } from './pdf-view.js';
import { markLabel } from '../core/pdf.js';
const rowColour = (v) => { const s = String(v ?? '').trim(); if (!s) return ''; try { return colourValue(s); } catch { return ''; } };
const ALIGN_CSS = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };
const JUSTIFY_CSS = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' };
function applyBoxLayout(body, p, defaultLayout = 'column') {
  const layout = p.layout || defaultLayout;
  body.classList.toggle('cnt-col', layout === 'column');
  body.classList.toggle('cnt-row', layout === 'row');
  body.classList.toggle('cnt-free', layout === 'free');
  body.classList.toggle('cnt-scroll', !!p.scroll);
  body.classList.toggle('cnt-wrap', layout === 'row' && !!p.wrap);
  body.style.gap = layout === 'free' ? '' : `${Math.max(0, Number(p.gap) || 0)}px`;
  body.style.padding = `${Math.max(0, Number(p.padding) || 0)}px`;
  body.style.alignItems = layout === 'free' ? '' : (ALIGN_CSS[p.align] || 'stretch');
  body.style.justifyContent = layout === 'free' ? '' : (JUSTIFY_CSS[p.justify] || 'flex-start');
}

// name -> picture data; the app points this at the current project (uploads + built-ins)
export const pictures = { lookup: () => '' };
// name -> { src, title, credit } for sounds; link -> video source (core/assets.js videoSource). Set by the app.
// camera, mic: are they allowed for this app (project.allowCamera, allowMic; off unless the teacher turns them on)
// embed: an Embed's page -> core/assets.js embedSource
export const media = { sound: () => null, video: () => ({ kind: 'none', why: 'No video link yet' }), embed: () => ({ kind: 'none', why: 'Nothing to show yet' }), pdf: () => ({ kind: 'none', why: 'No PDF chosen yet' }), keepPdf: null, keepPicture: null, camera: () => false, mic: () => false, screens: () => [] };
const isPicValue = isPictureValue;
const thumb = (v) => (isSoundValue(v) ? h('span', { class: 'cell-snd' }, '🔊 Recording') : h('img', { class: 'cell-pic', src: pictures.lookup(v), alt: '' }));
let inputCount = 0; // joins each Text input's label to its box
const startOf = (src) => refRange(src.replace(/^blob:[^#]*/, 'media:00000000'))?.[0] || 0;

const svg = (body) => `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

// An object's kind as the student sees it: a Toggle whose look is Tick box says Tick box (8 Dec 2026, Matthew:
// the lists still said Toggle after the look changed).
export const isTick = (o) => o?.kind === 'toggle' && (o.instances?.[0]?.look ?? o.extra?.look) === 'tick';
export const kindLabel = (o, label) => (isTick(o) ? 'Tick box' : label);
export const TICK_ICON = svg('<rect x="10" y="10" width="28" height="28" rx="5"/><path d="M17 24l5 5 10-11"/>');
export const iconOf = (o, fallback) => (isTick(o) ? TICK_ICON : fallback);

export const ICONS = {
  button: svg('<path fill="currentColor" stroke="none" d="M12.74 12.5h22.52a8.74 8.74 0 0 1 0 17.48h-22.52a8.74 8.74 0 0 1 0 -17.48z"/><path fill="currentColor" stroke="none" fill-opacity=".45" d="M4 21.24a8.74 8.74 0 0 0 8.74 8.74h22.52a8.74 8.74 0 0 0 8.74 -8.74v5.52a8.74 8.74 0 0 1 -8.74 8.74h-22.52a8.74 8.74 0 0 1 -8.74 -8.74z"/>'),
  text:   svg('<path d="M10 14h28M24 14v22M18 36h12"/>'),
  input:  svg('<path d="M27 14H11a5 5 0 0 0-5 5v10a5 5 0 0 0 5 5h16M39 14.5a5 5 0 0 1 3 4.5v10a5 5 0 0 1-3 4.5"/><path d="M29 8c3 0 4 1 4 3v26c0 2-1 3-4 3M37 8c-3 0-4 1-4 3M37 40c-3 0-4-1-4-3"/>'),
  shape:  svg('<rect x="8" y="14" width="32" height="20" rx="3" fill="currentColor" fill-opacity=".25"/>'),
  image:  svg('<rect x="7" y="9" width="34" height="30" rx="4"/><circle cx="17" cy="19" r="3.5"/><path d="M8 36l11-11 8 8 5-5 9 9"/>'),
  sound:  svg('<path d="M8 19h8l10-8v26l-10-8H8z"/><path d="M32 18a8 8 0 0 1 0 12M36 13a14 14 0 0 1 0 22"/>'),
  drawing: svg('<rect x="6" y="8" width="36" height="32" rx="4"/><path d="M13 31c4-9 8 2 12-6s6 2 10-4"/>'),
  recorder: svg('<rect x="18" y="6" width="12" height="22" rx="6"/><path d="M11 22a13 13 0 0 0 26 0M24 35v7M17 42h14"/>'),
  photo:  svg('<path d="M6 16h8l3-5h14l3 5h8v22H6z"/><circle cx="24" cy="26" r="7"/>'),
  video:  svg('<rect x="5" y="11" width="38" height="26" rx="4"/><path d="M21 18v12l10-6z" fill="currentColor"/>'),
  embed:  svg('<rect x="5" y="8" width="38" height="32" rx="4"/><path d="M5 16h38"/><path d="M19 24l-5 5 5 5M29 24l5 5-5 5"/>'),
  list:   svg('<path d="M16 14h24M16 24h24M16 34h24"/><circle cx="9" cy="14" r="1.5" fill="currentColor"/><circle cx="9" cy="24" r="1.5" fill="currentColor"/><circle cx="9" cy="34" r="1.5" fill="currentColor"/>'),
  table:  svg('<rect x="6" y="9" width="36" height="30" rx="3"/><path d="M6 18h36M6 28h36M20 9v30"/>'),
  toggle: svg('<rect x="5" y="14" width="38" height="20" rx="10"/><circle cx="33" cy="24" r="6" fill="currentColor"/>'),
  slider: svg('<path d="M8 24h32"/><circle cx="20" cy="24" r="5" fill="currentColor"/>'),
  dropdown: svg('<rect x="6" y="13" width="36" height="22" rx="5"/><path d="M14 24h10M31 22l4 4 4-4"/>'),
  ticklist: svg('<rect x="6" y="8" width="12" height="12" rx="3"/><path d="M9 14l2 2 4-5"/><rect x="6" y="28" width="12" height="12" rx="3"/><path d="M25 14h17M25 34h17"/>'),
  container: svg('<rect x="6" y="7" width="36" height="34" rx="5"/><rect x="12" y="13" width="24" height="8" rx="2"/><rect x="12" y="25" width="24" height="8" rx="2"/>'),
  gallery:  svg('<rect x="5" y="8" width="17" height="14" rx="3"/><rect x="26" y="8" width="17" height="14" rx="3"/><rect x="5" y="26" width="17" height="14" rx="3"/><path d="M26 40l6-8 4 4 3-3 4 7z"/>'),
  calendar: svg('<rect x="6" y="9" width="36" height="32" rx="4"/><path d="M6 18h36M15 5v8M33 5v8"/><path d="M14 26h6M28 26h6M14 33h6"/>'),
  formatted: svg('<path d="M8 11h22" stroke-width="5"/><path d="M8 21h32M8 28h28M16 36h22"/><circle cx="9" cy="36" r="1.5"/>'),
  qrcode:   svg('<rect x="7" y="7" width="13" height="13" rx="1"/><rect x="28" y="7" width="13" height="13" rx="1"/><rect x="7" y="28" width="13" height="13" rx="1"/><path d="M28 28h5v5h-5M41 28v5M33 41h8v-3M28 41v-2"/>'),
  scanner:  svg('<path d="M6 15V8h7M35 8h7v7M42 33v7h-7M13 40H6v-7"/><path d="M14 16v16M20 16v16M25 16v16M34 16v16" /><path d="M8 24h32" stroke-dasharray="3 3"/>'),
  pdf:      svg('<path d="M12 6h16l10 10v26H12z"/><path d="M28 6v10h10"/><path d="M18 26h12M18 32h9"/>'),
  microbit: svg('<rect x="5" y="9" width="38" height="30" rx="6"/><path d="M19 17h.1M24 17h.1M29 17h.1M19 22h.1M24 22h.1M29 22h.1M19 27h.1M24 27h.1M29 27h.1" stroke-width="3.4" stroke-linecap="round"/><circle cx="11" cy="22" r="2"/><circle cx="37" cy="22" r="2"/><path d="M12 39v-4M24 39v-4M36 39v-4"/>'),
  phonesensors: svg('<rect x="16" y="7" width="16" height="30" rx="3" transform="rotate(16 24 22)"/><path d="M8 16a18 18 0 0 0-1 13M40 15a18 18 0 0 1 1 13M9 41h30"/>'),
  codebox:  svg('<rect x="5" y="8" width="38" height="32" rx="4"/><path d="M18 18l-6 6 6 6M30 18l6 6-6 6M26 16l-4 16"/>'),
  map:      svg('<path d="M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4z"/><path d="M18 8v28M30 12v28"/>'),
  progress: svg('<rect x="5" y="18" width="38" height="12" rx="6"/><path d="M11 24h14" stroke-width="6"/>'),
  menu:     svg('<rect x="5" y="10" width="38" height="28" rx="5"/><path d="M11 18h10M11 24h14M11 30h8"/>'),
  tabs:     svg('<rect x="6" y="14" width="36" height="20" rx="5"/><path d="M18 14v20M30 14v20"/>'),
  repeater: svg('<rect x="6" y="8" width="16" height="14" rx="3"/><rect x="26" y="8" width="16" height="14" rx="3"/><rect x="6" y="26" width="16" height="14" rx="3"/><rect x="26" y="26" width="16" height="14" rx="3"/>'),
  grid:     svg('<rect x="6" y="6" width="10" height="10" rx="2"/><rect x="19" y="6" width="10" height="10" rx="2" fill="currentColor" fill-opacity=".35"/><rect x="32" y="6" width="10" height="10" rx="2"/><rect x="6" y="19" width="10" height="10" rx="2" fill="currentColor" fill-opacity=".35"/><rect x="19" y="19" width="10" height="10" rx="2"/><rect x="32" y="19" width="10" height="10" rx="2" fill="currentColor" fill-opacity=".35"/><rect x="6" y="32" width="10" height="10" rx="2"/><rect x="19" y="32" width="10" height="10" rx="2"/><rect x="32" y="32" width="10" height="10" rx="2" fill="currentColor" fill-opacity=".35"/>'),
  lineargraph: svg('<path d="M10 8v30h30M12 34l24-24"/>'),
  piano:    svg('<rect x="6" y="10" width="36" height="28" rx="3"/><path d="M18 26v12M30 26v12"/><path d="M15 10h6v16h-6zM27 10h6v16h-6z" fill="currentColor"/>'),
  chart:    svg('<path d="M8 38h32"/><rect x="12" y="22" width="6" height="16" rx="1"/><rect x="21" y="14" width="6" height="24" rx="1"/><rect x="30" y="18" width="6" height="20" rx="1"/>'),
};
// group icons for the event chooser
Object.assign(ICONS, {
  screen:    svg('<rect x="13" y="5" width="22" height="38" rx="4"/><path d="M21 37h6"/>'),
  function:  svg('<path d="M30 9c-5 0-6 3-7 8l-4 16c-1 5-2 7-6 7"/><path d="M15 21h15"/>'),
  system:    svg('<path d="M20.5 11.5L20.9 5.8L27.1 5.8L27.5 11.5L30.4 12.7L34.7 8.9L39.1 13.3L35.3 17.6L36.5 20.5L42.2 20.9L42.2 27.1L36.5 27.5L35.3 30.4L39.1 34.7L34.7 39.1L30.4 35.3L27.5 36.5L27.1 42.2L20.9 42.2L20.5 36.5L17.6 35.3L13.3 39.1L8.9 34.7L12.7 30.4L11.5 27.5L5.8 27.1L5.8 20.9L11.5 20.5L12.7 17.6L8.9 13.3L13.3 8.9L17.6 12.7Z"/><circle cx="24" cy="24" r="5.5"/>'),
  keyboard:  svg('<rect x="5" y="13" width="38" height="22" rx="4"/><path d="M12 20h2M19 20h2M26 20h2M33 20h2M15 28h18"/>'),
  named: svg('<path d="M7 9h16l18 18-14 14L7 23z"/><circle cx="16" cy="18" r="2.5"/>'),
  variables: svg('<rect x="7" y="9" width="34" height="30" rx="5"/><path d="M16 18c5-2 7 1 8 6s3 8 8 6M32 18c-4-1-6 3-8 6s-4 7-8 6"/>'),
  keys:      svg('<rect x="6" y="10" width="36" height="28" rx="3"/><path d="M18 26v12M30 26v12"/><path d="M15 10h6v16h-6zM27 10h6v16h-6z" fill="currentColor"/>'),
  'ready:number-line': svg('<path d="M5 28h38M10 23v10M24 23v10M38 23v10"/><path d="M17 10l5 6-5 6-5-6z" fill="currentColor"/>'),
  'ready:timeline': svg('<path d="M12 6v36"/><circle cx="12" cy="13" r="4" fill="currentColor"/><circle cx="12" cy="35" r="4" fill="currentColor"/><path d="M22 13h20M22 20h12M22 35h20"/>'),
  'ready:probability-trials': svg('<rect x="7" y="7" width="34" height="34" rx="7"/><g fill="currentColor"><circle cx="16" cy="16" r="2.5"/><circle cx="32" cy="16" r="2.5"/><circle cx="24" cy="24" r="2.5"/><circle cx="16" cy="32" r="2.5"/><circle cx="32" cy="32" r="2.5"/></g>'),
  export:    svg('<path d="M24 8v22M15 22l9 9 9-9M9 33v7h30v-7"/>'),
  group:     svg('<rect x="5" y="5" width="17" height="17" rx="3"/><circle cx="35" cy="14" r="8.5"/><path d="M14 27l9 16H5z"/><rect x="27" y="27" width="16" height="16" rx="3" fill="currentColor"/>'),
});
export const FALLBACK_ICON = svg('<rect x="8" y="8" width="32" height="32" rx="6"/>');

export const PAGE_SANDBOX = 'allow-scripts';
export const LINK_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups';
// A page kept as one long data: address gets a short one. The ready-made quizzes read their own address when an answer is
// checked, and Safari froze on one over a million letters long. The bytes go in as they are, so é and ✓ stay whole.
const shortFor = new Map();
export function pageAddress(src) {
  if (!/^data:text\/html/i.test(src)) return src;
  if (!shortFor.has(src)) {
    try { shortFor.set(src, URL.createObjectURL(new Blob([dataUrlToBytes(src).bytes], { type: 'text/html;charset=utf-8' }))); } catch { return src; }
  }
  return shortFor.get(src);
}
// The sandbox is set before the src, so the page never loads without it.
function embedFrame(src, title) {
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', src.kind === 'page' ? PAGE_SANDBOX : LINK_SANDBOX);
  f.setAttribute('referrerpolicy', src.kind === 'page' ? 'no-referrer' : 'strict-origin-when-cross-origin');
  if (src.kind === 'link') f.setAttribute('allow', 'fullscreen');
  f.setAttribute('title', title || (src.kind === 'page' ? src.title || `Web page: ${src.name}` : `From ${src.from}`));
  f.setAttribute('src', src.kind === 'page' ? pageAddress(src.src) : src.src);
  return f;
}

// "No rows yet" is only true once a Google Sheet has answered
const emptyWords = (p, words) => (p.online && !p.online.settled ? '' : words);

// make(design) builds the inner element once; write(inner, props) brings it up to date.
// white or dark words on a button's own colour, whichever is easier to read
let swatch = null; // turns any colour, a name included, into numbers, even for a button that isn't on the page yet
function readableOn(el) {
  swatch ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  swatch.fillStyle = '#fff'; swatch.fillRect(0, 0, 1, 1);
  swatch.fillStyle = el.style.backgroundColor || '#fff'; swatch.fillRect(0, 0, 1, 1);
  const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1c2333' : '#ffffff';
}
const setText = (inner, p) => { if (inner.textContent !== p.text) inner.textContent = p.text; };
// read(el) turns a user's change on the element into the value the interpreter wants (default: el.value).
// A Table people can sort, search or change. The search box stays the same element, so typing isn't interrupted, and a cell
// someone is in the middle of changing keeps what they've typed, and the keyboard, when the rows are drawn again.
// the Summary row, for the rows showing, or null (core/table-view.js)
function summaryRow(p, rows, fields) {
  const sums = summaryOf(p);
  if (!rows.length || !fields.some((f) => sums[f])) return null;
  return h('tfoot', {}, h('tr', { role: 'row', class: 'tbl-sums' }, fields.map((f) => h('td', { role: 'cell', class: moneyCell(p, f) }, sums[f] ? [h('small', {}, sums[f]), summaryValue(sums[f], rows, f, p)] : null))));
}
const moneyCell = (p, f) => (isMoney(p, f) ? 'money' : null); // lined up on the right, under its heading
function writeTable(inner, p, rows, fields) {
  inner.classList.add('more');
  if (!inner._parts) {
    const find = h('input', { type: 'search', class: 'tbl-find', placeholder: 'Search', autocomplete: 'off', 'aria-label': 'Search' });
    const clear = h('button', { type: 'button', class: 'tbl-clear', hidden: true }, 'Clear all');
    const bar = h('div', { class: 'tbl-bar' }, find, h('span', { class: 'tbl-count', role: 'status' }), clear);
    inner._parts = { bar, find, count: bar.children[1], clear, scroll: h('div', { class: 'tbl-scroll' }) };
    inner.replaceChildren(bar, inner._parts.scroll);
  }
  const { bar, find, count: countEl, clear, scroll } = inner._parts, view = p.view || {}, boxes = p.boxes || {}, words = view.find || '', total = p.total ?? rows.length;
  bar.hidden = (!p.search && !p.hasFilters) || !p.source;
  find.hidden = !p.search;
  if (find.value !== words && document.activeElement !== find) find.value = words;
  const count = p.hasFilters ? `Showing ${rows.length} of ${total}` : (words.trim() ? `${rows.length} of ${total}` : '');
  if (countEl.textContent !== count) countEl.textContent = count;
  clear.hidden = !p.filtering;
  if (!p.source) { scroll.replaceChildren(h('div', { class: 'lst-empty' }, 'Choose a table in Properties')); return; }

  const at = scroll.contains(document.activeElement) ? document.activeElement : null, was = at?.closest('.tbl-row')?._row, place = at?.dataset.place, field = at?.dataset.field;
  const typed = at?.matches('input.tbl-cell') && at.value !== at._was ? at.value : null, picked = at?.matches('input.tbl-cell') && at.type === 'text' ? [at.selectionStart, at.selectionEnd] : null;
  const top = scroll.scrollTop, left = scroll.scrollLeft;
  const heads = headingsOf(p), heading = (f) => {
    const dir = view.sort?.field === f ? view.sort.dir : '';
    return p.sorts ? h('th', { role: 'columnheader', class: moneyCell(p, f), 'aria-sort': dir ? (dir === 'up' ? 'ascending' : 'descending') : 'none' }, h('button', { type: 'button', class: 'tbl-sort' + (dir ? ' on' : ''), 'data-field': f }, h('span', {}, heads[f] || f), h('span', { class: 'tbl-dir', 'aria-hidden': 'true' }, dir === 'up' ? '▲' : dir === 'down' ? '▼' : '↕'))) : h('th', { role: 'columnheader', class: moneyCell(p, f) }, heads[f] || f);
  };
  const box = (r, f, i) => {
    const { box: kind, options } = boxes[f], v = fmt(r?.[f] ?? ''), about = fields[0] === f ? `row ${i + 1}` : fmt(r?.[fields[0]] ?? '') || `row ${i + 1}`;
    const attrs = { class: 'tbl-cell', 'data-field': f, 'data-place': String(p.places?.[i] ?? i), 'aria-label': `${heads[f] || f}, ${about}` };
    let el;
    if (kind === 'pick') el = h('select', attrs, (options.includes(v) ? ['', ...options] : v ? ['', v, ...options] : ['', ...options]).map((o) => h('option', { value: o, selected: o === v }, o || '—')));
    else { el = h('input', { ...attrs, type: { number: 'number', date: 'date' }[kind] || 'text', autocomplete: 'off', ...(kind === 'number' ? { step: 'any', inputmode: 'decimal' } : {}) }); el.value = v; }
    el._was = el.value;
    return h('td', { role: 'cell', class: isMoney(p, f) ? 'edits money' : 'edits' }, el);
  };
  inner._drawing = true; // what's taken away loses the keyboard, which isn't someone leaving a cell
  scroll.replaceChildren(h('table', {},
    h('thead', {}, h('tr', { role: 'row' }, fields.map(heading))),
    h('tbody', {}, rows.length ? rows.map((r, i) => {
      const col = p.colourField && r && typeof r === 'object' ? rowColour(r[p.colourField]) : '';
      const tr = h('tr', { class: 'lst-row tbl-row' + (p.selected === i ? ' sel' : ''), role: 'row', 'data-index': String(i), 'aria-selected': p.selected === i ? 'true' : null }, fields.map((f) => {
        if (boxes[f]) return box(r, f, i);
        const v = (r && f in r ? r[f] : '') ?? '';
        const ml = markLabel(v);
        return h('td', { role: 'cell', class: moneyCell(p, f) }, ml ? h('span', { class: 'cell-mark' }, ml) : (p.pictureFields?.includes(f) && v !== '') || isPicValue(v) || isSoundValue(v) ? thumb(v) : shownAs(p, v, f));
      }));
      tr._row = r;
      if (col) { tr.style.boxShadow = `inset 4px 0 0 ${col}`; tr.style.background = `color-mix(in srgb, ${col} 18%, transparent)`; }
      return tr;
    }) : [h('tr', {}, h('td', { class: 'lst-empty', colspan: String(Math.max(1, fields.length)) }, (words.trim() || p.filtering) && total ? (p.emptyText || (words.trim() ? `Nothing here has “${words.trim()}”` : 'Nothing matches')) : emptyWords(p, 'No rows yet')))]), summaryRow(p, rows, fields)));
  inner._drawing = false;
  scroll.scrollTop = top; scroll.scrollLeft = left;
  if (!at) return;
  // the same row: the one it was, or the new one in its place
  const same = [...scroll.querySelectorAll('[data-field]')].filter((x) => x.dataset.field === field && x.tagName === at.tagName);
  const back = place === undefined ? same[0] : same.find((x) => x.closest('.tbl-row')._row === was) || same.find((x) => x.dataset.place === place);
  if (!back) return;
  if (typed !== null) back.value = typed;
  back.focus({ preventScroll: typed !== null });
  if (picked) back.setSelectionRange(...picked); else if (typed === null && back.matches('input.tbl-cell')) back.select(); // a number box can't say what was selected
}

export const RENDER = {
  // colour: '' is the app's own style; a Button's label turns white or dark to stay readable on its fill
  button: { make: () => h('button', { type: 'button' }), write: (inner, p) => {
    setText(inner, p);
    const va = p.valign || '';
    if ((inner.dataset.va || '') !== va) {
      inner.dataset.va = va;
      inner.style.display = va ? 'flex' : '';
      inner.style.justifyContent = va ? 'center' : '';
      inner.style.alignItems = va === 'bottom' ? 'flex-end' : va === 'top' ? 'flex-start' : '';
      inner.style.paddingBottom = va === 'bottom' ? '10px' : '';
      inner.style.paddingTop = va === 'top' ? '10px' : '';
      inner.style.whiteSpace = va ? 'pre-line' : '';
    }
    if ((inner.dataset.c || '') === (p.color || '')) return;
    inner.dataset.c = p.color || '';
    inner.style.background = p.color || ''; inner.style.borderColor = p.color || '';
    inner.style.color = p.color ? readableOn(inner) : '';
  } },
  text: { make: () => h('div', { class: 't' }), write: (inner, p) => {
    setText(inner, p);
    if ((inner.style.color || '') !== (p.color || '')) inner.style.color = p.color || '';
    if ((inner.dataset.style || '') === (p.style || '')) return;
    if (p.style) inner.dataset.style = p.style; else delete inner.dataset.style;
    if (p.style === 'heading') { inner.setAttribute('role', 'heading'); inner.setAttribute('aria-level', '2'); } else { inner.removeAttribute('role'); inner.removeAttribute('aria-level'); }
  } },
  // A label (if it has one) above the box, which is the browser's own for a number, date or time (core/input-kinds.js)
  input: {
    make: (design) => {
      const id = `ti${++inputCount}`;
      const el = h('div', { class: 'inp' }, h('label', { class: 'inp-label', for: id, hidden: true }));
      el._make = (takes) => {
        const box = takes === 'long' ? h('textarea', { id }) : h('input', { id, type: ['number', 'date', 'time'].includes(takes) ? takes : 'text', step: takes === 'number' ? 'any' : null });
        for (const [k, v] of [['spellcheck', 'false'], ['autocomplete', 'off'], ['placeholder', design ? 'Text input' : '']]) box.setAttribute(k, v);
        el._box?.remove();
        el.firstChild.after(box);
        el._box = box; el._takes = takes;
      };
      el._make('');
      el._design = design;
      return el;
    },
    write: (el, p) => {
      const takes = p.takes || '', label = el.firstChild;
      if (el._takes !== takes) el._make(takes);
      if (label.textContent !== (p.label || '')) label.textContent = p.label || '';
      label.hidden = !p.label;
      const box = el._box;
      for (const [k, v] of [['min', p.from], ['max', p.to]]) if ((box.getAttribute(k) ?? '') !== String(v ?? '')) { if (v === undefined) box.removeAttribute(k); else box.setAttribute(k, v); }
      const text = heldText(takes, p.text); // half a number ("-") reads as '', so it's left alone while it's typed
      if (box.value !== text && !(text === '' && box.value === '')) box.value = text;
      if (p._blanks) el._blanks ||= blanksBox(el, el._design); // HasBlanks: drawn the first time something has it
      el._blanks?.write(p);
    },
    read: (t) => { const el = t.closest('.inp'); return t.closest('.blanks') ? el._blanks.read() : t.value; },
  },
  image: {
    make: () => h('img', { alt: '', draggable: 'false' }),
    write: (inner, p) => { const src = pictures.lookup(p.image); if (inner.getAttribute('src') !== src) inner.setAttribute('src', src); inner.alt = p.text || ''; },
  },
  // A play button, the sound's title and its credit. In the app it holds an <audio> that the runtime starts and stops
  // (p.playing, with p.mediaSeq counting each Play or Stop); the user can also press the button.
  sound: {
    make: (design) => {
      const el = h('div', { class: 'snd' },
        h('button', { type: 'button', class: 'snd-btn', 'aria-label': 'Play', disabled: design ? true : null }, '▶'),
        h('div', { class: 'snd-txt' }, h('div', { class: 'snd-title' }), h('div', { class: 'snd-credit' })));
      if (!design) {
        const audio = h('audio', { preload: 'none' });
        el.append(audio);
        el._audio = audio;
        el.querySelector('.snd-btn').addEventListener('click', () => { if (audio.paused) { audio.currentTime = startOf(audio.getAttribute('src') || ''); audio.play().catch(() => {}); } else audio.pause(); });
      }
      return el;
    },
    write: (el, p) => {
      const info = media.sound(p.sound);
      const title = p.text || info?.title || (p.sound ? `No sound called "${p.sound}"` : 'Choose a sound');
      const t = el.querySelector('.snd-title'), c = el.querySelector('.snd-credit'), b = el.querySelector('.snd-btn');
      if (t.textContent !== title) t.textContent = title;
      const credit = info?.credit || '';
      if (c.textContent !== credit) c.textContent = credit;
      const playing = !!p.playing;
      if (b.textContent !== (playing ? '■' : '▶')) { b.textContent = playing ? '■' : '▶'; b.setAttribute('aria-label', playing ? 'Stop' : 'Play'); }
      el.classList.toggle('on', playing);
      const a = el._audio;
      if (!a) return;
      const src = info?.src || '';
      if (a.getAttribute('src') !== src) { a.pause(); if (src) a.setAttribute('src', src); else a.removeAttribute('src'); }
      if (el._seq !== (p.mediaSeq || 0)) {
        el._seq = p.mediaSeq || 0;
        if (playing && src) { a.currentTime = startOf(src); a.play().catch(() => a.dispatchEvent(new Event('pause'))); } else if (!playing) a.pause();
      }
    },
  },
  // A video from a link (never uploaded): a file in the browser's own player, or YouTube when the app allows it.
  video: {
    make: (design) => { const el = h('div', { class: 'vid' }); el._design = design; return el; },
    write: (el, p) => {
      const src = media.video(p.link);
      const key = JSON.stringify(src);
      if (el._key !== key) {
        el._key = key;
        el._player = null;
        if (src.kind === 'file' && !el._design) {
          const v = h('video', { controls: '', playsinline: '', preload: 'metadata', src: src.src });
          el._player = v;
          el.replaceChildren(v, h('div', { class: 'vid-credit' }, 'From ', src.page ? h('a', { href: src.page, target: '_blank', rel: 'noopener' }, src.from + ' (licence and credit)') : src.from));
        } else if (src.kind === 'youtube' && !el._design) {
          const f = h('iframe', { src: src.src, title: p.text || 'Video', allow: 'encrypted-media; picture-in-picture; fullscreen', referrerpolicy: 'strict-origin-when-cross-origin' });
          el._player = f;
          el.replaceChildren(f);
        } else {
          el.replaceChildren(h('div', { class: 'vid-ph' }, h('div', { class: 'vid-big' }, src.kind === 'file' || src.kind === 'youtube' ? '▶' : '🎬'),
            h('div', {}, src.kind === 'file' || src.kind === 'youtube' ? `Video from ${src.from}` : src.why)));
        }
      }
      const pl = el._player;
      if (!pl || el._seq === (p.mediaSeq || 0)) return;
      el._seq = p.mediaSeq || 0;
      if (pl.tagName === 'VIDEO') { if (p.playing) { pl.currentTime = 0; pl.play().catch(() => pl.dispatchEvent(new Event('pause'))); } else pl.pause(); }
      else pl.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: p.playing ? 'playVideo' : 'pauseVideo', args: [] }), '*');
    },
  },
  // A web page of the app's own (pasted or uploaded HTML) or a website, in an iframe. Pages get the strict sandbox:
  // scripts only, so they run in a blank origin of their own and can't reach App Builder's storage, the drive sign-in or
  // the page around them (no allow-same-origin, no top navigation, no popups, no forms). A website keeps its own
  // origin (allow-same-origin means its own site there, not App Builder's), which tools like PhET need. In Design only
  // a placeholder shows, so dragging works and nothing runs while editing.
  embed: {
    make: (design) => { const el = h('div', { class: 'emb' }); el._design = design; return el; },
    write: (el, p) => {
      const src = media.embed(p.page);
      const key = JSON.stringify([src, p.text]);
      if (el._key === key) return;
      el._key = key;
      if (el._design || (src.kind !== 'page' && src.kind !== 'link')) {
        el.replaceChildren(h('div', { class: 'emb-ph' }, h('div', { class: 'emb-big' }, src.title ? '🧩' : '🌐'),
          h('div', {}, src.kind === 'page' ? src.title || `Web page: ${src.name}` : src.kind === 'link' ? `Website from ${src.from}` : src.why)));
        return;
      }
      if (src.later) { // a ready-made one with files to fetch first
        const words = (text) => el.replaceChildren(h('div', { class: 'emb-ph', role: 'status' }, text));
        words(`Loading ${src.title}…`);
        src.later.then((address) => { if (el._key === key) el.replaceChildren(embedFrame({ ...src, src: address }, p.text)); },
          () => { if (el._key === key) { el._key = null; words(`${src.title} couldn’t load. Check you’re online, then run the app again.`); } });
        return;
      }
      el.replaceChildren(embedFrame(src, p.text), ...(src.kind === 'link'
        ? [h('a', { class: 'emb-open', href: src.src, target: '_blank', rel: 'noopener noreferrer', title: 'If it doesn\u2019t show here, open it in a new tab' }, `Open ${src.from} ↗`)] : []));
    },
  },
  list: {
    make: () => h('div', { class: 'lst', role: 'list' }),
    write: (inner, p) => {
      const items = Array.isArray(p.items) ? p.items : [];
      const key = JSON.stringify([items, p.selected]);
      if (inner._key === key) return;
      inner._key = key;
      inner.replaceChildren(...(items.length
        ? items.map((it, i) => h('div', { class: 'lst-row' + (p.selected === i ? ' sel' : ''), role: 'listitem', 'data-index': String(i), 'aria-selected': p.selected === i ? 'true' : null }, isPicValue(it) || isSoundValue(it) ? thumb(it) : fmt(it)))
        : [h('div', { class: 'lst-empty' }, p.source ? 'Empty list' : 'Choose a list in Properties')]));
    },
  },
  // p.items = the rows (records), p.fields = the field names to show as columns
  table: {
    make: () => h('div', { class: 'tbl', role: 'table' }),
    write: (inner, p) => {
      const rows = Array.isArray(p.items) ? p.items : [];
      const fields = Array.isArray(p.fields) ? p.fields : [];
      const more = doesMore(p) || !!p.hasFilters; // people can sort, search, filter or change it (core/table-view.js; ui/stage-table.js listens)
      const key = JSON.stringify([fields, rows, p.selected, p.colourField, p.headings, p.dates, p.money, p.summary, p.online?.settled, ...(more ? [p.source, p.sorts, p.search, p.view, p.boxes, p.total, p.hasFilters, p.filtering, p.emptyText] : [])]);
      if (inner._key === key) return;
      inner._key = key;
      if (more) { writeTable(inner, p, rows, fields); return; }
      if (inner._parts) { inner._parts = null; inner.classList.remove('more'); }
      const heads = headingsOf(p), cell = (tag, text, cls) => h(tag, { class: cls, role: tag === 'th' ? 'columnheader' : 'cell' }, text);
      if (!p.source) { inner.replaceChildren(h('div', { class: 'lst-empty' }, 'Choose a table in Properties')); return; }
      inner.replaceChildren(h('div', { class: 'tbl-scroll' }, h('table', {},
        h('thead', {}, h('tr', { role: 'row' }, fields.map((f) => cell('th', heads[f] || f, moneyCell(p, f))))),
        h('tbody', {}, rows.length
          ? rows.map((r, i) => {
            const col = p.colourField && r && typeof r === 'object' ? rowColour(r[p.colourField]) : '';
            const tr = h('tr', { class: 'lst-row tbl-row' + (p.selected === i ? ' sel' : ''), role: 'row', 'data-index': String(i), 'aria-selected': p.selected === i ? 'true' : null }, fields.map((f) => {
              const v = (r && f in r ? r[f] : '') ?? '';
              const ml = markLabel(v);
              return ml ? h('td', { role: 'cell' }, h('span', { class: 'cell-mark' }, ml)) : (p.pictureFields?.includes(f) && v !== '') || isPicValue(v) || isSoundValue(v) ? h('td', { role: 'cell' }, thumb(v)) : cell('td', shownAs(p, v, f), moneyCell(p, f));
            }));
            if (col) { tr.style.boxShadow = `inset 4px 0 0 ${col}`; tr.style.background = `color-mix(in srgb, ${col} 18%, transparent)`; }
            return tr;
          })
          : [h('tr', {}, h('td', { class: 'lst-empty', colspan: String(Math.max(1, fields.length)) }, emptyWords(p, 'No rows yet')))]), summaryRow(p, rows, fields))));
    },
  },
  // A space to draw on. The lines (colour, size, points) are kept here, on the page; the runtime keeps how many there
  // are (p.lines) and counts each Clear and Undo (p.clearSeq, p.undoSeq). snapshot() gives the drawing as a PNG.
  drawing: {
    make: (design) => {
      const el = h('div', { class: 'drw' }), c = h('canvas', {});
      el.append(c);
      Object.assign(el, { _c: c, _lines: [], _bg: null, _bgSrc: '' });
      c._el = el;
      if (design) { el.append(h('div', { class: 'drw-hint' }, 'Draw here when the app runs')); return el; }
      let line = null;
      const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)]; };
      c.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || c.closest('.picking')) return;
        line = { color: el._p?.color || '#222', size: el._p?.pen || 4, pts: [at(e)] };
        c.setPointerCapture(e.pointerId);
        drawLine(c.getContext('2d'), line);
      });
      c.addEventListener('pointermove', (e) => { if (!line) return; line.pts.push(at(e)); drawLine(c.getContext('2d'), line, line.pts.length - 2); });
      const end = () => {
        if (!line) return;
        el._lines.push(line); line = null;
        c.dispatchEvent(new Event('input', { bubbles: true })); // the stage reports it: one more line
      };
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
      return el;
    },
    write: (el, p) => {
      el._p = p;
      const c = el._c;
      let redraw = false;
      if (c.width !== p.w || c.height !== p.h) { c.width = p.w; c.height = p.h; redraw = true; }
      if (el._clear === undefined) { el._clear = p.clearSeq || 0; el._undo = p.undoSeq || 0; }
      if (el._clear !== (p.clearSeq || 0)) { el._clear = p.clearSeq || 0; el._lines = []; redraw = true; }
      for (; el._undo < (p.undoSeq || 0); el._undo++) { el._lines.pop(); redraw = true; }
      const src = p.background ? pictures.lookup(p.background) : '';
      if (src !== el._bgSrc) {
        el._bgSrc = src; el._bg = null; redraw = true;
        if (src) { const img = new Image(); img.onload = () => { if (el._bgSrc === src) { el._bg = img; paint(el); } }; img.src = src; }
      }
      if (redraw) paint(el);
    },
    read: (c) => c._el._lines.length,
    snapshot: (el) => { paint(el); try { return el._c.toDataURL('image/png'); } catch { return null; } },
  },
  // The camera. Starts only when the user taps it (and only if the app allows the camera); the browser asks too.
  // snapshot() gives the current frame as a small JPEG. destroy() turns the camera off.
  photo: {
    make: (design) => {
      // the <video> is added only when the camera starts: browser extensions that put buttons on every video then have
      // nothing to latch onto before that (and never in Design)
      const el = h('div', { class: 'pho' }), msg = h('div', { class: 'pho-msg' });
      const shutter = h('button', { type: 'button', class: 'pho-shutter', 'aria-label': 'Take a photo', title: 'Take a photo', hidden: true });
      // Choose a photo: a picture from the device instead of the camera. Always there, so it is the way in where cameras
      // are blocked or Allow camera is off. Like the shutter, it sets Photo.picture and runs "A photo is taken with".
      const choose = h('button', { type: 'button', class: 'pho-choose', 'data-ab': 'photo-choose', 'aria-label': 'Choose a photo', title: 'Choose a photo from this device', disabled: design ? true : null }, '\u{1F5BC} Choose a photo');
      el.append(msg, shutter, choose);
      Object.assign(el, { _v: null, _msg: msg, _design: design, _shutter: shutter, _shutterOn: true });
      shutter.addEventListener('click', () => { if (el._stream) report(el, { shoot: true }); });
      choose.addEventListener('click', (e) => { e.stopPropagation(); choosePhoto(el); });
      msg.textContent = design ? '📷 Camera: the user taps here to start it when the app runs, or chooses a photo' : '📷 Tap to start the camera';
      if (design) return el;
      el.addEventListener('click', () => { if (!el._stream) startCamera(el); });
      return el;
    },
    write: (el, p) => { el._shutterOn = p.shutter !== false; el._shutter.hidden = !(el._stream && el._shutterOn); if (el._design) return; if (el._chosen) return; if (!el._stream && !el._starting && !media.camera()) el._msg.textContent = '📷 The camera is off for this app: choose a photo instead. (To use the camera, tick Allow camera in the Photo\u2019s properties.)'; else if (!el._stream && !el._starting && !el._failed) el._msg.textContent = '📷 Tap to start the camera'; },
    read: (t) => (t.classList?.contains('pho') ? t._value : !!t.srcObject?.active),
    snapshot: (el) => {
      const v = el._v;
      if (!el._stream || !v?.videoWidth) return null;
      const scale = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
      const c = h('canvas', {});
      c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      return c.toDataURL('image/jpeg', 0.8);
    },
    destroy: (el) => { el._stream?.getTracks().forEach((t) => t.stop()); el._stream = null; },
  },
  // Records a short sound (up to 20 s) with the microphone, with its own Record/Stop and Play buttons, and two trim
  // handles once there is a recording. The recording goes to the runtime as a file ({ blob, length }); the Player
  // keeps it and passes on its reference. Trim moves only the play range (Recorder.sound gets #t=start,end).
  recorder: {
    make: (design) => {
      const rec = h('button', { type: 'button', class: 'rec-btn', 'aria-label': 'Record', disabled: design ? true : null }, '●');
      const play = h('button', { type: 'button', class: 'rec-play', 'aria-label': 'Play the recording', disabled: true }, '▶');
      const msg = h('div', { class: 'rec-msg' }, design ? '🎙 Records when the app runs, or chooses a sound' : '🎙 Tap ● to record');
      // Choose a sound: a sound file from the device instead of the microphone (like Photo's Choose a photo). Always
      // there, so it is the way in where microphones are blocked or Allow microphone is off.
      const choose = h('button', { type: 'button', class: 'rec-choose', 'data-ab': 'recorder-choose', title: 'Choose a sound file from this device', disabled: design ? true : null }, '\u{1F3B5} Choose');
      const from = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: 0, 'aria-label': 'Start' });
      const to = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: 1, 'aria-label': 'End' });
      const trim = h('div', { class: 'rec-trim', hidden: true }, h('span', {}, 'Trim'), from, to);
      const el = h('div', { class: 'rec' }, h('div', { class: 'rec-row' }, rec, play, msg, choose), trim);
      Object.assign(el, { _rec: rec, _play: play, _msg: msg, _from: from, _to: to, _trim: trim, _len: 0 });
      if (design) return el;
      const audio = h('audio', { preload: 'auto' });
      el.append(audio); el._audio = audio;
      rec.addEventListener('click', () => (el._mr ? el._mr.stop() : startRecording(el)));
      choose.addEventListener('click', (e) => { e.stopPropagation(); if (!el._mr) chooseSound(el); });
      play.addEventListener('click', () => {
        if (!audio.paused) { audio.pause(); return; }
        audio.currentTime = Number(from.value); audio.play().catch(() => {});
      });
      audio.addEventListener('timeupdate', () => { if (audio.currentTime >= Number(to.value)) audio.pause(); });
      audio.addEventListener('play', () => { play.textContent = '■'; });
      audio.addEventListener('pause', () => { play.textContent = '▶'; });
      const keepApart = (moved) => {
        if (Number(to.value) - Number(from.value) < 0.3) { if (moved === from) from.value = Number(to.value) - 0.3; else to.value = Number(from.value) + 0.3; }
        msg.textContent = trimText(el);
      };
      from.addEventListener('input', () => keepApart(from));
      to.addEventListener('input', () => keepApart(to));
      return el;
    },
    write: (el) => {
      if (!el._audio || el._mr || el._failed || el._audio.getAttribute('src')) return; // no audio: in Design, keep its note
      el._msg.textContent = media.mic() ? '🎙 Tap ● to record, or choose a sound' : '🎙 The microphone is off for this app: choose a sound instead. (To record, tick Allow microphone in the Recorder\u2019s properties.)';
    },
    // what the stage reports: a finished recording, the recording starting, or the trim handles moved
    read: (t) => { const el = t.closest('.rec'); return t === el ? el._value : { trim: [Number(el._from.value), Number(el._to.value)] }; },
    destroy: (el) => { if (el._mr?.state === 'recording') { el._discard = true; el._mr.stop(); } el._stream?.getTracks().forEach((t) => t.stop()); },
  },
  shape: {
    make: () => h('div', { class: 'box' }),
    write: (inner, p) => { if (inner.style.background !== p.color) inner.style.background = p.color; },
  },
  toggle: {
    make: () => h('label', { class: 'tg' }, h('input', { type: 'checkbox', role: 'switch' }), h('span', { class: 'tg-track' }), h('span', { class: 'tg-label' })),
    write: (inner, p) => {
      const box = inner.querySelector('input'), label = inner.querySelector('.tg-label');
      const tick = p.look === 'tick'; // a tick box: the same on/off, drawn as a box that shows a tick
      inner.classList.toggle('tick', tick);
      box.setAttribute('role', tick ? 'checkbox' : 'switch');
      if (box.checked !== !!p.on) box.checked = !!p.on;
      if (label.textContent !== p.text) label.textContent = p.text;
    },
    read: (el) => el.checked,
  },
  lineargraph: {
    make: () => {
      // Only the graph-enabled editor/player bundle includes the engine.
      if (__AB_WITH_GRAPHS__) registerLinearGraph(require('jsxgraph').default);
      const graph = h('wp-linear-graph');
      graph.addEventListener('slope-change', () => graph.dispatchEvent(new Event('input', { bubbles: true })));
      return graph;
    },
    write: (inner, p) => {
      if (inner.slope !== p.value) inner.slope = p.value;
      if (inner.intercept !== p.intercept) inner.intercept = p.intercept;
    },
    read: (el) => el.slope,
  },
  piano: { make: makePiano, write: writePiano, read: (el) => el._key },
  slider: {
    make: () => h('input', { type: 'range', step: '1' }),
    write: (inner, p) => {
      if (Number(inner.min) !== p.min) inner.min = p.min;
      if (Number(inner.max) !== p.max) inner.max = p.max;
      if (Number(inner.value) !== p.value) inner.value = p.value;
    },
    read: (el) => Number(el.value),
  },
  // a Dropdown people type in to find a choice: drawn in its place when search is on (stage.js, drawnAs)
  pick: {
    make: pickUi.make,
    write: (el, p) => { const all = choicesOf(p, p.items, p.fields); pickUi.write(el, all, p._ask && !p.value ? '' : dropdownChoice(p, all.map((c) => c.value), true)); },
  },
  dropdown: {
    make: (design) => h('select', { class: 'dd', disabled: design ? true : null }),
    write: (inner, p) => {
      const opts = dropdownOptions(p, p.items, p.fields);
      const allOpt = !!(p._filterAll || p.filters);
      const want = allOpt ? (opts.includes(p.value) ? p.value : '') : dropdownChoice(p, opts, p._ask);
      const ask = !allOpt && (p._ask || (!want && !opts.includes(''))); // _ask: it must be filled in, so it starts on “Choose one”
      const key = JSON.stringify([allOpt, ask, opts]);
      if (inner._key !== key) {
        inner._key = key;
        const first = allOpt ? h('option', { value: '' }, 'All') : ask ? h('option', { value: '' }, 'Choose one') : null;
        inner.replaceChildren(...(opts.length || allOpt ? [first, ...opts.map((o) => h('option', { value: o }, o))].filter(Boolean) : [h('option', { value: '' }, 'No options')]));
      }
      if (inner.value !== want) inner.value = want;
    },
    read: (el) => el.value,
  },
  // The label, then a tick box (or pill button, when look === 'buttons') for each option.
  ticklist: {
    make: (design) => {
      const el = h('div', { class: 'tl', role: 'group' }, h('div', { class: 'tl-label', id: `ti${++inputCount}`, hidden: true }), h('div', { class: 'tl-rows' }));
      el._design = design;
      if (!design) {
        el.addEventListener('click', (e) => {
          const btn = e.target.closest('button.tl-pill');
          if (!btn || btn.disabled) return;
          const next = btn.getAttribute('aria-pressed') !== 'true';
          btn._pill = { option: btn.dataset.option, on: next };
          btn.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }
      return el;
    },
    write: (el, p) => {
      const [label, rows] = el.children, options = [...new Set(dropdownOptions(p, p.items, p.fields))], buttons = p.look === 'buttons', key = JSON.stringify([buttons, options]);
      if (label.textContent !== (p.label || '')) label.textContent = p.label || '';
      label.hidden = !p.label;
      if (p.label) { el.setAttribute('aria-labelledby', label.id); el.removeAttribute('aria-label'); } else el.removeAttribute('aria-labelledby');
      rows.classList.toggle('tl-pills', buttons);
      if (el._key !== key) {
        el._key = key;
        if (buttons) {
          rows.replaceChildren(...(options.length ? options.map((o) => h('button', { type: 'button', class: 'tl-pill', 'data-option': o, 'aria-pressed': 'false', tabindex: el._design ? '-1' : null }, o)) : [h('div', { class: 'lst-empty' }, 'No options')]));
        } else {
          rows.replaceChildren(...(options.length ? options.map((o) => h('label', { class: 'tl-row' }, h('input', { type: 'checkbox', value: o, tabindex: el._design ? '-1' : null }), h('span', {}, o))) : [h('div', { class: 'lst-empty' }, 'No options')]));
        }
      }
      const on = new Set(tickedFrom(p.chosen, options));
      if (buttons) {
        for (const btn of rows.querySelectorAll('button.tl-pill')) {
          const want = on.has(btn.dataset.option);
          if (btn.getAttribute('aria-pressed') !== String(want)) btn.setAttribute('aria-pressed', String(want));
          if (!el._design) btn.disabled = !!p.disabled;
        }
      } else {
        for (const box of rows.querySelectorAll('input')) { const want = on.has(box.value); if (box.checked !== want) box.checked = want; if (!el._design) box.disabled = !!p.disabled; }
      }
    },
    read: (el) => (el._pill ? el._pill : { option: el.value, on: el.checked }),
  },
  container: {
    make: () => {
      const body = h('div', { class: 'cnt-body' });
      const el = h('div', { class: 'cnt' }, body);
      el._body = body;
      return el;
    },
    write: (el, p) => {
      el.classList.toggle('cnt-border', p.border !== false);
      el.style.background = p.color || '';
      if (!!p.popup !== el.classList.contains('cnt-panel')) { // a pop-up panel has a bar along its top (stage-panel.js)
        el.classList.toggle('cnt-panel', !!p.popup);
        if (p.popup) el.prepend(h('div', { class: 'cnt-bar' }, h('strong', {}), h('button', { type: 'button', class: 'cnt-x', 'aria-label': 'Close', tabindex: el.closest('.design') ? '-1' : null }, '×'))); else el.querySelector(':scope > .cnt-bar').remove();
      }
      if (p.popup) { const title = el.firstChild.firstChild; if (title.textContent !== (p.text || '')) title.textContent = p.text || ''; }
      applyBoxLayout(el._body, p, 'column');
    },
  },
  // Photos from a table or list (p.items). A tap opens one big in a <dialog>, which keeps the keyboard inside it and closes with Escape.
  gallery: {
    make: (design) => {
      // the thumbnails have a box of their own, so drawing them again leaves an open photo open
      const all = h('div', { class: 'gal-all' }), el = h('div', { class: 'gal' }, all);
      el._all = all;
      if (design) return el;
      const big = h('img', { alt: '' }), words = h('p', { class: 'gal-words' }), place = h('span', { class: 'gal-place', 'aria-live': 'polite' });
      const button = (label, sign, fn) => h('button', { type: 'button', class: 'gal-btn', 'aria-label': label, onclick: fn }, sign);
      const show = (i) => {
        const all = el._photos;
        el._at = (i + all.length) % all.length;
        const { src, title } = all[el._at];
        big.src = src; big.alt = title || `Photo ${el._at + 1}`; words.textContent = title; place.textContent = `${el._at + 1} of ${all.length}`;
        back.hidden = next.hidden = all.length < 2;
      };
      const back = button('The photo before', '‹', () => show(el._at - 1)), next = button('The next photo', '›', () => show(el._at + 1));
      const box = h('dialog', { class: 'gal-big', 'aria-label': 'Photo' }, h('div', { class: 'gal-top' }, place, button('Close', '×', () => box.close())), h('div', { class: 'gal-mid' }, back, big, next), words);
      // what's pressed in here isn't pressed in the app behind it
      for (const type of ['click', 'pointerdown', 'pointerup', 'keydown', 'keyup', 'input']) box.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === 'click' && e.target === box) box.close();
        if (type === 'keydown' && e.key === 'ArrowLeft') show(el._at - 1);
        if (type === 'keydown' && e.key === 'ArrowRight') show(el._at + 1);
      });
      box.addEventListener('close', () => el.querySelector(`[data-index="${el._photos[el._at]?.index}"]`)?.focus());
      el.addEventListener('click', (e) => {
        const one = e.target.closest('.gal-one');
        if (!one || !el._opens || el.closest('.picking')) return;
        const at = el._photos.findIndex((p) => String(p.index) === one.dataset.index);
        if (at >= 0) { show(at); box.showModal(); }
      });
      el.append(box);
      return el;
    },
    write: (el, p) => {
      const rows = Array.isArray(p.items) ? p.items : [], field = p.pictureField || p.pictureFields?.[0] || '';
      const key = JSON.stringify([rows, field, p.titleField, p.cols, p.online?.settled]);
      el._opens = p.opens !== false;
      if (el._key === key) return;
      el._key = key;
      const photos = rows.map((r, index) => {
        const rec = r && typeof r === 'object' && !Array.isArray(r), at = rec ? (field ? r[field] : Object.values(r).find(isPicValue)) : r;
        return { index, src: at ? pictures.lookup(at) || (isPicValue(at) ? at : '') : '', title: rec && p.titleField ? fmt(r[p.titleField] ?? '') : '' };
      });
      const had = el._all.contains(document.activeElement) && document.activeElement.dataset.index;
      el._photos = photos.filter((x) => x.src);
      el.style.setProperty('--cols', String(Math.max(1, Math.min(6, Number(p.cols) || 3))));
      const empty = !p.source ? 'Choose a table or list in Properties' : rows.length ? '' : emptyWords(p, 'No photos yet');
      el._all.replaceChildren(...(!p.source || !rows.length ? [h('div', { class: 'lst-empty' }, empty)] : photos.map((x) => h('button', { type: 'button', class: 'lst-row gal-one', 'data-index': String(x.index), 'aria-label': x.title || `Photo ${x.index + 1}` },
        x.src ? h('img', { src: x.src, alt: '', loading: 'lazy' }) : h('span', { class: 'gal-none' }, 'No photo'), x.title ? h('span', { class: 'gal-title' }, x.title) : null))));
      if (had) el.querySelector(`[data-index="${had}"]`)?.focus();
    },
  },
  codebox: codeBoxUi({ report }),
  map: mapUi({ report, emptyWords }),
  calendar: calendarUi({ report, emptyWords }),
  formatted: formattedUi({ report, pictures, media }),
  qrcode: qrUi,
  microbit: sensorUi('microbit', { report, media }),
  phonesensors: sensorUi('phonesensors', { report, media }),
  scanner: scannerUi({ report, media, openCamera, drawnTo }),
  pdf: pdfUi({ report, media }),
  progress: {
    make: () => h('div', { class: 'prog' }),
    write: (el, p) => {
      const now = progressOf(p), key = JSON.stringify([now, p.color]);
      if (el._key === key) return;
      el._key = key;
      el.style.setProperty('--prog', p.color || '');
      if (!p.color) el.style.removeProperty('--prog');
      el.classList.toggle('steps', !!now.steps);
      if (now.steps) {
        el.removeAttribute('role');
        for (const a of ['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext']) el.removeAttribute(a);
        el.replaceChildren(h('ol', {}, now.steps.map((s, i) => h('li', { class: `step-${s.is}`, 'aria-current': s.is === 'now' ? 'step' : null }, h('b', {}, s.is === 'done' ? '✓' : String(i + 1)), h('span', {}, s.name, s.is === 'done' ? h('i', { class: 'said-only' }, ', done') : null)))));
        return;
      }
      for (const [a, v] of Object.entries({ role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': Number(p.max) || 1, 'aria-valuenow': Math.min(Number(p.value) || 0, Number(p.max) || 1), 'aria-valuetext': now.words || `${Math.floor(now.part * 100)}%` })) el.setAttribute(a, String(v));
      if (!el.querySelector('.prog-bar')) el.replaceChildren(h('div', { class: 'prog-bar' }, h('div', {})), h('span', { class: 'prog-words', 'aria-hidden': 'true' }));
      el.querySelector('.prog-bar > div').style.width = `${now.part * 100}%`;
      el.querySelector('.prog-words').textContent = now.words;
    },
  },
  // The screens it goes to, as a row, or as one ☰ button that opens them (p.links: [{ name, here }], from core/every-screen.js)
  menu: {
    make: (design) => {
      const el = h('nav', { class: 'mn' });
      if (design) return el;
      const open = (on) => {
        el.classList.toggle('open', on);
        el.querySelector('.mn-open')?.setAttribute('aria-expanded', String(on));
        if (on) { const list = el.querySelector('.mn-list'), stage = el.closest('.stage'); el.classList.remove('up', 'end'); const r = list.getBoundingClientRect(), s = stage.getBoundingClientRect(); el.classList.toggle('up', r.bottom > s.bottom && r.height < el.getBoundingClientRect().top - s.top); el.classList.toggle('end', r.right > s.right); }
      };
      el.addEventListener('click', (e) => {
        if (el.closest('.picking')) return;
        if (e.target.closest('.mn-open')) { open(!el.classList.contains('open')); return; }
        const to = e.target.closest('.mn-link');
        if (!to) return;
        open(false);
        el._picked = to.dataset.screen;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && el.classList.contains('open')) { e.preventDefault(); e.stopPropagation(); open(false); el.querySelector('.mn-open').focus(); } });
      el.addEventListener('focusout', (e) => { if (e.relatedTarget && !el.contains(e.relatedTarget)) open(false); });
      const away = (e) => { if (!el.isConnected) document.removeEventListener('pointerdown', away); else if (!el.contains(e.target)) open(false); };
      document.addEventListener('pointerdown', away);
      return el;
    },
    write: (el, p) => {
      const links = p.links || [], key = JSON.stringify([links, p.look]);
      if (el._key === key) return;
      el._key = key;
      const folds = p.look === 'button', here = links.find((l) => l.here), had = el.contains(document.activeElement);
      el.classList.toggle('folds', folds); el.classList.remove('open');
      const list = h('div', { class: 'mn-list' }, links.map((l) => h('button', { type: 'button', class: 'mn-link' + (l.here ? ' on' : ''), 'data-screen': l.name, 'aria-current': l.here ? 'page' : null }, l.name)));
      el.replaceChildren(...(folds ? [h('button', { type: 'button', class: 'mn-open', 'aria-expanded': 'false', 'aria-label': 'Menu' }, h('span', { 'aria-hidden': 'true' }, '☰'), h('span', { class: 'mn-here' }, here?.name ?? 'Menu'))] : []), list);
      if (had) (folds ? el.querySelector('.mn-open') : el.querySelector('.on') ?? el.querySelector('.mn-link'))?.focus(); // chosen with the keyboard: it stays here
    },
    read: (el) => (el.closest('.mn') ?? el)._picked,
  },
  tabs: {
    make: (design) => {
      const bar = h('div', { class: 'tabs-bar', role: 'tablist' });
      const body = h('div', { class: 'tabs-body' });
      const el = h('div', { class: 'tabs-wrap' }, bar, body);
      el._bar = bar;
      el._body = body;
      if (!design) {
        bar.addEventListener('click', (e) => {
          const btn = e.target.closest('button.tab-btn');
          if (!btn || el.closest('.picking')) return;
          el._picked = btn.dataset.tab;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }
      return el;
    },
    write: (el, p) => {
      const bar = el._bar;
      const list = tabNames(p.tabs);
      const cur = p.value || list[0] || '';
      const key = JSON.stringify([list, cur]);
      if (bar._key !== key) {
        bar._key = key;
        bar.replaceChildren(...(list.length ? list.map((t) => h('button', { type: 'button', role: 'tab', class: 'tab-btn' + (t === cur ? ' on' : ''), 'data-tab': t, 'aria-selected': String(t === cur) }, t))
          : [h('span', { class: 'lst-empty' }, 'Add tab names in Properties')]));
      }
      const hasPanel = !!p._hasChildren || (Number(p.h) || 0) > 64;
      el.classList.toggle('has-panel', hasPanel);
      if (hasPanel) applyBoxLayout(el._body, p, 'free');
    },
    read: (el) => el._picked ?? '',
  },
  repeater: {
    make: () => h('div', { class: 'cards', role: 'list' }),
    write: (inner, p) => {
      const rows = Array.isArray(p.items) ? p.items : [];
      const fields = Array.isArray(p.fields) ? p.fields : [];
      const hasBar = !!(p.search || p.hasFilters) && !!p.source;
      let host = inner;
      if (hasBar) {
        inner.classList.add('more');
        if (!inner._parts) {
          const find = h('input', { type: 'search', class: 'tbl-find', placeholder: 'Search', autocomplete: 'off', 'aria-label': 'Search' });
          const count = h('span', { class: 'tbl-count', role: 'status' });
          const clear = h('button', { type: 'button', class: 'tbl-clear', hidden: true }, 'Clear all');
          const bar = h('div', { class: 'tbl-bar cards-bar' }, find, count, clear);
          const scroll = h('div', { class: 'cards-scroll', role: 'list' });
          inner._parts = { bar, find, count, clear, scroll };
          inner.replaceChildren(bar, scroll);
          inner._cards = null;
          inner._key = null;
        }
        const { find, count, clear, scroll } = inner._parts, words = p.view?.find || '', total = p.total ?? rows.length;
        find.hidden = !p.search;
        if (find.value !== words && document.activeElement !== find) find.value = words;
        const label = p.hasFilters ? `Showing ${rows.length} of ${total}` : (words.trim() ? `${rows.length} of ${total}` : '');
        if (count.textContent !== label) count.textContent = label;
        clear.hidden = !p.filtering;
        host = scroll;
      } else if (inner._parts) {
        inner._parts = null;
        inner.classList.remove('more');
        inner._cards = null;
        inner._key = null;
      }
      // cards someone designed: the stage puts each row's things on its own card, so a card stays as long as its row does
      const mine = p.designed && p.source && p.designed.keys.length ? p.designed : null;
      if (mine) {
        const had = inner._cards || new Map(), now = new Map();
        host.classList.toggle('stack', p.layout === 'stack');
        host.style.setProperty('--cols', String(Math.max(1, Math.min(4, Number(p.cols) || 2))));
        mine.keys.forEach((key, i) => {
          const card = had.get(key) || h('div', { class: 'lst-row card-item designed', role: 'listitem' }), row = rows[i], col = p.colourField && row && typeof row === 'object' ? rowColour(row[p.colourField]) : '';
          now.set(key, card);
          card.dataset.index = String(i); card.style.height = mine.height + 'px'; card.style.background = col;
          card.classList.toggle('sel', p.selected === i); card.classList.toggle('ghost', typeof key === 'number');
          if (host.children[i] !== card) host.insertBefore(card, host.children[i] || null);
        });
        while (host.children.length > mine.keys.length) host.lastChild.remove();
        inner._cards = now; inner._key = null;
        return;
      }
      inner._cards = null;
      const key = JSON.stringify([rows, fields, p.selected, p.titleField, p.bodyField, p.pictureField, p.colourField, p.layout, p.cols, p.pictureFields, p.online?.settled, hasBar, p.filtering, p.total, p.emptyText]);
      if (inner._key === key) return;
      inner._key = key;
      host.classList.toggle('stack', p.layout === 'stack');
      host.style.setProperty('--cols', String(Math.max(1, Math.min(4, Number(p.cols) || 2))));
      if (!p.source) { host.replaceChildren(h('div', { class: 'lst-empty' }, 'Choose a table or list in Properties')); return; }
      if (!rows.length) { host.replaceChildren(h('div', { class: 'lst-empty' }, p.filtering && p.total ? (p.emptyText || 'Nothing matches') : emptyWords(p, 'No cards yet'))); return; }
      const picField = p.pictureField || p.pictureFields?.[0] || '';
      const nonPic = fields.filter((f) => f !== picField && f !== p.colourField);
      const tField = p.titleField || nonPic[0] || '';
      const bField = p.bodyField || nonPic[1] || '';
      host.replaceChildren(...rows.map((r, i) => {
        const rec = r && typeof r === 'object' && !Array.isArray(r);
        const title = fmt((rec ? r[tField] : r) ?? '');
        const body = rec && bField ? fmt(r[bField] ?? '') : '';
        const pic = rec && picField ? r[picField] : (!rec && isPicValue(r) ? r : '');
        const col = rec && p.colourField ? rowColour(r[p.colourField]) : '';
        const card = h('div', { class: 'lst-row card-item' + (p.selected === i ? ' sel' : ''), role: 'listitem', 'data-index': String(i), 'aria-selected': p.selected === i ? 'true' : null });
        if (col) { card.style.background = col; card.style.borderColor = `color-mix(in srgb, ${col} 65%, #1c2333)`; card.style.borderLeftWidth = '4px'; }
        if (pic && (p.pictureFields?.includes(picField) || isPicValue(pic))) {
          const src = pictures.lookup(pic);
          if (src) card.append(h('img', { class: 'card-pic', src, alt: '' }));
        }
        card.append(h('div', { class: 'card-title' }, title || `Item ${i + 1}`));
        if (body) card.append(h('div', { class: 'card-body' }, body));
        return card;
      }));
    },
  },
  grid: {
    make: () => h('div', { class: 'grd', role: 'grid' }),
    write: (inner, p) => {
      const rows = Array.isArray(p.items) ? p.items : [];
      const toggle = p.gridStyle === 'toggle';
      const key = JSON.stringify([rows, p.gridStyle, p.color, p.selected, p.source, p.hasLiveRows]);
      if (inner._key === key) return;
      inner._key = key;
      if (!p.source && !p.hasLiveRows) { inner.replaceChildren(h('div', { class: 'lst-empty' }, 'Choose a 2D list in Properties')); return; }
      const grid2d = rows.length && rows.every(Array.isArray) ? rows : (rows.length ? [rows] : []);
      if (!grid2d.length) { inner.replaceChildren(h('div', { class: 'lst-empty' }, 'Empty 2D list')); return; }
      const cols = Math.max(1, ...grid2d.map((r) => r.length));
      const box = h('div', { class: 'grd-cells', style: `grid-template-columns:repeat(${cols},minmax(28px,1fr));grid-auto-rows:minmax(28px,1fr)` });
      grid2d.forEach((row, ri) => {
        for (let ci = 0; ci < cols; ci++) {
          const val = row[ci] ?? '';
          const lit = toggle && val !== 0 && val !== '' && val !== false && val != null;
          const isHex = typeof val === 'string' && /^#[0-9a-f]{3,8}$/i.test(val.trim());
          const bg = lit ? (isHex ? val.trim() : (p.color || '')) : '';
          const sel = p.selected === `${ri}:${ci}`;
          const btn = h('button', {
            type: 'button',
            class: 'grd-cell' + (toggle ? ' tog' : '') + (lit ? ' on' : '') + (sel ? ' sel' : ''),
            'data-row': String(ri), 'data-col': String(ci),
            'aria-pressed': toggle ? String(lit) : null,
            style: bg ? `background:${bg};border-color:${bg}` : null,
          }, toggle ? '' : String(val));
          box.append(btn);
        }
      });
      inner.replaceChildren(box);
    },
  },
  chart: {
    make: () => h('div', { class: 'cht', role: 'img', 'aria-label': 'Chart' }),
    write: (inner, p) => {
      const rows = Array.isArray(p.items) ? p.items : [];
      const fields = Array.isArray(p.fields) ? p.fields : [];
      const key = JSON.stringify([rows, fields, p.chartType, p.xField, p.yField, p.online?.settled]);
      if (inner._key === key) return;
      inner._key = key;
      if (!p.source) { inner.replaceChildren(h('div', { class: 'lst-empty' }, 'Choose a table in Properties')); return; }
      if (!rows.length) { inner.replaceChildren(h('div', { class: 'lst-empty' }, emptyWords(p, 'No rows to chart yet'))); return; }
      const xF = p.xField || fields[0] || '';
      const yF = p.yField || fields.find((f) => f !== xF && rows.some((r) => typeof r?.[f] === 'number')) || fields[1] || fields[0] || '';
      const pts = rows.map((r, i) => ({ label: String(r?.[xF] ?? (i + 1)), val: Math.max(0, Number(r?.[yF]) || 0), blank: r?.[yF] === null }));
      const max = Math.max(1, ...pts.map((d) => d.val));
      const palette = ['#2f6fdd', '#16a34a', '#f59e0b', '#e11d48', '#8b5cf6', '#0ea5e9', '#ec4899'];
      const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const W = 400, H = 220, padL = 36, padB = 30, padT = 14, padR = 14, cw = W - padL - padR, ch = H - padT - padB;
      let body = '';
      if (p.chartType === 'pie') {
        const sum = pts.reduce((a, d) => a + d.val, 0) || 1;
        let ang = -Math.PI / 2;
        const cx = 130, cy = H / 2, r = 82;
        pts.forEach((d, i) => {
          const slice = (d.val / sum) * Math.PI * 2;
          const x1 = cx + r * Math.cos(ang), y1 = cy + r * Math.sin(ang);
          ang += slice;
          const x2 = cx + r * Math.cos(ang), y2 = cy + r * Math.sin(ang);
          const col = palette[i % palette.length];
          if (pts.length === 1) body += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/>`;
          else body += `<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${slice > Math.PI ? 1 : 0},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${col}"/>`;
          body += `<rect x="236" y="${22 + i * 20}" width="10" height="10" rx="2" fill="${col}"/><text x="252" y="${31 + i * 20}" font-size="11" fill="currentColor">${esc(d.label)}${d.blank ? '' : ` (${d.val})`}</text>`;
        });
      } else if (p.chartType === 'line') {
        const step = pts.length > 1 ? cw / (pts.length - 1) : 0;
        const coords = pts.map((d, i) => [padL + i * step, padT + ch - (d.val / max) * ch]);
        body += `<line x1="${padL}" y1="${padT + ch}" x2="${W - padR}" y2="${padT + ch}" stroke="currentColor" stroke-opacity=".25"/>`;
        const runs = [[]]; // a blank leaves a gap in the line
        coords.forEach(([x, y], i) => { if (pts[i].blank) runs.push([]); else runs.at(-1).push(`${x.toFixed(1)},${y.toFixed(1)}`); });
        for (const run of runs) if (run.length) body += `<polyline fill="none" stroke="${palette[0]}" stroke-width="3" stroke-linejoin="round" points="${run.join(' ')}"/>`;
        coords.forEach(([x, y], i) => {
          if (!pts[i].blank) body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${palette[0]}"/>`;
          body += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="currentColor">${esc(pts[i].label.slice(0, 10))}</text>`;
        });
      } else {
        const gap = 8, bw = Math.max(8, (cw - gap * (pts.length + 1)) / pts.length);
        body += `<line x1="${padL}" y1="${padT + ch}" x2="${W - padR}" y2="${padT + ch}" stroke="currentColor" stroke-opacity=".25"/>`;
        pts.forEach((d, i) => {
          const bh = (d.val / max) * ch, x = padL + gap + i * (bw + gap), y = padT + ch - bh;
          body += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${palette[i % palette.length]}"/>`;
          body += `<text x="${(x + bw / 2).toFixed(1)}" y="${Math.max(12, y - 4).toFixed(1)}" text-anchor="middle" font-size="10" fill="currentColor">${d.blank ? '' : d.val}</text>`;
          body += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="10" fill="currentColor">${esc(d.label.slice(0, 10))}</text>`;
        });
      }
      inner.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
    },
  },
};

// ---- drawing helpers ----
function drawLine(ctx, line, from = 0) {
  ctx.strokeStyle = line.color; ctx.fillStyle = line.color; ctx.lineWidth = line.size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pts = line.pts;
  if (pts.length === 1) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], line.size / 2, 0, Math.PI * 2); ctx.fill(); return; }
  ctx.beginPath();
  ctx.moveTo(...pts[Math.max(0, from)]);
  for (let i = Math.max(0, from) + 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
  ctx.stroke();
}
// white, then the background picture (fitted inside, centred), then every line
function paint(el) {
  const c = el._c, ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  const bg = el._bg;
  if (bg?.naturalWidth) {
    const s = Math.min(c.width / bg.naturalWidth, c.height / bg.naturalHeight);
    const w = bg.naturalWidth * s, hh = bg.naturalHeight * s;
    ctx.drawImage(bg, (c.width - w) / 2, (c.height - hh) / 2, w, hh);
  }
  for (const line of el._lines) drawLine(ctx, line);
}
// a picture drawn on a canvas, at most `most` pixels along its longer side, on white where it's see-through
export async function drawnTo(src, most = Infinity) {
  const img = new Image();
  await new Promise((ok, fail) => { img.onload = ok; img.onerror = () => fail(new Error('Not a picture')); img.src = src; });
  const w = img.naturalWidth || 300, tall = img.naturalHeight || 300, s = Math.min(1, most / Math.max(w, tall));
  const c = h('canvas', {});
  c.width = Math.round(w * s); c.height = Math.round(tall * s);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
// Choose a photo: read a picture file, shrink it like the camera's photos (at most 1280 px, JPEG), show it in the Photo,
// and hand it to the runtime as a data: URL (the Player keeps it in the media store and passes on its reference).
// The same size limit as uploads (about 5 MB).
const CHOOSE_CAP = 5_000_000;
function choosePhoto(el) {
  const input = h('input', { type: 'file', accept: 'image/*' });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const say = (t) => { el._msg.textContent = t; };
    if (!file.type.startsWith('image/')) { say('🖼 That isn\u2019t a picture. Choose a photo or another image.'); return; }
    if (file.size > CHOOSE_CAP) { say('🖼 That picture is too big. Try a smaller one (under about 5 MB).'); return; }
    try {
      const url = URL.createObjectURL(file);
      const c = await drawnTo(url, 1280);
      URL.revokeObjectURL(url);
      const data = c.toDataURL('image/jpeg', 0.85);
      if (!el._stream) { // show what was chosen (with the camera on, the camera stays the picture)
        if (!el._pic) { el._pic = h('img', { class: 'pho-pic', alt: 'The chosen photo' }); el.prepend(el._pic); }
        el._pic.src = data; el._chosen = true; say('');
      }
      report(el, { chosen: data });
    } catch { say('🖼 That picture couldn\u2019t be read. Try another one.'); }
  });
  input.click();
}
async function startCamera(el) {
  const say = (t) => { el._msg.textContent = t; };
  if (!media.camera()) return; // write() already says how to turn it on
  el._starting = true; el._failed = false;
  say('📷 Starting the camera… (the browser may ask first)');
  const { stream, problem } = await openCamera();
  el._starting = false;
  if (!stream) { el._failed = true; say('📷 ' + problem); return; }
  if (!el.isConnected) { stream.getTracks().forEach((t) => t.stop()); return; }
  el._stream = stream;
  if (el._pic) { el._pic.remove(); el._pic = null; el._chosen = false; } // the camera replaces a chosen photo on screen
  if (!el._v) { el._v = h('video', { playsinline: '', muted: '', autoplay: '' }); el._v.muted = true; el.prepend(el._v); }
  el._v.srcObject = stream;
  await el._v.play().catch(() => {});
  el.classList.add('live');
  el._shutter.hidden = !el._shutterOn;
  el._v.dispatchEvent(new Event('input', { bubbles: true })); // the stage reports it: Photo.ready
}
// The back camera, for a Photo or a Scanner: { stream }, or { problem } in words
async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) return { problem: 'This browser can\u2019t use a camera here.' };
  try {
    return { stream: await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }) };
  } catch (e) {
    return { problem: e?.name === 'NotAllowedError' || e?.name === 'SecurityError'
      ? 'The camera is blocked: permission was refused, or this computer or browser doesn\u2019t allow it (some school devices block cameras).'
      : e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError' ? 'No camera was found on this device.'
        : 'The camera couldn\u2019t start. Is another app using it?' };
  }
}

// ---- recorder helpers ----
const MAX_REC = 20; // seconds
const trimText = (el) => `${Number(el._from.value).toFixed(1)}–${Number(el._to.value).toFixed(1)} s of ${el._len.toFixed(1)} s`;
function report(el, value) { el._value = value; el.dispatchEvent(new Event('input', { bubbles: true })); }
// Choose a sound: a sound file (about 5 MB at most, like uploads; no 20-second limit, so a whole song is fine).
// It is handled like a finished recording: the trim handles, ▶, Recorder.sound and Recorder.length, then
// "finishes a recording" runs.
const CHOOSE_SOUND_CAP = 5_000_000;
function chooseSound(el) {
  const input = h('input', { type: 'file', accept: 'audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,.mp3,.m4a,.ogg,.wav' });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const say = (t) => { el._msg.textContent = t; };
    if (file.type && !file.type.startsWith('audio/')) { say('🎵 That isn\u2019t a sound file. Try an MP3, M4A, OGG or WAV.'); return; }
    if (file.size > CHOOSE_SOUND_CAP) { say('🎵 That sound is too big. Try a shorter one (under about 5 MB).'); return; }
    const url = URL.createObjectURL(file);
    const probe = h('audio', { preload: 'metadata' });
    const len = await new Promise((ok) => {
      probe.onloadedmetadata = () => ok(Number.isFinite(probe.duration) ? probe.duration : 0);
      probe.onerror = () => ok(-1);
      probe.src = url;
    });
    if (len < 0) { URL.revokeObjectURL(url); say('🎵 That sound couldn\u2019t be played here. Try an MP3.'); return; }
    el._len = len;
    for (const r of [el._from, el._to]) r.max = len.toFixed(1);
    el._from.value = 0; el._to.value = len.toFixed(1);
    el._trim.hidden = false; el._play.disabled = false;
    if (el._audio.src) URL.revokeObjectURL(el._audio.src);
    el._audio.src = url;
    say(`Chose ${len.toFixed(1)} s. Drag the handles to trim.`);
    report(el, { blob: file, length: len });
  });
  input.click();
}
async function startRecording(el) {
  const say = (t) => { el._msg.textContent = t; };
  if (!media.mic()) return; // write() already says how to turn it on
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { el._failed = true; say('🎙 This browser can\u2019t record here.'); return; }
  el._failed = false;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  } catch (e) {
    el._failed = true;
    say(e?.name === 'NotAllowedError' || e?.name === 'SecurityError'
      ? '🎙 The microphone is blocked: permission was refused, or this computer or browser doesn\u2019t allow it (some school devices block microphones).'
      : e?.name === 'NotFoundError' ? '🎙 No microphone was found on this device.' : '🎙 The microphone couldn\u2019t start. Is another app using it?');
    return;
  }
  if (!el.isConnected) { stream.getTracks().forEach((t) => t.stop()); return; }
  const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
  const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [], t0 = performance.now();
  Object.assign(el, { _mr: mr, _stream: stream, _discard: false });
  el._rec.textContent = '■'; el._rec.setAttribute('aria-label', 'Stop recording'); el.classList.add('on');
  el._audio.pause();
  const tick = setInterval(() => {
    const s = (performance.now() - t0) / 1000;
    say(`Recording… ${Math.floor(s)} s (stops at ${MAX_REC} s)`);
    if (s >= MAX_REC && mr.state === 'recording') mr.stop();
  }, 200);
  mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  mr.onstop = () => {
    clearInterval(tick);
    stream.getTracks().forEach((t) => t.stop());
    el._mr = null; el._stream = null;
    el._rec.textContent = '●'; el._rec.setAttribute('aria-label', 'Record again'); el.classList.remove('on');
    if (el._discard || !chunks.length) return;
    const len = Math.min(MAX_REC, (performance.now() - t0) / 1000);
    const blob = new Blob(chunks, { type: mr.mimeType || type || 'audio/webm' });
    el._len = len;
    for (const r of [el._from, el._to]) r.max = len.toFixed(1);
    el._from.value = 0; el._to.value = len.toFixed(1);
    el._trim.hidden = false; el._play.disabled = false;
    if (el._audio.src) URL.revokeObjectURL(el._audio.src);
    el._audio.src = URL.createObjectURL(blob);
    say(`Recorded ${len.toFixed(1)} s. Drag the handles to trim.`);
    report(el, { blob, length: len });
  };
  mr.start(250);
  report(el, { recording: true });
}
