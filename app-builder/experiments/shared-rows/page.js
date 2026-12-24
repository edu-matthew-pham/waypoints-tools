import * as R from './rows.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const GIVE_UP = 60000; // a line not in the sheet by now is called not saved
let setup = null, books = new Map(), skipped = 0, readAt = 0, reading = null, editing = null, first = true;
const waiting = new Map(); // line id -> { line, from, tries, problem }: sent, but not seen in the sheet yet
const mine = new Map();    // my lines that arrived, to notice when one loses
const known = new Set();   // lines already seen, so the log times only new ones

// ---------- setup: kept in the address after #, so nothing about the form is in this page's own files ----------
const save = (s) => { location.hash = new URLSearchParams({ form: s.form, entries: s.entries.join(','), sheet: s.sheet, gid: s.gid }); };
function load() {
  const q = new URLSearchParams(location.hash.slice(1)), entries = (q.get('entries') || '').split(',');
  const ok = /^[\w-]+$/.test(q.get('form') || '') && /^[\w-]{20,}$/.test(q.get('sheet') || '') && entries.length === 4 && entries.every((e) => /^entry\.\d+$/.test(e));
  return ok ? { form: q.get('form'), entries, sheet: q.get('sheet'), gid: (q.get('gid') || '').replace(/\D/g, '') } : null;
}
$('connect').onclick = () => {
  try { save({ ...R.readPrefilled($('prefilled').value), ...R.readSheetLink($('sheet').value) }); start(); } catch (e) { $('setup-says').textContent = e.message; }
};
function start() {
  setup = load();
  $('setup').hidden = !!setup; $('app').hidden = !setup;
  if (setup) refresh();
}
const log = (text) => { $('log').prepend(el('li', { textContent: `${new Date().toLocaleTimeString('en-AU')}  ${text}` })); };
const secs = (ms) => (ms / 1000).toFixed(1) + ' s';

// ---------- sending ----------
// Google never lets a page read the form's reply. So "sent" only means the request left; the sheet says if it was saved.
async function send(line, from) {
  const w = waiting.get(line.id) ?? { line, from, tries: 0 };
  Object.assign(w, { tries: w.tries + 1, since: Date.now(), problem: '' });
  waiting.set(line.id, w); draw();
  try { await fetch(R.sendAddress(setup), { method: 'POST', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', body: R.sendBody(setup, line) }); }
  catch { w.problem = 'Couldn’t reach Google Forms.'; log(`Couldn’t send: ${line.what} “${line.Title}”`); return draw(); }
  log(`Sent: ${line.what} “${line.Title}”`);
  look(w);
}
async function look(w) {
  for (const wait of [700, 1000, 1500, 2000, 3000, 4000, 5000, 8000, 10000, 12000, 13000]) {
    await new Promise((r) => setTimeout(r, wait));
    if (!waiting.has(w.line.id)) return;
    await refresh();
    if (!waiting.has(w.line.id)) return;
  }
  if (Date.now() - w.since >= GIVE_UP * 0.9) { w.problem = 'It isn’t in the sheet after a minute, so it probably wasn’t saved.'; log(`Not in the sheet: ${w.line.what} “${w.line.Title}”`); draw(); }
}

// ---------- reading ----------
function refresh() { return reading ??= read().finally(() => { reading = null; }); }
async function read() {
  const began = Date.now();
  try {
    const r = await fetch(R.readAddress(setup), { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }).catch(() => { throw new Error('Couldn’t open the sheet. Is it shared with anyone with the link? You may also be offline.'); });
    if (!r.ok) throw new Error('Google Sheets answered with an error, ' + r.status + '.');
    const got = R.readLines(await r.text());
    books = R.booksFrom(got.lines); skipped = got.skipped; readAt = Date.now();
    const now = Date.now();
    for (const l of got.lines) {
      const w = waiting.get(l.id);
      if (w) {
        waiting.delete(l.id); mine.set(l.id, l);
        log(`Saved: ${l.what} “${w.line.Title}”, in the sheet after ${secs(now - l.sent)}`);
        const changed = R.FIELDS.filter((f) => w.line[f] !== l[f]);
        if (changed.length) log(`Google changed ${changed.map((f) => `${f}: sent “${w.line[f]}”, got “${l[f]}”`).join('; ')}`);
      } else if (!first && !known.has(l.id)) log(`From another device: ${l.what} “${l.Title}”, about ${secs(now - l.sent)} after it was sent`);
      known.add(l.id);
    }
    for (const [id, l] of mine) {
      const by = R.lostTo(books, l);
      if (by) { mine.delete(id); $('problem').textContent = `Someone else changed “${by.Title || l.Title}” at the same time. Theirs came last, so it’s the one showing.`; log(`Lost: my ${l.what} of “${l.Title}”`); }
    }
    first = false;
    $('status').textContent = `${got.lines.length} lines in the sheet, ${R.shown(books).length} books. Read at ${new Date(readAt).toLocaleTimeString('en-AU')}, in ${secs(readAt - began)}.`
      + (skipped ? ` ${skipped} ${skipped === 1 ? 'line has' : 'lines have'} no app note, so ${skipped === 1 ? 'it isn’t' : 'they aren’t'} shown.` : '')
      + (got.full ? ` Only the newest ${R.LIMIT} lines were read, so older books may be missing.` : '');
    $('status').className = 'quiet';
  } catch (e) { $('status').textContent = e.message + (readAt ? ' These are the last rows it read.' : ''); $('status').className = 'bad'; }
  draw();
}

// ---------- the page ----------
function change(from, what, values) { $('problem').textContent = ''; const line = R.nextLine(from, what, values); send(line, from); return line; }
function draw() {
  if (editing) return; // don't take the box away from someone typing
  const list = $('books'), rows = R.shown(books), pending = new Map([...waiting.values()].map((w) => [w.line.book, w]));
  for (const w of waiting.values()) { const i = rows.findIndex((b) => b.book === w.line.book); if (i < 0) rows.push(w.line); else rows[i] = w.line; }
  list.replaceChildren(...rows.map((b) => bookRow(b, pending.get(b.book))));
  if (!rows.length) list.append(el('p', { className: 'quiet', textContent: readAt ? 'No books yet.' : 'Loading…' }));
}
function bookRow(b, w) {
  const words = el('div', { className: 'words' }, el('strong', { textContent: b.Title || '(no title)' }), ' ' + (b.Author ? 'by ' + b.Author : ''),
    el('div', { className: 'quiet', textContent: b['Claimed by'] ? 'Claimed by ' + b['Claimed by'] : 'Free' }));
  const row = el('div', { className: 'book row' }, words);
  if (w) {
    const doing = { add: 'Sending…', change: 'Sending your change…', delete: 'Deleting…' }[b.what];
    row.append(el('span', { className: w.problem ? 'bad' : 'state', textContent: w.problem || doing }));
    if (w.problem) row.append(el('button', { textContent: 'Try again', onclick: () => send(w.line, w.from) }), el('button', { textContent: 'Give up', onclick: () => { waiting.delete(w.line.id); draw(); } }));
    return row;
  }
  const claimed = !!b['Claimed by'];
  row.append(
    el('button', { textContent: claimed ? 'Free it' : 'Claim', onclick: () => change(b, 'change', { 'Claimed by': claimed ? '' : $('me').value }) }),
    el('button', { textContent: 'Change', onclick: () => edit(row, b) }),
    el('button', { textContent: 'Delete', onclick: () => change(b, 'delete') }));
  return row;
}
function edit(row, b) {
  editing = b.book;
  const box = Object.fromEntries(R.FIELDS.map((f) => [f, el('input', { value: b[f], placeholder: f, ariaLabel: f })]));
  const done = (go) => { editing = null; if (go) change(b, 'change', Object.fromEntries(R.FIELDS.map((f) => [f, box[f].value]))); draw(); };
  row.replaceChildren(...Object.values(box), el('button', { className: 'main', textContent: 'Save', onclick: () => done(true) }), el('button', { textContent: 'Cancel', onclick: () => done(false) }));
  box.Title.focus();
}
$('add').onsubmit = (e) => { e.preventDefault(); change(null, 'add', Object.fromEntries(new FormData(e.target))); e.target.reset(); };
$('refresh').onclick = () => refresh();
$('reset').onclick = async () => {
  $('reset').disabled = true;
  await refresh();
  for (const b of R.shown(books)) if (!R.MADE_UP.some((m) => m.book === b.book)) change(b, 'delete');
  for (const m of R.MADE_UP) { const old = books.get(m.book)?.newest; send(old ? R.nextLine(old, 'change', m) : R.nextLine(null, 'add', m, { book: m.book }), old); }
  $('reset').disabled = false;
};
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(location.href); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copy it from the address bar'; } };
$('forget').onclick = () => { location.hash = ''; location.reload(); };
setInterval(() => { if (setup && $('auto').checked && !document.hidden) refresh(); }, 5000);
start();
