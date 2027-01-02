// A Calendar's sums (2.58.0): which days a month or week shows, and which of a table's rows are on each. No DOM.
// Days are words like 2027-02-13, as today() and a date box give them. They're worked out in UTC, so the hour the clocks
// change never moves one.
import { fmt } from '../../../event-core/expr.js';

export const VIEWS = ['month', 'week', 'list'];
const DAY = 86400000, two = (n) => String(n).padStart(2, '0');
const ms = (day) => Date.parse(day + 'T00:00:00Z');
export const dayOf = (time) => new Date(time).toISOString().slice(0, 10);
export const addDays = (day, n) => dayOf(ms(day) + n * DAY);
export const daysApart = (a, b) => Math.round((ms(b) - ms(a)) / DAY);

// A cell or formula's day and time: { day, time } ('' when there's no time), or null when it isn't a date.
export function whenOf(v) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d\d)(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?)?$/.exec(String(v ?? '').trim());
  if (!m) return null;
  const day = `${m[1]}-${two(m[2])}-${two(m[3])}`, at = new Date(ms(day));
  if (Number.isNaN(at.getTime()) || dayOf(at) !== day) return null; // 31 February
  return { day, time: m[4] !== undefined && +m[4] < 24 ? `${two(m[4])}:${m[5]}` : '' };
}
export const timeOf = (v) => { const m = /^(\d{1,2}):([0-5]\d)/.exec(String(v ?? '').trim()); return m && +m[1] < 24 ? `${two(m[1])}:${m[2]}` : ''; };

// today, where the person is
export const dayNow = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

// first: the day a week starts on, 1 Monday to 7 Sunday
export const firstDay = (p) => (/^sun/i.test(p?.weekStarts || '') ? 7 : /^sat/i.test(p?.weekStarts || '') ? 6 : 1);
const weekStart = (day, first) => addDays(day, -((new Date(ms(day)).getUTCDay() + 7 - (first % 7)) % 7));
export const weekOf = (day, first = 1) => { const from = weekStart(day, first); return Array.from({ length: 7 }, (_, i) => addDays(from, i)); };
// whole weeks, from the one with the 1st in it to the one with the last day
export function monthOf(day, first = 1) {
  const from = weekStart(day.slice(0, 8) + '01', first), end = stepMonth(day.slice(0, 8) + '01', 1), out = [];
  for (let at = from; at < end; at = addDays(at, 7)) out.push(...weekOf(at, first));
  return out;
}
// the same day in another month, or its last day when it hasn't got that one
export function stepMonth(day, by) {
  const [y, m, d] = day.split('-').map(Number), at = new Date(Date.UTC(y, m - 1 + by, 1)), last = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 0)).getUTCDate();
  return `${dayOf(at).slice(0, 8)}${two(Math.min(d, last))}`;
}
export const step = (day, view, by) => (view === 'week' ? addDays(day, 7 * by) : stepMonth(day, by));

// a day in the words people use here, such as { weekday: 'short', day: 'numeric' }
export const sayDay = (day, how) => new Date(day + 'T12:00:00Z').toLocaleDateString(undefined, { timeZone: 'UTC', ...how });
export function weekTitle(days) {
  const a = days[0], b = days[6], same = a.slice(0, 7) === b.slice(0, 7);
  return same ? `${Number(a.slice(8))}–${Number(b.slice(8))} ${sayDay(b, { month: 'long', year: 'numeric' })}` : `${sayDay(a, { day: 'numeric', month: 'short' })} – ${sayDay(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
// a colour for each word, when the column holds words and not colours: dark enough for white letters
export const PALETTE = ['#1d5fbf', '#a3480b', '#1f7a4d', '#8a2f8f', '#b3261e', '#0b7285', '#6b5b00', '#4b4fc4'];

// The columns a calendar uses: the ones chosen, or ones with a usual name
export function calendarFields(fields, p = {}) {
  const usual = (re) => fields.find((f) => re.test(f)) || '', date = p.dateField || usual(/^(date|day|start|starts|when|due)$/i);
  const taken = new Set([date, p.endField, p.timeField, p.rowField, p.colourField]);
  const title = p.titleField || usual(/^(title|name|what)$/i);
  return { date, end: p.endField || '', time: p.timeField || (fields.includes('time') && date !== 'time' ? 'time' : ''), row: p.rowField || '', colour: p.colourField || '', title: title || fields.find((f) => !taken.has(f)) || '' };
}

const LONGEST = 366; // days one thing may last, so a slip in a year doesn't fill the calendar for ever
// Each row that has a date: { index, day, end, time, title, row, colour }, in the order they happen. undated: how many don't
export function calendarItems(rows, cols) {
  const items = []; let undated = 0; // a blank one is something with no day yet, so it isn't counted
  rows.forEach((r, index) => {
    const at = whenOf(r?.[cols.date]);
    if (!at) { if (fmt(r?.[cols.date] ?? '').trim()) undated++; return; }
    const to = cols.end ? whenOf(r[cols.end]) : null, say = (f) => (f ? fmt(r[f] ?? '').trim() : '');
    const end = to && to.day > at.day ? (daysApart(at.day, to.day) > LONGEST ? addDays(at.day, LONGEST) : to.day) : at.day;
    items.push({ index, day: at.day, end, time: (cols.time && timeOf(r[cols.time])) || at.time, title: say(cols.title), row: say(cols.row), colour: say(cols.colour) });
  });
  items.sort((a, b) => (a.day + (a.time || '00:00')).localeCompare(b.day + (b.time || '00:00')) || a.index - b.index);
  return { items, undated };
}
export const itemsOn = (items, day) => items.filter((x) => x.day <= day && x.end >= day);

// The rows of a roster: the ones named, then any others there are, in order (Room 2 before Room 10)
export function rosterRows(p, items) {
  const named = String(p.rows ?? '').split(',').map((s) => s.trim()).filter(Boolean), more = new Set(items.map((x) => x.row).filter(Boolean));
  for (const n of named) more.delete(n);
  return [...new Set(named), ...[...more].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), ...(items.some((x) => !x.row) ? [''] : [])];
}
