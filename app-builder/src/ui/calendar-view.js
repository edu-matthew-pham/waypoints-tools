// How a Calendar is drawn (core/calendar.js has the sums): a month, a week, a week with a row for each person (a roster),
// or a list of what's next. A small month shows dots, and the chosen day's things under it. An entry is a .lst-row, so a
// tap on it is the stage's own item click. A tap on a day is reported here.
import { h } from './dom.js';
import { colourValue } from '../core/colour.js';
import { calendarFields, calendarItems, dayNow, firstDay, itemsOn, monthOf, rosterRows, step, VIEWS, weekOf, whenOf } from '../core/calendar.js';

const at = (day) => new Date(day + 'T12:00:00Z');
const say = (day, how) => at(day).toLocaleDateString(undefined, { timeZone: 'UTC', ...how });
const LONG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
const VIEW_WORDS = { month: 'Month', week: 'Week', list: 'List' };
// a colour for each word, when the column holds words and not colours: dark enough for white letters
const PALETTE = ['#1d5fbf', '#a3480b', '#1f7a4d', '#8a2f8f', '#b3261e', '#0b7285', '#6b5b00', '#4b4fc4'];
const known = new Map(); let pen = null;
// the colour some words name, as #rrggbb, or '' when they aren't one
function colourOf(v) {
  if (!known.has(v)) { let c = ''; try { c = v ? colourValue(v) : ''; } catch { /* a word, not a colour */ } if (c && c !== 'transparent') { pen ||= document.createElement('canvas').getContext('2d'); pen.fillStyle = '#000'; pen.fillStyle = c; c = pen.fillStyle; } known.set(v, c); }
  return known.get(v);
}
// black or white letters, whichever is easier to read on it
function inkOn(colour) {
  const m = /^#([0-9a-f]{6})/i.exec(colour);
  if (!m) return '#fff';
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#000' : '#fff';
}

export const calendarUi = ({ report, emptyWords }) => ({
  make: (design) => {
    const el = h('div', { class: 'cal' });
    el._design = design; el._empty = (p) => emptyWords(p, 'Nothing on the calendar yet');
    if (design) return el;
    const show = (date, view) => report(el, { show: { date, ...(view ? { view } : {}) } });
    el.addEventListener('click', (e) => {
      if (el.closest('.picking')) return;
      const t = e.target.closest('[data-go], [data-view], [data-more], [data-day]');
      if (!t || e.target.closest('.lst-row')) return;
      if (t.dataset.go) { show(t.dataset.go === 'today' ? dayNow() : step(el._date, el._view === 'week' ? 'week' : 'month', Number(t.dataset.go))); return; }
      if (t.dataset.view) { show(el._date, t.dataset.view); return; }
      el._chosen = t.dataset.more || t.dataset.day;
      if (t.dataset.more) { el._open = true; draw(el, el._p, true); return; }
      draw(el, el._p, true);
      report(el, { day: t.dataset.day, row: t.dataset.row ?? '' });
    });
    el.addEventListener('keydown', (e) => { // arrows move between the days, as in any calendar
      const cell = e.target.closest?.('.cal-day'), by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!cell || !by || el._view === 'list') return;
      const all = [...el.querySelectorAll('.cal-day')], to = all[all.indexOf(cell) + by];
      if (!to) return;
      e.preventDefault(); e.stopPropagation();
      for (const d of all) d.tabIndex = d === to ? 0 : -1;
      to.focus();
    });
    return el;
  },
  write: (el, p) => draw(el, p, false),
  read: (el) => el._value,
});

function draw(el, p, again) {
  const today = dayNow(), date = whenOf(p.date)?.day || today, view = VIEWS.includes(p.view) ? p.view : 'month', rows = Array.isArray(p.items) ? p.items : [];
  if (el._date !== undefined && (el._date !== date || el._view !== view)) { el._open = false; el._chosen = null; }
  Object.assign(el, { _p: p, _date: date, _view: view });
  const key = JSON.stringify([rows, p.fields, date, view, today, p.selected, p.w, p.h, p.dateField, p.endField, p.timeField, p.titleField, p.colourField, p.rowField, p.rows, p.weekStarts, p.viewButtons, p.source, p.online?.settled]);
  if (!again && el._key === key) return;
  el._key = key;
  const cols = calendarFields(p.fields || [], p), { items, undated } = calendarItems(rows, cols), first = firstDay(p), small = p.w < 520;
  const words = [...new Set(items.map((x) => x.colour).filter((c) => c && !colourOf(c)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const paint = (x) => colourOf(x.colour) || (x.colour ? PALETTE[words.indexOf(x.colour) % PALETTE.length] : '');
  const entry = (x, day, { roomy = false } = {}) => {
    const colour = paint(x), time = day === x.day ? x.time : '', lasts = x.end !== x.day ? `, ${say(x.day, { day: 'numeric', month: 'long' })} to ${say(x.end, { day: 'numeric', month: 'long' })}` : '', title = x.title || 'No name';
    return h('button', { type: 'button', class: 'lst-row cal-item' + (p.selected === x.index ? ' on' : '') + (day > x.day ? ' from' : '') + (day < x.end ? ' to' : ''), 'data-index': String(x.index), 'aria-pressed': String(p.selected === x.index), disabled: el._design ? true : null,
      style: colour ? `--c:${colour};--ink:${inkOn(colour)}` : null, title: `${time ? time + ' ' : ''}${title}${x.colour && !colourOf(x.colour) ? ` (${x.colour})` : ''}`,
      'aria-label': `${time ? time + ', ' : ''}${title}${lasts}${x.colour && !colourOf(x.colour) ? `, ${x.colour}` : ''}` }, time ? h('span', { class: 'cal-time' }, time) : null, h('span', { class: 'cal-title' }, title), roomy && x.row ? h('span', { class: 'cal-who' }, x.row) : null);
  };
  const dayName = (day, n) => `${say(day, LONG)}${n ? `, ${n} ${n === 1 ? 'entry' : 'entries'}` : ''}${day === today ? ', today' : ''}`;
  const tabDay = el._chosen || (view === 'month' && date.slice(0, 7) === today.slice(0, 7) ? today : date);
  const title = view === 'week' ? weekTitle(weekOf(date, first)) : say(date, { month: 'long', year: 'numeric' });
  const btn = (label, sign, data, on) => h('button', { type: 'button', ...(sign ? { 'aria-label': label, title: label } : {}), ...data, ...(on === undefined ? {} : { 'aria-pressed': String(on) }), disabled: el._design ? true : null }, sign || label);
  const head = h('div', { class: 'cal-head' }, btn(view === 'week' ? 'The week before' : 'The month before', '‹', { 'data-go': '-1' }), h('strong', { 'aria-live': 'polite' }, title), btn(view === 'week' ? 'The next week' : 'The next month', '›', { 'data-go': '1' }), btn('Today', '', { 'data-go': 'today' }),
    p.viewButtons === false ? null : h('span', { class: 'cal-views', role: 'group', 'aria-label': 'Show a' }, VIEWS.map((v) => btn(VIEW_WORDS[v], '', { 'data-view': v }, v === view))));
  const names = weekOf(date, first).map((d) => h('div', { class: 'cal-name', 'aria-hidden': 'true' }, say(d, { weekday: small ? 'narrow' : 'short' })));
  let body, strip = null;
  if (view === 'month') {
    const days = monthOf(date, first), weeks = days.length / 7, below = small ? 0.36 : 0, tall = (p.h * (1 - below) - 74) / weeks, fits = Math.max(0, Math.floor((tall - 26) / 21));
    body = h('div', { class: 'cal-month' + (small ? ' small' : ''), style: `--weeks:${weeks}` }, names, days.map((day) => {
      const mine = itemsOn(items, day), shown = small ? [] : mine.length > fits ? mine.slice(0, Math.max(0, fits - 1)) : mine, more = mine.length - shown.length;
      return h('div', { class: 'cal-cell' + (day.slice(0, 7) !== date.slice(0, 7) ? ' other' : '') + (day === today ? ' today' : '') + (day === el._chosen ? ' chosen' : ''), 'data-day': day },
        h('button', { type: 'button', class: 'cal-day', 'data-day': day, tabindex: day === tabDay ? '0' : '-1', 'aria-label': dayName(day, mine.length), 'aria-current': day === today ? 'date' : null, disabled: el._design ? true : null }, String(Number(day.slice(8)))),
        shown.map((x) => entry(x, day)),
        small ? h('span', { class: 'cal-dots', 'aria-hidden': 'true' }, mine.slice(0, 3).map((x) => h('i', { style: paint(x) ? `background:${paint(x)}` : null })))
          : more ? h('button', { type: 'button', class: 'cal-more', 'data-more': day, 'aria-label': `${more} more on ${say(day, { day: 'numeric', month: 'long' })}`, disabled: el._design ? true : null }, `+${more} more`) : null);
    }));
    const open = el._chosen || tabDay;
    if (small || (el._open && el._chosen)) {
      const mine = itemsOn(items, open);
      strip = h('div', { class: 'cal-strip' }, h('div', { class: 'cal-strip-day' }, say(open, { weekday: 'long', day: 'numeric', month: 'long' }), small ? null : h('button', { type: 'button', 'aria-label': 'Close', onclick: (e) => { e.stopPropagation(); el._open = false; draw(el, el._p, true); } }, '×')), mine.length ? mine.map((x) => entry(x, open, { roomy: true })) : h('span', { class: 'cal-none' }, 'Nothing on this day'));
    }
  } else if (view === 'week') {
    const days = weekOf(date, first), dayHead = (day, tag = 'div', extra = {}) => h(tag, { class: 'cal-dayhead' + (day === today ? ' today' : ''), 'data-day': day, ...extra }, h('button', { type: 'button', class: 'cal-day', 'data-day': day, tabindex: days.includes(tabDay) ? (day === tabDay ? '0' : '-1') : day === days[0] ? '0' : '-1', 'aria-label': dayName(day, itemsOn(items, day).length), 'aria-current': day === today ? 'date' : null, disabled: el._design ? true : null }, h('span', {}, say(day, { weekday: 'short' })), ' ', String(Number(day.slice(8)))));
    if (cols.row) {
      const who = rosterRows(p, items);
      body = h('div', { class: 'cal-roster' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, cols.row), days.map((d) => dayHead(d, 'th', { scope: 'col' })))), h('tbody', {}, who.map((name) => h('tr', {}, h('th', { scope: 'row' }, name || '—'),
        days.map((day) => { const mine = itemsOn(items, day).filter((x) => x.row === name); return h('td', { class: 'cal-cell' + (day === today ? ' today' : ''), 'data-day': day, 'data-row': name }, mine.map((x) => entry(x, day)), h('button', { type: 'button', class: 'cal-add', 'data-day': day, 'data-row': name, 'aria-label': `${name || 'Nobody'}, ${say(day, { weekday: 'long', day: 'numeric', month: 'long' })}`, disabled: el._design ? true : null })); }))))));
    } else body = h('div', { class: 'cal-week' + (small ? ' small' : '') }, days.map((day) => h('div', { class: 'cal-cell' + (day === today ? ' today' : ''), 'data-day': day }, dayHead(day), h('div', { class: 'cal-things' }, itemsOn(items, day).map((x) => entry(x, day))))));
  } else {
    const month = date.slice(0, 7), days = [...new Set(items.flatMap((x) => (x.day.slice(0, 7) === month ? [x.day] : x.day < month && x.end >= month ? [month + '-01'] : [])))].sort();
    body = h('div', { class: 'cal-list' }, days.map((day) => h('div', { class: 'cal-group' + (day === today ? ' today' : '') }, h('button', { type: 'button', class: 'cal-day', 'data-day': day, 'aria-label': dayName(day, itemsOn(items, day).length), disabled: el._design ? true : null }, say(day, { weekday: 'short', day: 'numeric', month: 'short' })), h('div', { class: 'cal-things' }, itemsOn(items, day).map((x) => entry(x, day, { roomy: true }))))),
      days.length ? null : h('p', { class: 'cal-none' }, 'Nothing this month'));
  }
  const problem = !p.source ? 'Choose a table in Properties' : !cols.date ? 'This table needs a column of dates' : !rows.length ? el._empty?.(p) || '' : undated ? `${undated} ${undated === 1 ? 'row has' : 'rows have'} no date like 2027-02-13, so ${undated === 1 ? 'it isn’t' : 'they aren’t'} here` : '';
  const had = el.contains(document.activeElement) ? document.activeElement : null, find = had && (had.dataset.index ? `.cal-item[data-index="${had.dataset.index}"]` : had.dataset.go ? `[data-go="${had.dataset.go}"]` : had.dataset.view ? `[data-view="${had.dataset.view}"]` : had.dataset.day ? `button[data-day="${had.dataset.day}"]${had.dataset.row !== undefined ? `[data-row="${CSS.escape(had.dataset.row)}"]` : ''}` : null);
  const scroll = el.querySelector('.cal-body')?.scrollTop || 0;
  el.replaceChildren(...[head, h('div', { class: 'cal-body' }, body), strip, words.length ? h('div', { class: 'cal-key' }, words.slice(0, 8).map((w) => h('span', {}, h('i', { style: `background:${PALETTE[words.indexOf(w) % PALETTE.length]}` }), w))) : null, problem ? h('p', { class: 'cal-note' }, problem) : null].filter(Boolean));
  el.querySelector('.cal-body').scrollTop = scroll;
  if (find) el.querySelector(find)?.focus({ preventScroll: true });
}
function weekTitle(days) {
  const a = days[0], b = days[6], same = a.slice(0, 7) === b.slice(0, 7);
  return same ? `${Number(a.slice(8))}–${Number(b.slice(8))} ${say(b, { month: 'long', year: 'numeric' })}` : `${say(a, { day: 'numeric', month: 'short' })} – ${say(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
