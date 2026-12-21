// Apps saved before App Builder counted positions from 0 (project version 1) are converted when they open (version 2).
// Decided 13 Dec 2026 (Matthew): teach counting from 0, as Python, JavaScript, MakeCode and Construct do.
// Plan: Project doc claude/zero-based-migration-plan.md.
//
//   Converted:   a number in a position box (Remove item 2 → item 1), and item(L, n), now written as L[n] (the one
//                way taught, Matthew 13 Dec 2026): item(L, 2) → L[1], item(L, count(L)) → L[count(L) - 1],
//                item(Songs, ClickedIndex).title → Songs[ClickedIndex].title
//   Unchanged:   ClickedIndex and LoopIndex used as positions (item(Songs, ClickedIndex), Remove row LoopIndex):
//                both sides now count from 0
//   Renamed:     ClickedItem / ClickedIndex in an "An item in View is clicked" event (and its sub-events) become
//                View.clickedItem / View.clickedIndex: the clicked item belongs to its list (Matthew 13 Dec 2026:
//                clear which list, works with two lists). In a function they stay as they are (still work).
//                LoopItem becomes item (For each item), row (For each row) or index (Repeat), from the nearest loop;
//                LoopIndex becomes index (Matthew 13 Dec 2026). A variable, object or parameter already called item,
//                row or index is renamed first (item2 …), since those names are now the loop's.
//   Flagged:     what can't be known: ClickedIndex or LoopIndex shown or used in sums ("Song {LoopIndex}",
//                LoopIndex * 50, kept in a variable), a position worked out some other way (Remove item n), and
//                LoopItem inside a Repeat (it counted 1, 2, 3; now 0, 1, 2). The block gets positionCheck: true and
//                the event sheet shows an amber note until the student says it's right. Nothing flagged is changed.
import { CONDITIONS, ACTIONS } from './catalog.js';
import { parse, ExprError, LOOP_WORDS } from '../../../event-core/expr.js';
import { renameVariable, renameObject, renameParam } from './rename.js';

export const POSITIONS_FROM = 2; // the project version that counts from 0
const POSITION_PARAMS = { listRemoveAt: 'index', listSet: 'index', tableSet: 'index', tableRemove: 'index' };
const QUOTES = new Set(['"', '“', '”']);
const INDEX_NAMES = new Set(['LoopIndex', 'ClickedIndex']);

// What a position is counted from: const (a plain number), one (count(L): the last when counting from 1),
// auto (LoopIndex, ClickedIndex: they switch too), unknown
function kindOf(n) {
  switch (n.k) {
    case 'num': return 'const';
    case 'neg': return kindOf(n.e) === 'const' ? 'const' : 'unknown';
    case 'call': return n.name === 'count' ? 'one' : 'unknown';
    case 'var': return INDEX_NAMES.has(n.name) ? 'auto' : 'unknown';
    case 'prop': return n.prop === 'clickedIndex' ? 'auto' : 'unknown';
    case 'bin': {
      const a = kindOf(n.l), b = kindOf(n.r);
      if (n.op === '+' || n.op === '-') {
        if (b === 'const') return a;
        if (n.op === '+' && a === 'const') return b;
        return 'unknown';
      }
      return a === 'const' && b === 'const' && n.op !== '&' ? 'const' : 'unknown';
    }
  }
  return 'unknown';
}
function positionKind(src) {
  if (!String(src).trim()) return 'empty';
  try { return kindOf(parse(String(src))); } catch (e) { if (e instanceof ExprError) return 'unknown'; throw e; }
}
// one less: "2" → "1", "count(L)" → "count(L) - 1", "count(L) - 1" → "count(L) - 2", "count(L) + 1" → "count(L)"
function oneLess(src) {
  const lead = src.match(/^\s*/)[0], trail = src.match(/\s*$/)[0], body = src.trim();
  if (/^\d+$/.test(body)) return lead + String(Number(body) - 1) + trail;
  const m = body.match(/^(.*\S)\s*([+-])\s*(\d+)$/s);
  if (m && positionKind(m[1]) !== 'unknown') {
    const v = (m[2] === '+' ? 1 : -1) * Number(m[3]) - 1;
    return lead + (v === 0 ? m[1] : `${m[1]} ${v > 0 ? '+' : '-'} ${Math.abs(v)}`) + trail;
  }
  return `${lead}${body} - 1${trail}`;
}

// A position: converted when it can be, else flagged (and any item(...) inside it still converted)
function convertPosition(src, found) {
  const kind = positionKind(src);
  if (kind === 'empty') return src;
  if (kind === 'auto') return convertExpr(src, found, true); // right as it is (ClickedIndex may be renamed)
  if (kind === 'const' || kind === 'one') return oneLess(src);
  found.check = true;
  return convertExpr(src, found);
}

// the end of text in quotes that starts at i (the tokenizer's rule: any quote ends it); {…} parts are code
function stringEnd(src, i) {
  let j = i + 1;
  while (j < src.length && !QUOTES.has(src[j])) j++;
  return j; // the closing quote, or src.length
}
// split "a, b" at top-level commas, stepping over brackets and text
function splitArgs(s) {
  const out = []; let depth = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (QUOTES.has(c)) { i = stringEnd(s, i); continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === ',' && depth === 0) { out.push(s.slice(start, i)); start = i + 1; }
  }
  out.push(s.slice(start));
  return out;
}
function closing(src, open) { // the ) that matches the ( at open, or -1
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (QUOTES.has(c)) { i = stringEnd(src, i); continue; }
    if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i;
  }
  return -1;
}

// Rewrite a value box: every item(L, n) converted, the {…} parts of text included. found collects
// { check: an index used as a value or a position it can't work out, loopItem: LoopItem used };
// found.target (given): the List or Table whose item-clicked event this is; found.loops (given): the loops around it,
// innermost last ('item', 'row', 'index'). asPosition: the whole value is a position.
export function convertExpr(src, found = {}, asPosition = false) {
  src = String(src ?? '');
  let out = '', i = 0;
  while (i < src.length) {
    const c = src[i];
    if (QUOTES.has(c)) {
      const end = stringEnd(src, i);
      out += c + convertText(src.slice(i + 1, end), found) + (src[end] ?? '');
      i = end + 1; continue;
    }
    if (/[A-Za-z_]/.test(c) && !/[A-Za-z0-9_.]/.test(src[i - 1] || '')) {
      let j = i; while (/[A-Za-z0-9_]/.test(src[j] || '')) j++;
      const name = src.slice(i, j);
      let k = j; while (/\s/.test(src[k] || '')) k++;
      if (name === 'item' && src[k] === '(') {
        const end = closing(src, k);
        if (end > 0) {
          const args = splitArgs(src.slice(k + 1, end));
          if (args.length === 2) {
            const list = convertExpr(args[0], found), at = convertPosition(args[1], found);
            out += /^\s*[A-Za-z_][A-Za-z0-9_]*\s*$/.test(list) ? `${list.trim()}[${at.trim()}]` // item(Songs, 1) → Songs[0]
              : src.slice(i, k + 1) + list + ',' + at + ')'; // item(of something else, …): kept as item()
            i = end + 1; continue;
          }
        }
      }
      if (INDEX_NAMES.has(name) && !asPosition) found.check = true;
      if (name === 'LoopItem') found.loopItem = true;
      const inner = found.loops?.[found.loops.length - 1];
      out += found.target && (name === 'ClickedItem' || name === 'ClickedIndex') ? `${found.target}.clicked${name.slice(7)}`
        : inner && name === 'LoopItem' ? inner // the nearest loop's item, row or Repeat's count
        : inner && name === 'LoopIndex' ? 'index'
        : name;
      i = j; continue;
    }
    out += c; i++;
  }
  return out;
}
// text in quotes: only its {…} parts are code ({{ and }} are a brace in the text)
function convertText(t, found) {
  let out = '', i = 0;
  while (i < t.length) {
    const ch = t[i];
    if ((ch === '{' || ch === '}') && t[i + 1] === ch) { out += ch + ch; i += 2; continue; }
    if (ch === '{') {
      const end = t.indexOf('}', i + 1);
      if (end < 0) { out += t.slice(i); break; }
      out += '{' + convertExpr(t.slice(i + 1, end), found) + '}';
      i = end + 1; continue;
    }
    out += ch; i++;
  }
  return out;
}

// every value box of a block: expr params, a row's field boxes, a call's arguments
function convertItem(item, entry, loops, target) {
  const loop = loops[loops.length - 1] === 'index' ? 'repeat' : loops.length ? 'each' : null;
  const found = { target, loops };
  for (const p of entry?.params || []) {
    if (p.type === 'expr' && typeof item[p.name] === 'string') {
      item[p.name] = POSITION_PARAMS[item.type] === p.name ? convertPosition(item[p.name], found) : convertExpr(item[p.name], found);
    } else if ((p.type === 'fields' || p.type === 'args') && item[p.name]) {
      for (const k of Object.keys(item[p.name])) item[p.name][k] = convertExpr(item[p.name][k], found);
    }
  }
  if (found.check || (found.loopItem && loop === 'repeat')) item.positionCheck = true;
}
const loopWord = (c) => (c.type === 'forEachRow' ? 'row' : CONDITIONS[c.type]?.loop === 'each' ? 'item' : 'index');
function convertEvents(events, loops = [], target = null) {
  for (const ev of events || []) {
    let here = loops, clicked = target;
    for (const c of ev.conds || []) {
      if (CONDITIONS[c.type]?.loop) here = [...loops, loopWord(c)];
      if (c.type === 'onItemClicked' && c.target) clicked = c.target;
    }
    for (const c of ev.conds || []) convertItem(c, CONDITIONS[c.type], here, clicked);
    for (const a of ev.actions || []) convertItem(a, ACTIONS[a.type], here, clicked);
    convertEvents(ev.children, here, clicked);
  }
}

// Convert a project saved before positions counted from 0 (version below 2), in place. Safe to call on any project.
export function countFromZero(p) {
  if ((Number(p.version) || 1) >= POSITIONS_FROM) return p;
  freeLoopWords(p);
  for (const s of p.screens || []) convertEvents(s.events);
  convertEvents(p.allScreens?.events);
  for (const f of p.functions || []) convertEvents(f.events);
  p.version = POSITIONS_FROM;
  return p;
}

// item, row and index are the loop's names now: a variable, object or parameter with one of them is renamed (item2)
function freeLoopWords(p) {
  const taken = () => new Set([...(p.variables || []).map((v) => v.name), ...(p.screens || []).flatMap((s) => (s.objects || []).map((o) => o.name)),
    ...(p.functions || []).flatMap((f) => [f.name, ...(f.params || [])])]);
  const fresh = (w) => { const t = taken(); let n = 2; while (t.has(w + n)) n++; return w + n; };
  for (const w of LOOP_WORDS) {
    if ((p.variables || []).some((v) => v.name === w)) renameVariable(p, w, fresh(w));
    for (const s of p.screens || []) if ((s.objects || []).some((o) => o.name === w)) renameObject(s, w, fresh(w), p);
    for (const f of p.functions || []) if ((f.params || []).includes(w)) renameParam(p, f.name, w, fresh(w));
  }
}

// the blocks of an event that need checking (positionCheck), for the amber note
export const positionChecks = (ev) => [...(ev.conds || []), ...(ev.actions || [])].filter((x) => x.positionCheck);
export function clearPositionChecks(ev) { for (const x of [...(ev.conds || []), ...(ev.actions || [])]) delete x.positionCheck; }
