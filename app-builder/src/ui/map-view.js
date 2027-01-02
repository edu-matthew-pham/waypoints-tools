// How a Map is drawn (core/geo.js has the sums): street pictures from OpenStreetMap, 256 pixels square, with a pin for each
// row on top. The pins, moving and zooming all work with no internet; only the pictures need it.
// OpenStreetMap's rules (operations.osmfoundation.org/policies/tiles): its credit is always on the map, only the squares
// being looked at are asked for, none are kept for offline, and the asking page's address goes with each request. A page
// opened from a file has no address to send, so it shows pins on a plain background and says why.
import { h } from './dom.js';
import { fmt } from '../../../event-core/expr.js';
import { CLOSEST, TILE, placeFields, placeOf, toPixels, toPlace, viewOf } from '../core/geo.js';

const address = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
// for a printed map: the squares it's showing, asked for again by the page (core/print-dates-places.js)
export const mapTile = (z, x, y) => (canShow() ? address(z, x, y) : '');
const canShow = () => /^https?:$/.test(globalThis.location?.protocol ?? '');
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export const mapUi = ({ report, emptyWords }) => ({
  make: (design) => {
    const tiles = h('div', { class: 'map-tiles' }), pins = h('div', { class: 'map-pins' }), note = h('p', { class: 'map-note', hidden: true });
    const button = (label, sign, fn) => h('button', { type: 'button', 'aria-label': label, title: label, disabled: design ? true : null, onclick: (e) => { e.stopPropagation(); fn(); } }, sign);
    const el = h('div', { class: 'map', role: 'group', 'aria-label': 'Map. Arrow keys move it, plus and minus zoom', tabindex: design ? null : '0' }, tiles, pins, note,
      h('div', { class: 'map-zoom' }, button('Zoom in', '+', () => zoomBy(1)), button('Zoom out', '−', () => zoomBy(-1))),
      h('a', { class: 'map-by', href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener', onclick: (e) => e.stopPropagation() }, '© OpenStreetMap contributors'));
    Object.assign(el, { _tiles: tiles, _pins: pins, _note: note, _shown: new Map() });
    if (design) return el;
    // where on the map a pointer is, in the map's own pixels: the app may be drawn bigger or smaller than it was made
    const spot = (e) => { const r = el.getBoundingClientRect(); return { x: ((e.clientX - r.left) * el._w) / r.width, y: ((e.clientY - r.top) * el._h) / r.height }; };
    const go = (view) => { el._view = view; el._mine = true; paint(el); clearTimeout(el._telling); el._telling = setTimeout(() => { if (el.isConnected) report(el, { view }); }, 150); };
    const moveBy = (x, y) => { const m = toPixels(el._view, el._view.zoom); go({ ...toPlace({ x: m.x + x, y: clamp(m.y + y, 0, TILE * 2 ** el._view.zoom) }, el._view.zoom), zoom: el._view.zoom }); };
    // at: the spot that stays still
    const zoomBy = (by, at = { x: el._w / 2, y: el._h / 2 }) => {
      const zoom = clamp(el._view.zoom + by, 1, CLOSEST), m = toPixels(el._view, el._view.zoom), dx = at.x - el._w / 2, dy = at.y - el._h / 2;
      if (zoom === el._view.zoom) return;
      const k = 2 ** (zoom - el._view.zoom);
      go({ ...toPlace({ x: (m.x + dx) * k - dx, y: (m.y + dy) * k - dy }, zoom), zoom });
    };
    const fingers = new Map(); let moved = false, apart = 0;
    const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    el.addEventListener('pointerdown', (e) => {
      if (e.button || el.closest('.picking') || e.target.closest('.map-zoom, a')) return;
      if (!fingers.size) moved = false;
      fingers.set(e.pointerId, spot(e));
      if (fingers.size === 2) { apart = gap(); moved = true; }
    });
    el.addEventListener('pointermove', (e) => {
      const was = fingers.get(e.pointerId), now = was && spot(e);
      if (!was) return;
      if (fingers.size === 2) {
        fingers.set(e.pointerId, now);
        const [a, b] = [...fingers.values()], k = gap() / (apart || 1);
        if (k > 1.6 || k < 0.62) { zoomBy(k > 1 ? 1 : -1, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); apart = gap(); }
        return;
      }
      if (!moved && Math.hypot(now.x - was.x, now.y - was.y) < 5) return;
      if (!moved) { moved = true; try { el.setPointerCapture(e.pointerId); } catch { /* let go already */ } }
      fingers.set(e.pointerId, now);
      moveBy(was.x - now.x, was.y - now.y);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(type, (e) => { if (type !== 'pointerleave' || !el.hasPointerCapture?.(e.pointerId)) fingers.delete(e.pointerId); });
    el.addEventListener('click', (e) => { // before the app hears of it: say where. Dragging the map isn't a tap on it
      if (el.closest('.picking') || e.target.closest('.map-zoom, a')) return;
      if (moved) { moved = false; e.stopPropagation(); return; }
      const pin = e.target.closest('.map-pin'), s = spot(e), m = toPixels(el._view, el._view.zoom);
      const at = pin ? el._places.get(Number(pin.dataset.index)) : toPlace({ x: m.x + s.x - el._w / 2, y: m.y + s.y - el._h / 2 }, el._view.zoom);
      report(el, { at: { lat: Math.round(at.lat * 1e5) / 1e5, lon: Math.round(at.lon * 1e5) / 1e5 } });
    }, true);
    el.addEventListener('dblclick', (e) => { if (!e.target.closest('button, a')) zoomBy(1, spot(e)); });
    el.addEventListener('wheel', (e) => { // the page scrolls past a map nobody has clicked
      if (!el.contains(document.activeElement) && !e.ctrlKey) return;
      e.preventDefault();
      if (Date.now() - (el._wheel || 0) < 160) return;
      el._wheel = Date.now(); zoomBy(e.deltaY < 0 ? 1 : -1, spot(e));
    }, { passive: false });
    el.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[e.key];
      if (by) moveBy(...by); else if (e.key === '+' || e.key === '=') zoomBy(1); else if (e.key === '-') zoomBy(-1); else return;
      e.preventDefault(); e.stopPropagation();
    });
    return el;
  },
  write: (el, p) => {
    const rows = Array.isArray(p.items) ? p.items : [], cols = placeFields(p.fields || [], p);
    Object.assign(el, { _w: p.w, _h: p.h, _p: p, _cols: cols });
    const places = new Map(rows.flatMap((r, i) => { const at = placeOf(r?.[cols.lat], r?.[cols.lon]); return at ? [[i, at]] : []; }));
    el._places = places;
    const here = placeOf(p.here?.lat, p.here?.lon), seq = p.viewSeq || 0;
    if (el._seq !== seq) { el._seq = seq; el._mine = false; }
    // where it was asked to be, or wide enough for every pin until someone moves it
    if (!el._mine) el._view = p.zoom > 0 ? { lat: Number(p.lat) || 0, lon: Number(p.lon) || 0, zoom: clamp(Math.round(p.zoom), 1, CLOSEST) } : viewOf(places.size ? [...places.values()] : here ? [here] : [], p.w, p.h);
    const words = !p.source ? '' : !cols.lat || !cols.lon ? 'This table needs lat and lon columns' : places.size ? '' : rows.length ? 'No row has a place yet' : emptyWords(p, 'Nothing on the map yet');
    el._note.textContent = words || (!canShow() ? 'The map’s pictures need this app to be on a website. The pins still work.' : '');
    el._note.hidden = !el._note.textContent;
    const key = JSON.stringify([rows.map((r) => (p.titleField ? fmt(r?.[p.titleField] ?? '') : '')), [...places], p.selected, here]);
    if (el._key !== key) {
      el._key = key;
      const had = el._pins.contains(document.activeElement) && document.activeElement.dataset.index;
      el._pins.replaceChildren(...[...places].map(([i]) => {
        const title = p.titleField ? fmt(rows[i][p.titleField] ?? '') : '';
        return h('button', { type: 'button', class: 'lst-row map-pin' + (p.selected === i ? ' on' : ''), 'data-index': String(i), 'aria-label': title || `Pin ${i + 1}`, 'aria-pressed': String(p.selected === i) }, h('i', {}), title ? h('span', {}, title) : null);
      }), ...(here ? [h('div', { class: 'map-here', role: 'img', 'aria-label': 'Where you are' })] : []));
      if (had) el._pins.querySelector(`[data-index="${had}"]`)?.focus({ preventScroll: true });
    }
    el._here = here;
    paint(el);
  },
  read: (el) => el._value,
});

function paint(el) {
  const { _w: w, _h: tall, _view: v } = el, m = toPixels(v, v.zoom), n = 2 ** v.zoom, left = m.x - w / 2, top = m.y - tall / 2, size = TILE * n;
  const put = (node, at) => {
    const s = toPixels(at, v.zoom); let x = s.x - left;
    if (x < 0 && x + size < w + 40) x += size; else if (x > w && x - size > -40) x -= size; // the world goes round
    node.style.transform = `translate(${Math.round(x)}px, ${Math.round(s.y - top)}px)`;
  };
  for (const pin of el._pins.querySelectorAll('.map-pin')) { const at = el._places.get(Number(pin.dataset.index)); if (at) put(pin, at); }
  const dot = el._pins.querySelector('.map-here');
  if (dot && el._here) put(dot, el._here);
  if (!canShow()) return;
  const want = new Set();
  for (let x = Math.floor(left / TILE); x * TILE < left + w; x++) for (let y = Math.max(0, Math.floor(top / TILE)); y * TILE < top + tall && y < n; y++) {
    const id = `${v.zoom}/${x}/${y}`;
    want.add(id);
    let img = el._shown.get(id);
    if (!img) {
      img = h('img', { alt: '', draggable: 'false', referrerpolicy: 'strict-origin-when-cross-origin', src: address(v.zoom, ((x % n) + n) % n, y) });
      img.addEventListener('error', () => { img.hidden = true; if (el._note.hidden) { el._note.textContent = 'The map’s pictures didn’t load. You may be offline, or this network may block them. The pins still work.'; el._note.hidden = false; } });
      img.addEventListener('load', () => { for (const [k, old] of el._shown) if (!el._want.has(k)) { old.remove(); el._shown.delete(k); } }); // the last zoom's stay until these are in
      el._shown.set(id, img); el._tiles.append(img);
    }
    img.style.transform = `translate(${Math.round(x * TILE - left)}px, ${Math.round(y * TILE - top)}px)`;
  }
  el._want = want;
  for (const [k, old] of el._shown) if (!want.has(k) && (k.startsWith(v.zoom + '/') || el._shown.size > want.size * 3)) { old.remove(); el._shown.delete(k); } else if (!want.has(k)) old.style.visibility = 'hidden';
}
