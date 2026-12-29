// Online data: a table whose rows come from somewhere else (plans/online-data-plan.md). For now that's a Google Sheet
// shared as "anyone with the link", read only, or the maker's own Supabase project, where each person has their own rows
// (supabase.js). This file knows a link, Google's answer and the rows; it never uses the
// network (../online-loader.js does) and has no DOM in it.
//
//   variable.source = { kind: 'google-sheet', id, gid?, columns: { against: 'Playing against' }, form?: { url, label }, prototype?: true }
//     gid       the tab, from the link. None: the first tab
//     columns   the table's field -> the heading it's read from. Columns are matched by heading, never by position
//     prototype the sheet is a form's own answers, shown with nobody checking them: made-up data only
//   No source means the rows are the app's own, as they always were.
import { typedFields } from '../../../event-core/computed.js';
import { fieldValue } from '../../../event-core/values.js';
import { nameProblem } from './rename.js';
import { isOwn } from './supabase.js';

export const MAX_ROWS = 1000;
export const isOnline = (v) => !!v?.table && !!v.source?.kind;
// Which sheet is known too. An app written by an AI only says "from a Google Sheet" (event-text.js): the maker connects it.
export const isConnected = (v) => isOnline(v) && !!(v.source.id || v.source.table); // table: its name in Supabase
export const isSheet = (v) => isOnline(v) && !isOwn(v);

// Something that stopped the rows arriving. code: link, missing, unreachable, folder, busy, notdata, empty, answers, emails, twice,
// heading. message: what the maker reads.
const SAYS = {
  link: () => 'That isn’t a link to a Google Sheet. Open the sheet, choose Share, Copy link, and paste that.',
  missing: () => 'There’s no sheet at that link. Copy it again.',
  unreachable: () => 'Couldn’t open that sheet. Most often it isn’t shared yet. You may also be offline, or this network may block Google Sheets.',
  folder: () => 'Google Sheets only answers a page on a website. Open App Builder from its web address to set this up.',
  busy: () => 'Google Sheets is busy or not working just now. Wait a minute, then try again.',
  notdata: () => 'Something answered, but it wasn’t the sheet. This network may block Google Sheets.',
  empty: () => 'That sheet has no headings. Put a heading at the top of each column, in row 1.',
  answers: () => 'This looks like a form’s answers. Make a separate spreadsheet with only the columns everyone may see.',
  emails: () => 'This form collects email addresses, so it can’t be used, even for a prototype. Turn that off in the form’s settings, or make a new form.',
  twice: (h) => `Two columns are called “${h}”. Give each column its own heading.`,
  heading: (h) => `Can’t find the heading “${h}”. It may have been renamed, or its tab deleted.`,
};
export class OnlineProblem extends Error {
  constructor(code, detail) { super(SAYS[code](detail)); this.code = code; }
}

// ---------- the link ----------
// The address bar's link or Share's: https://docs.google.com/spreadsheets/d/<id>/edit?usp=sharing#gid=0
// "Publish to web" links (/d/e/…) hold a different id, which can't be read this way.
export function readSheetLink(text) {
  let url;
  try { url = new URL(String(text ?? '').trim()); } catch { throw new OnlineProblem('link'); }
  const id = /^\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]{20,})(?:\/|$)/.exec(url.pathname)?.[1];
  if (url.protocol !== 'https:' || url.hostname !== 'docs.google.com' || !id) throw new OnlineProblem('link');
  const gid = /(?:^#|&)gid=(\d+)/.exec(url.hash)?.[1] ?? /^\d+$/.exec(url.searchParams.get('gid') ?? '')?.[0];
  return { id, ...(gid ? { gid } : {}) };
}

// The Google Form people send rows in with: a link anyone can fill in, not the form's own editing page.
export function readFormLink(text) {
  let url;
  try { url = new URL(String(text ?? '').trim()); } catch { url = null; }
  const ok = url?.protocol === 'https:' && ((url.hostname === 'forms.gle' && url.pathname.length > 1)
    || (url.hostname === 'docs.google.com' && /^\/forms\/(?:u\/\d+\/)?d\/.+\/viewform$/.test(url.pathname)));
  return ok ? url.href : null;
}

// The sheet itself, for a person to open and change
export const sheetPage = ({ id, gid }) => `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/edit${gid ? '#gid=' + encodeURIComponent(gid) : ''}`;

export function sheetAddress({ id, gid }) {
  const q = new URLSearchParams({ tqx: 'out:json', headers: '1', tq: `select * limit ${MAX_ROWS + 1}` });
  if (gid) q.set('gid', gid);
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?${q}`;
}

// ---------- Google's answer ----------
const two = (n) => String(n).padStart(2, '0');
const clock = (h, m, s) => `${h}:${two(m)}${s ? ':' + two(s) : ''}`;
// Dates become 2027-02-13 and times 9:30, so sorting, today() and weekday() work. Google counts months from 0, and
// gives a time on its own as a list, or as a moment on 30 December 1899.
function cellText(cell, type) {
  const v = cell?.v;
  if (v == null) return '';
  if (Array.isArray(v)) return clock(v[0] || 0, v[1] || 0, v[2] || 0);
  const d = /^date/.test(type) && /^Date\(([\d,\s-]+)\)$/.exec(v);
  if (d) {
    const [y, mo, day, h = 0, mi = 0, s = 0] = d[1].split(',').map(Number);
    if (y === 1899) return clock(h, mi, s);
    return `${y}-${two(mo + 1)}-${two(day)}` + (type === 'datetime' && (h || mi || s) ? ' ' + clock(h, mi, s) : '');
  }
  if (typeof v === 'string') return v;
  return cell.f ?? String(v); // a number as the sheet shows it, such as $5.00
}

// Google's text -> { columns: [{ heading, number, blanks, first }], rows, more }. Columns with no heading are left out, and so are
// empty rows. rows: a list of cells for each row, in the order of columns, each { text, value } (value: a number, in a
// number column).
export function readAnswer(text) {
  let data;
  try { data = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { throw new OnlineProblem('notdata'); }
  if (data?.status === 'error') {
    const why = (data.errors || []).map((e) => e.reason);
    throw new OnlineProblem(why.some((r) => /access_denied|not_authenticated/.test(r)) ? 'unreachable' : 'busy');
  }
  if (!Array.isArray(data?.table?.cols) || !Array.isArray(data.table.rows)) throw new OnlineProblem('notdata');
  const cols = data.table.cols.map((c, i) => ({ i, heading: String(c.label ?? '').trim(), type: c.type })).filter((c) => c.heading);
  const all = data.table.rows
    .map((r) => cols.map((c) => ({ text: cellText(r.c?.[c.i], c.type), value: c.type === 'number' ? r.c?.[c.i]?.v ?? null : null })))
    .filter((r) => r.some((c) => c.text !== ''));
  const rows = all.slice(0, MAX_ROWS);
  return {
    columns: cols.map((c, n) => ({
      heading: c.heading,
      number: c.type === 'number',
      blanks: rows.filter((r) => r[n].text === '').length,
      first: rows.map((r) => r[n].text).filter(Boolean).slice(0, 2),
    })),
    rows,
    more: data.table.rows.length > MAX_ROWS,
  };
}

const same = (a, b) => a.trim().replace(/\s+/g, ' ').toLowerCase() === b.trim().replace(/\s+/g, ' ').toLowerCase();

// The sheet's rows as the table's: { field: value }, each in its field's type. Every heading is looked for every time,
// because Google sends the first tab, without a warning, when the one asked for is gone. A field with no column is blank.
export function rowsFor(answer, source, fields) {
  const at = new Map();
  for (const [field, heading] of Object.entries(source.columns)) {
    const hits = answer.columns.flatMap((c, i) => (same(c.heading, heading) ? [i] : []));
    if (!hits.length) throw new OnlineProblem('heading', heading);
    if (hits.length > 1) throw new OnlineProblem('twice', heading);
    at.set(field, hits[0]);
  }
  return answer.rows.map((r) => Object.fromEntries(fields.map((f) => {
    const cell = r[at.get(f.name)];
    if (f.type === 'number') return [f.name, cell?.value ?? fieldValue('number', cell?.text).value ?? null]; // words in a number field: a blank, as an empty cell is
    return [f.name, fieldValue(f.type, cell?.text ?? '').value];
  })));
}

// ---------- setting one up ----------
const STAMP = /^timestamp$/i, EMAILS = /^email address$/i;

// What everyone who meets a prototype reads: in the form itself, and beside the app's rows.
export const PROTOTYPE_NOTE = 'This is a test. Anyone can see what you send, so don’t use real names or details.';

// Before a sheet is offered: does it look safe and readable? Throws an OnlineProblem if not. The form check is a safety
// net, not a guarantee: headings can be renamed, or be in another language. prototype: the maker has said it's a form's
// answers and all made up. Collected email addresses are never made up, so those still stop it.
export function checkSheet(answer, { prototype = false } = {}) {
  if (!answer.columns.length) throw new OnlineProblem('empty');
  const has = (re) => answer.columns.some((c) => re.test(c.heading));
  if (has(EMAILS)) throw new OnlineProblem(prototype || has(STAMP) ? 'emails' : 'answers');
  if (has(STAMP) && !prototype) throw new OnlineProblem('answers');
  answer.columns.forEach((c, i) => { if (answer.columns.findIndex((x) => same(x.heading, c.heading)) !== i) throw new OnlineProblem('twice', c.heading); });
}

// A field name for each heading: the one already matched to it, a field of the table with that name (or that is one of
// its words, so "Playing against" finds against), or a new one made from the heading. -> [{ heading, name, type }]
export function suggestFields(answer, table) {
  const old = typedFields(table.table.fields), used = new Set(), names = new Map();
  const matched = Object.entries(table.source?.columns || {});
  const take = (c, name) => { if (name && !used.has(name) && !names.has(c)) { used.add(name); names.set(c, name); } };
  const words = (h) => h.toLowerCase().match(/[a-z0-9]+/g) || [];
  for (const c of answer.columns) take(c, matched.find(([, h]) => same(h, c.heading))?.[0]);
  for (const c of answer.columns) take(c, old.find((f) => f.name.toLowerCase() === words(c.heading).join(''))?.name);
  for (const c of answer.columns) take(c, old.find((f) => !used.has(f.name) && words(c.heading).includes(f.name.toLowerCase()))?.name);
  for (const c of answer.columns) {
    const w = words(c.heading);
    let base = w.map((x, i) => (i ? x[0].toUpperCase() + x.slice(1) : x)).join('') || 'field';
    if (/^\d/.test(base)) base = 'n' + base;
    let name = base, n = 2;
    while (used.has(name) || nameProblem(name, [])) name = base + n++; // "Round" can't be round, a built-in word: round2
    take(c, name);
  }
  return answer.columns.map((c) => {
    const f = old.find((x) => x.name === names.get(c));
    return { heading: c.heading, name: names.get(c), type: c.number && f?.type !== 'text' ? 'number' : 'text' };
  });
}

// The table's fields once it reads the sheet: the ones chosen, then any it already had that no column fills (events may
// use them; they'll be blank). A table nobody has filled in yet doesn't keep its unused fields.
export const unfilledFields = (table, chosen) => (table.value.length ? table.table.fields.filter((f) => !chosen.some((c) => c.name === f.name)) : []);

// Make the table read the sheet. The rows typed in App Builder stay as its example rows. "Remember between visits" goes:
// the last copy (online-loader.js) does that job.
export function useSource(table, { sheet, chosen, form = null, prototype = false }) {
  const extra = unfilledFields(table, chosen);
  const before = new Map(typedFields(table.table.fields).map((f) => [f.name, f]));
  table.table.fields = [...chosen.map((c) => {
    const f = before.get(c.name);
    return f && c.type === 'text' && !['number', 'list'].includes(f.type) ? f : { name: c.name, type: c.type }; // a picture, sound or link field stays one
  }), ...extra];
  for (const r of table.value) for (const f of typedFields(table.table.fields)) r[f.name] = fieldValue(f.type, r[f.name]).value ?? null;
  table.source = { kind: 'google-sheet', ...sheet, columns: Object.fromEntries(chosen.map((c) => [c.name, c.heading])), ...(form ? { form } : {}), ...(prototype ? { prototype: true } : {}) };
  delete table.remember;
}

// ---------- an app on its way in or out ----------
// An app read from text says which tables come from a sheet, but not which sheet: the address stays out of AI chats. The
// open app's table of the same name gives it back. -> { kept, missing }: the names of each
export function keepSources(project, open) {
  const kept = [], missing = [], same = !!open && project.name === open.name; // an AI's changed copy of this app, even if it left the words out
  for (const v of project.variables) {
    if (!v.table || isConnected(v) || !(isOnline(v) || same)) continue;
    const from = open?.variables.find((x) => x.name === v.name && isConnected(x));
    if (!from) { if (isOnline(v)) missing.push(v.name); continue; }
    v.source = structuredClone(from.source);
    for (const f of Object.keys(v.source.columns || {})) if (!v.table.fields.some((x) => x.name === f)) delete v.source.columns[f];
    delete v.remember; kept.push(v.name);
  }
  if (open?.supabase && (kept.length || project.extensions?.includes('supabase'))) project.supabase = { ...open.supabase };
  return { kept, missing };
}
const changeOnline = (project, change) => (project.variables.some(isConnected) ? { ...project, variables: project.variables.map((v) => (isConnected(v) ? change(v) : v)) } : project);
// For a play link: no example rows, so an older copy of App Builder can't show them as real
export const withoutExamples = (project) => changeOnline(project, (v) => (isOwn(v) ? v : { ...v, value: [] }));
// A link never carries a Supabase project, and one that does is opened without it. Links open on App Builder's own address,
// where a sign-in box for somebody else's project could be used to collect passwords. So the app shows its example rows
export function withoutSignIn(project) {
  if (!project?.supabase && !(Array.isArray(project?.variables) && project.variables.some((v) => isOwn(v) && Object.keys(v.source).length > 1))) return project;
  const { supabase, ...rest } = project;
  return { ...rest, variables: (rest.variables || []).map((v) => (isOwn(v) ? { ...v, source: { kind: v.source.kind } } : v)) };
}
// For a problem report: no sheet, form or project address
export const withoutAddresses = (project) => changeOnline(withoutSignIn(project), (v) => ({ ...v, source: { kind: v.source.kind } }));
