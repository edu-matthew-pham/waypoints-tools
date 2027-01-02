// Cards you design (2.44.0): anything put inside a Cards object is a part of its card, and every row gets its own copies.
//   text "{row.place}"        what's in { } is worked out for each row, in any words on a card
//   picture: row.photo        and so is a property written with row (item, for a list): inst.fromRow = { picture: 'row.photo' }
//   LikeButton.index, .row    which row a part is on: its place in the table (even when the cards are filtered), and the row
// The app works these out again whenever something changes. What a person or an event did to a part since stays, unless
// its own answer is a new one (a tick stays ticked until that row's column changes).
import { afterBrace, fmt, evaluate, parse, fieldOf, isRecord, check } from '../../../event-core/expr.js';
import { COMPONENTS } from './components.js';

// The properties that can come from the row, by their names in event text → where each is kept
export const FROM_ROW = { picture: 'image', colour: 'color', on: 'on', value: 'value', max: 'max', hidden: 'visible' };
const HAS = { picture: ['image'], colour: ['text', 'button', 'shape', 'container', 'progress'], on: ['toggle'], value: ['progress', 'slider', 'dropdown'], max: ['progress'] };
export const rowProps = (kind) => Object.keys(FROM_ROW).filter((k) => k === 'hidden' || HAS[k].includes(kind));
export const saysRow = (text) => /(^|[^\w."])(row\s*\.|item\b|index\b)/.test(String(text).replace(/"[^"{}]*"/g, '""'));

// what's in { } in some words, each given to fn; {{ is a plain {. It ends where an event's would, so there can be quotes and
// more { } inside: {if(row.start == "", "Not in", "Since {row.start}")}
function eachBrace(text, plain, formula) {
  const t = String(text); let out = '';
  for (let i = 0; i < t.length;) {
    if ((t[i] === '{' || t[i] === '}') && t[i + 1] === t[i]) { out += plain(t[i] + t[i]); i += 2; continue; }
    const end = t[i] === '{' ? afterBrace(t, i) : -1;
    if (end < 0) { out += t[i++]; continue; }
    out += formula(t.slice(i + 1, end - 1)); i = end;
  }
  return out;
}
export const wordsFrom = (text, fn) => eachBrace(text, (two) => two[0], fn);
export const rewriteWords = (text, fn) => eachBrace(text, (two) => two, (src) => `{${fn(src)}}`);

const all = (screen) => (screen?.objects || []).flatMap((o) => (o.instances || []).map((inst) => ({ o, inst })));
const cardsIn = (screen) => all(screen).filter(({ o }) => o.kind === 'repeater');
// the Cards a part is on, however deep: { o, inst } or null
export function cardsOf(screen, inst) {
  const byId = new Map(all(screen).map((x) => [x.inst.id, x]));
  for (let at = byId.get(inst?.parent), n = 0; at && n < 50; at = byId.get(at.inst.parent), n++) if (at.o.kind === 'repeater') return at;
  return null;
}
export const onCard = (screen, o) => !!o?.instances?.some((i) => i.parent) && o.instances.some((i) => cardsOf(screen, i));

// ---- sizes: the numbers are style.css's (.cards padding 8 and border 1, gap 10; .card-item border 1) ----
const FOOT = 12;
export const cardHeight = (parts) => Math.max(60, ...parts.map((p) => (Number(p.y) || 0) + (Number(p.h) || 0) + FOOT)) + 2;
export function cardWidth(p) {
  const cols = p.layout === 'stack' ? 1 : Math.max(1, Math.min(4, Number(p.cols) || 2));
  return Math.floor(((Number(p.w) || 0) - 18 - (cols - 1) * 10) / cols) - 2;
}
// a part with no place of its own yet goes under the others
export function placeOnCard(screen, cards, inst, { x = true, y = true } = {}) {
  const others = all(screen).map((a) => a.inst).filter((i) => i !== inst && i.parent === cards.id);
  if (x) inst.x = FOOT;
  if (y) inst.y = others.reduce((m, i) => Math.max(m, (Number(i.y) || 0) + (Number(i.h) || 0)), 4) + 8;
  inst.w = Math.max(24, Math.min(inst.w, cardWidth(cards) - inst.x - FOOT));
}

// Cards written with a title or details column and something put on them too (an AI writes them so): a card that's designed
// shows only what's on it, so a column nothing on it uses gets words of its own at the top, and nothing goes missing.
// add(name, props): puts words on the screen. columnsOf(source): the names of its columns
export const columnsUsed = (parts) => new Set(parts.flatMap(({ inst }) => [String(inst.text ?? ''), ...Object.values(inst.fromRow || {})]).flatMap((t) => [...t.matchAll(/\brow\s*\.\s*([A-Za-z_]\w*)/g)].map((m) => m[1])));
export function keepCardWords(screen, columnsOf, add) {
  for (const { o, inst } of cardsIn(screen)) {
    const on = all(screen).filter((x) => x.inst.parent === inst.id);
    if (!on.length || (!inst.titleField && !inst.bodyField)) continue;
    const used = columnsUsed(all(screen).filter((x) => x.inst.parent && cardsOf(screen, x.inst)?.inst === inst)), cols = columnsOf(inst.source);
    const wants = [['Title', inst.titleField, 26], ['Details', inst.bodyField, 24]].filter(([, f], i, l) => f && cols.includes(f) && !used.has(f) && l.findIndex((w) => w[1] === f) === i);
    if (!wants.length) continue;
    const room = wants.reduce((n, [, , h]) => n + h + 8, FOOT), top = Math.min(...on.map((x) => Number(x.inst.y) || 0));
    if (top < room) for (const x of on) x.inst.y = (Number(x.inst.y) || 0) + room - top;
    let y = FOOT;
    for (const [what, f, h] of wants) { add(o.name.replace(/Cards$/, '') + what, { x: FOOT, y, w: cardWidth(inst) - 2 * FOOT, h, text: `{row.${f}}`, parent: inst.id }); y += h + 8; }
  }
}

// ---- working it out ----
const AS = {
  image: (v) => (v == null ? '' : String(v)), color: (v) => (v == null ? '' : String(v)), on: (v) => v === true || (typeof v === 'string' ? /^(yes|true|done|1)$/i.test(v.trim()) : !!v),
  max: (v) => (Number(v) > 0 ? Number(v) : 100), visible: (v) => !AS.on(v),
  value: (v, kind) => (kind === 'dropdown' ? String(v ?? '') : Number(v) || 0),
};
const hasWords = (kind) => typeof COMPONENTS[kind]?.props.text === 'string' && ['text', 'button', 'shape', 'input', 'toggle'].includes(kind);
// on and hidden ask a question, so they can be a comparison, as an event's condition is: hidden: row.stock > 0
const asked = (name, src) => { if (name !== 'on' && name !== 'hidden') return src; try { parse(src); return src; } catch { return `if(${src}, 1, 0)`; } };
// [prop, work(ev)] for each thing about a part that comes from the row
export function fromRowOf(kind, props) {
  const out = [];
  if (hasWords(kind) && /\{/.test(props.text ?? '')) out.push(['text', (ev) => wordsFrom(props.text, (src) => fmt(ev(src)))]);
  for (const [name, src] of Object.entries(props.fromRow || {})) if (FROM_ROW[name]) out.push([FROM_ROW[name], (ev) => AS[FROM_ROW[name]](ev(asked(name, src)), kind)]);
  return out;
}

// In the Design tab a card shows the first row, worked out from the app's starting values
// list: the rows, with any computed columns worked out
export function sampleProps(project, cards, kind, inst, list = project.variables.find((v) => v.name === cards.source)?.value) {
  const row = Array.isArray(list) ? list[0] : undefined;
  if (row === undefined) return null;
  const vars = new Map([...project.variables.map((v) => [v.name, v.value]), ['row', row], ['item', row], ['index', 0]]), got = {};
  const no = () => { throw new Error('only when the app runs'); };
  const env = { random: () => 0, now: () => new Date(), getVar: (n) => (vars.has(n) ? vars.get(n) : no()), owns: (n) => vars.has(n), getProp: (o, p) => fieldOf(env.getVar(o), p, o), call: no, hasFunction: () => false, asset: (_, n) => n };
  for (const [prop, work] of fromRowOf(kind, inst)) { try { got[prop] = work((src) => evaluate(parse(src), env)); } catch { /* shown as it's written */ } }
  if (got.visible === false) delete got.visible; // or it couldn't be selected
  return Object.keys(got).length ? got : null;
}

// ---- keeping them right ----
// every formula on a card: fn(formula) gives what to keep
export function eachCardFormula(screen, fn, only = () => true) {
  for (const { o, inst } of all(screen)) {
    if (!inst.parent) continue;
    const cards = cardsOf(screen, inst);
    if (!cards || !only(cards.inst)) continue;
    if (hasWords(o.kind) && inst.text) inst.text = rewriteWords(inst.text, (src) => fn(src, o));
    for (const k of Object.keys(inst.fromRow || {})) inst.fromRow[k] = fn(inst.fromRow[k], o);
  }
}
// what's wrong with the formulas on this screen's cards: [{ o, message }]. scope: exprScopeFor(project, screen)
export function cardProblems(project, screen, scope) {
  const found = [];
  for (const { o, inst } of all(screen)) {
    const cards = inst.parent && cardsOf(screen, inst);
    if (!cards) { if (inst.fromRow) found.push({ o, message: `${o.name} isn't in Cards, so it has no row to use. Add in: and the name of the Cards, or set its ${Object.keys(inst.fromRow)[0]} from an event.` }); continue; }
    const source = project.variables.find((v) => v.name === cards.inst.source);
    const srcs = Object.entries(inst.fromRow || {}).map(([k, src]) => asked(k, src));
    if (hasWords(o.kind)) wordsFrom(inst.text ?? '', (src) => { srcs.push(src); return ''; });
    const fields = source?.table && new Set(source.table.fields.map((f) => f.name));
    for (const src of srcs) {
      const wrong = check(src, scope) || (fields && [...src.matchAll(/\brow\.([A-Za-z_]\w*)/g)].map((m) => m[1]).filter((f) => !fields.has(f)).map((f) => `${source.name} has no column called "${f}". It has: ${[...fields].join(', ')}`)[0])
        || (fields && /(^|[^\w.])item\b/.test(src) ? `${source.name} is a table: use row, like row.${[...fields][0] ?? 'title'}` : '');
      if (wrong) found.push({ o, message: `${o.name}: ${wrong}` });
    }
    if ((o.behaviours || []).some((b) => ['draggable', 'movesWithKeys', 'snapsToGrid', 'staysInside'].includes(b.id))) found.push({ o, message: `${o.name} is on a card, where nothing can be dragged or moved about` });
  }
  return found;
}
export function cleanCards(screen) {
  for (const { o, inst } of all(screen)) {
    if (inst.fromRow === undefined) continue;
    const keep = isRecord(inst.fromRow) ? Object.entries(inst.fromRow).filter(([k, v]) => rowProps(o.kind).includes(k) && typeof v === 'string' && v.trim()) : [];
    if (keep.length) inst.fromRow = Object.fromEntries(keep); else delete inst.fromRow;
  }
}
export const hasCards = (screen) => cardsIn(screen).length > 0;
