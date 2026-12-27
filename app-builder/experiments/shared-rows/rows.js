// Shared rows test: books kept in a Google Form's answers sheet. Every add, change and delete is another line in the
// sheet, and a book is the newest line with its id. This file has no network and no page in it (page.js has both).
//
// The form has four Short answer questions: Title, Author, Claimed by, App note. The app fills in App note:
//   <book id>.<line id>.<line id this was based on, or 0>.<count>.<add|change|delete>.<when sent, ms>
export const FIELDS = ['Title', 'Author', 'Claimed by'];
export const QUESTIONS = [...FIELDS, 'App note'];
export const LIMIT = 5000; // lines read from the sheet, newest first

export const newId = (letter, random = Math.random) => letter + Math.floor(random() * 36 ** 7).toString(36).padStart(7, '0');
export const writeNote = (l) => [l.book, l.id, l.base || 0, l.count, l.what, l.sent].join('.');
export function readNote(text) {
  const m = /^(b\w+)\.(n\w+)\.(0|n\w+)\.(\d+)\.(add|change|delete)\.(\d+)$/.exec(String(text ?? '').trim());
  return m && { book: m[1], id: m[2], base: m[3] === '0' ? '' : m[3], count: +m[4], what: m[5], sent: +m[6] };
}

// ---------- setting up ----------
// The form's pre-filled link, made with each answer the same as its question: Title in Title, and so on.
// -> { form, entries: ['entry.1', …] } in the order of QUESTIONS
export function readPrefilled(text) {
  let url; try { url = new URL(String(text).trim()); } catch { url = null; }
  const form = url?.hostname === 'docs.google.com' && /^\/forms\/(?:u\/\d+\/)?d\/e\/([\w-]+)\/viewform$/.exec(url.pathname)?.[1];
  if (!form) throw new Error('That isn’t a pre-filled link. In the form, choose More (three dots), Pre-fill form, fill it in, then Get link and Copy link.');
  const entries = QUESTIONS.map((q) => [...url.searchParams].find(([k, v]) => /^entry\.\d+$/.test(k) && v.trim().toLowerCase() === q.toLowerCase())?.[0]);
  const missing = QUESTIONS.filter((q, i) => !entries[i]);
  if (missing.length) throw new Error(`Type each question’s own name as its answer, then copy the link again. Missing: ${missing.join(', ')}.`);
  return { form, entries };
}
export function readSheetLink(text) {
  let url; try { url = new URL(String(text).trim()); } catch { url = null; }
  const sheet = url?.hostname === 'docs.google.com' && /^\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]{20,})(?:\/|$)/.exec(url.pathname)?.[1];
  if (!sheet) throw new Error('That isn’t a link to a Google Sheet. Open the answers sheet and copy its address.');
  return { sheet, gid: /gid=(\d+)/.exec(url.hash + url.search)?.[1] ?? '' };
}

// ---------- talking to Google ----------
export const sendAddress = (s) => `https://docs.google.com/forms/d/e/${s.form}/formResponse`;
export const sendBody = (s, line) => new URLSearchParams([...FIELDS.map((f, i) => [s.entries[i], line[f] ?? '']), [s.entries[3], writeNote(line)]]);
export const readAddress = (s) => `https://docs.google.com/spreadsheets/d/${s.sheet}/gviz/tq?` + new URLSearchParams({
  tqx: 'out:json', headers: '1', tq: `select * order by A desc limit ${LIMIT}`, ...(s.gid ? { gid: s.gid } : {}) });

// Google's answer -> { lines, skipped }. skipped: lines with words in them but no app note (typed in by hand).
export function readLines(text) {
  let data; try { data = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { throw new Error('Something answered, but it wasn’t the sheet.'); }
  if (data.status === 'error') throw new Error('Google Sheets said: ' + (data.errors?.[0]?.detailed_message || data.errors?.[0]?.message || 'no'));
  const at = [...QUESTIONS].map((q) => data.table.cols.findIndex((c) => String(c.label).trim().toLowerCase() === q.toLowerCase()));
  const missing = QUESTIONS.filter((q, i) => at[i] < 0);
  if (missing.length) throw new Error(`The sheet has no heading called ${missing.join(' or ')}.`);
  const words = (cell) => (cell?.v == null ? '' : typeof cell.v === 'string' && !/^Date\(/.test(cell.v) ? cell.v : cell.f ?? String(cell.v));
  const lines = []; let skipped = 0;
  for (const { c } of data.table.rows) {
    const cells = at.map((i) => words(c[i])), note = readNote(cells[3]);
    const d = /^Date\(([\d,]+)\)$/.exec(c[0]?.v ?? '');
    if (note) lines.push({ ...note, at: d ? Date.UTC(...d[1].split(',').map(Number)) : 0, Title: cells[0], Author: cells[1], 'Claimed by': cells[2] });
    else if (cells.some(Boolean)) skipped++;
  }
  return { lines, skipped, full: data.table.rows.length >= LIMIT };
}

// ---------- which line wins ----------
// Google's own time decides, never where the line sits, so sorting the sheet changes nothing. Google's times are whole
// seconds, so a tie goes to the one with more changes behind it, then to the line id: any order, as long as every device agrees.
const later = (a, b) => a.at - b.at || a.count - b.count || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// -> Map of book id -> { newest, lines }, deleted books included
export function booksFrom(lines) {
  const books = new Map(), seen = new Set();
  for (const l of [...lines].sort(later)) {
    if (seen.has(l.id)) continue; // the same line sent twice, by Try again
    seen.add(l.id);
    const b = books.get(l.book) ?? { newest: null, lines: [] };
    b.lines.push(l); b.newest = l; books.set(l.book, b);
  }
  return books;
}
export const shown = (books) => [...books.values()].filter((b) => b.newest.what !== 'delete').map((b) => b.newest)
  .sort((a, b) => a.Title.localeCompare(b.Title) || (a.book < b.book ? -1 : 1));

// My line lost: somebody else changed the same book from the same starting point, and theirs is the one showing.
export function lostTo(books, mine) {
  const b = books.get(mine.book), i = b?.lines.findIndex((l) => l.id === mine.id) ?? -1;
  if (i < 0) return null;
  return b.lines.slice(i + 1).find((l) => l.base === mine.base && l.what !== 'add') ?? null;
}
// The next line for a book. from: the line on the screen when the person pressed the button (none: a new book)
export function nextLine(from, what, values, { now = Date.now(), book } = {}) {
  return { book: from?.book ?? book ?? newId('b'), id: newId('n'), base: from?.id ?? '', count: (from?.count ?? 0) + 1, what, sent: now,
    ...Object.fromEntries(FIELDS.map((f) => [f, String(values?.[f] ?? from?.[f] ?? '').trim()])) };
}
export const MADE_UP = [['The Paper Boat', 'A. Example'], ['Seven Quiet Robots', 'B. Sample'], ['1984 Paperclips', 'C. Pretend'], ['Moon Over Riverbend', 'D. Madeup']]
  .map(([Title, Author], i) => ({ book: 'bstart' + (i + 1), Title, Author, 'Claimed by': '' }));
