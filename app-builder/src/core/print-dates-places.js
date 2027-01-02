// A Calendar and a Map on paper (print-parts.js), drawn for the page and not copied from the screen. Nobody can tap paper, so a day
// shows all that's on it, and each pin has a number, with what it is in a list under the map. No DOM in here.
import { fmt } from '../../../event-core/expr.js';
import { calendarFields, calendarItems, dayNow, firstDay, itemsOn, monthOf, PALETTE, rosterRows, VIEWS, weekOf, weekTitle, whenOf, sayDay } from './calendar.js';
import { colourValue } from './colour.js';
import { TILE, CLOSEST, placeFields, placeOf, toPixels, viewOf } from './geo.js';
import { esc } from './print-page.js';

const caption = (text) => `<p class="caption">${esc(text)}</p>`;

// p: the Calendar's properties as they are now. fields: its table's column names. rows: the ones it's showing
export function calendarPage(p, fields, rows) {
  const cols = calendarFields(fields, p), { items, undated } = calendarItems(rows, cols), first = firstDay(p);
  const date = whenOf(p.date)?.day || dayNow(), view = VIEWS.includes(p.view) ? p.view : 'month', month = date.slice(0, 7);
  if (!p.source || !cols.date) return '';
  const real = (c) => { try { return c ? colourValue(c) : ''; } catch { return ''; } }; // a word such as Maths isn't a colour, so it gets one
  const words = [...new Set(items.map((x) => x.colour).filter((c) => c && !real(c)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const entry = (x, day, who) => {
    const word = x.colour && !real(x.colour) ? x.colour : '', colour = real(x.colour) || (word ? PALETTE[words.indexOf(word) % PALETTE.length] : '');
    const more = [word, who && x.row].filter(Boolean).join(', '); // the word too: a page may be printed in black and white
    return `<div class="on"${colour ? ` style="border-color:${colour}"` : ''}>${day === x.day && x.time ? `<b>${esc(x.time)}</b> ` : ''}${esc(x.title || 'No name')}${more ? ` <small>${esc(more)}</small>` : ''}</div>`;
  };
  const all = (list, day, who) => list.map((x) => entry(x, day, who)).join(''), name = (d, more) => sayDay(d, { weekday: 'short', ...more });
  const heading = `<h3>${esc(view === 'week' ? weekTitle(weekOf(date, first)) : sayDay(date, { month: 'long', year: 'numeric' }))}</h3>`;
  const note = undated ? caption(`${undated} ${undated === 1 ? 'row has' : 'rows have'} no date, so ${undated === 1 ? 'it isn’t' : 'they aren’t'} here`) : '';
  if (view === 'list') {
    const days = monthOf(date, first).filter((d) => d.slice(0, 7) === month && items.some((x) => x.day === d || (d === `${month}-01` && x.day < d && x.end >= d)));
    return `${heading}${days.length ? `<table class="dates"><tbody>${days.map((d) => `<tr><th>${esc(name(d, { day: 'numeric' }))}</th><td>${all(itemsOn(items, d), d, true)}</td></tr>`).join('')}</tbody></table>` : caption('Nothing this month')}${note}`;
  }
  const week = weekOf(date, first), dated = view === 'week', heads = week.map((d) => `<th>${esc(name(d, dated ? { day: 'numeric' } : {}))}</th>`).join('');
  if (dated && cols.row) {
    return `${heading}<table class="days roster"><thead><tr><th></th>${heads}</tr></thead><tbody>${rosterRows(p, items).map((who) => `<tr><th>${esc(who || '—')}</th>${week.map((d) => `<td>${all(itemsOn(items, d).filter((x) => x.row === who), d)}</td>`).join('')}</tr>`).join('')}</tbody></table>${note}`;
  }
  const days = dated ? week : monthOf(date, first), lines = Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const cell = (d) => `<td${!dated && d.slice(0, 7) !== month ? ' class="other"' : ''}>${dated ? '' : `<i>${Number(d.slice(8))}</i>`}${all(itemsOn(items, d), d, true)}</td>`;
  return `${heading}<table class="days"><thead><tr>${heads}</tr></thead><tbody>${lines.map((l) => `<tr>${l.map(cell).join('')}</tr>`).join('')}</tbody></table>${note}`;
}

// 1, 2, 3, 7 -> "1–3, 7"
export function spans(numbers) {
  const out = [];
  for (const n of numbers) { const last = out.at(-1); if (last && n === last[1] + 1) last[1] = n; else out.push([n, n]); }
  return out.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a}, ${b}` : `${a}–${b}`)).join(', ');
}
const CLOSE = 20; // pins nearer than this would hide each other, so they share one

// tile(zoom, x, y): the address of a square of the street picture, or '' where there can't be one (ui/map-view.js)
export function mapPage(p, fields, rows, tile) {
  const cols = placeFields(fields, p), w = Math.max(40, Number(p.w) || 460), h = Math.max(40, Number(p.h) || 320);
  const all = rows.flatMap((r) => { const at = placeOf(r?.[cols.lat], r?.[cols.lon]); return at ? [{ at, words: p.titleField ? fmt(r[p.titleField] ?? '').trim() : '' }] : []; });
  if (!all.length) return caption('Nothing on the map yet');
  const v = p.zoom > 0 ? { lat: Number(p.lat) || 0, lon: Number(p.lon) || 0, zoom: Math.max(1, Math.min(CLOSEST, Math.round(p.zoom))) } : viewOf(all.map((x) => x.at), w, h);
  const m = toPixels(v, v.zoom), n = 2 ** v.zoom, size = TILE * n, left = m.x - w / 2, top = m.y - h / 2, pc = (a, b) => `${+((a / b) * 100).toFixed(3)}%`;
  const seen = all.flatMap((a) => {
    const s = toPixels(a.at, v.zoom), y = s.y - top; let x = s.x - left;
    if (x < 0 && x + size <= w) x += size; else if (x > w && x - size >= 0) x -= size; // the world goes round
    return x >= 0 && x <= w && y >= 0 && y <= h ? [{ ...a, x, y }] : [];
  }).map((a, i) => ({ ...a, n: i + 1 }));
  const pins = [];
  for (const a of seen) { const near = pins.find((b) => Math.hypot(b.x - a.x, b.y - a.y) < CLOSE); if (near) near.all.push(a.n); else pins.push({ x: a.x, y: a.y, all: [a.n] }); }
  let squares = '';
  for (let x = Math.floor(left / TILE); x * TILE < left + w; x++) for (let y = Math.max(0, Math.floor(top / TILE)); y * TILE < top + h && y < n; y++) {
    const src = tile?.(v.zoom, ((x % n) + n) % n, y);
    if (src) squares += `<img src="${esc(src)}" alt="" referrerpolicy="strict-origin-when-cross-origin" style="left:${pc(x * TILE - left, w)};top:${pc(y * TILE - top, h)};width:${pc(TILE + 0.5, w)}">`;
  }
  const away = all.length - seen.length;
  return `<div class="map" style="aspect-ratio:${w}/${h};width:min(100%,${Math.round((190 * w) / h)}mm)">${squares}${pins.map((b) => `<b style="left:${pc(b.x, w)};top:${pc(b.y, h)}">${spans(b.all)}</b>`).join('')}</div>${squares ? caption('© OpenStreetMap contributors') : ''}`
    + `${seen.length ? `<ol class="places">${seen.map((a) => `<li>${esc(a.words || `${a.at.lat}, ${a.at.lon}`)}</li>`).join('')}</ol>` : ''}${away ? caption(`${away} more ${away === 1 ? 'place is' : 'places are'} outside this part of the map`) : ''}`;
}
