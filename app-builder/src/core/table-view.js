// What people can do to a Table while the app runs (31 Dec 2026): tap a heading to sort, type to search, and change what's in
// a cell. Rules only, no DOM and no running app: ui/stage-table.js listens, runtime.js does it.
//
// Settings on the copy, all off until they're chosen, so a Table from before looks and works as it did:
//   sorts   true: tapping a heading puts the rows in that order, on this Table only. The table itself keeps its own order
//   search  true: a box above it, to find rows by the words showing in them
//   edits   the columns people can change, with commas ("count, due"), or '' for none
import { asDate, asMoney, fmt } from '../../../event-core/expr.js';
import { heldText } from './input-kinds.js';
import { isOnline } from './online-source.js';
import { isOwn } from './supabase.js';

export const TABLE_SETTINGS = ['sorts', 'search', 'edits'];
export const namesOf = (words) => String(words ?? '').split(',').map((s) => s.trim()).filter(Boolean);
export const doesMore = (p) => !!(p.sorts || p.search || p.edits);

// Four more, kept only when they're set:
//   headings  what a column's heading says, when it isn't its name: "hiredBy: Hired by, dueBack: Due back"
//   dates     'words': dates are shown as 4 January 2027. A cell people can change keeps its date box
export const headingsOf = (p) => Object.fromEntries(String(p?.headings ?? '').split(',').map((x) => x.match(/^\s*([A-Za-z_]\w*)\s*:\s*(.+?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));
//   summary   a row of totals at the bottom: "days: Total, tool: Count", for the rows showing. Blanks are left out
export const SUMMARIES = {
  Total: (n) => n.reduce((a, b) => a + b, 0), Average: (n) => n.reduce((a, b) => a + b, 0) / n.length, Count: null,
  Biggest: (n) => Math.max(...n), Smallest: (n) => Math.min(...n),
};
export const summariesFor = (field) => (field.type === 'number' ? Object.keys(SUMMARIES) : ['Count']);
export const summaryOf = (p) => headingsOf({ headings: p?.summary });
// p: the Table's settings, so a money column's Total is money too. A Count never is
export function summaryValue(kind, rows, name, p = null) {
  const filled = rows.map((r) => r?.[name]).filter((v) => v !== '' && v != null && !(Array.isArray(v) && !v.length));
  if (kind === 'Count') return String(filled.length);
  const n = filled.map(Number).filter(Number.isFinite);
  return n.length ? shownAs(p, Math.round(SUMMARIES[kind](n) * 100) / 100, name) : '–';
}
export const headingText = (pairs) => pairs.map(([name, words]) => [name, String(words ?? '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim()]).filter(([name, words]) => words && words !== name).map(([name, words]) => `${name}: ${words}`).join(', ');
//   money     the columns that are money, with commas, as in Print: 1450 is shown as $1,450.00. A blank stays blank
export const isMoney = (p, name) => !!p?.money && namesOf(p.money).includes(name);
const isNumber = (v) => typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v));
// a cell as people see it. name: its column
export const shownAs = (p, v, name) => (isMoney(p, name) && isNumber(v) ? asMoney(Number(v)) : p?.dates === 'words' && typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && heldText('date', v) === v ? asDate(v) : fmt(v));

// can this column be typed in? Not one that works itself out, or holds a file
export const canType = (field) => !field.computed && field.type !== 'picture' && field.type !== 'sound';
// can the rows of this table be changed in the app? Not a Google Sheet's
export const canChangeRows = (v) => !!v?.table && (!isOnline(v) || isOwn(v));

// The columns people can change in a Table, and the kind of box for each: { count: { box: 'number' }, tool: { box: 'pick', options } }
// A column of dates gets a date box, when every cell that's filled in is a date.
export function editBoxes(inst, v, showing, rows, keysOf = () => []) {
  const out = {};
  if (!inst.edits || !canChangeRows(v)) return out;
  for (const name of namesOf(inst.edits)) {
    const f = v.table.fields.find((x) => x.name === name);
    if (!f || !canType(f) || !showing.includes(name)) continue;
    if (f.type === 'number') { out[name] = { box: 'number' }; continue; }
    if (f.type === 'link') { out[name] = { box: 'pick', options: [...new Set(keysOf(f.to))] }; continue; }
    const filled = f.type === 'text' ? rows.map((r) => r?.[name]).filter((x) => x != null && x !== '') : [];
    out[name] = { box: filled.length && filled.every((x) => typeof x === 'string' && heldText('date', x) === x) ? 'date' : 'words' };
  }
  return out;
}

// Every word typed has to be somewhere in the row, in the columns showing (a date or money as it's kept, or as p shows it)
export function found(rows, words, fields, p = null) {
  const want = String(words ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!want.length) return rows;
  return rows.filter((r) => { const text = fields.map((f) => { const v = r?.[f] ?? '', said = p ? shownAs(p, v, f) : ''; return said && said !== fmt(v) ? `${fmt(v)}\n${said}` : fmt(v); }).join('\n').toLowerCase(); return want.every((w) => text.includes(w)); });
}

// Tapping a heading: up, then down, then back to the table's own order
export const nextSort = (now, field) => (now?.field !== field ? { field, dir: 'up' } : now.dir === 'up' ? { field, dir: 'down' } : null);

// What's wrong with a Table's summary, before it runs: sentences
export function summaryProblems(project, o, inst) {
  const v = project.variables.find((x) => x.name === inst.source && x.table), showing = namesOf(inst.columns);
  return Object.entries(v ? summaryOf(inst) : {}).flatMap(([name, kind]) => {
    const f = v.table.fields.find((x) => x.name === name);
    if (!f) return []; // look-over.js says so, with the nearest name
    if (showing.length && !showing.includes(name)) return [`${o.name} has ${name} in summary, but doesn’t show it. Add it to columns.`];
    return summariesFor(f).includes(kind) ? [] : [`${o.name} has a ${kind} of ${name} in summary, but ${name} isn’t a number column. It can have a Count.`];
  });
}

// What's wrong with a Table's money columns, before it runs: sentences
export function moneyProblems(project, o, inst) {
  const v = project.variables.find((x) => x.name === inst.source && x.table);
  return namesOf(v ? inst.money : '').filter((name) => { const f = v.table.fields.find((x) => x.name === name); return f && f.type !== 'number'; }) // look-over.js says when there's no such column
    .map((name) => `${o.name} has ${name} in money, but ${name} isn’t a number column.`);
}

// What's wrong with a Table's edits, before it runs: sentences
export function editProblems(project, o, inst) {
  const v = project.variables.find((x) => x.name === inst.source && x.table), out = [];
  if (!inst.edits || !v) return out;
  if (!canChangeRows(v)) return [`${o.name} has edits, but ${v.name} comes from a Google Sheet, so its rows can’t be changed in the app.`];
  const showing = namesOf(inst.columns);
  for (const name of namesOf(inst.edits)) {
    const f = v.table.fields.find((x) => x.name === name);
    if (!f) continue; // look-over.js says so, with the nearest name
    if (f.computed) out.push(`${o.name} has ${name} in edits, but ${name} is computed, so it works itself out.`);
    else if (!canType(f)) out.push(`${o.name} has ${name} in edits, but it’s a ${f.type}, which can’t be typed in.`);
    else if (showing.length && !showing.includes(name)) out.push(`${o.name} has ${name} in edits, but doesn’t show it. Add it to columns.`);
  }
  return out;
}
