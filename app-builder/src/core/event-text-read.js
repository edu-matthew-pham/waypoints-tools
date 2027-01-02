// Event text, read back (text → app): the other half of core/event-text.js, which prints an app as text.
// Spec: README › Event text. Every app must round-trip: app → text → app gives the same app, ids aside
// (tests/event-text-read.test.js).
//
// Kept simple on purpose (14 Dec 2026, Matthew): no syntax tree.
//   Pass 1 reads the app lines, the variables, lists and tables, the screens and their objects, and the functions,
//          so the kind of every name is known (Clear Pad is a drawing, Clear journal a list).
//   Pass 2 reads the events. Nesting is the count of #: the latest event at each level is kept, and a heading with one
//          more # goes inside it. Each line is matched against the catalog's own `text` templates (the printer's),
//          so the two can't drift apart. Values are kept exactly as typed; the formula checker only looks for slips.
//
// When two blocks print the same line, the name's kind decides, then the more specific block: `minutes >= goal` is
// the variable check, not Compare; `Message.text == ""` is the object check (it picks copies); a plain
// `CardPicture.picture = Pictures.heart` is the picture block, any other value "the one in".
//
// readEventText(text) → { project, errors, notes, uploads }
//   errors  [{ line, text, message }]          a line that can't be read: Paste won't make the app (decided 14 Dec 2026)
//   notes   [{ line, text, message, fix? }]    read, but written an old way: fix is the line as it's written now
//   uploads [{ kind, name, title? }]           pictures, sounds and pages the text names: the files aren't in the text, so
//                                              they aren't in the project either (Paste asks for them again)
//
// Old forms (the 2.0.0 English lines, each block's `was` lines, = to compare, ≥, item(), ClickedItem, LoopItem) are read, with a note.
// The parts that know which names fit where (nameKinds, matchLine) are exported, so the editable Text view can use
// them for autocomplete later. No DOM in here.
import { computedProblems, inSteps, settleComputed, writesComputed } from '../../../event-core/computed.js';
import { changedBy, readSteps } from '../../../event-core/computed-text.js';
import { CONDITIONS, ACTIONS, JOINED, KEYS, objectFits, itemNow, entryFor } from './catalog.js';
import { COMPONENTS, TEXT_STYLES, dropdownOptions, insideLayout, isContainerKind, tabNames, ticksHeight } from './components.js';
import { BEHAVIOURS, copyKey, copyValues, hasSides, listed, readBehaviour } from './behaviours.js';
import { FILTER_CONTROL_KINDS, FILTER_TARGET_KINDS, parseFilterSpec, parseWhere, splitSourceWhere } from './row-filters.js';
import { NOT_SAVED, BOX_KINDS, columnOf, panelNamed } from './form-row.js';
import { canBeNot, NAME_IT } from '../../../event-core/events.js';
import { localNameProblem, usedIn } from './rename.js';
import { check } from '../../../event-core/expr.js';
import { SUMMARIES } from './table-view.js';
import { meant } from '../../../event-core/names.js';
import { neededProblems } from './needed-when.js';
import { printedProblems } from './printed-page.js';
import { cardProblems, keepCardWords, placeOnCard, rowProps, saysRow } from './cards.js';
import { addObject, scopeFor, exprScopeFor, sizeOf, DEVICES, THEMES, uid, newEvent, checkProject, objectMatchesKinds, fieldValue } from './project.js';
import { fitOf } from '../../../shared/app-size.js';
import { INSTRUMENT_NAMES } from './instruments.js';
import { INPUT_KINDS, LABEL_ROOM, inputHeight, inputKind, limitOf } from './input-kinds.js';
import { EXTENSIONS, extensionId } from './extensions.js';
import { allObjectsScreen } from './shared.js';
import { EVENT_TEXT_NUMBER, lineText } from './event-text.js';
import { PART_WORDS, makePages, partNamed, readRow, rowKinds, takeSettings } from './ready-made-text.js';
import { giveHeights } from './layout.js';
import { boxLang } from './code-box.js';
import { signature, takeCodes } from './code-parts.js';
import { POSITIONS_FROM } from './count-from-0.js';
import { compile, fits, headWords, isLoopLine, ONCE, ONCE_ALONE, takeOnce } from '../../../event-core/event-text.js';

const NAME = /^[A-Za-z_]\w*$/;
const QUOTE_CHARS = new Set(['"', '“', '”']);

// ---- small text helpers ----

// Is this piece whole: every quote closed and every bracket matched? (A value can't stop half-way through "text".)
function balanced(s) {
  let depth = 0, inQ = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) { if (QUOTE_CHARS.has(c)) inQ = false; continue; }
    if (QUOTE_CHARS.has(c)) { inQ = true; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { depth--; if (depth < 0) return false; }
  }
  return !inQ && depth === 0;
}

// Split at a separator, but not inside "text" or brackets: conditions at " and ", values at ",", properties at ";".
function splitTop(s, sep) {
  const out = [];
  let depth = 0, inQ = false, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) { if (QUOTE_CHARS.has(c)) inQ = false; continue; }
    if (QUOTE_CHARS.has(c)) { inQ = true; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (depth === 0 && s.startsWith(sep, i)) { out.push(s.slice(start, i)); start = i + sep.length; i += sep.length - 1; }
  }
  out.push(s.slice(start));
  return out;
}

// The same for an object's line, where text is written as JSON: "6\" ruler; red" is one piece, and so is "say “a; b”".
// Text opened with a straight quote ends at the next straight one with no \ before it. A quote that never ends that way
// (a tablet's "Go”) is split as above.
export function splitQuoted(s, sep) {
  const out = [];
  let depth = 0, quote = '', start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (quote === '"' && c === '\\') i++; else if (quote === '"' ? c === '"' : QUOTE_CHARS.has(c)) quote = ''; continue; }
    if (QUOTE_CHARS.has(c)) { quote = c; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (depth === 0 && c === sep) { out.push(s.slice(start, i)); start = i + 1; }
  }
  return quote ? splitTop(s, sep) : [...out, s.slice(start)];
}

// "text" written by the printer (JSON); a word on its own is the word
function unquote(s) {
  const t = s.trim();
  if (/^".*"$/.test(t)) { try { return JSON.parse(t); } catch { /* fall through */ } }
  if (/^[“"].*[”"]$/.test(t)) return t.slice(1, -1);
  return t;
}
function jsonValue(s) {
  const t = s.trim();
  try { return { value: JSON.parse(t) }; } catch { /* not JSON */ }
  if (/^[“”].*[“”]$/.test(t)) return { value: t.slice(1, -1) };
  return { error: `Put text in quotes, like "${t}"` };
}

// Pictures.heart / Pictures["my dog"] → the name (or null)
function collectionName(set, s) {
  const t = s.trim();
  let m = t.match(new RegExp(`^${set}\\.([A-Za-z_]\\w*)$`));
  if (m) return m[1];
  m = t.match(new RegExp(`^${set}\\[\\s*(".*")\\s*\\]$`));
  if (m) { try { return JSON.parse(m[1]); } catch { return null; } }
  return null;
}

// ---- matching a line against a template ----

// What a piece of each kind can look like (before its name is checked against the app)
const OPS = { '==': '=', '!=': '≠', '<=': '≤', '>=': '≥', '<': '<', '>': '>', '=': '=', '≠': '≠', '≤': '≤', '≥': '≥' };
const OLD_OPS = new Set(['=', '≠', '≤', '≥']);
const KEY_IDS = new Map(KEYS.map(([id, label]) => [id.toLowerCase(), id]));
const KEY_LABELS = new Map(KEYS.map(([id, label]) => [label.toLowerCase(), id]));
function shape(type, s, old, was) {
  switch (type) {
    case 'object': case 'variable': case 'list': case 'table': case 'instVar': case 'field': case 'function': case 'message': case 'code': case 'newName':
      return NAME.test(s);
    case 'screen': return s !== '' && balanced(s);
    case 'key': return old ? /^[\w ]+$/.test(s) : /^\w+$/.test(s);
    case 'operator': return s in OPS;
    case 'filterOp': return s in OPS || /^(is|contains(?:\s*all)?)$/i.test(s);
    case 'onoff': return old ? /^(on|off)$/i.test(s) : /^(true|false)$/i.test(s);
    case 'enable': return old ? /^(enable|disable)$/i.test(s) : /^(true|false)$/i.test(s);
    case 'showhide': return /^(show|hide)$/i.test(s);
    case 'posSize': return old ? /^(width|height|x position|y position)$/i.test(s) : /^(width|height|x|y)$/i.test(s);
    case 'sortdir': return old ? /^(A to Z, smallest first|Z to A, biggest first)$/i.test(s) : was ? /^,\s*biggest first$/i.test(s) : s === '' || /^:\s*order\s*=\s*"?(up|down)"?$/i.test(s);
    case 'picture': return collectionName('Pictures', s) != null || (old && /^[\w -]+$/.test(s));
    case 'sound': return collectionName('Sounds', s) != null || (old && /^[\w -]+$/.test(s));
    case 'fields': case 'args': return balanced(s);
    default: return s !== '' && balanced(s); // a value (formula)
  }
}

// ---- the templates ----

function templatesOf(kind) {
  const book = kind === 'cond' ? CONDITIONS : ACTIONS;
  const out = [];
  let order = 0;
  for (const [type, entry] of Object.entries(book)) {
    const t = entry.text ?? entry.label;
    const parts = compile(t);
    const size = parts.reduce((n, p) => n + (p.size || 0), 0);
    out.push({ type, entry, parts, size, order: order++, old: false });
    // "Add row to songs" when no field is given (the printer leaves off ": …")
    const bare = t.replace(/:\s*\{(\w+)\}$/, (m, name) => (entry.params.find((p) => p.name === name)?.type === 'fields' ? '' : m));
    if (bare !== t) out.push({ type, entry, parts: compile(bare), size, order: order++, old: false });
  }
  for (const [type, entry] of Object.entries(kind === 'act' ? { ...book, ...JOINED } : book)) for (const t of entry.was || []) { // the lines before version 3: only the words differ
    const parts = compile(t);
    out.push({ type, entry, parts, size: parts.reduce((n, p) => n + (p.size || 0), 0), order: order++, old: true, was: true });
  }
  for (const [type, entry] of Object.entries(book)) { // the 2.0.0 English lines, read for now with a note
    if (!entry.text || entry.text === entry.label) continue;
    const parts = compile(entry.label);
    const size = parts.reduce((n, p) => n + (p.size || 0), 0);
    out.push({ type, entry, parts, size, order: order++, old: true });
    const bare = entry.label.replace(/\s*\{(?:args|options)\}$/, ''); // "Call Refresh" with no values
    if (bare !== entry.label) out.push({ type, entry, parts: compile(bare), size, order: order++, old: true });
  }
  return out;
}
let TEMPLATES;
const templates = (kind) => (TEMPLATES ||= { cond: templatesOf('cond'), act: templatesOf('act') })[kind];

// ---- which names fit where ----

// The names an event sheet can use, by kind (the editor's scope, plus what checking values needs).
// reading: a function's text is being read from the top, so the values it names come in one at a time (nameIt)
export function nameKinds(project, { screen, fn } = {}, { reading = false } = {}) {
  const scr = screen || allObjectsScreen(project);
  if (fn && reading) fn = { ...fn, events: [] };
  const scope = scopeFor(project, scr, fn);
  return { project, fn, named: new Map(), scope, exprScope: exprScopeFor(project, scr, fn), objects: new Map(scope.objects.map((o) => [o.name, o])), screen: scr };
}

// A function's line names a value: the lines below it can use the name. named: name -> its first line
function nameIt(names, name, l) {
  if (names.named.has(name)) return;
  names.named.set(name, l);
  names.scope.locals.push(name); names.exprScope.vars.add(name); names.exprScope.params.add(name);
}
// A name nothing uses is a slip, most often a variable's name mistyped: say so as for any name that isn't there
function unusedNames(events, names, res) {
  const used = usedIn(events);
  for (const [name, l] of names.named) {
    if (used.has(name) || res.errors.some((e) => e.line !== l.n && new RegExp(`(?<!\\w)${name}(?!\\w)`).test(e.text))) continue;
    res.errors.push({ line: l.n, text: l.text, message: `There's no variable called "${name}".${meant(name, names.scope.variables) || ` Nothing else in ${names.fn.name} uses it either.`}` });
  }
}

const KIND_NAME = Object.fromEntries(Object.values(COMPONENTS).map((c) => [c.id, c.label]));
const kindList = (kinds) => kinds.map((k) => `a ${KIND_NAME[k] ?? k}`).join(' or ');

// One piece checked against the app: { value } or { error }. `item` holds the pieces read so far (an instVar needs its
// object, a field its table).
function readPiece(prm, piece, item, names, { old } = {}) {
  const { scope, objects } = names;
  const notAnother = (name) => {
    if (objects.has(name)) return ` ${name} is an object.`;
    if (scope.lists.includes(name)) return ` ${name} is a list.`;
    if (scope.tables.includes(name)) return ` ${name} is a table.`;
    if (scope.variables.includes(name)) return ` ${name} is a variable.`;
    if (scope.params.includes(name)) return ` ${name} is given to ${names.fn.name} when it's called, so it stays as it is. Give the new value its own name.`;
    return '';
  };
  switch (prm.type) {
    case 'object': {
      const o = objects.get(piece);
      if (!o) return { error: `There's no object called "${piece}".${notAnother(piece) || meant(piece, objects.keys())}`, name: true };
      if (prm.kinds && !objectMatchesKinds(o, prm.kinds)) {
        if (o.kind === 'group') return { error: `${piece} is a group whose objects don't all match: this needs ${kindList(prm.kinds)}.`, name: true };
        return { error: `${piece} is ${kindList([o.kind])}: this needs ${kindList(prm.kinds)}.`, name: true };
      }
      if (!objectFits(o, prm)) return { error: `${piece} doesn't have the behaviour ${BEHAVIOURS[prm.behaviour].name}. Under it, write: - behaviour ${BEHAVIOURS[prm.behaviour].name}`, name: true };
      return { value: piece };
    }
    case 'variable':
      return scope.variables.includes(piece) ? { value: piece }
        : { error: `There's no variable called "${piece}".${notAnother(piece) || meant(piece, scope.variables)}`, name: true };
    case 'newName': { // Name a value. Its own mistakes come last, so that a line like score = 5 is about the variable
      const why = names.fn ? localNameProblem(scope, piece) : 'Only a function can name a value of its own.';
      return why ? { error: `${why}.` } : { value: piece };
    }
    case 'list':
      return scope.lists.includes(piece) ? { value: piece }
        : { error: `There's no list called "${piece}".${notAnother(piece) || meant(piece, scope.lists)}`, name: true };
    case 'table':
      return scope.tables.includes(piece) ? { value: piece }
        : { error: `There's no table called "${piece}".${notAnother(piece) || meant(piece, scope.tables)}`, name: true };
    case 'instVar': {
      const t = objects.get(item.target);
      const vars = t?.vars || [];
      return vars.includes(piece) ? { value: piece }
        : { error: `${item.target} has no object variable called "${piece}".${meant(piece, vars)}`, name: true };
    }
    case 'field': {
      const tableName = item.table;
      const fields = scope.tableFields[tableName] || [];
      return fields.includes(piece) ? { value: piece } : { error: `The table ${tableName} has no field called "${piece}".${meant(piece, fields)}`, name: true };
    }
    case 'function': {
      const f = scope.functions.find((x) => x.name === piece);
      return f ? { value: piece } : { error: `There's no function called "${piece}".${meant(piece, scope.functions.map((x) => x.name))}`, name: true };
    }
    case 'code':
      return scope.codes.includes(piece) ? { value: piece }
        : { error: `There's no code called "${piece}".${notAnother(piece) || meant(piece, scope.codes)}`, name: true };
    case 'message': {
      const o = objects.get(item.target);
      const list = o?.[prm.list] || [];
      return !list.length || list.includes(piece) ? { value: piece }
        : { error: `${item.target} doesn't ${prm.list === 'sends' ? 'send' : 'listen for'} "${piece}".${meant(piece, list)}`, name: true };
    }
    case 'screen': {
      const s = scope.screens.find((x) => x.name === piece);
      return s ? { value: s.id } : { error: `There's no screen called "${piece}".${meant(piece, scope.screens.map((x) => x.name))}`, name: true };
    }
    case 'key': {
      if (old) { const id = KEY_LABELS.get(piece.toLowerCase()); if (id) return { value: id }; }
      if (/^any$/i.test(piece)) return { value: 'any' };
      const id = KEY_IDS.get(piece.toLowerCase());
      return id ? { value: id } : { error: `"${piece}" isn't a key App Builder knows. Use a letter, a number, Space, Enter, Backspace, Escape, ArrowUp, ArrowDown, ArrowLeft, ArrowRight or Any.` };
    }
    case 'operator': return { value: OPS[piece], oldOp: OLD_OPS.has(piece) };
    case 'filterOp': return { value: /^contains\s*all$/i.test(piece) ? 'containsAll' : /^contains$/i.test(piece) ? 'contains' : (OPS[piece] ?? '=') };
    case 'onoff': return { value: wordKey(prm, piece) ?? (/^(true|on)$/i.test(piece) ? 'on' : 'off') };
    case 'enable': return { value: /^(true|enable)$/i.test(piece) ? 'enable' : 'disable' };
    case 'showhide': return { value: piece.toLowerCase() };
    case 'posSize': return { value: { width: 'w', height: 'h', x: 'x', y: 'y', 'x position': 'x', 'y position': 'y' }[piece.toLowerCase()] };
    case 'sortdir': return { value: /biggest|down/i.test(piece) ? 'down' : 'up' };
    case 'picture': return { value: collectionName('Pictures', piece) ?? piece }; // the 2.0.0 English: "to heart"
    case 'sound': return { value: collectionName('Sounds', piece) ?? piece };
    case 'fields': case 'args': {
      const out = {};
      let body = piece.trim();
      if (old && (prm.type === 'args' || prm.names)) body = body.replace(/^with\s+/i, '');
      if (body === '') return { value: out };
      const allowed = prm.names || (prm.type === 'fields' ? scope.tableFields[item.table] || []
        : scope.functions.find((f) => f.name === item.fn)?.params || []);
      for (const pair of splitTop(body, ',')) {
        const m = pair.match(/^\s*([A-Za-z_]\w*)\s*=(?!=)\s*(.*?)\s*$/);
        if (!m || m[2] === '') return { error: `Write each value as name = value, like ${allowed[0] ?? 'name'} = 1` };
        if (!allowed.includes(m[1])) {
          return { error: prm.names ? `There's no setting called "${m[1]}" here. ${prm.names.length > 1 ? 'The settings are' : 'The one setting is'} ${prm.names.join(' and ')}.` : prm.type === 'fields' ? `The table ${item.table} has no field called "${m[1]}".${meant(m[1], allowed)}`
            : `${item.fn} has no parameter called "${m[1]}".${meant(m[1], allowed)}`, name: true };
        }
        out[m[1]] = m[2];
      }
      return { value: out };
    }
    default: return { value: piece }; // a value, kept as typed
  }
}

// Confirm clear: …, or Export Excel songs, scores: a name that is text, written without its quote marks
const QUOTED = new Set(['tag', 'tables']);
const needsQuotes = (entry, item, v) => (entry.params.some((p) => p.type === 'expr' && QUOTED.has(p.name) && item[p.name] === v) && /^[A-Za-z_]\w*(\s*,\s*[A-Za-z_]\w*)*$/.test(v.trim())
  ? `Put quote marks round it: "${v.trim()}"` : '');

// The values (formulas) in a block, for checking
function valuesOf(entry, item) {
  const out = [];
  for (const p of entry.params) {
    if (p.type === 'expr') out.push(item[p.name]);
    else if (p.type === 'fields' || p.type === 'args') out.push(...Object.values(item[p.name] || {}));
  }
  return out.filter((v) => String(v ?? '').trim() !== '');
}

// the pieces others depend on first: an object before its variables, a table before its fields
const FIRST = new Set(['object', 'table', 'function']);
const byNeed = (params) => [...params.filter((p) => FIRST.has(p.type)), ...params.filter((p) => !FIRST.has(p.type))];
const inOrder = (entry, item) => Object.fromEntries([['type', item.type], ...entry.params.filter((p) => p.name in item).map((p) => [p.name, item[p.name]])]);

const firstName = (x) => x.t.entry.params.find((p) => ['object', 'list', 'table'].includes(p.type));
const thingIn = (x) => { const p = firstName(x); return p.type === 'object' ? (p.kinds?.length === 1 ? `the ${KIND_NAME[p.kinds[0]].toLowerCase()}` : 'the object') : `the ${p.type}`; };
const clashes = (a, b) => { const p = firstName(a), q = firstName(b); return !!p && !!q && p.type !== q.type && a.item[p.name] === b.item[q.name]; };

// One line as a condition or action. → { item, old, notes } or { error }
// The best fit wins: a fit whose names are all right; then the new way of writing over the 2.0.0 English; then the
// template with more fixed words (the more specific block); then the catalog's order.
// "not Used contains Word": the condition after not, with not: true on it. A name called not still reads as that name.
export function matchLine(kind, line, names) {
  const plain = matchPlain(kind, line, names);
  if (kind !== 'cond' || !plain.error) return plain;
  const text = line.trim(), late = text.match(/^(\S+)\s+not\s+(contains\s.+)$/i);
  if (late) return { error: `Put not in front of the condition: not ${late[1]} ${late[2]}` };
  const m = text.match(/^not(?:\s+|(?=\())(.+)$/i);
  if (!m) return plain;
  if (/^\(.*\)$/.test(m[1])) return { error: 'Leave the brackets out: not goes in front of one condition, like not score > 3. For more than one, put not in front of each.' };
  const r = matchPlain(kind, m[1], names);
  if (r.error) return r;
  if (!canBeNot(r.entry)) return { error: `not goes in front of a plain condition, and ${m[1]} isn't one: it says when or how often the event runs.` };
  return { ...r, item: { ...r.item, not: true } };
}
// a choice said in the block's own words: "not chosen" -> 'off'
const wordKey = (prm, piece) => Object.keys(prm.words || {}).find((k) => prm.words[k] === piece.trim().toLowerCase());
function matchPlain(kind, line, names) {
  const text = line.trim();
  const tried = [];
  for (const t of templates(kind)) {
    for (const pieces of fits(t.parts, text, (type, piece) => {
      const prm = t.entry.params.find((p) => p.name === type);
      return prm?.words && t.old && !t.was ? !!wordKey(prm, piece) : shape(prm?.type, piece, t.old && !t.was, t.was);
    })) {
      const item = { type: t.type };
      let problem = null, nameProblems = 0, oldOp = false;
      if (t.type === 'setEnabled' && names.objects.get(pieces.target)?.vars?.includes('enabled')) continue; // an older app's own variable called enabled
      for (const prm of byNeed(t.entry.params)) {
        const r = readPiece(prm, pieces[prm.name] ?? '', item, names, { old: t.old });
        if (r.error) { problem ||= r.error; if (r.name) nameProblems++; else nameProblems += 10; continue; }
        if (r.oldOp) oldOp = true;
        item[prm.name] = r.value;
      }
      if (!problem) for (const v of valuesOf(t.entry, item)) { // a value that doesn't read counts against this fit
        const msg = check(v, names.exprScope);
        if (msg) { problem = needsQuotes(t.entry, item, v) || msg; nameProblems++; break; }
      }
      tried.push({ t, item, problem, nameProblems, oldOp });
    }
  }
  if (!tried.length) return { error: kind === 'cond' ? `I can't read this as a condition.` : `I can't read this as an action.` };
  tried.sort((a, b) => (a.nameProblems - b.nameProblems) || (a.t.old - b.t.old) || (b.t.size - a.t.size) || (a.t.order - b.t.order));
  const best = tried[0];
  if (best.problem) return { error: best.problem };
  // One name for two things ("Clear journal": a list, and a drawing): say so, never pick one quietly
  const other = tried.find((x) => !x.problem && x.t.old === best.t.old && clashes(x, best));
  if (other) return { error: `This could mean ${thingIn(best)} or ${thingIn(other)} called ${best.item[firstName(best)?.name]}. Give one of them another name.` };
  const item = itemNow(inOrder(best.t.entry, best.item));
  return { item, old: best.t.old, oldOp: best.oldOp, entry: entryFor(kind, item.type) };
}

// ---- slips worth a better answer ----

// A line that can't be read, written the way AI chats and beginners often write it: say what to do instead, not only
// that it's wrong. depth is how deep the event above the line is (1 for ##). → a message, or null
const SHOWN = { shows: 'shows', source: 'shows', columns: 'columns', options: 'options', titleField: 'title field', bodyField: 'details field', pictureField: 'picture field', colourField: 'colour field' };
function sayInstead(text, names, depth = 1) {
  const because = 'It\'s a heading, not an action, and its actions go on the lines under it.';
  if (/^#{2,}\s*\S/.test(text)) return `Take the - off this line. ${because}`;
  const iff = text.match(/^if\s+(.+?)(?:\s*then)?:?$/i);
  if (iff) return `Write this as ${'#'.repeat(depth + 2)} ${iff[1]}, with no If and without the -. ${because}`;
  if (/^else(\s+if\s.+)?$/i.test(text)) return `Write this as ${'#'.repeat(depth + 1)} ${text}, without the -. ${because}`;
  const set = text.match(/^([A-Za-z_]\w*)\.(\w+)\s*=(?!=)/), object = set && names.objects.get(set[1]);
  if (object && Object.hasOwn(SHOWN, set[2]) && !(object.vars || []).includes(set[2])) {
    if (SHOWN[set[2]] !== 'shows') return `${set[1]}'s ${SHOWN[set[2]]} can't change while the app runs. Set it where ${set[1]} is made.`;
    return `What ${set[1]} shows can't change while the app runs. To show only some rows of a table, use Filter ${set[1]} by "column" == value. Or let it show one list, and change what's in that list.`;
  }
  if (object?.kind === 'toggle' && set[2] === 'on') return `${set[1]}.on is set to true or false, not worked out. Write ${'#'.repeat(depth + 2)} ${text.slice(set[0].length).trim()} == true with - ${set[1]}.on = true under it, then ${'#'.repeat(depth + 2)} Else with - ${set[1]}.on = false.`;
  const filter = text.match(/^Filter\s+\w+\s*(?::|\sby\s)\s*([A-Za-z_]\w*)\s*(?:==|!=|[<>]=?|contains\b)/i);
  if (filter && Object.values(names.scope.tableFields).some((fields) => fields.includes(filter[1]))) return `Put the column's name in quotes: "${filter[1]}"`;
  const removes = text.match(/^Remove\s+(?:all\s+)?(?:the\s+)?(?:rows\s+)?from\s+([A-Za-z_]\w*)\s+where\s+(.+)$/i);
  if (removes && names.scope.tables.includes(removes[1])) {
    if (splitTop(removes[2], ' and ').length > 1 || splitTop(removes[2], ' or ').length > 1) return `Remove rows takes one condition. For more, write ${'#'.repeat(depth + 2)} For each row in ${removes[1]} where ${removes[2]}, with - Remove ${removes[1]}[index] under it.`;
    if (!/^row\./.test(removes[2]) || !/^Remove rows /.test(text)) return `Write it as Remove rows from ${removes[1]} where row.column == value, with your own column's name.`;
  }
  const sets = /[^=!<>]=[^=]/.test(text.replace(/"[^"]*"/g, '""')); // a = b sets something, however like a condition it reads
  if (!sets && !matchLine('cond', splitTop(takeOnce(text).rest, ' where ')[0], names).error) return `Write this as ${'#'.repeat(depth + 2)} ${text}, without the -. ${because}`;
  return null;
}

// ---- notes for old ways of writing values ----

// item(L, n) → L[n], LoopIndex → index, ClickedItem → Results.clickedItem, LoopItem → item / row
function oldValueForms(src, ctx) {
  const notes = [];
  let fixed = src;
  const outside = (re, fn) => { // only outside "text"
    fixed = fixed.split(/("[^"]*"|“[^”]*”)/).map((part, i) => (i % 2 ? part : part.replace(re, fn))).join('');
  };
  if (/\bitem\s*\(/.test(src)) { notes.push('item(List, n) is now written List[n]'); outside(/\bitem\s*\(\s*([A-Za-z_]\w*)\s*,\s*([^()]+?)\s*\)/g, (m, l, n) => `${l}[${n}]`); }
  if (/\bLoopIndex\b/.test(src)) { notes.push('LoopIndex is now written index'); outside(/\bLoopIndex\b/g, () => 'index'); }
  if (/\bLoopItem\b/.test(src)) { notes.push(`LoopItem is now written ${ctx.loop || 'item'}`); if (ctx.loop) outside(/\bLoopItem\b/g, () => ctx.loop); }
  for (const w of ['ClickedItem', 'ClickedIndex']) {
    if (new RegExp(`\\b${w}\\b`).test(src)) {
      const prop = w === 'ClickedItem' ? 'clickedItem' : 'clickedIndex';
      notes.push(`${w} is now written on its list: ${ctx.clicked || 'Results'}.${prop}`);
      if (ctx.clicked) outside(new RegExp(`\\b${w}\\b`, 'g'), () => `${ctx.clicked}.${prop}`);
    }
  }
  if (/[≠≤≥]/.test(src.replace(/"[^"]*"/g, ''))) { notes.push('Compare with == != <= >='); outside(/[≠≤≥]/g, (c) => ({ '≠': '!=', '≤': '<=', '≥': '>=' })[c]); }
  return { notes, fixed };
}

// ---- pass 1: the app, its screens, objects and functions ----

const KIND_WORDS = Object.values(COMPONENTS).map((c) => [c.label.toLowerCase(), c.id]).sort((a, b) => b[0].length - a[0].length);
import { messageNames } from "./embed-bridge.js";

const SETTINGS = { size: 'device', theme: 'theme', camera: 'allowCamera', mic: 'allowMic', youtube: 'allowYoutube', 'any embed': 'allowAnyEmbed', 'rearrange on phones': 'phones', 'undo after removing': 'undo', fit: 'fit' };
const yes = (v) => /^(yes|on|true)$/i.test(v.trim());

function splitSections(lines) {
  const sections = [];
  let cur = null;
  for (const l of lines) {
    if (/^#\s/.test(l.text) || l.text === '#') { cur = { title: l.text.replace(/^#\s*/, '').trim(), line: l.n, lines: [] }; sections.push(cur); continue; }
    if (!cur) { if (l.text.trim() === '') continue; cur = { title: null, line: l.n, lines: [] }; sections.push(cur); } // no "# App": read as "My app"
    cur.lines.push(l);
  }
  return sections;
}

function readAppLine(project, l, res) {
  const t = l.text.trim().replace(/^-\s*/, '');
  const err = (message) => res.errors.push({ line: l.n, text: l.text, message });
  let m;
  if ((m = t.match(/^event text:\s*v?(\d+)$/i))) { // which version of the rules the text follows (event-core/LANGUAGE.md)
    if (Number(m[1]) > EVENT_TEXT_NUMBER) err(`This text is from a newer App Builder (event text ${m[1]}; this one reads up to ${EVENT_TEXT_NUMBER}). Reload the page to get the newest one.`);
    return;
  }
  if (/^web page:\s*on$/i.test(t)) { project.webPage ||= {sends:"",listens:"",choices:{}}; return; }
  if ((m = t.match(/^(sends to the page|gets from the page):\s*param\s+([A-Za-z][\w]{0,31})(?:\s*\((.*)\))?$/i))) {
    const w=project.webPage ||= {sends:"",listens:"",choices:{}};
    const key=m[1].toLowerCase().startsWith("sends")?"sends":"listens";
    if (!messageNames(m[2]).length) return err("Choose a valid param name.");
    w[key]=[w[key],m[2]].filter(Boolean).join(", ");
    if (!m[3]) return;
    if (/^(number|text|true\/false|list)$/i.test(m[3].trim())) { // a type, not a value called "number": types aren't kept yet
      res.notes.push({ line: l.n, text: l.text, message: `App Builder doesn't keep a param's type yet, so ${m[2]} can be anything.`, fix: l.text.replace(/\s*\([^()]*\)\s*$/, '') });
      return;
    }
    const given = splitQuoted(m[3], ',').map((x) => x.trim()).filter(Boolean);
    w.choices[m[2]] = given.map(unquote);
    if (given.some((x) => !/^".*"$/.test(x))) res.notes.push({ line: l.n, text: l.text, message: 'Put each value a param can have in quotes.', fix: l.text.replace(m[3], () => given.map((x) => JSON.stringify(unquote(x))).join(', ')) });
    return;
  }
  if ((m = t.match(/^extension\s+([A-Za-z_][\w-]*)$/i))) {
    const id = extensionId(m[1].toLowerCase());
    if (!id) return err(`Unknown extension "${m[1]}". Available: ${Object.keys(EXTENSIONS).join(', ')}`);
    (project.extensions ||= []);
    if (!project.extensions.includes(id)) project.extensions.push(id);
    return;
  }
  if ((m = t.match(/^group\s+([A-Za-z_]\w*)\s*=\s*\[(.*)\]$/i))) {
    const members = m[2].trim() ? m[2].split(',').map((s) => s.trim()).filter(Boolean) : [];
    for (const mem of members) if (!NAME.test(mem)) return err(`"${mem}" isn't a valid object name in group ${m[1]}`);
    (project.groups ||= []).push({ name: m[1], members });
    return;
  }
  if ((m = t.match(/^uploaded\s+(picture|sound|page|model|3d\s+file)\s+("(?:[^"\\]|\\.)*"|\S+)(?:\s+("(?:[^"\\]|\\.)*"))?$/i))) {
    const kind = /^3d/i.test(m[1]) ? '3D file' : m[1].toLowerCase(), name = unquote(m[2]);
    res.uploads.push({ kind, name, ...(m[3] ? { title: unquote(m[3]) } : {}) });
    return;
  }
  const rem = /\s*\(remembered\)\s*$/i.test(t);
  const line = t.replace(/\s*\(remembered\)\s*$/i, '');
  const from = line.match(/^(table\b.*?)\s*\((from a Google Sheet|(?:own|shared) rows, from Supabase)\)\s*$/i), body = from ? from[1] : line;
  const source = from && { kind: /supabase/i.test(from[2]) ? 'supabase' : 'google-sheet', ...(/^shared/i.test(from[2]) ? { share: 'own' } : {}) }; // which kind of shared comes back with the open app's connection
  if ((m = body.match(/^(variable|list)\s+([A-Za-z_]\w*)\s*=\s*(.*)$/i))) {
    const v = jsonValue(m[3]);
    if (v.error) return err(v.error);
    const isListLine = m[1].toLowerCase() === 'list';
    if (isListLine !== Array.isArray(v.value)) return err(isListLine ? `A list starts as [ ], like list ${m[2]} = []` : `A variable holds one value: for a list write list ${m[2]} = [...]`);
    project.variables.push({ name: m[2], value: v.value, ...(rem ? { remember: true } : {}) });
    return;
  }
  if (/^computed\b/i.test(t)) return readComputed(project, t, l, res, null);
  if ((m = body.match(/^table\s+([A-Za-z_]\w*)\s*:\s*(.*)$/i))) {
    const fields = [];
    for (const f of splitTop(m[2], ',').map((x) => x.trim()).filter(Boolean)) {
      const own = f.match(/^([A-Za-z_]\w*)\s*\((?=[^)]*\bcomputed\b)[\w ,]*\)$/i); // its formula is on a line under the table, or in a section
      if (own) { fields.push({ name: own[1], type: 'text', computed: { f: '' } }); (res.computed ||= new Map()).set(`${m[1]}.${own[1]}`, { l }); continue; }
      const fm = f.match(/^([A-Za-z_]\w*)(?:\s*\((?:links to\s+([A-Za-z_]\w*)|(\w+))\))?$/i);
      if (!fm) return err(`I can't read the field "${f}". Write a name, perhaps with its kind: length (number)`);
      if (fm[2]) fields.push({ name: fm[1], type: 'link', to: fm[2] });
      else fields.push({ name: fm[1], type: (fm[3] || 'text').toLowerCase() });
    }
    const v = { name: m[1], table: { fields }, value: [], ...(source ? { source } : rem ? { remember: true } : {}) };
    project.variables.push(v);
    return v;
  }
  if ((m = t.match(/^([A-Za-z][\w ]*?)\s*:\s*(.*)$/))) {
    const key = m[1], val = m[2];
    if (/^level$/i.test(key)) { const n = Number(val); if (!Number.isInteger(n)) return err('The level is a number from 1 to 4'); project.features = { level: n }; return; }
    if (/^features$/i.test(key)) { const v = jsonValue(val); if (v.error) return err(v.error); project.features = v.value; return; }
    const setting = SETTINGS[key.toLowerCase()];
    if (setting === 'device') { const d = unquote(val); if (!DEVICES[d]) return err(`The size is ${Object.keys(DEVICES).join(' or ')}`); project.device = d; return; }
    if (setting === 'theme') { const th = unquote(val); if (!THEMES[th]) return err(`The theme is ${Object.keys(THEMES).join(', ')}`); project.theme = th; return; }
    if (setting === 'fit') {
      const space = fitOf(Number(unquote(val)));
      if (space === undefined || !/^\d+$/.test(unquote(val))) return err('Fit is the space under the lowest object, a whole number such as 16');
      project.fit = space; return;
    }
    if (setting) { if (yes(val)) project[setting] = true; return; }
    const v = jsonValue(val); // anything newer, kept as it is
    if (v.error || !NAME.test(key)) return err(`I can't read this app line.`);
    project[key] = v.value;
    return;
  }
  err(`I can't read this app line. App lines are settings (level: 2), variable, list and table lines.`);
}

// "- computed total = sum(hires, "lateFee")", or without the = when its steps are in a section. Under a table (inTable), a column of it
function readComputed(project, t, l, res, inTable) {
  const err = (message) => res.errors.push({ line: l.n, text: l.text, message });
  const m = t.match(/^computed\s+(?:([A-Za-z_]\w*)\.)?([A-Za-z_]\w*)\s*(?:=(?!=)\s*(.+))?$/i);
  if (!m) return err('Write a computed value as its name, = and a formula: computed total = sum(hires, "lateFee")');
  const table = m[1] ? project.variables.find((v) => v.table && v.name === m[1]) : inTable;
  if (m[1] && !table) return err(`There's no table called "${m[1]}" above this line.`);
  setComputed(project, table, m[2], m[3] ? { f: m[3].trim() } : { f: '' }, l, res);
}
function setComputed(project, table, name, computed, l, res, at) {
  const label = table ? `${table.name}.${name}` : name, known = (res.computed ||= new Map()).get(label);
  const err = (message) => res.errors.push({ line: l.n, text: l.text, message });
  if (table) {
    let f = table.table.fields.find((x) => x.name === name);
    if (f && !f.computed) f = Object.assign(f, { type: 'text' }); else if (!f) table.table.fields.push(f = { name, type: 'text' });
    if (f.computed && known?.said) return err(`${label} is written twice.`);
    f.computed = computed;
  } else {
    const v = project.variables.find((x) => x.name === name);
    if (v && (!v.computed || known?.said)) return err(v.computed ? `${name} is written twice.` : `There's already something called ${name}.`);
    if (v) v.computed = computed; else project.variables.push({ name, value: 0, computed });
  }
  res.computed.set(label, { l, at, said: !!(computed.f || computed.steps) });
}

// "| a | b |" → cells, with \| \n \\ as the printer writes them
function cells(row) {
  const s = row.trim().replace(/^\|/, '').replace(/\|$/, '');
  const out = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && i + 1 < s.length) { const n = s[++i]; cur += n === 'n' ? '\n' : n; continue; }
    if (s[i] === '|') { out.push(cur.trim()); cur = ''; continue; }
    cur += s[i];
  }
  out.push(cur.trim());
  return out;
}
function readTableRows(table, rows, res) {
  const lines = rows.filter((r) => r.text.trim() !== '');
  if (!lines.length) return;
  const head = cells(lines[0].text);
  const fields = table.table.fields;
  const types = Object.fromEntries(fields.map((f) => [f.name, f.type]));
  for (const h of head) if (!(h in types)) res.errors.push({ line: lines[0].n, text: lines[0].text, message: `The table ${table.name} has no field called "${h}".${meant(h, Object.keys(types))}` });
  for (const r of lines.slice(1)) {
    if (/^\s*\|[\s:|-]*\|?\s*$/.test(r.text) && r.text.includes('-')) continue; // |---|---|
    const vals = cells(r.text);
    const rec = {};
    for (const f of fields) {
      if (f.computed) continue; // it works out its own
      const i = head.indexOf(f.name);
      const raw = i < 0 ? '' : vals[i] ?? '';
      if (f.type === 'number') {
        const t = raw.trim();
        if (t !== '' && !Number.isFinite(Number(t))) res.errors.push({ line: r.n, text: r.text, message: `${f.name} is a number field, but "${raw}" isn't a number` });
        rec[f.name] = t === '' ? null : Number(t);
      } else if (f.type === 'list') {
        rec[f.name] = fieldValue('list', raw).value;
      } else rec[f.name] = raw;
    }
    table.value.push(rec);
  }
}

// "Name: text input "Hi"; x: 24; y: 216; colour: "#fff"" → the object (its first copy)
function readProps(o, inst, parts, l, res) {
  const err = (message) => res.errors.push({ line: l.n, text: l.text, message });
  const c = COMPONENTS[o.kind];
  if (o.kind === 'input') parts = readInput(inst, parts, l, res);
  for (const raw of parts) {
    const part = raw.trim();
    if (!part) continue;
    const mine = part.match(/^([A-Za-z]+\.[A-Za-z]+)\s*:\s*(.*)$/); // a copy's own value for a behaviour: Flips.back: "Chat"
    if (mine) {
      const k = copyKey(mine[1]);
      if (k) { inst[k] = unquote(mine[2].trim()); (res.ofCopy ||= []).push({ o, k, l }); } else err(`${KIND_NAME[o.kind]} has no property called "${mine[1]}"`);
      continue;
    }
    const m = part.match(/^([A-Za-z][\w -]*?)\s*:\s*(.*)$/);
    if (!m) { err(`I can't read "${part}". Write each property as name: value`); continue; }
    const key = m[1].toLowerCase().replace('color', 'colour'), val = m[2].trim();
    if (rowProps(o.kind).includes(key) && saysRow(val)) { (inst.fromRow ||= {})[key] = val; continue; } // picture: row.photo, on a card
    const num = () => { const n = Number(val); if (val === '' || !Number.isFinite(n)) { err(`${m[1]} is a number`); return null; } return n; };
    switch (key) {
      case 'x': case 'y': { const n = num(); if (n != null) inst[key] = n; break; }
      case 'width': { const n = num(); if (n != null) inst.w = n; break; }
      case 'height': { const n = num(); if (n != null) inst.h = n; break; }
      case 'hidden': inst.visible = !yes(val); break;
      case 'colour': case 'color': case 'pen colour': inst.color = unquote(val); break;
      case 'picture': { if (/^none$/i.test(val.trim())) { inst.image = ''; break; } const n = collectionName('Pictures', val); if (n == null) err(`Write a picture as Pictures.heart, or Pictures["my dog"] for a name with spaces`); else inst.image = n; break; }
      case 'sound': { const n = collectionName('Sounds', val); if (n == null) err(`Write a sound as Sounds.win, or Sounds["my song"] for a name with spaces`); else inst.sound = n; break; }
      case 'instrument': { const n = INSTRUMENT_NAMES.find((x) => x.toLowerCase() === unquote(val).toLowerCase()); if (n) inst.instrument = n; else err(`There's no instrument called ${val}. Use one of: ${INSTRUMENT_NAMES.join(', ')}`); break; }
      case 'checks': case 'shows': case 'lists': case 'marks': {
        const { source, where } = splitSourceWhere(val);
        inst.source = unquote(source);
        if (where) {
          try { parseWhere(where); inst.where = where; }
          catch (e) { err(`I couldn't read the where filter: ${e.message}`); }
        }
        break;
      }
      case 'allow open': inst.allowOpen = yes(val); break;
      case 'player': inst.player = yes(val); break;
      case 'show box': inst.showBox = yes(val); break;
      case 'match': inst.filterMode = unquote(val) === 'any' ? 'any' : 'all'; break;
      case 'valign': { const va = unquote(val).toLowerCase(); if (va === 'top' || va === 'bottom') inst.valign = va; break; }
      case 'style':
        if (o.kind === 'text') {
          const want = unquote(val).trim().toLowerCase();
          if (want === 'normal') delete inst.style; else if (TEXT_STYLES[want]) inst.style = want; else err(`A Text\u2019s style is heading, normal or caption, not ${val}`);
          break;
        }
        inst.gridStyle = unquote(val).toLowerCase() === 'toggle' ? 'toggle' : 'text'; break;
      case 'on': inst.on = yes(val); break;
      case 'take-photo button': inst.shutter = yes(val); break;
      case 'look': inst.look = unquote(val); break;
      case 'language': { const lang = boxLang(unquote(val)); if (!lang) err(`language is "python", "javascript" or "html", not ${val}`); else inst.language = lang; break; }
      case 'align': case 'justify': inst[key] = unquote(val); break;
      case 'wrap': case 'scroll': case 'border': case 'fill': inst[key] = yes(val); break;
      case 'gap': case 'padding': { const n = num(); if (n != null) inst[key] = n; break; }
      case 'every screen': case 'not on': {
        if (inst !== (o.instances[0])) { err('Write that on the object’s own line: every copy goes with it'); break; }
        if (key === 'every screen') { if (yes(val)) o.everyScreen = true; } else (res.notOn ||= []).push({ o, l, names: unquote(val).split(',').map((s) => s.trim()).filter(Boolean) });
        if (key === 'every screen') (res.everyScreen ||= []).push({ o, l });
        break;
      }
      case 'in': if (!unquote(val)) { err('Say which container it goes in, such as in: Panel'); break; } { const nth = val.match(/^(.*\S)\s*\(copy (\d+)\)$/i); inst._in = unquote(nth ? nth[1] : val); inst._inCopy = nth ? Number(nth[2]) : 1; inst._inLine = l; } break;
      case 'tab': inst.tab = unquote(val); break;
      case 'label': { const words = unquote(val).trim(); if (o.kind === 'dropdown' && !words) break; inst.label = words; if (!('label' in (c.extra || {})) && o.kind !== 'dropdown') res.notes.push({ line: l.n, text: l.text, message: `${KIND_NAME[o.kind]} doesn't use "label": kept as it is.` }); break; }
      case 'savesto': {
        if (!BOX_KINDS.includes(o.kind)) { err(`savesTo is for a ${listed(BOX_KINDS.map((k) => KIND_NAME[k]))}`); break; }
        inst.savesTo = unquote(val).trim();
        (res.savesTo ||= []).push({ inst, l });
        break;
      }
      case 'filters': {
        if (!FILTER_CONTROL_KINDS.includes(o.kind)) { err(`filters is for a ${listed(FILTER_CONTROL_KINDS.map((k) => KIND_NAME[k]))}`); break; }
        const specText = unquote(val).trim();
        if (!parseFilterSpec(specText)) { err(`Write filters as a Cards or Table name and column, such as filters: "HiresCards.type" or filters: "HiresCards.dueBack >="`); break; }
        inst.filters = specText;
        (res.filters ||= []).push({ inst, o, l });
        break;
      }
      case 'emptytext': inst.emptyText = unquote(val); break;
      case 'dates': if (/^words$/i.test(unquote(val))) inst.dates = 'words'; else err('dates can be "words", for 4 January 2027. Leave it out to show them as they’re kept, 2027-01-04'); break;
      case 'summary': {
        const parts = unquote(val).split(',').filter((x) => x.trim()).map((x) => { const [, name, kind] = x.match(/^\s*([A-Za-z_]\w*)\s*:\s*(\w+)\s*$/) || []; return [name, Object.keys(SUMMARIES).find((k) => k.toLowerCase() === kind?.toLowerCase()), x.trim()]; });
        const bad = parts.find(([, kind]) => !kind);
        if (bad) err(`Write summary as a column and one of ${Object.keys(SUMMARIES).join(', ')}, such as summary: "days: Total, tool: Count". This isn’t one: ${bad[2]}`); else inst.summary = parts.map(([n, k]) => `${n}: ${k}`).join(', ');
        break;
      }
      case 'headings': { const bad = unquote(val).split(',').find((x) => x.trim() && !/^\s*[A-Za-z_]\w*\s*:\s*\S/.test(x)); if (bad) err(`Write headings as a column and its words, such as headings: "hiredBy: Hired by, dueBack: Due back", with no commas in the words. This isn’t one: ${bad.trim()}`); else inst.headings = unquote(val); break; }
      case 'side': { const side = unquote(val).toLowerCase(); if (!['front', 'back', 'both'].includes(side)) err('side is front, back or both.'); else if (side !== 'front') inst.side = side; inst._sideLine = l; break; }
      case 'pen size': { const n = num(); if (n != null) inst.pen = n; break; }
      case 'link': case 'page': case 'file': case 'fills': case 'sends': case 'listens': case 'columns': case 'edits': case 'money': case 'also': case 'background': case 'options': case 'screens': case 'tabs': case 'titlefield': case 'bodyfield': case 'picturefield': case 'colourfield': case 'layout': case 'charttype': case 'xfield': case 'yfield': case 'field': inst[m[1]] = unquote(val); break;
      default: {
        const vm = m[1].match(/^variable\s+([A-Za-z_]\w*)$/i);
        if (vm) { const v = jsonValue(val); if (v.error) err(v.error); else (inst.vars ||= {})[vm[1]] = v.value; break; }
        if (!NAME.test(m[1])) { err(`${KIND_NAME[o.kind]} has no property called "${m[1]}"`); break; }
        if (/^(yes|no)$/i.test(val)) inst[m[1]] = yes(val);
        else { const v = jsonValue(val); inst[m[1]] = v.error ? unquote(val) : v.value; }
        if (!(m[1] in (c.extra || {})) && !(m[1] in c.props)) res.notes.push({ line: l.n, text: l.text, message: `${KIND_NAME[o.kind]} doesn't use "${m[1]}": kept as it is.` });
      }
    }
  }
}

// A Text input's own settings: label, takes, and from and to, which mean something different for each kind, so they're
// read together. Gives back the parts that every object has.
function readInput(inst, parts, l, res) {
  const err = (message) => res.errors.push({ line: l.n, text: l.text, message });
  const own = {}, rest = [];
  for (const part of parts) {
    const m = part.trim().match(/^(label|takes|from|to)\s*:\s*(.*)$/i);
    if (m) own[m[1].toLowerCase()] = unquote(m[2].trim()); else rest.push(part);
  }
  if (own.label) inst.label = own.label;
  if (own.takes && own.takes !== 'words') {
    const kind = INPUT_KINDS.find((k) => k.id === own.takes.toLowerCase());
    if (kind) inst.takes = kind.id;
    else { err(`A Text input can't take "${own.takes}". Use ${INPUT_KINDS.filter((k) => k.id).map((k) => `takes: "${k.id}"`).join(', ')}, or leave it out for words`); return rest; }
  }
  for (const k of ['from', 'to']) {
    if (!(k in own)) continue;
    const v = limitOf(inst.takes, own[k]);
    if (v !== undefined) inst[k] = v;
    else if (!inputKind(inst.takes).from) err(`${k} only works in a box that takes a number, a date or a time`);
    else err(`${k} is ${{ number: 'a number, such as 7', date: 'a date, such as "2027-02-13"', time: 'a time, such as "09:30"' }[inst.takes]}`);
  }
  const height = rest.map((p) => p.trim().match(/^height\s*:\s*([\d.]+)$/i)).find(Boolean);
  if (!height) { if (inst.label || inst.takes === 'long') inst.h = inputHeight(inst); }
  else if (inst.label && Number(height[1]) < 32 + LABEL_ROOM) res.notes.push({ line: l.n, text: l.text, message: `The label needs room as well as the box: make the height ${inputHeight(inst)}.` });
  return rest;
}

function placeNew(screen, kind, size, inst) {
  const k = COMPONENTS[kind];
  if (inst.w == null) inst.w = k.props.w;
  if (inst.h == null) inst.h = k.props.h;
  if (inst.x == null) inst.x = Math.round((size.w - inst.w) / 2);
  if (inst.popup) inst.y = 8; // always drawn in the middle
  if (inst.y == null) {
    const bottom = screen.objects.flatMap((o) => o.instances).filter((i) => i !== inst && !i.popup && i.y != null).reduce((m, i) => Math.max(m, i.y + i.h), 8);
    inst.y = Math.max(0, Math.min(bottom + 16, size.h - inst.h - 8));
  }
}

// A ready-made part's own settings, taken out of its line (ready-made-text.js); its pages are made once every screen is read
function ownSettings(part, pieces, l, res) {
  const own = takeSettings(part.face, pieces, unquote);
  if (!own.problem) return own;
  res.errors.push({ line: l.n, text: l.text, message: own.problem });
  return { given: {}, rest: [], version: null, from: null };
}
function startPart(part, screen, o, inst, own, l, res) {
  inst.sends = part.face.sends.map((s) => s.name).join(', ');
  inst.listens = part.face.actions.map((a) => a.name).join(', ');
  (res.parts ||= []).push({ screen, o, inst, id: part.id, version: own.version, from: own.from, given: own.given, lines: {}, l });
}

function readObjects(project, screen, lines, res) {
  const size = DEVICES[project.device] || DEVICES.web;
  const aimed = []; // the objects behaviours name (Draggable's dropOn), checked once they've all been read
  const noHeight = new Set(), placed = []; // boxes written with no height, and what was put on the screen for want of a y
  let o = null, part = null; // part: the ready-made component this object is
  for (const l of lines) {
    const err = (message) => res.errors.push({ line: l.n, text: l.text, message });
    const sub = /^\s+-/.test(l.text);
    const t = l.text.trim().replace(/^-\s*/, '');
    if (sub) {
      if (!o) { err('This line is indented, but there is no object above it'); continue; }
      let m;
      if ((m = t.match(/^variable\s+([A-Za-z_]\w*)\s*=\s*(.*)$/i))) {
        const v = jsonValue(m[2]);
        if (v.error) err(v.error); else o.instanceVars.push({ name: m[1], value: v.value });
        continue;
      }
      if ((m = t.match(/^behaviou?r\s+(.*)$/i))) {
        const r = readBehaviour(splitQuoted(m[1], ';'), o, (k) => KIND_NAME[k] ?? k);
        if (r.error) { err(r.error); continue; }
        (o.behaviours ||= []).push(r.behaviour);
        for (const t of r.targets) aimed.push({ ...t, l });
        continue;
      }
      if ((m = t.match(/^copy\b\s*(.*)$/i))) {
        let parts = splitQuoted(m[1], ';');
        const first = parts.shift().trim();
        const own = part && ownSettings(part, parts, l, res);
        if (own) parts = own.rest;
        const inst = { id: uid('i'), text: first ? unquote(first) : '', visible: true, vars: {}, ...structuredClone(COMPONENTS[o.kind].extra || {}) };
        if (part) startPart(part, screen, o, inst, own, l, res);
        readProps(o, inst, parts, l, res);
        const prev = o.instances[o.instances.length - 1], usual = COMPONENTS[o.kind].props; // (one in a container may not have its own yet)
        if (inst.w == null) inst.w = prev.w ?? usual.w;
        if (inst.h == null) inst.h = prev.h ?? usual.h;
        if (inst.x == null) inst.x = Math.min((prev.x ?? 0) + 16, size.w - inst.w);
        if (inst.y == null) inst.y = Math.min((prev.y ?? 0) + (prev.h ?? usual.h) + 12, size.h - inst.h);
        o.instances.push(inst);
        continue;
      }
      if (part) {
        const read = readRow(part.face, splitQuoted(t, ';'), unquote);
        if (read?.problem) { err(read.problem); continue; }
        if (read) {
          const now = res.parts.at(-1);
          (now.given[read.name] ||= []).push(read.row); (now.lines[read.name] ||= []).push(l);
          continue;
        }
        err(`Under a ${part.title.toLowerCase()}, write ${rowKinds(part.face).map((k) => `"${k} …"`).join(', ')}, "variable name = value", "copy" or "behaviour Draggable"`);
        continue;
      }
      err(`Under an object, write "variable name = value", "copy" or "behaviour Draggable"`);
      continue;
    }
    const hm = t.match(/^height\s*:\s*(\d+)$/i);
    if (hm) { screen.height = Math.max(size.h, Math.min(3000, Number(hm[1]))); o = null; continue; }
    const m = t.match(/^([A-Za-z_]\w*)\s*:\s*(.*)$/);
    if (!m) { o = null; err(`I can't read this object. Write it as Name: kind "text"; x: 24; y: 100`); continue; }
    let parts = splitQuoted(m[2], ';');
    const lead = parts.shift().trim();
    part = partNamed(lead);
    const kw = part ? [lead, 'embed'] : KIND_WORDS.find(([w]) => lead.toLowerCase() === w || lead.toLowerCase().startsWith(w + ' ') || lead.toLowerCase().startsWith(w + '"'));
    if (!kw) { o = null; err(`"${lead.split(/\s/)[0]}" isn't a kind of object.${meant(lead.split(/\s/)[0], [...KIND_WORDS.map(([w]) => w), ...PART_WORDS])}`); continue; }
    if (screen.objects.some((x) => x.name === m[1])) { o = null; err(`There's already an object called ${m[1]} on this screen`); continue; }
    const rest = lead.slice(kw[0].length).trim();
    const inst = { id: uid('i'), text: rest ? unquote(rest) : '', visible: true, vars: {}, ...structuredClone(COMPONENTS[kw[1]].extra || {}) };
    o = { name: m[1], kind: kw[1], instanceVars: [], instances: [inst] };
    if (part) {
      const own = ownSettings(part, parts, l, res);
      parts = own.rest;
      startPart(part, screen, o, inst, own, l, res);
    }
    readProps(o, inst, parts, l, res);
    if (o.kind === 'menu' && inst.screens) (res.menus ||= []).push({ l, names: inst.screens.split(',').map((s) => s.trim()).filter(Boolean) });
    if (part) { inst.w ??= Math.min(part.face.size.width, size.w - 16); inst.h ??= Math.min(part.face.size.height, size.h - 16); }
    screen.objects.push(o);
    (res.at ||= new Map()).set(o, l);
    if (res.lines) res.lines[`${screen.id}\0${o.name}`] = { line: l.n, text: l.text };
    if (inst.h == null && kw[1] === 'ticklist' && !inst.source) inst.h = ticksHeight(inst.label, dropdownOptions(inst).length);
    if (kw[1] === 'dropdown' && inst.label) {
      if (inst.h == null) inst.h = inputHeight(inst);
      else if (inst.h < 32 + LABEL_ROOM) res.notes.push({ line: l.n, text: l.text, message: `The label needs room as well as the box: make the height ${inputHeight(inst)}.` });
    }
    if (inst.h == null && isContainerKind(kw[1]) && kw[1] !== 'repeater') noHeight.add(inst);
    if (!inst._in) { if (inst.y == null && !inst.popup) placed.push(inst); placeNew(screen, kw[1], size, inst); }
  }
  for (const { o, k, l } of (res.ofCopy || []).splice(0)) {
    if (!copyValues(o).some((v) => v.key === k)) res.errors.push({ line: l.n, text: l.text, message: `${o.name} needs the ${k.split('.')[0]} behaviour before it can have ${k}. Write "- behaviour ${k.split('.')[0]}" under it.` });
  }
  const objectNames = screen.objects.map((x) => x.name), groupNames = (project.groups || []).map((g) => g.name);
  for (const { name, setting, l, b } of aimed) {
    const { takes, missing } = setting;
    if (setting.type === 'picture') continue; // one that isn't there is left off the page
    if (setting.type !== 'target') { (res.formNames ||= []).push({ name, setting, l, b, screen }); continue; } // a table or a screen: every one of those isn't known yet
    if (takes === 'container') {
      const boxes = screen.objects.filter((ob) => isContainerKind(ob.kind)).map((ob) => ob.name);
      if (!boxes.includes(name)) res.errors.push({ line: l.n, text: l.text, message: `${objectNames.includes(name) ? `${name} isn't a container` : `There's no container called "${name}" on this screen`} ${missing}.${meant(name, boxes)}` });
      continue;
    }
    const places = [...(takes === 'group' ? [] : objectNames), ...(takes === 'object' ? [] : groupNames)];
    if (!places.includes(name)) res.errors.push({ line: l.n, text: l.text, message: `There's no ${takes === 'group' ? 'group' : 'object'} called "${name}"${takes === 'group' ? '' : ' on this screen'} ${missing}.${meant(name, places)}` });
  }
  // resolve `in: ParentName` container references after all objects on the screen are read
  const byName = new Map(screen.objects.map((ob) => [ob.name, ob]));
  for (const ob of screen.objects) {
    for (const i of ob.instances) {
      const sideLine = i._sideLine;
      delete i._sideLine;
      if (sideLine && !hasSides(byName.get(i._in))) { delete i.side; res.errors.push({ line: sideLine.n, text: sideLine.text, message: `side is for something in a container that has the Flips behaviour.${i._in ? ` Write "- behaviour Flips" under ${i._in}.` : ''}` }); }
      if (!i._in) continue;
      const pName = i._in, l = i._inLine;
      const nth = i._inCopy;
      delete i._in; delete i._inLine; delete i._inCopy;
      const pObj = byName.get(pName);
      if (!pObj) {
        res.errors.push({ line: l.n, text: l.text, message: `There's no container called "${pName}" on this screen.${meant(pName, [...byName.keys()])}` });
        placeNew(screen, ob.kind, size, i);
        continue;
      }
      if (!isContainerKind(pObj.kind)) {
        res.errors.push({ line: l.n, text: l.text, message: `${pName} can't hold other objects; put objects inside a Container, Tabs or Cards.` });
        placeNew(screen, ob.kind, size, i);
        continue;
      }
      if (pObj === ob) {
        res.errors.push({ line: l.n, text: l.text, message: `${ob.name} can't be inside itself.` });
        placeNew(screen, ob.kind, size, i);
        continue;
      }
      const pInst = pObj.instances[nth - 1];
      if (!pInst) {
        res.errors.push({ line: l.n, text: l.text, message: `${pName} has ${pObj.instances.length === 1 ? 'only 1 copy' : `${pObj.instances.length} copies`}, so there's no copy ${nth}.` });
        placeNew(screen, ob.kind, size, i);
        continue;
      }
      const nest = pObj.kind === 'repeater' && ob.kind === 'repeater';
      if (nest) { res.errors.push({ line: l.n, text: l.text, message: `${ob.name} can't be on a card: Cards can't go inside Cards.` }); placeNew(screen, ob.kind, size, i); continue; }
      i.parent = pInst.id;
      if (pObj.kind === 'tabs') {
        const names = tabNames(pInst.tabs);
        if (!i.tab && names.length) i.tab = names[0];
      }
      const pLayout = insideLayout(pObj.kind, pInst);
      const k = COMPONENTS[ob.kind], wide = i.w;
      if (i.w == null) i.w = k.props.w;
      if (i.h == null) i.h = k.props.h;
      if (pObj.kind === 'repeater') { // under what's on the card already, and no wider than it, unless it says
        placeOnCard(screen, pInst, i, { x: i.x == null, y: i.y == null });
        if (wide != null) i.w = wide;
      } else if (pLayout !== 'free') {
        if (i.x == null) i.x = 0;
        if (i.y == null) i.y = 0;
      } else {
        if (i.x == null) i.x = 0;
        if (i.y == null) i.y = 0;
      }
    }
  }
  // detect cycles among container parent links
  const byId = new Map();
  for (const ob of screen.objects) for (const i of ob.instances) byId.set(i.id, { ob, i });
  for (const ob of screen.objects) {
    for (const i of ob.instances) {
      if (!i.parent) continue;
      const seen = new Set([i.id]);
      let cur = i.parent;
      while (cur) {
        if (seen.has(cur)) {
          res.errors.push({ line: lines[0]?.n || 1, text: ob.name, message: `${ob.name} is nested inside itself (a cycle of containers).` });
          delete i.parent;
          break;
        }
        seen.add(cur);
        cur = byId.get(cur)?.i?.parent;
      }
    }
  }
  // Tabs open on a tab they have: with no value: written they had the example's, "Overview", and showed nothing until one was clicked
  for (const ob of screen.objects) if (ob.kind === 'tabs') for (const i of ob.instances) { const names = tabNames(i.tabs); if (names.length && i.value && !names.includes(i.value)) { i.value = names[0]; i.index = 0; } }
  // a Container or Tabs that holds things and has no height: as tall as they need, not the 44 pixels of an empty one
  const tall = sizeOf(project, screen), before = [...noHeight].map((i) => i.h).join();
  giveHeights(screen, tall, noHeight);
  if (placed.length && [...noHeight].map((i) => i.h).join() !== before) { // what comes under one of those moves down
    const top = screen.objects.flatMap((ob) => ob.instances).filter((i) => !i.parent && !i.popup);
    for (const i of placed.filter((p) => top.indexOf(p) > 0)) i.y = Math.max(0, Math.min(top.slice(0, top.indexOf(i)).reduce((m, x) => Math.max(m, x.y + x.h), 8) + 16, tall.h - i.h - 8));
  }
  // every copy holds each object variable, as the editor keeps them (a copy's own value was written; the rest start the same)
  for (const ob of screen.objects) for (const i of ob.instances) for (const iv of ob.instanceVars) if (!(iv.name in (i.vars ||= {}))) i.vars[iv.name] = structuredClone(iv.value);
}

// ---- pass 2: events ----

// Lines under the headings of one sheet → events. Lines before the first heading are a function's list of actions.
function readEvents(lines, names, res, { listFirst = false } = {}) {
  const top = [];
  // Every heading with the same # too many, as under # Function: they're read as if the first were ##
  const marks = lines.map((l) => /^\s*(#{2,})/.exec(l.text)?.[1].length).filter(Boolean), extra = marks.length ? Math.min(...marks) - 2 : 0;
  const stack = []; // stack[d]: the latest event at depth d
  let cur = null;
  for (const l of lines) {
    const err = (message) => res.errors.push({ line: l.n, text: l.text, message });
    const t = l.text.trim();
    if (t === '') continue;
    if (t.startsWith('//')) {
      const comment = t.slice(2).trim();
      if (comment) top.push(newEvent({ comment }));
      else err('Write a comment after //.');
      stack.length = 0;
      cur = null;
      continue;
    }
    const h = t.match(/^(#{2,})\s*(.*)$/);
    if (h) {
      const depth = h[1].length - 2 - extra;
      if (depth > stack.length) { err(`This heading has too many #: a sub-event has one more # than the event above it`); cur = null; continue; }
      const words = h[2].trim();
      const ev = { id: uid('e'), else: false, conds: [], actions: [], children: [] };
      (res.lines ||= {})[ev.id] = { line: l.n, text: l.text };
      let condText = words;
      if (/^else$/i.test(words)) { ev.else = true; condText = ''; }
      else if (/^else if\s+/i.test(words)) { ev.else = true; condText = words.replace(/^else if\s+/i, ''); }
      else if (/^always$/i.test(words)) condText = '';
      else if (words === '') { err(`Write the event's conditions after the #, or Always`); }
      const { once, rest } = takeOnce(condText); // Once while score >= 10
      condText = rest;
      const siblings = depth === 0 ? top : stack[depth - 1].children;
      if (ev.else && !siblings.some((row) => row.comment == null)) err(`Else needs an event above it at the same level`);
      const ctx = loopContext(stack.slice(0, depth));
      const wheres = condText ? splitTop(condText, ' where ') : []; // For each row in songs where row.length > 3
      const before = wheres.length > 1 ? splitTop(wheres[0], ' and ').map((x) => x.trim()) : [];
      if (wheres.length > 2) err('Use where once in an event heading, and join the conditions after it with and, or with or.');
      else if (before.length && !isLoopLine(before.at(-1)) && !(before.length === 1 && isTriggerLine(before[0], names))) err('where goes after a loop, like For each row in songs where row.length > 3, or after a trigger. For a condition on its own, leave where out.');
      const checks = wheres.length > 1 ? wheres.slice(1).join(' and ') : condText;
      const orParts = checks ? splitTop(checks, ' or ') : [];
      const andParts = checks ? splitTop(checks, ' and ') : [];
      if (orParts.length > 1 && andParts.length > 1) {
        err('Don\u2019t mix "and" and "or" in one event heading — use a sub-event instead.');
      }
      const isOr = orParts.length > 1 && andParts.length <= 1;
      if (isOr) ev.or = true;
      if (isOr && once) err(`${ONCE} doesn't work with "or". Write an event for each condition.`);
      if (isOr && before.length > 1) err('With "or" after where, the loop goes first on the line. Put what comes before it in the event above.');
      if (isOr && !before.length && orParts.some((x) => isTriggerLine(x.trim(), names))) err('A trigger can\u2019t be joined with "or". Write its conditions after where, like SaveButton clicked where score > 3 or lives > 0. Two triggers need an event each.');
      if (isOr && !before.length && orParts.some((x) => isLoopLine(x.trim()))) err('A loop can\u2019t be joined with "or". Write its conditions after where, like For each row in songs where row.length > 3 or row.length < 1.');
      const condParts = [...before, ...(isOr ? orParts : andParts)].map((x) => x.trim()).filter(Boolean);
      const lineNotes = [], now = [];
      for (const c of condParts) {
        const r = readLine('cond', c, names, ctx);
        if (r.error && /^After\s/.test(c)) { // After songs loaded: the form is kept (LANGUAGE.md), but only a time works so far
          const what = c.replace(/^After\s+/, ''), waited = matchLine('cond', what, names);
          if (waited.item && CONDITIONS[waited.item.type]?.trigger) r.error = `After can only wait for a time so far, like After 2 seconds. Give this an event of its own: ## ${what}`;
        }
        if (r.error) { res.errors.push({ line: l.n, text: l.text, message: (condParts.length > 1 ? `${c}: ${r.error}` : r.error) + (depth === 0 && /^I can't read this as a condition/.test(r.error) ? ' If it\'s a note, start it with // in place of ##.' : '') }); continue; }
        ev.conds.push(r.item);
        now.push(r.fixed ?? c);
        for (const n of r.notes) lineNotes.push({ line: l.n, text: l.text, message: n, ...(r.fixed ? { fix: l.text.replace(c, r.fixed) } : {}) });
      }
      if (once) ev.conds.push({ type: 'triggerOnce' });
      // the older lines: "score >= 10 and Once while true", "For each row in songs and row.length > 3"
      const allRead = now.length === condParts.length, oldOnce = !isOr && !once && now.length > 1 && now.at(-1) === ONCE_ALONE;
      const oldLoop = !isOr && !before.length && now.slice(0, oldOnce ? -2 : -1).some(isLoopLine);
      if (allRead && (oldOnce || oldLoop)) {
        const lead = l.text.slice(0, l.text.lastIndexOf(condText));
        lineNotes.unshift({ line: l.n, text: l.text, message: oldLoop ? 'A loop\u2019s conditions now go after where.' : `${ONCE} now goes in front of the condition.`, fix: `${lead}${headWords(now)}` }); // first, with the other fixes in it
      }
      res.notes.push(...lineNotes);
      siblings.push(ev);
      stack.length = depth;
      stack[depth] = ev;
      cur = ev;
      continue;
    }
    if (/^#/.test(t)) { err(`An event's heading starts with ##`); continue; }
    if (!/^-/.test(t)) { err(`I can't read this line. Actions start with "- "`); continue; }
    if (!cur) {
      if (!listFirst) { err(`This action has no event above it: start an event with ##`); continue; }
      cur = { id: uid('e'), else: false, conds: [], actions: [], children: [] };
      (res.lines ||= {})[cur.id] = { line: l.n, text: l.text };
      top.push(cur);
      stack[0] = cur;
    }
    const body = t.replace(/^-\s*/, ''), change = names.fn && body.match(/^([A-Za-z_]\w*)\s*([+-])=\s*(.+)$/);
    const r = readLine('act', change && names.scope.locals.includes(change[1]) ? `${change[1]} = ${changedBy(...change.slice(1))}` : body, names, loopContext(stack.slice(0, stack.indexOf(cur) + 1)));
    if (r.error) { err(sayInstead(body, names, stack.indexOf(cur) + 1) || r.error); continue; }
    const fixed = writesComputed(names.project, r.item, ACTIONS[r.item.type]);
    if (fixed) { err(fixed); continue; }
    cur.actions.push(r.item);
    if (r.item.type === NAME_IT) nameIt(names, r.item.name, l);
    for (const n of r.notes) res.notes.push({ line: l.n, text: l.text, message: n, ...(r.fixed ? { fix: l.text.replace(body, r.fixed) } : {}) });
  }
  return top;
}

function isTriggerLine(line, names) {
  const { item } = matchLine('cond', line, names);
  return !!item && !!CONDITIONS[item.type]?.trigger;
}

// the nearest loop and clicked list above a line (for LoopItem and ClickedItem notes)
function loopContext(events) {
  const ctx = {};
  for (const ev of [...events].reverse()) {
    for (const c of ev.conds) {
      if (!ctx.loop && c.type === 'forEachRow') ctx.loop = 'row';
      if (!ctx.loop && c.type === 'forEach') ctx.loop = 'item';
      if (!ctx.clicked && c.type === 'onItemClicked') ctx.clicked = c.target;
    }
  }
  return ctx;
}

// One condition or action, with its values checked and old ways of writing noted. → { item, notes, fixed? } or { error }
function readLine(kind, text, names, ctx) {
  // a Text input is set by its text; .value is how a number box is read, so writing it means the same thing
  if (kind === 'act') text = text.replace(/^([A-Za-z_]\w*)\.value(\s*=)/, (all, name, eq) => (names.objects.get(name)?.kind === 'input' ? `${name}.text${eq}` : all));
  const r = matchLine(kind, text, names);
  if (r.error) return r;
  const notes = [];
  let fixed = null;
  if (r.old || r.oldOp) {
    notes.push(r.old ? 'This is the old way of writing this line.' : 'Compare with == (and != <= >=).');
  }
  const canonical = lineText(kind, r.item, names.scope.screens);
  if (r.old || r.oldOp) fixed = canonical;
  else if (text.replace(/\s+/g, '') !== canonical.replace(/\s+/g, '') && text.replace(/\s+/g, '').toLowerCase() === canonical.replace(/\s+/g, '').toLowerCase()) {
    notes.push(`Write it with these capitals: ${canonical}`);
    fixed = canonical;
  }
  // values written an old way (they still work)
  let line = fixed ?? text;
  for (const v of valuesOf(r.entry, r.item)) {
    const o = oldValueForms(v, ctx);
    if (!o.notes.length) continue;
    notes.push(...o.notes);
    if (o.fixed !== v) line = line.replace(v, o.fixed);
  }
  if (line !== text) fixed = line;
  return { item: r.item, notes, fixed };
}

// ---- the whole app ----

export function readEventText(text) {
  const res = { errors: [], notes: [], uploads: [], lines: {} }; // lines: event id -> where it's written, for a problem found by trying the app
  const { lines: all, parts: codes, slips } = takeCodes(String(text ?? '').replace(/\r\n?/g, '\n').split('\n').map((t, i) => ({ n: i + 1, text: t })));
  const lines = all.filter((l) => !/^\s*```/.test(l.text) && l.text.trim() !== '---');
  const project = { version: POSITIONS_FROM, name: 'My app', device: 'web', features: { level: 4 }, variables: [], screens: [], allScreens: { events: [] }, functions: [], assets: [], sounds: [] };
  const sections = splitSections(lines);
  const later = []; // [{ lines, sheet, screen?, fn?, listFirst }]
  const err = (l, message) => res.errors.push({ line: l.n, text: l.text, message });

  for (const s of sections) {
    const head = { n: s.line, text: s.title == null ? '' : `# ${s.title}` };
    let m;
    if (s.title == null || /^app\b/i.test(s.title)) {
      if (s.title != null) project.name = s.title.replace(/^app\s*/i, '') || 'My app';
      let table = null;
      for (const l of s.lines) {
        if (l.text.trim() === '') continue;
        if (/^\s+\|/.test(l.text) || (table && /^\|/.test(l.text.trim()))) {
          if (!table) { err(l, 'A table row needs a "- table" line above it'); continue; }
          (table._rows ||= []).push(l);
          continue;
        }
        if (/^#{2,}/.test(l.text.trim())) { err(l, 'Events go under a screen (# Screen Home) or # All screens'); continue; }
        if (!/^\s*-/.test(l.text)) { err(l, `I can't read this line. App lines start with "- "`); continue; }
        const under = /^\s+-\s*computed\b/i.test(l.text) && table?.table; // a column of the table above
        if (under) { readComputed(project, l.text.trim().replace(/^-\s*/, ''), l, res, table); continue; }
        const read = readAppLine(project, l, res); // the table, nothing, or a number when the line couldn't be read
        table = typeof read === 'number' ? {} : read || null; // (then its rows aren't pointed out as well)
      }
      for (const v of project.variables) if (v._rows) { readTableRows(v, v._rows, res); delete v._rows; }
    } else if ((m = s.title.match(/^computed\s+(?:([A-Za-z_]\w*)\.)?([A-Za-z_]\w*)\s*$/i))) {
      const table = m[1] && project.variables.find((v) => v.table && v.name === m[1]);
      if (m[1] && !table) { err(head, `There's no table called "${m[1]}".${meant(m[1], project.variables.filter((v) => v.table).map((v) => v.name))}`); continue; }
      const { steps, errors, at } = readSteps(s.lines);
      res.errors.push(...errors);
      if (!steps.length && !errors.length) err(head, `Write ${m[2]}'s steps under this heading. The last one is - Return and the answer.`);
      setComputed(project, table, m[2], { steps }, head, res, at);
    } else if (/^all screens$/i.test(s.title)) {
      later.push({ lines: s.lines, sheet: project.allScreens.events });
    } else if ((m = s.title.match(/^function\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(,\s*only the picked ones)?\s*$/i))) {
      const params = m[2].split(',').map((x) => x.trim()).filter(Boolean);
      const bad = params.find((p) => !NAME.test(p));
      if (bad) { err(head, `"${bad}" can't be a parameter's name: use letters, numbers and _`); continue; }
      if (project.functions.some((f) => f.name === m[1])) { err(head, `There's already a function called ${m[1]}`); continue; }
      const fn = { id: uid('f'), name: m[1], params, ...(m[3] ? { copyPicked: true } : {}), events: [] };
      project.functions.push(fn);
      later.push({ lines: s.lines, fn, listFirst: true });
    } else if ((m = s.title.match(/^screen\s+(.+)$/i))) {
      const name = m[1].trim();
      if (project.screens.some((x) => x.name === name)) { err(head, `There's already a screen called ${name}`); continue; }
      const screen = { id: uid('s'), name, objects: [], events: [] };
      project.screens.push(screen);
      const first = s.lines.findIndex((l) => /^\s*(?:#{2,}|\/\/)/.test(l.text));
      const objLines = (first < 0 ? s.lines : s.lines.slice(0, first)).filter((l) => l.text.trim() !== '');
      readObjects(project, screen, objLines, res);
      later.push({ lines: first < 0 ? [] : s.lines.slice(first), sheet: screen.events, screen });
    } else {
      err(head, `I don't know "# ${s.title}". Sections are # App, # All screens, # Computed name, # Function Name(), # Code Name and # Screen Name.${meant(s.title.split(/\s/)[0], ['App', 'Screen', 'Function', 'Code', 'Computed'])}`);
    }
  }
  for (const s of project.screens) {
    keepCardWords(s, (source) => project.variables.find((v) => v.name === source)?.table?.fields.map((f) => f.name) || [], (name, props) => Object.assign(addObject(s, 'text', sizeOf(project), name).inst, props));
  }
  for (const { problem, ...at } of slips) err(at, problem);
  for (const { name, lang, code, problem, ...at } of codes) {
    const taken = [...project.functions, ...project.variables, ...(project.codes || []), ...project.screens.flatMap((s) => s.objects)].some((x) => x.name === name);
    const why = !NAME.test(name) ? `"${name}" can't be the code's name: use letters, numbers and _, like # Code OrderList` : problem || (taken ? `There's already something called ${name}` : signature({ name, lang, code }).problem);
    if (why) err(at, why);
    if (NAME.test(name) && !taken) (project.codes ||= []).push({ id: uid('c'), name, lang: lang || 'python', code }); // kept, so its events don't each complain too
  }
  const tableNames = project.variables.filter((v) => v.table).map((v) => v.name);
  // every screen is known now: the ones a Menu names, and the ones an object on every screen isn't on
  const screenCalled = (l, name) => { const s = project.screens.find((x) => x.name === name); if (!s) err(l, `There's no screen called "${name}".${meant(name, project.screens.map((x) => x.name))}`); return s; };
  for (const { o, l, names } of res.notOn || []) {
    if (!o.everyScreen) err(l, 'not on is for something with every screen: yes');
    else {
      const own = project.screens.find((s) => s.objects.includes(o));
      if (names.includes(own.name)) err(l, `${o.name} was made on ${own.name}, so it's always there. Write it under a screen that shows it instead.`);
      o.notOn = names.map((n) => screenCalled(l, n)?.id).filter(Boolean);
    }
  }
  for (const { o, l } of res.everyScreen || []) if (o.everyScreen && o.instances.some((i) => i.parent)) err(l, `${o.name} is inside something. Put every screen: yes on what it's in, and it goes along.`);
  for (const { l, names } of res.menus || []) for (const n of names) screenCalled(l, n);
  for (const { name, setting, l, b, screen } of res.formNames || []) {
    if (setting.type === 'screen') {
      if (project.screens.some((x) => x.name === name) || (b.id === 'opensForm' && panelNamed(screen, name))) continue;
      const other = setting.also?.find(([w]) => w === name.toLowerCase());
      if (other) b[setting.name] = other[0]; else screenCalled(l, name);
    } else if (!tableNames.includes(name)) err(l, `There's no table called "${name}" ${setting.missing}.${meant(name, tableNames)}`);
  }
  for (const { inst, l } of res.savesTo || []) {
    if (/^nothing$/i.test(inst.savesTo)) { inst.savesTo = NOT_SAVED; continue; }
    const [table, column] = columnOf(inst.savesTo) || [], fields = project.variables.find((v) => v.name === table)?.table?.fields;
    if (!table) err(l, `Write savesTo as a table and one of its columns, such as savesTo: "${tableNames[0] || 'hires'}.name", or savesTo: "nothing" for a box that isn't meant to be saved`);
    else if (!fields) err(l, `There's no table called "${table}" for savesTo.${meant(table, tableNames)}`);
    else if (!fields.some((f) => f.name === column)) err(l, `${table} has no column called "${column}".${meant(column, fields.map((f) => f.name))}`);
  }
  for (const { inst, o, l } of res.filters || []) {
    const sc = project.screens.find((s) => s.objects.includes(o));
    const spec = parseFilterSpec(inst.filters);
    const target = sc?.objects.find((x) => x.name === spec.target);
    if (!target) err(l, `There's no Cards or Table called "${spec.target}" on ${sc?.name} for filters.${meant(spec.target, (sc?.objects || []).filter((x) => FILTER_TARGET_KINDS.includes(x.kind)).map((x) => x.name))}`);
    else if (!FILTER_TARGET_KINDS.includes(target.kind)) err(l, `${spec.target} isn't Cards or a Table, so filters can't point to it.`);
    else {
      const tbl = target.instances?.[0]?.source && project.variables.find((v) => v.name === target.instances[0].source && v.table);
      if (tbl && !tbl.table.fields.some((f) => f.name === spec.column)) {
        err(l, `${tbl.name} has no column called "${spec.column}" for filters.${meant(spec.column, tbl.table.fields.map((f) => f.name))}`);
      }
    }
    if ((o.kind === 'dropdown' || o.kind === 'ticklist') && !inst.source && inst.options === COMPONENTS[o.kind].extra.options) {
      inst.options = '';
      if (o.kind === 'dropdown' && inst.value === COMPONENTS.dropdown.extra.value) inst.value = '';
    }
  }
  if (res.at) for (const s of project.screens) if (s.objects.some((o) => o.instances.some((i) => i.fromRow || i.parent))) for (const { o, message } of cardProblems(project, s, exprScopeFor(project, s))) err(res.at.get(o), message);
  if (res.at) for (const { o, message } of [...neededProblems(project), ...printedProblems(project)]) err(res.at.get(o), message);
  for (const k of ['notOn', 'everyScreen', 'menus', 'at', 'formNames', 'savesTo', 'filters']) delete res[k];
  const made = makePages(project, res.parts || [], res.uploads.filter((u) => u.kind === 'page' || u.kind === '3D file').map((u) => u.name), err);
  delete res.parts;
  if (!project.screens.length) project.screens.push({ id: uid('s'), name: 'Home', objects: [], events: [] });
  if (res.uploads.length) {
    // named so values can use them (Pictures.dog); the files aren't in the text, so Paste asks for them again
    project.assets = res.uploads.filter((u) => u.kind === 'picture').map((u) => ({ name: u.name, data: '' }));
    project.sounds = res.uploads.filter((u) => u.kind === 'sound').map((u) => ({ name: u.name, ...(u.title ? { title: u.title } : {}), data: '' }));
    const pages = res.uploads.filter((u) => u.kind === 'page');
    if (pages.length) project.pages = pages.map((u) => ({ name: u.name, data: '' }));
  }

  settleComputed(project);
  // pass 2: every name is known now
  for (const job of later) {
    if (job.fn) {
      const names = nameKinds(project, { fn: job.fn }, { reading: true });
      const events = readEvents(job.lines, names, res, { listFirst: true });
      unusedNames(events, names, res);
      job.fn.events = events;
      const hasHeadings = job.lines.some((l) => /^\s*#{2,}/.test(l.text));
      if (hasHeadings && events.length <= 1 && !events.some((e) => e.else || e.conds.length || e.children.length)) job.fn.asSheet = true;
    } else {
      const names = nameKinds(project, { screen: job.screen });
      job.sheet.push(...readEvents(job.lines, names, res));
    }
  }
  const told = res.computed, scope = told && exprScopeFor(project, null);
  delete res.computed;
  if (told) for (const { item, message, step } of computedProblems(project, scope)) {
    const { l, at } = told.get(item.label), empty = !inSteps(item.computed) && !item.computed.f;
    if (empty && !item.computed.f && res.errors.some((e) => e.line === l.n)) continue;
    err(at?.get(step) || l, empty ? `Nothing says how ${item.name} is worked out. Write ${item.table ? `"  - computed ${item.name} = …" under the table's line` : `"- computed ${item.name} = …"`}, or its steps under "# Computed ${item.label}".` : message);
  }
  // the uploads were only named so values could use them: the files aren't in the text (Paste lists them)
  project.assets = []; project.sounds = []; delete project.pages;
  if (made.length) project.pages = made;
  res.errors.sort((a, b) => a.line - b.line);
  res.notes.sort((a, b) => a.line - b.line);
  return { project: checkProject(project), ...res };
}

// The notes' fixes applied to the text (Paste's "Fix these").
export function applyFixes(text, notes) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  for (const n of notes) if (n.fix != null && lines[n.line - 1] === n.text) lines[n.line - 1] = n.fix;
  return lines.join('\n');
}

// Read one sheet's event text (for the editable Text view in the Events tab): keeps the app's screens, objects,
// variables and media untouched and parses only the events for `target` ({ screen } | { all: true } | { fn }).
export function readSheetEventText(project, target, text) {
  const res = { errors: [], notes: [] };
  const rawLines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n').map((t, i) => ({ n: i + 1, text: t }));
  const lines = [];
  let sawHeader = false;
  for (const l of rawLines) {
    const t = l.text.trim();
    if (/^\s*```/.test(l.text) || t === '---') continue;
    if (!sawHeader && /^#\s/.test(t)) { sawHeader = true; continue; } // skip the sheet's own "# Screen …" / "# All screens" / "# Function …" title line
    if (/^#\s/.test(t)) { res.errors.push({ line: l.n, text: l.text, message: 'Only edit this sheet’s events here (use New app from text… for a whole app).' }); continue; }
    lines.push(l);
  }
  const names = nameKinds(project, target, { reading: true });
  const events = readEvents(lines, names, res, { listFirst: !!target?.fn });
  unusedNames(events, names, res);
  const hasHeadings = lines.some((l) => /^\s*#{2,}/.test(l.text));
  const asSheet = !!target?.fn && hasHeadings && events.length <= 1 && !events.some((e) => e.else || e.conds.length || e.children.length);
  res.errors.sort((a, b) => a.line - b.line);
  res.notes.sort((a, b) => a.line - b.line);
  return { events, asSheet, ...res };
}
