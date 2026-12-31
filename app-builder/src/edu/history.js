// What an app just did: a record of a running app that can be looked back through (30 Dec 2026).
// One recording, shown two ways by ui/history-view.js: a list (why something happened) and a trace table (how the
// values changed). Both number the same moments. A moment is one thing that happened (a click, typing, a timer, the app opening) and
// everything it led to:
//   { n, title, screen, count, lines: [line], changes: Map(key -> { key, group, name, from, to, computed }) }
//   line: { kind, text, id?, fn?, change? }. id: the event that did it. fn: the function it's in. kind:
//     check   a condition, and whether it was true          data    a variable or a table changed
//     worked  a computed value has a new answer             gave    a function gave an answer back
//     same    a value was set to what it already was    went    another screen                                did     anything else, such as a message
//     screen  something on the screen changed               none    nothing listens for it          problem
// The engine says what happens through its hooks (event-core/runtime.js); values are compared after each action, so a
// change is always put down to the event that made it. No DOM in here.
import { lineText } from '../core/event-text.js';
import { entryFor } from '../core/catalog.js';
import { CALL, RETURN, NAME_IT } from '../../../event-core/events.js';
import { functionsOf } from '../core/functions.js';
import { asDate } from '../../../event-core/expr.js';

const MOST = 200, LONG = 60;
const isRec = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => (Array.isArray(v) ? v.map((x) => (isRec(x) ? { ...x } : x)) : isRec(v) ? { ...v } : v);
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
// a value as people read it. Text keeps its quote marks, so "5" and 5 look different
export function say(v) {
  if (v === undefined || v === null || v === '') return 'blank';
  if (v === true || v === false) return String(v);
  if (typeof v === 'string') return /^data:|^media:/.test(v) ? 'a picture or sound' : `"${v.length > LONG ? v.slice(0, LONG) + '…' : v}"`;
  if (Array.isArray(v)) return v.length <= 6 && v.every((x) => !isRec(x)) ? `[${v.map(say).join(', ')}]` : `${v.length} items`;
  return isRec(v) ? `{ ${Object.entries(v).slice(0, 4).map(([k, x]) => `${k}: ${say(x)}`).join(', ')} }` : String(v);
}
const rowsWord = (n) => `${n} row${n === 1 ? '' : 's'}`;

export class History {
  constructor({ onChange } = {}) { this.onChange = onChange; this.moments = []; this.n = 0; }
  clear() { this.moments = []; this.onChange?.(); }

  watch(rt) {
    this.rt = rt; this.moments = []; this.n = 0; this.now = null; this.was = null;
    this.places = new Map(); // event id -> { ev, fn, sheet, screen }
    const walk = (events, at) => { for (const ev of events || []) { if (ev.comment != null) continue; this.places.set(ev.id, { ev, ...at }); walk(ev.children, at); } };
    walk(rt.project.allScreens?.events, { sheet: 'all' });
    for (const s of rt.project.screens) walk(s.events, { sheet: 'screen', screen: s.id });
    for (const f of functionsOf(rt.project)) walk(f.events, { sheet: 'fn:' + f.id, fn: f.name });
    const on = rt.hooks, also = (name, fn) => { const first = on[name]; on[name] = (...a) => { first?.(...a); if (this.rt === rt && !rt.computing) fn(...a); }; };
    also('onHappening', (occ) => this.#happening(occ));
    also('onSettled', () => this.#settled());
    also('onEventCheck', (id) => { this.#answer(); this.test = { id, reads: new Set() }; });
    also('onRead', (o, p) => { if (this.test) this.test.reads.add(p ? `${o}.${p}` : o); });
    also('onCondFalse', (id, i) => this.#answer(false, i));
    also('onEventRan', (id) => { if (this.test?.id === id) this.#answer(true); });
    also('onWrite', (o, p) => { if (!p) this.set = true; if (this.now && !this.now.tick && p) { const k = `${o}.${p}`; if (!this.written.has(k)) this.written.set(k, this.#props(o, p)); } });
    also('onAction', (id, a, ctx) => this.#action(id, a, ctx));
    also('onScreen', (scr) => { if (this.now?.began) this.#line({ kind: 'went', text: `Went to ${scr.name}` }); });
    also('onUnheard', (occ) => this.#line({ kind: 'none', text: `Nothing happened: no event starts with "${occ.object} clicked"` }));
    also('onError', (e) => this.#line({ kind: 'problem', text: e.message, id: e.eventId }));
  }

  #props(o, p) { return JSON.stringify(this.rt.instancesOf(o).map((i) => i.props[p])); }
  #line(l) { if (this.now) this.now.lines.push({ ...l, ...(l.id ? { fn: this.places.get(l.id)?.fn } : {}) }); }

  // ---------- one moment ----------
  #happening(occ) {
    if (!this.was) this.was = this.#all();
    if (this.now) { this.now.began = true; return; } // the click led to something else, such as a screen opening
    this.written = new Map(); this.test = null; this.set = false;
    this.now = { n: 0, occ, tick: !occ, screen: this.rt.screen?.name, title: this.#title(occ), lines: [], changes: new Map(), count: 1, began: true };
    this.now.plain = this.#plainly(occ);
    const made = occ?.instance, kept = this.typed ??= new Map();
    if (occ?.name === 'changed' && made) {
      const p = ['text', 'on', 'value', 'chosen', 'tab'].find((k) => made.props[k] !== undefined && (k !== 'text' || made.kind === 'input'));
      if (p) { // what the person put in is part of the story
        const to = copy(made.props[p]), key = `o:${made.object}`, from = kept.has(made.id) ? kept.get(made.id) : undefined;
        kept.set(made.id, to);
        this.now.plain = `You set ${made.props.label?.trim() || wordsOf(made.object.replace(KIND, '') || made.object)} to ${sayPlainly(to)}`;
        this.now.short = `${made.object} changed`; // the table has the value in its own column
        this.now.title = `${made.object} changed to ${say(to)}`;
        this.now.changes.set(key, { key, group: 'Put in', name: made.object, from, to });
      }
    }
    this.#data(null); // what they did can change a table by itself (a mark on a PDF), before any event runs
  }
  #title(occ) {
    if (!occ) return 'While it runs';
    const item = occ.clicked?.item, words = { start: this.moments.length ? 'The screen opened' : 'The app opened', clicked: `${occ.object} clicked`, itemClicked: `${this.#rowName(item) || say(item)} clicked in ${occ.object}`, keyDown: `Key ${occ.key} pressed`, keyUp: `Key ${occ.key} let go`, tableLoaded: `${occ.table} loaded`,
      pdfOpened: `PDF opened in ${occ.object}`, pdfMarked: `Mark added in ${occ.object}`, pdfMarkClicked: `Mark clicked in ${occ.object}`, pdfBoxed: `Box drawn in ${occ.object}` };
    const ev = occ.name === 'timer' ? this.places.get(occ.eventId ?? occ.wait?.ev.id)?.ev : null;
    return words[occ.name] || (ev && this.#words('cond', ev.conds[0])) || '';
  }
  // the same, for someone who has never seen the event sheet: what they did, by what's written on the screen
  #plainly(occ) {
    if (!occ) return 'Your app is running';
    const inst = occ.instance, name = inst && (String(inst.props?.text ?? '').trim().slice(0, 40) || wordsOf(inst.object));
    if (occ.name === 'start') return this.moments.length ? 'A screen opened' : 'Your app opened';
    if (occ.name === 'clicked') return `You pressed ${name}`;
    if (occ.name === 'itemClicked') return `You chose ${this.#rowName(occ.clicked?.item) || sayPlainly(occ.clicked?.item)}`;
    if (occ.name === 'keyDown') return `You pressed the ${occ.key} key`;
    return { timer: 'A timer went off', pdfOpened: 'You opened a PDF', pdfMarked: 'You put a mark on the PDF', pdfMarkClicked: 'You chose a mark on the PDF', pdfBoxed: 'You drew a box on the PDF' }[occ.name] || '';
  }
  #words(kind, item) { try { return lineText(kind, item, this.rt.project.screens); } catch { return ''; } }
  #rowName(row) { // what people would call it: its first words, not an id, a tick, a date or a mark's place on a PDF
    const said = isRec(row) ? Object.entries(row).filter(([k, v]) => k !== 'id' && typeof v === 'string' && v.trim() && !/^(pin|box):[\d.]/.test(v)).map(([, v]) => v) : [];
    const name = said.find((v) => /\p{L}{2}/u.test(v) && !/^(data|media):/.test(v)) ?? said[0] ?? '';
    return name.length > 40 ? name.slice(0, 40) + '…' : name;
  }

  // a condition was checked. An event in a loop is checked once for each round, and is told once
  #answer(yes = null, index = 0) {
    const t = this.test; this.test = null;
    if (!t || yes === null || !this.now || this.now.tick) return;
    const ev = this.places.get(t.id)?.ev;
    if (!ev) return;
    if (!this.now.title) this.now.title = this.#words('cond', ev.conds[0]);
    const conds = ev.conds.filter((c) => { const e = entryFor('cond', c.type); return !e?.trigger && !e?.loop; });
    if (!conds.length) return;
    const loop = ev.conds.some((c) => entryFor('cond', c.type)?.loop);
    const old = loop && this.now.lines.find((l) => l.kind === 'check' && l.id === t.id);
    if (old) { old.rounds++; if (yes) old.passed++; old.yes = old.passed > 0; return; }
    const values = loop ? [] : [...t.reads].map((k) => {
      const [o, p] = k.split('.'), v = p ? this.rt.instancesOf(o)[0]?.props[p] : this.rt.rawValue(o);
      return v === undefined || typeof v === 'object' ? null : `${k} was ${say(v)}`;
    }).filter(Boolean);
    const because = !yes && conds.length > 1 && !ev.or ? this.#words('cond', ev.conds[index]) : '';
    this.#line({ kind: 'check', id: t.id, yes, loop, rounds: 1, passed: yes ? 1 : 0, values, because, text: conds.map((c) => this.#words('cond', c)).join(ev.or ? ' or ' : ' and ') });
  }

  #action(id, a, ctx) {
    if (!this.now) return;
    const set = this.set; this.set = false;
    if (this.#data(id) || this.now.tick) return;
    this.set = set;
    const at = { id };
    const seen = [...this.written].filter(([k, before]) => { const [o, p] = k.split('.'); return this.#props(o, p) !== before; });
    this.written = new Map();
    if (a.type === CALL) return; // what the function did is told already
    if (a.type === RETURN) {
      const f = ctx.fn, own = f ? f.fn.params.map((p) => `${p} was ${say(f.args.get(p))}`).join(', ') : '';
      this.#line({ kind: 'gave', ...at, text: `${f?.fn.name} gave back ${say(f?.ret)}${own ? ` (${own})` : ''}` });
      const { lines } = this.now; // the same question asked again in the same moment, with the same answer, is told once
      let from = lines.length - 1;
      while (from > 0 && lines[from - 1].fn === f?.fn.name && lines[from - 1].kind !== 'gave') from--;
      const told = JSON.stringify(lines.slice(from));
      if ((this.now.asked ??= new Set()).has(told)) lines.length = from; else this.now.asked.add(told);
      return;
    }
    if (a.type === NAME_IT) { this.#line({ kind: 'gave', ...at, text: `${a.name} is ${say(ctx.fn?.args.get(a.name))}, just for this function` }); return; }
    if (entryFor('act', a.type)?.params.some((p) => p.type === 'screen')) return; // told when the screen opens
    const stayed = this.set; this.set = false;
    if (stayed) { // a variable or table was written, and nothing is different
      const old = this.now.lines.find((l) => l.kind === 'same');
      if (old) old.times++; else this.#line({ kind: 'same', ...at, times: 1 });
      return;
    }
    const text = seen.find(([k]) => k.endsWith('.text')), about = entryFor('act', a.type)?.params.find((p) => p.type === 'object');
    if (text) {
      const o = text[0].slice(0, -5), to = JSON.parse(this.#props(o, 'text'))[0];
      this.now.lines = this.now.lines.filter((l) => l.shows !== o);
      this.#line({ kind: 'screen', ...at, shows: o, to, text: `${o} now says ${say(to)}` });
    } else if (!about) this.#line({ kind: 'did', ...at, text: this.#words('act', a) });
    else if (seen.length || !this.#sets(a)) this.#line({ kind: 'screen', ...at, text: this.#words('act', a) });
  }
  #sets(a) { return /^set|^show|^hide/i.test(a.type); } // it set something to what it was already: not news

  // ---------- the data ----------
  #all() {
    const out = new Map();
    for (const v of this.rt.project.variables) out.set(v.name, copy(this.rt.globals.get(v.name)));
    return out;
  }
  // what an action changed. Computed values wait until the end: they're worked out once, whatever led to them
  #data(id) {
    let any = false;
    for (const v of this.rt.project.variables) {
      if (v.computed) continue;
      const now = this.rt.rawValue(v.name), was = this.was.get(v.name);
      if (now === was || (Array.isArray(now) && same(this.#typed(v, now), this.#typed(v, was)))) continue;
      if (!Array.isArray(now) && same(now, was)) continue;
      any = true;
      if (v.table) this.#table(v, was, now, id); else this.#change({ key: 'v:' + v.name, group: '', name: v.name, from: was, to: copy(now) }, id, `${v.name}`);
      this.was.set(v.name, copy(now));
    }
    return any;
  }
  #typed(v, rows) { const cols = v.table?.fields.filter((f) => f.computed).map((f) => f.name) || []; return cols.length ? rows.map((r) => { const o = { ...r }; for (const c of cols) delete o[c]; return o; }) : rows; }
  #change(c, id, about, kind = 'data') {
    const old = this.now.changes.get(c.key);
    if (old) c.from = old.from;
    this.now.changes.set(c.key, c);
    this.#line({ kind, id, about, change: { ...c, from: old ? old.to : c.from }, text: `${about}: ${say(old ? old.to : c.from)} → ${say(c.to)}` });
  }
  #table(v, was, now, id) {
    const byId = (rows) => { const ids = rows.map((r) => r?.id); return ids.every((x) => x != null && x !== '') && new Set(ids).size === ids.length ? ids.map(String) : null; };
    const a = byId(was), b = byId(now), size = () => { const key = 'r:' + v.name, old = this.now.changes.get(key); this.now.changes.set(key, { key, group: '', name: v.name, from: old ? old.from : rowsWord(was.length), to: rowsWord(now.length) }); };
    const names = (rows) => rows.slice(0, 3).map((r) => this.#rowName(r) || 'a row').join(', ') + (rows.length > 3 ? ` and ${rows.length - 3} more` : '');
    const tell = (gone, extra) => {
      if (extra.length) this.#line({ kind: 'data', id, text: `Added to ${v.name}: ${names(extra)} (now ${rowsWord(now.length)})` });
      if (gone.length) this.#line({ kind: 'data', id, text: `Removed from ${v.name}: ${names(gone)} (now ${rowsWord(now.length)})` });
      if (gone.length || extra.length) size();
    };
    let pairs;
    if (a && b) {
      tell(was.filter((_, i) => !b.includes(a[i])), now.filter((_, i) => !a.includes(b[i])));
      pairs = now.map((r, i) => [was[a.indexOf(b[i])], r, b[i]]).filter(([x]) => x);
      if (a.length === b.length && a.join('\n') !== b.join('\n') && [...a].sort().join('\n') === [...b].sort().join('\n')) this.#line({ kind: 'data', id, text: `The rows of ${v.name} are in a new order` });
    } else {
      const left = this.#typed(v, was).map((r) => JSON.stringify(r)), extra = [];
      this.#typed(v, now).forEach((r, i) => { const at = left.indexOf(JSON.stringify(r)); if (at >= 0) left[at] = null; else extra.push(i); });
      const gone = left.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0);
      if (!gone.length && !extra.length) { this.#line({ kind: 'data', id, text: `The rows of ${v.name} are in a new order` }); return; }
      if (gone.length === extra.length) pairs = extra.map((i, k) => [was[gone[k]], now[i], String(i)]);
      else { tell(gone.map((i) => was[i]), extra.map((i) => now[i])); pairs = []; }
    }
    this.#cells(v, pairs, v.table.fields.filter((f) => !f.computed), id);
  }
  #cells(v, pairs, fields, id, kind) {
    for (const [x, y, k] of pairs) for (const f of fields) if (!same(x[f.name] ?? null, y[f.name] ?? null)) {
      const who = this.#rowName(y) || `row ${k}`;
      this.#change({ key: `c:${v.name}|${k}|${f.name}`, group: `${who}, in ${v.name}`, name: f.name, from: x[f.name], to: y[f.name], computed: !!f.computed }, id, `${who}'s ${f.name}`, kind);
    }
  }
  #workedOut() {
    for (const v of this.rt.project.variables) {
      const cols = v.table?.fields.filter((f) => f.computed) || [];
      if (!v.computed && !cols.length) continue;
      const now = this.rt.globals.get(v.name), was = this.was.get(v.name);
      if (v.computed) { if (!same(now, was)) this.#change({ key: 'v:' + v.name, group: '', name: v.name, from: was, to: copy(now), computed: true }, null, v.name, 'worked'); }
      else {
        const key = (r, i) => String(r?.id ?? i), old = new Map((this.seen?.get(v.name) || was).map((r, i) => [key(r, i), r]));
        this.#cells(v, now.map((r, i) => [old.get(key(r, i)), r, key(r, i)]).filter(([x]) => x), cols, null, 'worked');
        (this.seen ??= new Map()).set(v.name, copy(now));
      }
      this.was.set(v.name, copy(now));
    }
  }

  #settled() {
    const m = this.now;
    if (!m) return;
    this.#answer();
    if (!m.tick) this.#data(null);
    if (m.changes.size || !m.tick) this.#workedOut();
    this.now = null;
    if (!m.lines.length && !m.changes.size) return;
    for (const l of m.lines) if (l.kind === 'same') l.text = l.times === 1 ? 'A value was set to what it already was' : `${l.times} values were set to what they already were`;
    if (!m.title) m.title = 'Something happened';
    // typing letter by letter, or a game that runs all the time, is one moment that carries on
    const last = this.moments.at(-1);
    if (last && ((m.tick && last.tick) || (m.occ?.name === 'changed' && last.occ?.name === 'changed' && last.occ.instance === m.occ.instance))) {
      for (const [k, c] of last.changes) { const later = m.changes.get(k); m.changes.set(k, later ? { ...later, from: c.from } : c); }
      const told = new Set(m.lines.filter((l) => l.change).map((l) => l.change.key));
      m.lines = [...last.lines.filter((l) => l.change && !told.has(l.change.key)), ...m.lines.map((l) => { const was = l.change && last.changes.get(l.change.key); return was ? { ...l, change: { ...l.change, from: was.from }, text: `${l.about}: ${say(was.from)} → ${say(l.change.to)}` } : l; })];
      m.n = last.n; m.count = last.count + 1;
      this.moments.pop();
    } else m.n = ++this.n;
    this.moments.push(m);
    if (this.moments.length > MOST) this.moments.shift();
    this.onChange?.();
  }
}

// ---------- the second view: a trace table ----------
// The same moments. A column for everything that changed, and in each row what it was once that moment had finished:
// { columns: [{ key, group, name, computed }], start: [value], rows: [{ moment, cells: [{ value, changed }] }] }
export function traceTable(moments) {
  const columns = new Map(), start = new Map();
  for (const m of moments) for (const c of m.changes.values()) if (!columns.has(c.key)) { columns.set(c.key, c); start.set(c.key, c.from); }
  const rank = (c) => (c.key[0] === 'o' ? 0 : c.key[0] === 'v' && !c.computed ? 1 : c.key[0] === 'r' ? 2 : c.key[0] === 'c' ? 3 : 4);
  const list = [...columns.values()].map((c, i) => ({ c, i })).sort((a, b) => rank(a.c) - rank(b.c) || (a.c.group === b.c.group ? Number(!!a.c.computed) - Number(!!b.c.computed) : a.c.group < b.c.group ? -1 : 1) || a.i - b.i).map(({ c }) => ({ key: c.key, group: c.group, name: c.name, computed: !!c.computed }));
  const now = new Map(start);
  return { columns: list, start: list.map((c) => start.get(c.key)), rows: moments.map((m) => {
    for (const c of m.changes.values()) now.set(c.key, c.to);
    return { moment: m, cells: list.map((c) => ({ value: now.get(c.key), changed: m.changes.has(c.key) })) };
  }) };
}

// ---------- in a sentence or two, for anyone ----------
const KIND = /(Input|Button|Text|Picker|Toggle|Slider|Dropdown|Box|List|Cards|Table)$/;
const wordsOf = (name) => { const t = String(name).replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2'); return /[a-z] [A-Z]/.test(t) || /^[a-z]/.test(t) ? t[0] + t.slice(1).toLowerCase() : t; };
function sayPlainly(v) {
  if (v === undefined || v === null || v === '') return 'empty';
  if (v === true || v === false) return v ? 'on' : 'off';
  if (/^\d{4}-\d\d-\d\d$/.test(v)) { try { return asDate(v); } catch { return v; } }
  if (typeof v === 'string') return /^data:|^media:/.test(v) ? 'a new one' : `\u201c${v}\u201d`;
  if (typeof v === 'number') return String(Math.round(v * 100) / 100);
  return Array.isArray(v) ? v.map(sayPlainly).join(', ') || 'empty' : say(v);
}
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
// the last thing the person did. Timers carry on by themselves, and would push it off the screen
export const lastDone = (moments) => moments.findLast((m) => m.occ && m.occ.name !== 'timer' && m.occ.name !== 'keyUp') || moments.at(-1);
export function plainSentence(m) {
  const out = [`${m.plain || m.title}.`], bad = m.lines.find((l) => l.kind === 'problem');
  if (bad) return [...out, `Something went wrong: ${bad.text}`].join(' ');
  if (m.occ?.name === 'start') return out[0]; // nobody did anything yet
  // the few changes that mean most: what was kept, then what was worked out. Not the app's own bookkeeping
  const all = [...m.changes.values()].filter((c) => c.key[0] !== 'o' && c.key[0] !== 'r' && !/(Id|Index)$|^(id|index)$/.test(c.name));
  const short = all.filter((c) => !(c.computed && typeof c.to === 'string') && !(Array.isArray(c.to) && c.to.length > 3) && String(c.to ?? '').length <= 40);
  const rank = (c) => (c.key[0] === 'c' ? 0 : 2) + (c.computed ? 1 : 0), picked = [...short].sort((a, b) => rank(a) - rank(b)).slice(0, 3);
  const groups = new Map();
  for (const c of picked) { const who = c.group.replace(/, in \w+$/, ''); groups.set(who, [...(groups.get(who) || []), `${wordsOf(c.name)} is now ${sayPlainly(c.to)}`]); }
  for (const [who, said] of groups) { const t = list(said); out.push(who ? `${who}: ${t}.` : `${t[0].toUpperCase()}${t.slice(1)}.`); }
  const rows = m.lines.filter((l) => l.kind === 'data' && !l.change);
  if (rows.length) out.splice(1, 0, ...rows.slice(0, 2).map((l) => `${l.text}.`));
  const went = m.lines.filter((l) => l.kind === 'went').at(-1), shown = went ? [] : m.lines.filter((l) => l.shows && typeof l.to === 'string' && l.to.trim() && l.to.length <= 60).slice(0, 3);
  if (went) out.push(`Then the ${wordsOf(went.text.slice(8))} screen opened.`);
  else if (shown.length && !picked.length) out.push(`It now shows ${list(shown.map((l) => `\u201c${l.to.replace(/\.$/, '')}\u201d`))}.`);
  if (out.length === 1 && m.occ && !m.lines.some((l) => l.kind === 'screen' || l.kind === 'did') && !m.changes.size) out.push('Nothing changed.');
  return out.join(' ');
}

// ---------- as words, to paste into an AI chat ----------
export const checkWords = (l) => (l.loop ? (l.passed ? `yes for ${l.passed} of ${l.rounds} row${l.rounds === 1 ? '' : 's'}` : `no for ${l.rounds === 1 ? 'the only row' : `all ${l.rounds} rows`}`) : l.yes ? 'yes' : 'no');
// What someone asks their AI when the app did the wrong thing: what they expected, then what happened, newest last
export const fixGoal = (moments, name, expected) => ['Something in this app isn\u2019t right. Work out why from the record below and fix it, changing as little else as you can. Start your overview by saying, in plain words, what was wrong.',
  '', `What I expected: ${String(expected || '').trim() || '(not said: ask me before changing anything)'}`, '', historyText(moments.slice(-12), name)].join('\n');
export function historyText(moments, name = 'My app') {
  const out = [`What ${name} just did, in order:`, ''];
  for (const m of moments) {
    out.push(`${m.n}. ${m.title}${m.count > 1 && m.tick ? ` (${m.count} times)` : ''}   [on ${m.screen}]`);
    for (const l of m.lines) out.push(`   - ${l.fn && l.kind !== 'gave' ? `(in ${l.fn}) ` : ''}${l.kind === 'check' ? `${l.text}? ${checkWords(l)}${l.values.length ? ` (${l.values.join(', ')})` : ''}${l.because ? `, because of ${l.because}` : ''}` : l.kind === 'worked' ? `worked out again: ${l.text}` : l.text}`);
  }
  return out.join('\n');
}
