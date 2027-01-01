// A tiny, safe expression language for the event editor.
//   numbers, "text", true/false, variables, Object.property, functions,
//   + - * / %  (numbers only)   & (joins text)
//   if(test, value if true, value if false)   test = two values and  = ≠ < ≤ > ≥  (also != <= >= ==)
//   "You've practised {Minutes} minutes": inside text, {…} is worked out and put in (like Python's f-strings);
//   {{ and }} are a { or } in the text. Same as "You've practised " & Minutes & " minutes".
//   songs[0], songs[0].title: a position in a list or table, counted from 0 (as in Python and JavaScript)
//   Pictures.heart, Sounds.win, Sounds[Choice]: a picture or sound by name, from the app-wide collections
// No eval, no JS: the parser builds a small tree and we walk it.

import { meant } from './names.js';

export class ExprError extends Error {
  constructor(message) { super(message); this.name = 'ExprError'; }
}

export const OPERATORS = ['=', '≠', '<', '≤', '>', '≥'];

// A number cell nobody has filled in is null, a blank. It works as a spreadsheet's does: 0 in a sum or beside a number,
// nothing beside or inside text, and left out by max, min and average. So row.mm == 0 and row.mm == "" are both true of it.
const besideBlank = (v, other) => (v !== null ? v : typeof other === 'number' ? 0 : '');

export function compare(a, op, b) {
  if (a === null || b === null) [a, b] = [besideBlank(a, b), besideBlank(b, a)];
  if (op === '=' || op === '≠') {
    const eq = typeof a === typeof b ? a === b : String(a) === String(b);
    return op === '=' ? eq : !eq;
  }
  if (typeof a !== typeof b) {
    throw new ExprError(`Can't compare ${typeof a === 'number' ? 'a number' : 'text'} with ${typeof b === 'number' ? 'a number' : 'text'} using ${op}. Use int(...) on text first.`);
  }
  switch (op) {
    case '<': return a < b;
    case '≤': return a <= b;
    case '>': return a > b;
    case '≥': return a >= b;
  }
  throw new ExprError(`Unknown comparison "${op}"`);
}

const CMP = { '=': '=', '==': '=', '!=': '≠', '≠': '≠', '<': '<', '<=': '≤', '≤': '≤', '>': '>', '>=': '≥', '≥': '≥' };
const QUOTES = new Set(['"', '“', '”']); // straight and tablet "smart" quotes

// Just past the } that closes the { at i, stepping over any text in quotes between them; -1 if nothing closes it
export function afterBrace(src, i) {
  let k = i + 1, depth = 1;
  while (k < src.length && depth) {
    if (QUOTES.has(src[k])) { k++; while (k < src.length && !QUOTES.has(src[k])) k++; }
    else if (src[k] === '{') depth++;
    else if (src[k] === '}') depth--;
    k++;
  }
  return depth ? -1 : k;
}

function tokenize(src) {
  const toks = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i;
      while (/[0-9]/.test(src[j] || '')) j++;
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) { j++; while (/[0-9]/.test(src[j] || '')) j++; }
      toks.push({ t: 'num', v: Number(src.slice(i, j)) });
      i = j; continue;
    }
    if (QUOTES.has(c)) {
      // text, perhaps with {…} parts to work out (8 Dec 2026, Matthew: easier than joining pieces with &)
      const parts = [];
      let buf = '', j = i + 1;
      while (j < src.length && !QUOTES.has(src[j])) {
        const ch = src[j];
        if ((ch === '{' || ch === '}') && src[j + 1] === ch) { buf += ch; j += 2; continue; }
        if (ch === '}') throw new ExprError('A } in text needs a { before it (type }} for a } in the text)');
        if (ch === '{') {
          const k = afterBrace(src, j);
          if (k < 0) throw new ExprError('A { in text needs a } to close it (type {{ for a { in the text)');
          const inner = src.slice(j + 1, k - 1);
          if (!inner.trim()) throw new ExprError('Put a name or a sum inside { }, like {minutes}');
          if (buf) parts.push(buf);
          parts.push({ src: inner });
          buf = ''; j = k; continue;
        }
        if (ch === '\\' && src[j + 1] === 'n') { buf += '\n'; j += 2; continue; } // \n starts a new line, as in an object's own text
        buf += ch; j++;
      }
      if (j >= src.length) throw new ExprError('Text needs a closing quote (") at the end');
      if (parts.some((x) => typeof x !== 'string')) { if (buf) parts.push(buf); toks.push({ t: 'tpl', parts }); }
      else toks.push({ t: 'str', v: buf });
      i = j + 1; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (/[A-Za-z0-9_]/.test(src[j] || '')) j++;
      toks.push({ t: 'id', v: src.slice(i, j) });
      i = j; continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '<=', '>='].includes(two)) { toks.push({ t: 'cmp', v: two }); i += 2; continue; }
    if ('=<>≠≤≥'.includes(c)) { toks.push({ t: 'cmp', v: c }); i++; continue; }
    if ('+-*/%&(),.[]'.includes(c)) { toks.push({ t: 'op', v: c }); i++; continue; }
    throw new ExprError(`Unexpected "${c}"`);
  }
  return toks;
}

const cache = new Map();

export function parse(src) {
  if (cache.has(src)) return cache.get(src);
  const toks = tokenize(src);
  if (!toks.length) throw new ExprError('Nothing to work out yet — type a value');
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v) => peek() && peek().t === 'op' && peek().v === v;
  const expect = (v) => { if (!isOp(v)) throw new ExprError(`Expected "${v}"`); p++; };

  const isWord = (w) => peek()?.t === 'id' && peek().v.toLowerCase() === w;
  function test() {
    let l = testAnd();
    while (isWord('or')) { p++; l = { k: 'logic', op: 'or', l, r: testAnd() }; }
    return l;
  }
  function testAnd() {
    let l = testAtom();
    while (isWord('and')) { p++; l = { k: 'logic', op: 'and', l, r: testAtom() }; }
    return l;
  }
  function testAtom() {
    if (isOp('(')) {
      const saved = p;
      p++;
      try {
        const inner = test();
        if (isOp(')')) { p++; return inner; }
      } catch { /* fall through to value comparison like (a + 1) == 2 */ }
      p = saved;
    }
    if (isWord('not') && ['id', 'str', 'num'].includes(toks[p + 1]?.t)) throw new ExprError('not doesn\u2019t work inside if(). Write == false, like if(done == false, "To do", "Done"), or swap the two answers');
    const l = concat();
    if (peek()?.t !== 'cmp') {
      // something that is itself true or false: a variable, Toggle.on, contains(...). What can only be a number or words is a slip
      const never = ['num', 'str', 'neg', 'bin', 'list'].includes(l.k) || (l.k === 'call' && Object.hasOwn(FUNCS, l.name) && l.name !== 'contains' && l.name !== 'item');
      if (never) throw new ExprError('if() needs a test first, like  if(score ≥ 10, "Win", "Keep going")');
      return { k: 'truth', e: l };
    }
    const op = CMP[toks[p++].v];
    return { k: 'cmp', op, l, r: concat() };
  }
  function concat() {
    let l = add();
    while (isOp('&')) { p++; l = { k: 'bin', op: '&', l, r: add() }; }
    return l;
  }
  function add() {
    let l = mul();
    while (isOp('+') || isOp('-')) { const op = toks[p++].v; l = { k: 'bin', op, l, r: mul() }; }
    return l;
  }
  function mul() {
    let l = unary();
    while (isOp('*') || isOp('/') || isOp('%')) { const op = toks[p++].v; l = { k: 'bin', op, l, r: unary() }; }
    return l;
  }
  function unary() {
    if (isOp('-')) { p++; return { k: 'neg', e: unary() }; }
    return primary();
  }
  function primary() {
    const t = toks[p++];
    if (!t) throw new ExprError('The value stops too early');
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'str') return { k: 'str', v: t.v };
    if (t.t === 'tpl') { // "a {b} c" is "a" & b & " c"; the first piece is always text, so it joins as text
      let node = { k: 'str', v: '' };
      for (const x of t.parts) node = { k: 'bin', op: '&', l: node, r: typeof x === 'string' ? { k: 'str', v: x } : parse(x.src) };
      return node;
    }
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') return { k: 'bool', v: t.v === 'true' };
      if (t.v === 'if' && isOp('(')) {
        p++;
        const cond = test();
        if (!isOp(',')) throw new ExprError('if() needs a value for when the test is true, then one for when it is not');
        p++;
        const yes = concat();
        if (!isOp(',')) throw new ExprError('if() also needs a value for when the test is not true (three parts in all)');
        p++;
        const no = concat();
        expect(')');
        return { k: 'if', cond, yes, no };
      }
      if (isOp('(')) {
        p++;
        const args = [];
        if (!isOp(')')) { do { args.push(concat()); } while (isOp(',') && ++p); }
        if (peek()?.t === 'cmp' && peek().v === '=' && args.at(-1).k === 'var') throw new ExprError(`Inside a formula, give ${t.v} its values in order, without their names: ${t.v}(value) in place of ${t.v}(${args.at(-1).name} = value)`);
        expect(')');
        return field({ k: 'call', name: t.v, args });
      }
      if (isOp('.')) {
        p++;
        const pr = toks[p++];
        if (!pr || pr.t !== 'id') throw new ExprError(`Expected a property name after "${t.v}."`);
        return field({ k: 'prop', obj: t.v, prop: pr.v });
      }
      return field({ k: 'var', name: t.v });
    }
    if (t.t === 'op' && t.v === '(') { const e = concat(); expect(')'); return field(e); }
    if (t.t === 'op' && t.v === '[') {
      const items = [];
      if (!isOp(']')) { do { items.push(concat()); } while (isOp(',') && ++p); }
      expect(']');
      return field({ k: 'list', items });
    }
    throw new ExprError(`Unexpected "${t.v}"`);
  }
  // after a value: .field and [position], any number of them
  //   item(songs, 2).artist, songs[0].title, Results.clickedItem.title, Grid[1][2]
  function field(e) {
    for (;;) {
      if (isOp('.')) {
        p++;
        const pr = toks[p++];
        if (!pr || pr.t !== 'id') throw new ExprError('Expected a field name after "."');
        e = { k: 'field', e, name: pr.v };
      } else if (isOp('[')) {
        p++;
        if (isOp(']')) throw new ExprError('Put a position inside [ ], like songs[0] (0 is the first)');
        const i = concat();
        if (peek()?.t === 'cmp') throw new ExprError('Put a position inside [ ], like songs[0], not a comparison');
        if (!isOp(']')) throw new ExprError('A [ needs a ] to close it, like songs[0]');
        p++;
        e = { k: 'index', e, i };
      } else return e;
    }
  }

  const ast = concat();
  if (p < toks.length && isOp(']')) throw new ExprError('A ] needs a [ before it, like songs[0]');
  if (p < toks.length) throw new ExprError(toks[p].t === 'cmp' ? 'Comparisons like ' + toks[p].v + ' only work inside if(...)' : `Unexpected "${toks[p].v}"`);
  cache.set(src, ast);
  return ast;
}

// a record is a row of a table: a plain object of field -> value
export const isRecord = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export function fieldOf(rec, name, what = 'This') {
  if (!isRecord(rec)) throw new ExprError(`${what} isn't a row of a table, so it has no field "${name}"`);
  if (!(name in rec)) {
    const lower = Object.keys(rec).find((k) => k.toLowerCase() === name.toLowerCase());
    throw new ExprError(lower ? `Use .${lower} (small letters), not .${name}` : `There's no field "${name}". The fields are ${Object.keys(rec).join(', ') || 'none yet'}.`);
  }
  return rec[name];
}

export function fmt(v) {
  if (v === null) return '';
  if (Array.isArray(v)) return v.map(fmt).join(', ');
  if (isRecord(v)) return Object.values(v).map(fmt).join(', ');
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  return String(v);
}

// joining: this is for a +, where words mean someone is joining them to a value
function needNum(v, joining = false) {
  if (v === null) return 0;
  if (typeof v !== 'number') {
    const words = joining && typeof v === 'string' && v.trim() !== '' && Number.isNaN(Number(v));
    throw new ExprError(`Maths needs numbers, but this is ${typeof v === 'string' ? `text: "${v}"` : 'not a number'}. ${words
      ? 'To put a value into words, use { } inside the quotes, like "Total: {total}".'
      : 'Turn text into a number first: int(...) for whole numbers, float(...) for decimals like 2.50.'}`);
  }
  return v;
}

const FUNCS = {
  int:    { n: 1, f: (v) => { if (typeof v === 'number') return Math.trunc(v); const n = parseInt(String(v).trim(), 10); return Number.isNaN(n) ? 0 : n; } },
  float:  { n: 1, f: (v) => { if (typeof v === 'number') return v; const n = parseFloat(String(v).trim()); return Number.isNaN(n) ? 0 : n; } },
  floor:  { n: 1, f: (v) => Math.floor(needNum(v)) },
  ceil:   { n: 1, f: (v) => Math.ceil(needNum(v)) },
  abs:    { n: 1, f: (v) => Math.abs(needNum(v)) },
  len:    { n: 1, f: (v) => fmt(v).length },
  upper:  { n: 1, f: (v) => fmt(v).toUpperCase() },
  lower:  { n: 1, f: (v) => fmt(v).toLowerCase() },
  str:    { n: 1, f: (v) => fmt(v) },
};
const needList = (v, fn) => { if (!Array.isArray(v)) throw new ExprError(`${fn}() needs a list, like ${fn}(myList${fn === 'item' ? ', 0' : ''})`); return v; };
FUNCS.count = { n: 1, f: (l) => needList(l, 'count').length };
FUNCS.item = { n: 2, f: (l, i) => { // item(songs, 0) is the first, the same as songs[0]
  needList(l, 'item'); needNum(i);
  if (i < 0 || i >= l.length || !Number.isInteger(i)) {
    throw new ExprError(l.length ? `The list has ${l.length} item${l.length === 1 ? '' : 's'}, so there is no item ${fmt(i)}. Positions start at 0: the first is item 0, the last is item ${l.length - 1}.` : `The list is empty, so there is no item ${fmt(i)}`);
  }
  return l[i];
} };
// How far apart two places are, in kilometres, along the ground. A blank place: a blank answer
FUNCS.distance = { n: 4, f: (...at) => {
  if (at.some((v) => v === null || v === '')) return null;
  const [a, b, c, d] = at.map((v) => (needNum(v) * Math.PI) / 180), h = Math.sin((c - a) / 2) ** 2 + Math.cos(a) * Math.cos(c) * Math.sin((d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
} };
FUNCS.contains = { n: 2, f: (t, part) => fmt(t).includes(fmt(part)) };
FUNCS.join = { n: 2, f: (l, sep) => needList(l, 'join').map(fmt).join(fmt(sep)) };
FUNCS.split = { n: 2, f: (t, sep) => { const s = fmt(t); return s === '' ? [] : s.split(fmt(sep)).map((x) => x.trim()); } };
FUNCS.indexOf = { n: 2, f: (l, v) => needList(l, 'indexOf').findIndex((x) => x === v || (!isRecord(x) && !isRecord(v) && compare(x, '=', v))) };
FUNCS.find = { n: 3, f: (rows, field, val) => {
  needList(rows, 'find');
  const key = fmt(field);
  const hit = rows.find((r) => isRecord(r) && key in r && compare(r[key], '=', val));
  if (!hit) throw new ExprError(`No row has ${key} = "${fmt(val)}"`);
  return hit;
} };
FUNCS.filter = { n: 3, f: (rows, field, val) => {
  needList(rows, 'filter');
  const key = fmt(field).trim();
  const targets = Array.isArray(val) ? val : (val === '' || val == null ? [] : [val]);
  if (!key || !targets.length) return [...rows];
  const any = key.toLowerCase() === 'any';
  return rows.filter((r) => {
    if (!isRecord(r)) return targets.some((t) => compare(r, '=', t));
    if (any) return Object.values(r).some((v) => targets.some((t) => compare(v, '=', t)));
    return key in r && targets.some((t) => compare(r[key], '=', t));
  });
} };
// max, min and average: of a list, or of one field of a table. (max and min also take plain numbers: max(lives - 1, 0).)
// They never guess: words, an empty list or a field that isn't there is a message saying so. A blank item is skipped.
//   args: the values. name: what the student called the list, for the messages
const EACH = { max: ['biggest', '(lives - 1, 0)'], min: ['smallest', '(score, 100)'], average: ['average', null] };
function numbersOf(fn, args, name) {
  const [list, field] = args, [what, two] = EACH[fn], called = name || 'The list';
  const forms = `${fn}(scores), or a table and a field: ${fn}(trials, "time")`;
  if (!Array.isArray(list)) {
    if (two && args.length > 1) return args.map((v) => needNum(v));
    throw new ExprError(`${fn}() needs a list, like ${forms}${two ? `. Or numbers to choose from: ${fn}${two}` : ''}`);
  }
  if (args.length > 2) throw new ExprError(`${fn}() takes one list, like ${forms}`);
  const table = list.some(isRecord);
  if (table && args.length === 1) throw new ExprError(`${called} is a table, so say which field to use: ${fn}(${name || 'trials'}, "${Object.keys(list.find(isRecord))[0]}")`);
  if (!table && list.length && args.length === 2) throw new ExprError(`${called} is a list, so it has no fields. Use ${fn}(${name || 'scores'})`);
  const values = table ? list.map((r) => fieldOf(r, fmt(field), 'This')) : list;
  const numbers = values.filter((v) => v !== null && (typeof v !== 'string' || v.trim() !== '')).map((v) => {
    const n = typeof v === 'number' || typeof v === 'string' ? Number(v) : NaN; // "8", as typed in a Text input, is 8
    if (!Number.isFinite(n)) throw new ExprError(`${fn}() needs numbers, but ${called} has ${typeof v === 'string' ? `"${v}"` : 'something else'} in it`);
    return n;
  });
  if (!numbers.length && list.length) throw new ExprError(`${called} has only blanks${table ? ` in ${fmt(field)}` : ''}, so it has no ${what}${fn === 'average' ? '' : ' number'}.`);
  if (!numbers.length) throw new ExprError(`${called} is empty, so it has no ${what}${fn === 'average' ? '' : ' number'}.${name ? ` Check that count(${name}) > 0 first.` : ''}`);
  return numbers;
}
// round(2.6) is 3. round(5.333, 1) is 5.3: how many decimal places to keep
function roundTo(x, places = 0) {
  if (!Number.isInteger(needNum(places)) || places < 0 || places > 10) throw new ExprError('round() keeps 0 to 10 decimal places, like round(price, 2)');
  const text = String(needNum(x));
  if (!places || text.includes('e')) return Math.round(x * 10 ** places) / 10 ** places;
  return Number(`${Math.round(Number(`${text}e${places}`))}e-${places}`); // by moving the point, as 1.005 * 100 isn't quite 100.5
}
// Added after apps were already made, so an app's own function with one of these names is still the one it uses
const NEW_NAMES = new Set(['average', 'asMoney', 'asDate', 'daysBetween', 'addDays', 'addWorkingDays']);

// A YYYY-MM-DD date as a count of days, so that sums go by the calendar and a day the clocks change is still one day. A blank is null
const DAY = 86400000;
function dayNumber(value, fn) {
  const text = fmt(value).trim();
  if (!text) return null;
  const [, y, m, d] = (/^(\d{4})-(\d{2})-(\d{2})$/.exec(text) || []).map(Number);
  const ms = Date.UTC(y, m - 1, d);
  if (!y || new Date(ms).getUTCMonth() !== m - 1 || new Date(ms).getUTCDate() !== d) throw new ExprError(`${fn}() needs a YYYY-MM-DD date, like today() or "2027-01-05", but this is "${text}"`);
  return ms / DAY;
}
// daysBetween("2027-01-05", "2027-01-12") is 7, and below 0 when the second date is earlier
export function daysBetween(start, end) {
  const a = dayNumber(start, 'daysBetween'), b = dayNumber(end, 'daysBetween');
  return a === null || b === null ? null : b - a;
}
// addDays("2027-01-05", 7) is 2027-01-12. addDays(date, -7) is a week before
export function addDays(date, days) {
  const from = dayNumber(date, 'addDays'), n = needNum(days);
  if (!Number.isInteger(n)) throw new ExprError(`addDays() needs a whole number of days, but this is ${fmt(n)}. Use round(...) on it first.`);
  if (from === null) return '';
  const to = new Date((from + n) * DAY);
  if (!(to.getUTCFullYear() >= 1000 && to.getUTCFullYear() <= 9999)) throw new ExprError(`addDays() can't go as far as ${fmt(n)} days from ${fmt(date)}`);
  return to.toISOString().slice(0, 10);
}

// addWorkingDays("2027-01-22", 3) is 2027-01-27, as Saturday and Sunday don't count. Counting starts the day after, or the
// day before when days is below 0. off: dates to skip as well, a list of them or a table and its column of dates
const MOST_WORKING_DAYS = 10000; // about 38 years, so a slip in a number doesn't keep the app counting
export function addWorkingDays(date, days, off = [], field) {
  const fn = 'addWorkingDays', from = dayNumber(date, fn), n = needNum(days);
  if (!Number.isInteger(n)) throw new ExprError(`addWorkingDays() needs a whole number of days, but this is ${fmt(n)}. Use round(...) on it first.`);
  if (Math.abs(n) > MOST_WORKING_DAYS) throw new ExprError(`addWorkingDays() counts up to ${MOST_WORKING_DAYS} days, but this is ${fmt(n)}.`);
  if (!Array.isArray(off)) throw new ExprError('The dates to skip in addWorkingDays() are a list, or a table and its column of dates: addWorkingDays(today(), 10, daysOff, "date")');
  const table = off.find(isRecord);
  if (table && field === undefined) throw new ExprError(`The dates to skip are in a table, so say which column has them: addWorkingDays(today(), 10, daysOff, "${Object.keys(table)[0]}")`);
  const skip = new Set(off.map((x) => dayNumber(isRecord(x) ? fieldOf(x, fmt(field), 'This') : x, fn))); // a blank is null, which no day is
  if (from === null) return '';
  const step = n < 0 ? -1 : 1, weekend = (day) => (((day + 3) % 7) + 7) % 7 > 4; // day 0, 1 January 1970, was a Thursday
  let at = from;
  for (let left = Math.abs(n); left > 0;) { at += step; if (!weekend(at) && !skip.has(at)) left--; }
  return addDays(date, at - from);
}

// asMoney(1739.2) is $1,739.20: always two decimal places. A blank number stays blank
export function asMoney(x, sign = '$') {
  if (x === null || x === '') return '';
  const [whole, cents] = Math.abs(roundTo(x, 2)).toFixed(2).split('.');
  return `${roundTo(x, 2) < 0 ? '-' : ''}${fmt(sign)}${whole.replace(/\B(?=(\d{3})+$)/g, ',')}.${cents}`;
}
// asDate("2027-01-05") is 5 January 2027. The month is a word, as 5/1 is a different day in different countries
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function asDate(value, size = 'long') {
  const text = fmt(value).trim();
  if (!text) return '';
  if (size !== 'long' && size !== 'short') throw new ExprError('asDate() is "long" or "short", like asDate(today(), "short")');
  const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) || [];
  if (!year || !MONTHS[month - 1] || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) throw new ExprError(`asDate() needs a YYYY-MM-DD date, like today() or "2027-01-05", but this is "${text}"`);
  return size === 'short' ? `${Number(day)} ${MONTHS[month - 1].slice(0, 3)}` : `${Number(day)} ${MONTHS[month - 1]} ${year}`;
}

// Construct names, so code copied from a Construct tutorial still works
FUNCS.uppercase = FUNCS.upper;
FUNCS.lowercase = FUNCS.lower;
// Inside a loop: item (For each item in a list), row (For each row in a table), index (its position from 0; Repeat
// counts with it). Fixed names, decided 13 Dec 2026 (Matthew); LoopItem / LoopIndex / ClickedItem / ClickedIndex
// still work but aren't offered.
export const LOOP_WORDS = ['item', 'row', 'index'];
export const LOOP_NAMES = [...LOOP_WORDS, 'LoopIndex', 'LoopItem', 'ClickedIndex', 'ClickedItem'];
// app-wide collections of pictures and sounds by name (Pictures.heart, Sounds[Choice]); an app's own variable or
// object with one of these names comes first
export const COLLECTIONS = { Pictures: 'picture', Sounds: 'sound' };
const isCollection = (name, owns) => Object.hasOwn(COLLECTIONS, name) && !owns(name);

// songs[2]: a position in a list or table, from 0 (like item(songs, 2)). what = how to name it in a message (songs, or "the list")
export function atPosition(list, i, what = 'the list') {
  if (!Array.isArray(list)) throw new ExprError(`[ ] picks an item from a list or a row from a table, but ${what} isn't one`);
  if (typeof i !== 'number' || !Number.isInteger(i)) throw new ExprError(`Put a whole number inside [ ], like ${what}[0] (0 is the first)`);
  if (i < 0 || i >= list.length) {
    const n = list.length;
    throw new ExprError(n
      ? `${what} has ${n} item${n === 1 ? '' : 's'}, so there is no ${what}[${i}]. Positions start at 0: the first is ${what}[0], the last is ${what}[${n - 1}].`
      : `${what} is empty, so there is no ${what}[${i}]`);
  }
  return list[i];
}
export const FUNCTION_NAMES = () => [...Object.keys(FUNCS), 'round', 'min', 'max', 'random', 'sum', 'average', 'today', 'time', 'minutesBetween', 'daysBetween', 'daysAgo', 'addDays', 'addWorkingDays', 'weekday', 'asMoney', 'asDate', 'if'];

// env = { getVar(name), getProp(obj, prop), random(), call?(name, values) }   call: the app's own functions (core/functions.js)
//   hasFunction?(name): the app has its own function with this name
//   owns?(name): the app has its own variable or object with this name (so Pictures.x is that, not a picture)
//   asset?(kind, name): checks a picture or sound name ('picture' / 'sound') and gives the value to use
export function evaluate(n, env) {
  const ev = (x) => evaluate(x, env);
  const owns = env.owns || (() => false);
  const asset = (coll, name) => (env.asset ? env.asset(COLLECTIONS[coll], name) : name);
  switch (n.k) {
    case 'num': case 'str': case 'bool': return n.v;
    case 'list': return n.items.map(ev);
    case 'var':
      if (isCollection(n.name, owns)) throw new ExprError(`${n.name} holds the app's ${COLLECTIONS[n.name]}s: pick one, like ${n.name === 'Pictures' ? 'Pictures.heart' : 'Sounds.win'} or ${n.name}[Choice]`);
      return env.getVar(n.name);
    case 'prop':
      if (isCollection(n.obj, owns)) return asset(n.obj, n.prop);
      return env.getProp(n.obj, n.prop);
    case 'index': {
      if (n.e.k === 'var' && isCollection(n.e.name, owns)) return asset(n.e.name, fmt(ev(n.i)));
      return atPosition(ev(n.e), ev(n.i), n.e.k === 'var' ? n.e.name : n.e.k === 'prop' ? `${n.e.obj}.${n.e.prop}` : 'the list');
    }
    case 'field': return fieldOf(ev(n.e), n.name);
    case 'neg': return -needNum(ev(n.e));
    case 'cmp': return compare(ev(n.l), n.op, ev(n.r));
    case 'truth': {
      const v = ev(n.e);
      if (typeof v === 'boolean') return v;
      throw new ExprError(`if() needs a test, or something that is true or false, but this is ${v === null || v === '' ? 'blank' : typeof v === 'string' ? `"${v}"` : isRecord(v) ? 'a row' : fmt(v)}. Compare it with something, like if(score > 0, "Win", "Keep going")`);
    }
    case 'logic': return n.op === 'and' ? (ev(n.l) && ev(n.r)) : (ev(n.l) || ev(n.r));
    case 'if': return ev(n.cond) ? ev(n.yes) : ev(n.no); // only the chosen side is worked out
    case 'bin': {
      const a = ev(n.l), b = ev(n.r);
      if (n.op === '&') return fmt(a) + fmt(b);
      needNum(a, n.op === '+'); needNum(b, n.op === '+');
      switch (n.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': if (b === 0) throw new ExprError("Can't divide by zero"); return a / b;
        case '%': if (b === 0) throw new ExprError("Can't divide by zero"); return a % b;
      }
      break;
    }
    case 'call': {
      if (NEW_NAMES.has(n.name) && env.hasFunction?.(n.name)) return env.call(n.name, n.args.map(ev));
      if (Object.hasOwn(EACH, n.name)) {
        const numbers = numbersOf(n.name, n.args.map(ev), n.args[0]?.k === 'var' ? n.args[0].name : '');
        if (n.name === 'average') return numbers.reduce((a, x) => a + x, 0) / numbers.length;
        return numbers.reduce((a, x) => (n.name === 'max' ? x > a : x < a) ? x : a);
      }
      if (n.name === 'round') {
        if (n.args.length !== 1 && n.args.length !== 2) throw new ExprError('round() needs a number, or a number and how many decimal places: round(2.6) or round(price, 2)');
        return roundTo(...n.args.map(ev));
      }
      if (n.name === 'asMoney') {
        if (n.args.length !== 1 && n.args.length !== 2) throw new ExprError('asMoney() needs a number, or a number and a money sign: asMoney(total) or asMoney(total, "€")');
        return asMoney(...n.args.map(ev));
      }
      if (n.name === 'asDate') {
        if (n.args.length !== 1 && n.args.length !== 2) throw new ExprError('asDate() needs a date, and can take "short": asDate(today()) or asDate(today(), "short")');
        return asDate(...n.args.map(ev));
      }
      if (n.name === 'random') {
        // random(n): 0 up to n - 1. random(a, b): a whole number from a to b, both included (random(1, 6) is a dice roll)
        if (n.args.length === 1) return Math.floor(env.random() * needNum(ev(n.args[0])));
        if (n.args.length !== 2) throw new ExprError('random() needs 1 or 2 values: random(6) or random(1, 6)');
        let lo = Math.ceil(needNum(ev(n.args[0]))), hi = Math.floor(needNum(ev(n.args[1])));
        if (lo > hi) [lo, hi] = [hi, lo];
        return lo + Math.floor(env.random() * (hi - lo + 1));
      }
      if (n.name === 'sum') {
        if (n.args.length !== 1 && n.args.length !== 2) throw new ExprError('sum() needs a list, or a table and a field name: sum(scores) or sum(expenses, "amount")');
        const list = needList(ev(n.args[0]), 'sum');
        if (n.args.length === 1) return list.reduce((a, x) => a + (Number(x) || 0), 0);
        const key = fmt(ev(n.args[1]));
        return list.reduce((a, r) => a + (isRecord(r) ? (Number(r[key]) || 0) : 0), 0);
      }
      if (n.name === 'today' || n.name === 'time') {
        if (n.args.length !== 0) throw new ExprError(`${n.name}() takes no values — write ${n.name}()`);
        const d = env.now ? env.now() : new Date();
        const pad = (x) => String(x).padStart(2, '0');
        return n.name === 'today'
          ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
          : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
      if (n.name === 'daysAgo') {
        if (n.args.length !== 1) throw new ExprError('daysAgo() needs 1 number, e.g. daysAgo(7)');
        const days = Math.trunc(needNum(ev(n.args[0])));
        const d = env.now ? env.now() : new Date();
        const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() - days);
        const pad = (x) => String(x).padStart(2, '0');
        return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
      }
      if (n.name === 'daysBetween' || n.name === 'addDays') {
        const both = n.name === 'daysBetween';
        if (n.args.length !== 2) throw new ExprError(both ? 'daysBetween() needs two dates, the start first: daysBetween(row.due, today())' : 'addDays() needs a date and how many days: addDays(today(), 7)');
        return (both ? daysBetween : addDays)(...n.args.map(ev));
      }
      if (n.name === 'addWorkingDays') {
        if (n.args.length < 2 || n.args.length > 4) throw new ExprError('addWorkingDays() needs a date and how many days, and can take a table of dates to skip: addWorkingDays(today(), 10) or addWorkingDays(today(), 10, daysOff, "date")');
        return addWorkingDays(...n.args.map(ev));
      }
      if (n.name === 'weekday') {
        if (n.args.length !== 1) throw new ExprError('weekday() needs a date like today() or "2026-12-16"');
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fmt(ev(n.args[0])).trim());
        if (!m) throw new ExprError('weekday() needs a YYYY-MM-DD date, like today() or "2026-12-16"');
        const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        return ((dt.getDay() + 6) % 7) + 1;
      }
      if (n.name === 'minutesBetween') {
        if (n.args.length !== 2) throw new ExprError('minutesBetween() needs two times, e.g. minutesBetween("09:15", time())');
        const s1 = fmt(ev(n.args[0])).trim(), s2 = fmt(ev(n.args[1])).trim();
        const parseTM = (s) => {
          let m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
          if (m) return { kind: 'time', min: Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(m[3]) / 60 : 0) };
          m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
          if (m) return { kind: 'date', ms: new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)).getTime() };
          throw new ExprError(`"${s}" isn't a time or date. Use "HH:MM" or "YYYY-MM-DD HH:MM".`);
        };
        const a = parseTM(s1), b = parseTM(s2);
        if (a.kind === 'time' && b.kind === 'time') return Math.round((b.min - a.min) * 10) / 10;
        const d = env.now ? env.now() : new Date();
        const toMs = (p) => (p.kind === 'date' ? p.ms : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, Math.round(p.min * 60)).getTime());
        return Math.round(((toMs(b) - toMs(a)) / 60000) * 10) / 10;
      }
      const fn = FUNCS[n.name];
      if (!fn && env.call) return env.call(n.name, n.args.map(ev)); // one of the app's functions: Total(price, qty)
      if (!fn) throw new ExprError(`There's no function called "${n.name}"`);
      if (n.args.length !== fn.n) throw new ExprError(`${n.name}() needs ${fn.n} value${fn.n > 1 ? 's' : ''}`);
      return fn.f(...n.args.map(ev));
    }
  }
  throw new ExprError('Unknown expression');
}

// Static check for the editor: parse errors and unknown names, without running.
// scope = { vars: Set<string>, objects: Map<string, Set<string>>, functions?: Map<name, [param]> }
export function check(src, scope) {
  const checkField = (name) => {
    if (!scope.fields || scope.fields.has(name)) return;
    const lower = [...scope.fields].find((f) => f.toLowerCase() === name.toLowerCase());
    throw new ExprError(lower ? `Use .${lower} (small letters), not .${name}` : scope.fields.size ? `No table has a field called "${name}".${meant(name, scope.fields)}` : `"${name}" would be a field of a table, but there are no tables yet`);
  };
  const owns = (name) => scope.vars.has(name) || scope.objects.has(name);
  const checkAsset = (coll, name) => {
    const kind = COLLECTIONS[coll], names = scope[kind === 'picture' ? 'pictures' : 'sounds'];
    if (names && !names.includes(name)) throw new ExprError(`There's no ${kind} called "${name}".${meant(name, names)}`);
  };
  try {
    const ast = parse(String(src ?? ''));
    (function walk(n) {
      switch (n.k) {
        case 'index':
          if (n.e.k === 'var' && isCollection(n.e.name, owns)) { if (n.i.k === 'str') checkAsset(n.e.name, n.i.v); walk(n.i); break; }
          if (n.i.k === 'str') throw new ExprError('Put a position number inside [ ], like songs[0] (0 is the first)');
          walk(n.e); walk(n.i);
          break;
        case 'list': n.items.forEach(walk); break;
        case 'var':
          if (isCollection(n.name, owns)) throw new ExprError(`${n.name} holds the app's ${COLLECTIONS[n.name]}s: pick one, like ${n.name === 'Pictures' ? 'Pictures.heart' : 'Sounds.win'} or ${n.name}[Choice]`);
          if (!scope.vars.has(n.name) && !LOOP_NAMES.includes(n.name)) {
            if (scope.objects.has(n.name)) throw new ExprError(`${n.name} is an object, not a variable: use one of its properties, like ${n.name}.text`);
            throw new ExprError(`There's no variable called "${n.name}".${meant(n.name, [...scope.vars, ...LOOP_WORDS])}`);
          }
          break;
        case 'prop': {
          if (isCollection(n.obj, owns)) { checkAsset(n.obj, n.prop); break; }
          if (n.obj === 'Screen' && !owns('Screen')) {
            if (n.prop !== 'background') throw new ExprError(`Screen has one property a formula can read: Screen.background`);
            break;
          }
          if (n.obj === 'Key' && !owns('Key')) {
            if (n.prop !== 'last') throw new ExprError('Key has one property a formula can read: Key.last');
            break;
          }
          if (n.obj === 'Pointer' && !owns('Pointer')) {
            if (n.prop !== 'x' && n.prop !== 'y') throw new ExprError('Pointer has: Pointer.x and Pointer.y');
            break;
          }
          if (n.obj === 'Dialog' && !owns('Dialog')) {
            if (n.prop !== 'value' && n.prop !== 'tag') throw new ExprError('Dialog has: Dialog.value and Dialog.tag');
            break;
          }
          const props = scope.objects.get(n.obj);
          if (!props && (scope.vars.has(n.obj) || LOOP_NAMES.includes(n.obj))) { checkField(n.prop); break; } // a row of a table: LoopItem.artist
          if (!props) throw new ExprError(`There's no object called "${n.obj}" on this screen.${meant(n.obj, [...scope.objects.keys(), ...scope.vars])}`);
          if (!props.has(n.prop)) {
            const lower = [...props].find((p) => p.toLowerCase() === n.prop.toLowerCase());
            throw new ExprError(lower ? `Use ${n.obj}.${lower}${/^[a-z]/.test(lower) ? ' (small letters)' : ''}, not ${n.obj}.${n.prop}` : `${n.obj} has no property "${n.prop}".${meant(n.prop, props)}`);
          }
          if (scope.inside?.[n.prop]) throw new ExprError(`${n.obj}.${n.prop} is a behaviour: use one of its values, like ${n.obj}.${n.prop}.${scope.inside[n.prop][0]}`);
          break;
        }
        case 'neg': walk(n.e); break;
        case 'truth': // a variable that starts as a number or words isn't a test, so say so before the app runs
          walk(n.e);
          if (n.e.k === 'var' && scope.vars.has(n.e.name) && !scope.params?.has(n.e.name) && typeof scope.start?.vars?.[n.e.name] !== 'boolean') throw new ExprError(`if() needs a test first, and ${n.e.name} doesn't start as true or false. Compare it with something, like if(${n.e.name} > 0, "Yes", "No")`);
          break;
        case 'cmp': case 'logic': walk(n.l); walk(n.r); break;
        case 'if': {
          walk(n.cond); walk(n.yes); walk(n.no);
          if (n.yes.k !== n.no.k && ['num', 'str'].includes(n.yes.k) && ['num', 'str'].includes(n.no.k)) {
            throw new ExprError('Both choices in if() should be the same kind: both text or both numbers');
          }
          break;
        }
        case 'bin': walk(n.l); walk(n.r); break;
        case 'field':
          if (n.e.k === 'prop' && scope.inside?.[n.e.prop] && scope.objects.get(n.e.obj)?.has(n.e.prop)) { // Card.Draggable.enabled
            const has = scope.inside[n.e.prop];
            if (!has.includes(n.name)) throw new ExprError(`${n.e.obj}.${n.e.prop} has no "${n.name}". It has: ${has.join(', ')}`);
            break;
          }
          walk(n.e); if (!(n.e.k === 'prop' && n.e.obj === 'Model' && n.e.prop === 'scores')) checkField(n.name); break;
        case 'call': {
          if (scope.codes?.has(n.name)) throw new ExprError(`${n.name} is code, so its answer comes a moment later. Run it as an action, then use ${n.name}.result under "${n.name} finished"`);
          const own = scope.functions?.get(n.name);
          if (own && n.args.length !== own.length) throw new ExprError(`${n.name}() needs ${own.length} value${own.length === 1 ? '' : 's'}${own.length ? ` (${own.join(', ')})` : ''}`);
          if (!own && !FUNCTION_NAMES().includes(n.name)) throw new ExprError(`There's no function called "${n.name}".${meant(n.name, [...(scope.functions?.keys() || []), ...FUNCTION_NAMES()])}`);
          n.args.forEach(walk);
          break;
        }
      }
    })(ast);
    return null;
  } catch (e) {
    if (e instanceof ExprError) return e.message;
    throw e;
  }
}

// Help for the "Find expressions" browser: [signature, what it does, example]
export const FUNCTION_HELP = {
  if:     ['if(test, yes, no)', 'Use one value or another, depending on a test.', 'if(score ≥ 10, "Win!", "Keep going")'],
  random: ['random(n) or random(a, b)', 'A random whole number: random(n) from 0 up to n - 1; random(a, b) from a to b, both included.', 'random(1, 6)   (a dice roll)'],
  round:  ['round(x) or round(x, places)', 'Rounds to the nearest whole number, or keeps that many decimal places.', 'round(5.333, 1)  gives 5.3'],
  floor:  ['floor(x)', 'Rounds down.', 'floor(2.6)  gives 2'],
  ceil:   ['ceil(x)', 'Rounds up.', 'ceil(2.1)  gives 3'],
  abs:    ['abs(x)', 'Removes a minus sign.', 'abs(-5)  gives 5'],
  min:    ['min(list), min(table, "field") or min(a, b)', 'The smallest number in a list or in one field of a table, or the smaller of two numbers.', 'min(Times)   min(score, 100)'],
  max:    ['max(list), max(table, "field") or max(a, b)', 'The biggest number in a list or in one field of a table, or the bigger of two numbers.', 'max(scores)   max(lives - 1, 0)'],
  int:    ['int(text)', 'Turns text into a whole number (for maths with typed input).', 'int(Age.text) + 1'],
  float:  ['float(text)', 'Turns text into a number that can have decimals.', 'float(Price.text) * 2'],
  str:    ['str(x)', 'Turns a number into text.', 'str(score)'],
  len:    ['len(text)', 'How many characters are in some text.', 'len(Name.text)'],
  upper:  ['upper(text)', 'Text in CAPITALS. (uppercase() also works.)', 'upper(Name.text)'],
  count:  ['count(list)', 'How many items are in a list, or rows in a table.', 'count(journal)'],
  item:   ['item(list, n)', 'The older way to write list[n]: item(songs, 0) is songs[0]. Still works; not shown in Find expressions.', 'item(songs, 0).artist'],
  join:   ['join(list, between)', 'All the items as one piece of text.', 'join(chores, ", ")'],
  split:  ['split(text, between)', 'Splits text into a list wherever the separator appears.', 'split("a, b, c", ",")'],
  indexOf: ['indexOf(list, value)', 'Position (from 0) of value in a list or row in a table, or -1 if not found.', 'indexOf(tasks, Cards.clickedItem)'],
  lower:  ['lower(text)', 'Text in lower case. (lowercase() also works.)', 'lower(Name.text)'],
  contains: ['contains(text, part)', 'true if the text has the part in it (capitals count).', 'contains(lower(row.title), lower(Search.text))'],
  find:     ['find(table, "field", value)', 'The first row in a table whose field matches value.', 'find(songs, "title", "Ode").bpm'],
  filter:   ['filter(table, "field", value)', 'All rows whose field matches value (or any value in a list; use "any" for all fields).', 'count(filter(recipes, "cuisine", ["Korean", "Japanese"]))'],
  uppercase: ['uppercase(text)', 'Same as upper().', 'uppercase(Name.text)'],
  lowercase: ['lowercase(text)', 'Same as lower().', 'lowercase(Name.text)'],
  today:     ['today()', 'Today\u2019s date as YYYY-MM-DD.', 'today()'],
  time:      ['time()', 'The current 24-hour time as HH:MM.', 'time()'],
  minutesBetween: ['minutesBetween(start, end)', 'Minutes from start to end ("HH:MM" or "YYYY-MM-DD HH:MM").', 'minutesBetween(row.exitTime, time())'],
  daysAgo:   ['daysAgo(n)', 'The YYYY-MM-DD date n days before today (0 is today).', 'daysAgo(7)'],
  daysBetween: ['daysBetween(start, end)', 'Days from one YYYY-MM-DD date to another. Below 0 if the end is earlier, and blank if either is blank.', 'max(0, daysBetween(row.due, today()))'],
  addDays:   ['addDays(date, n)', 'The YYYY-MM-DD date n days after a date, or before it if n is below 0.', 'addDays(today(), 7)'],
  addWorkingDays: ['addWorkingDays(date, n) or addWorkingDays(date, n, table, "field")', 'The YYYY-MM-DD date n working days after a date, skipping Saturdays, Sundays and any dates in a table, such as holidays. Counting starts the next day.', 'addWorkingDays(today(), 10, daysOff, "date")'],
  distance:  ['distance(lat1, lon1, lat2, lon2)', 'How far apart two places are, in kilometres.', 'round(distance(Location.lat, Location.lon, row.lat, row.lon), 1)'],
  weekday:   ['weekday(date)', 'Day of the week for a YYYY-MM-DD date: 1 is Monday, 7 is Sunday.', 'daysAgo(weekday(today()) - 1)'],
  asMoney:   ['asMoney(x) or asMoney(x, sign)', 'A number written as money, with its own $ sign and two decimal places.', 'asMoney(739.2)  gives $739.20'],
  asDate:    ['asDate(date) or asDate(date, "short")', 'A YYYY-MM-DD date written in words, or without the year if it\u2019s "short".', 'asDate("2027-01-05")  gives 5 January 2027'],
  average:   ['average(list) or average(table, "field")', 'All the numbers in a list, or in one field of a table, added up and divided by how many there are.', 'round(average(trials, "time"), 2)'],
  sum:       ['sum(list) or sum(table, "field")', 'Adds up all numbers in a list, or in one field of a table.', 'sum(expenses, "amount")'],
};
// still work but aren't taught or offered (Matthew, 13 Dec 2026: songs[0] is the one way to write a position)
export const NOT_OFFERED = new Set(['item']);
export const OPERATOR_HELP = [
  ['[ ]', 'A position in a list, or a row of a table: the first is 0', 'songs[0].title   journal[count(journal) - 1]'],
  ['{ }', 'Inside text: works out what\u2019s in the brackets and puts it in', '"Hi {Name.text}, you have {score} points"'],
  ['&', 'Joins pieces of text', '"Hi " & Name.text'],
  ['+  -', 'Add, subtract (numbers only)', 'score + 1'],
  ['*  /', 'Multiply, divide', 'price * 2'],
  ['%', 'Remainder after dividing', 'n % 2  is 0 for even numbers'],
  ['( )', 'Work this part out first', '(goal - minutes) & " to go"'],
];

// Text with {…} in it: the words stay text, the { } are marks, and what's inside is coloured (and renamed) like any
// other value. The pieces join back to exactly what was typed.
function strPieces(t) {
  if (!/[{}]/.test(t)) return [['str', t]];
  const out = [];
  let buf = '', i = 0;
  while (i < t.length) {
    const ch = t[i];
    if ((ch === '{' || ch === '}') && t[i + 1] === ch) { buf += ch + ch; i += 2; continue; }
    if (ch === '{') {
      const after = afterBrace(t, i), end = after < 0 ? t.indexOf('}', i + 1) : after - 1;
      if (end < 0) { buf += t.slice(i); break; }
      if (buf) out.push(['str', buf]);
      buf = '';
      out.push(['op', '{'], ...highlight(t.slice(i + 1, end)), ['op', '}']);
      i = end + 1; continue;
    }
    buf += ch; i++;
  }
  if (buf) out.push(['str', buf]);
  return out;
}
// Just past the quote that closes the text starting at i; -1 while it isn't finished
function textEnd(src, i) {
  let j = i + 1;
  while (j < src.length && !QUOTES.has(src[j])) {
    if ((src[j] === '{' || src[j] === '}') && src[j + 1] === src[j]) j += 2;
    else if (src[j] === '{') { j = afterBrace(src, j); if (j < 0) return -1; }
    else j++;
  }
  return j < src.length ? j + 1 : -1;
}
// Split text into coloured pieces for the editor. Never throws, so it works while the student is mid-typing.
// kinds: str, num, op, fn, name, plain
export function highlight(src) {
  const out = [];
  const re = /("[^"“”]*["“”]?|[“”][^"“”]*["“”]?)|(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?)|(==|!=|<=|>=|[&+\-*/%=<>≠≤≥(),[\]])|(\s+|.)/gu;
  let m;
  while ((m = re.exec(src))) {
    if (m[1] !== undefined) {
      const end = textEnd(src, m.index); // the quotes around a {…} may have more quotes inside it
      out.push(...strPieces(end < 0 ? m[1] : src.slice(m.index, end)));
      if (end > 0) re.lastIndex = end;
    }
    else if (m[2] !== undefined) out.push(['num', m[2]]);
    else if (m[3] !== undefined) out.push([/^\s*\(/.test(src.slice(re.lastIndex)) ? 'fn' : (m[3] === 'true' || m[3] === 'false' ? 'num' : (m[3] === 'and' || m[3] === 'or' ? 'op' : 'name')), m[3]]);
    else if (m[4] !== undefined) out.push(['op', m[4]]);
    else out.push(['plain', m[5]]);
  }
  return out;
}
