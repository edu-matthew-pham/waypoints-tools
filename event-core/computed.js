// Computed values: a table column or a variable that keeps its own answer up to date. No event sets it.
//
//   a variable: { name, value, computed }          one answer for the whole app (value: only an example of its kind, 0 or '')
//   a column:   { name, type, computed } in table.fields   one answer for each row (type: worked out here, never chosen)
//   computed = { f: 'daysLate * feePerDay' }        on one line, or
//   computed = { steps: [step] }                    in steps, each one:
//     { set: 'until', to: 'returnedOn' }            name a value. Only these steps can see it
//     { if: 'returnedOn == ""', then: [step], else?: [step] }
//     { return: 'days' }                            the answer: nothing after it runs
//     { note: '…' }                                 a // note
//
// In a column, a column of the same row is its plain name (dueBack; row.dueBack reads too), and comes before a variable
// with that name. A computed value only ever gives an answer: it can't change anything, read the screen or be random.
// The engine (runtime.js) keeps the answers fresh with ComputedValues, below. No DOM in here.
import { parse, evaluate, check, ExprError, isRecord, fieldOf, FUNCTION_NAMES, LOOP_NAMES, LOOP_WORDS, COLLECTIONS } from './expr.js';
import { allEvents, CALL, RETURN, NAME_IT } from './events.js';
import { findFunction, functionsOf, ownNames } from './functions.js';
import { meant } from './names.js';

export const isComputed = (x) => !!x?.computed;
export const typedFields = (fields) => (fields || []).filter((f) => !f.computed); // the columns people and events fill in
export const inSteps = (c) => Array.isArray(c?.steps);
const testOf = (cond) => `if(${cond}, true, false)`; // the formula language only has tests inside if()

// every computed value: [{ key, name, label, computed, variable } or { …, table, field }]
export function computedIn(project) {
  return (project?.variables || []).flatMap((v) => [
    ...(v.computed && !v.table ? [{ key: `var:${v.name}`, name: v.name, label: v.name, computed: v.computed, variable: v }] : []),
    ...(v.table?.fields || []).filter(isComputed).map((f) => ({ key: `col:${v.name}.${f.name}`, name: f.name, label: `${v.name}.${f.name}`, computed: f.computed, table: v, field: f })),
  ]);
}

// ---------- the formulas inside one ----------
// every formula, in order: fn(formula, 'value' | 'test', the step). What it returns takes the formula's place
export function mapFormulas(computed, fn) {
  const steps = (list) => list.map((s) => ('set' in s ? { ...s, to: fn(s.to, 'value', s) } : 'return' in s ? { ...s, return: fn(s.return, 'value', s) }
    : 'if' in s ? { ...s, if: fn(s.if, 'test', s), then: steps(s.then || []), ...(s.else ? { else: steps(s.else) } : {}) } : s));
  return inSteps(computed) ? { steps: steps(computed.steps) } : { f: fn(computed.f ?? '', 'value', null) };
}
export function formulasOf(computed) { const out = []; mapFormulas(computed, (src, kind, step) => { out.push({ src, kind, step }); return src; }); return out; }
export function* allSteps(steps) { for (const s of steps || []) { yield s; yield* allSteps(s.then); yield* allSteps(s.else); } }
export const stepNames = (computed) => new Set([...allSteps(computed?.steps)].filter((s) => 'set' in s).map((s) => s.set));
const treeOf = ({ src, kind }) => parse(kind === 'test' ? testOf(src) : String(src ?? ''));

// ---------- what one uses ----------
const NOW = new Set(['today', 'time', 'daysAgo']);
const ADDS_UP = new Set(['sum', 'average', 'min', 'max']);

// -> { own: columns of its own row, outer: what it uses besides ('var:fee', 'col:hires.lateFee', 'rows:hires'), now: does it use today's date or the time }
export function usesOf(project, item) {
  const out = { own: new Set(), outer: new Set(), now: false };
  const kinds = new Map(project.variables.map((v) => [v.name, v]));
  const looked = new Set();
  const whole = (v) => { out.outer.add(`rows:${v.name}`); for (const f of v.table.fields) out.outer.add(`col:${v.name}.${f.name}`); };
  const walker = (hidden, own) => {
    const isTable = (n) => n?.k === 'var' && !hidden.has(n.name) && !own?.has(n.name) && kinds.get(n.name)?.table && kinds.get(n.name);
    // rows of a table, perhaps only some: hires, filter(hires, "status", "out"), hires[0]. -> the table, having noted what choosing them used
    const rowsOf = (n) => {
      const t = isTable(n);
      if (t) { out.outer.add(`rows:${t.name}`); return t; }
      const picks = n?.k === 'call' && (n.name === 'filter' || n.name === 'find') && n.args.length === 3 && n.args[1].k === 'str' && n.args[1].v !== 'any';
      const from = picks ? rowsOf(n.args[0]) : n?.k === 'index' ? rowsOf(n.e) : null;
      if (!from) return null;
      if (picks) out.outer.add(`col:${from.name}.${n.args[1].v}`);
      walk(picks ? n.args[2] : n.i);
      return from;
    };
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (n.k === 'call') {
        if (NOW.has(n.name)) out.now = true;
        const f = findFunction(project, n.name);
        if (f && !looked.has(f.name)) { looked.add(f.name); inFunction(f); }
        if (n.name === 'count' && n.args.length === 1 && rowsOf(n.args[0])) return;
        if (ADDS_UP.has(n.name) && n.args.length === 2 && n.args[1].k === 'str') { const t = rowsOf(n.args[0]); if (t) { out.outer.add(`col:${t.name}.${n.args[1].v}`); return; } }
        if (n.name === 'addWorkingDays' && !f && n.args.length === 4 && n.args[3].k === 'str') { const t = rowsOf(n.args[2]); if (t) { out.outer.add(`col:${t.name}.${n.args[3].v}`); walk(n.args.slice(0, 2)); return; } }
      }
      if (n.k === 'field') { const t = rowsOf(n.e); if (t) { out.outer.add(`col:${t.name}.${n.name}`); return; } }
      if (n.k === 'prop') { if (own && n.obj === 'row') out.own.add(n.prop); else walk({ k: 'var', name: n.obj }); return; }
      if (n.k === 'var') {
        if (hidden.has(n.name)) return;
        if (own?.has(n.name)) { out.own.add(n.name); return; }
        const v = kinds.get(n.name);
        if (v?.table) whole(v); else if (v) out.outer.add(`var:${n.name}`);
        return;
      }
      if (n.k === 'call' || n.k === 'index') { const t = rowsOf(n); if (t) { whole(t); return; } } // rows that go somewhere else: all their columns
      for (const x of Object.values(n)) if (x && typeof x === 'object') walk(x);
    };
    return walk;
  };
  const inFunction = (f) => {
    const walk = walker(ownNames(f), null);
    for (const ev of allEvents(f.events)) for (const it of [...(ev.conds || []), ...(ev.actions || [])]) {
      for (const v of Object.values(it).flatMap((x) => (x && typeof x === 'object' ? Object.values(x) : [x]))) if (typeof v === 'string') { try { walk(parse(v)); } catch { /* not a formula */ } }
      const called = it.type === CALL && findFunction(project, it.fn);
      if (called && !looked.has(called.name)) { looked.add(called.name); inFunction(called); }
    }
  };
  const walk = walker(stepNames(item.computed), item.table ? new Set(item.table.table.fields.map((f) => f.name)) : null);
  for (const formula of formulasOf(item.computed)) { try { walk(treeOf(formula)); } catch { /* checkComputed says so */ } }
  return out;
}

// The order to work them out in, so each comes after what it uses.
// -> { order: [{ …item, uses }], loops: Map(key -> message) }: ones that use each other have no answer
export function planComputed(project) {
  const items = computedIn(project).map((i) => ({ ...i, uses: usesOf(project, i) })), byKey = new Map(items.map((i) => [i.key, i]));
  const next = (i) => [...[...i.uses.own].map((c) => `col:${i.table.name}.${c}`), ...i.uses.outer].map((k) => byKey.get(k)).filter(Boolean);
  const order = [], loops = new Map(), done = new Set(), path = [];
  const visit = (i) => {
    const at = path.indexOf(i);
    if (at >= 0) {
      const ring = path.slice(at), names = ring.map((x) => (ring.some((y) => y !== x && y.name === x.name) ? x.label : x.name));
      const message = ring.length === 1 ? `${names[0]} uses itself, so it has no answer.` : `${names.map((n, k) => `${k && k === ring.length - 1 ? 'and ' : ''}${n} uses ${names[(k + 1) % ring.length]}`).join(', ')}. Change one of them so they don't go round in a circle.`;
      for (const x of ring) if (!loops.has(x.key)) loops.set(x.key, message);
      return;
    }
    if (done.has(i)) return;
    path.push(i); next(i).forEach(visit); path.pop();
    done.add(i); order.push(i);
  };
  items.forEach(visit);
  return { order, loops };
}

// ---------- what kind of answer it gives ----------
const NUMBERS = new Set(['int', 'float', 'floor', 'ceil', 'abs', 'len', 'count', 'indexOf', 'distance', 'round', 'min', 'max', 'random', 'sum', 'average', 'minutesBetween', 'daysBetween', 'weekday']);
// 'number', 'text' or 'yes/no'
export function kindOf(project, item, seen = new Set()) {
  if (seen.has(item.key)) return null;
  seen = new Set(seen).add(item.key);
  const all = computedIn(project), column = (t, name) => { const f = t?.table.fields.find((x) => x.name === name); return !f ? null : f.computed ? kindOf(project, all.find((i) => i.field === f), seen) : f.type === 'number' ? 'number' : 'text'; };
  const inside = (names, own) => {
    const known = new Map(); // a step's own names
    const kind = (n) => {
      switch (n.k) {
        case 'num': case 'neg': return 'number';
        case 'str': return 'text';
        case 'bool': return 'yes/no';
        case 'bin': return n.op === '&' ? 'text' : 'number';
        case 'if': return kind(n.yes) ?? kind(n.no);
        case 'call': { const f = findFunction(project, n.name); return f ? ofFunction(f) : NUMBERS.has(n.name) ? 'number' : n.name === 'contains' ? 'yes/no' : 'text'; }
        case 'prop': if (own && n.obj === 'row') return column(own, n.prop); return byName(n.prop);
        case 'field': return byName(n.name);
        case 'var': {
          if (known.has(n.name)) return known.get(n.name);
          if (names.has(n.name)) return null;
          if (own?.table.fields.some((f) => f.name === n.name)) return column(own, n.name);
          const v = project.variables.find((x) => x.name === n.name);
          if (!v || v.table) return null;
          return v.computed ? kindOf(project, all.find((i) => i.variable === v), seen) : typeof v.value === 'number' ? 'number' : typeof v.value === 'boolean' ? 'yes/no' : 'text';
        }
        default: return null;
      }
    };
    const byName = (name) => { const kinds = new Set(project.variables.filter((v) => v.table && v.table.fields.some((f) => f.name === name)).map((v) => column(v, name))); return kinds.size === 1 ? [...kinds][0] : null; };
    return { kind, known };
  };
  const ofFunction = (f) => {
    if (seen.has(`fn:${f.name}`)) return null;
    seen.add(`fn:${f.name}`);
    const { kind, known } = inside(ownNames(f), null);
    let got = null;
    for (const ev of allEvents(f.events)) for (const a of ev.actions || []) {
      if (a.type === RETURN) got ??= tryKind(kind, { src: a.value, kind: 'value' });
      if (a.type === NAME_IT && !known.has(a.name)) { const k = tryKind(kind, { src: a.value, kind: 'value' }); if (k) known.set(a.name, k); }
    }
    seen.delete(`fn:${f.name}`);
    return got;
  };
  const tryKind = (kind, formula) => { try { return kind(treeOf(formula)); } catch { return null; } };
  const { kind, known } = inside(stepNames(item.computed), item.table);
  let answer = null;
  for (const x of formulasOf(item.computed)) {
    if (x.kind === 'test') continue;
    const k = tryKind(kind, x);
    if (x.step && 'set' in x.step) { if (k && !known.has(x.step.set)) known.set(x.step.set, k); } else answer ??= k;
  }
  return answer;
}

// A project from a file, or after an edit: only a well-made computed value is kept, and the kinds are worked out again
function cleanSteps(steps) { // in place: a step is known by its object while it's being read or edited
  return (Array.isArray(steps) ? steps : []).filter((s) => s && typeof s === 'object' && !Array.isArray(s)).map((s) => {
    const was = { ...s }, kind = ['set', 'return', 'if'].find((k) => k in s) ?? 'note', keep = { set: ['set', 'to'], return: ['return'], if: ['if'], note: ['note'] }[kind];
    for (const k of Object.keys(s)) delete s[k];
    for (const k of keep) s[k] = String(was[k] ?? '');
    if (kind === 'if') { s.then = cleanSteps(was.then); const no = cleanSteps(was.else); if (no.length) s.else = no; }
    return s;
  });
}
export function settleComputed(project) {
  for (const x of (project.variables || []).flatMap((v) => [v, ...(v.table?.fields || [])])) {
    if (x.computed === undefined) continue;
    const c = x.computed;
    if (!c || typeof c !== 'object' || x.table || (Array.isArray(x.value) && !x.table)) delete x.computed;
    else x.computed = inSteps(c) ? { steps: cleanSteps(c.steps) } : { f: String(c.f ?? '') };
  }
  const items = computedIn(project);
  for (const i of items) {
    const kind = kindOf(project, i);
    if (i.variable) { i.variable.value = kind === 'number' ? 0 : kind === 'yes/no' ? false : ''; delete i.variable.remember; }
    else { i.field.type = kind === 'number' ? 'number' : 'text'; delete i.field.to; for (const r of i.table.value) delete r[i.name]; } // its answers are never kept
  }
  return project;
}

// ---------- what's wrong with one ----------
const said = (name) => `"${name}"`;
// does every way through the steps come to a Return?
const answers = (steps) => (steps || []).some((s) => 'return' in s || ('if' in s && s.else && answers(s.then) && answers(s.else)));

// what a function does besides give an answer, or null
function doesMore(project, name, seen = new Set()) {
  const f = findFunction(project, name);
  if (!f || seen.has(name)) return null;
  seen.add(name);
  for (const ev of allEvents(f.events)) for (const a of ev.actions || []) {
    if (![RETURN, CALL, NAME_IT].includes(a.type)) return name;
    if (a.type === CALL && doesMore(project, a.fn, seen)) return name;
  }
  return null;
}

// One formula of a computed value, in words, or ''. names: the step names it can use. scope: the tool's own (expr.js: check)
export function checkFormula(project, item, { src, kind = 'value' }, scope, names = new Set()) {
  if (!String(src ?? '').trim()) return kind === 'test' ? 'Type what to check, like daysLate > 0.' : 'Type a formula.';
  const cols = new Map((item.table?.table.fields || []).map((f) => [f.name, f])), vars = new Set(project.variables.map((v) => v.name));
  try {
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (n.k === 'call') {
        if (n.name === 'random') throw new ExprError('A computed value can\'t be random, as it would keep changing. Set a variable with random() in an event, and use that.');
        const f = doesMore(project, n.name);
        if (f) throw new ExprError(`${f} does more than give an answer, so a computed value can't use it.`);
      }
      if (n.k === 'var' && !names.has(n.name) && !cols.has(n.name) && !vars.has(n.name)) {
        if (n.name === 'row' && item.table) throw new ExprError(`Say which column, like ${[...cols.keys()][0]}.`);
        if (LOOP_NAMES.includes(n.name)) throw new ExprError(`${n.name} is only for loops, so a computed value can't use it.`);
        if (!Object.hasOwn(COLLECTIONS, n.name) && !scope.objects.has(n.name)) throw new ExprError(`There's no ${item.table ? 'column or variable' : 'variable'} called ${said(n.name)}.${meant(n.name, [...names, ...cols.keys(), ...vars])}`);
      }
      if (n.k === 'prop' && !names.has(n.obj) && !vars.has(n.obj) && !Object.hasOwn(COLLECTIONS, n.obj)) {
        if (n.obj === 'row' && item.table) { if (!cols.has(n.prop)) throw new ExprError(`${item.table.name} has no column called ${said(n.prop)}.${meant(n.prop, cols.keys())}`); }
        else if (LOOP_NAMES.includes(n.obj)) throw new ExprError(`${n.obj} is only for loops, so a computed value can't use it.`);
        else throw new ExprError(`A computed value can't read the screen, so it can't use ${n.obj}.${n.prop}. Keep that in a variable, and use the variable.`);
      }
      for (const x of Object.values(n)) walk(x);
    })(treeOf({ src, kind }));
  } catch (e) { if (e instanceof ExprError) return e.message; throw e; }
  return check(kind === 'test' ? testOf(src) : src, { ...scope, vars: new Set([...vars, ...cols.keys(), ...names]), params: new Set([...names, ...[...cols.values()].filter((f) => f.computed).map((f) => f.name)]) }) || '';
}

// A step's name for a value, in words, or ''
export function stepNameProblem(project, item, name) {
  if (!name) return 'Give this value a name.';
  if (!/^[A-Za-z_]\w*$/.test(name)) return 'A name has letters, numbers and _ only, and doesn\'t start with a number.';
  if (item.table?.table.fields.some((f) => f.name === name)) return `There's already a column called ${name}. Pick another name for this step: steps can't change a column.`;
  if (project.variables.some((v) => v.name === name)) return `There's already a variable called ${name}. Pick another name for this step: steps can't change a variable.`;
  if (functionsOf(project).some((f) => f.name === name)) return `There's already a function called ${name}. Pick another name for this step.`;
  if (FUNCTION_NAMES().includes(name) || [...LOOP_WORDS, 'true', 'false', 'and', 'or', 'not', 'Pictures', 'Sounds'].includes(name)) return `${said(name)} is a built-in word. Pick another name for this step.`;
  return '';
}

// Everything wrong with one: [{ message, step }]. step: the step it's in, or null
export function checkComputed(project, item, scope) {
  const { computed } = item, out = [];
  if (!inSteps(computed)) { const message = checkFormula(project, item, { src: computed.f }, scope); return message ? [{ message, step: null }] : []; }
  const look = (steps, names) => {
    for (const s of steps) {
      const say = (message) => { if (message) out.push({ message, step: s }); };
      if ('set' in s) { say(stepNameProblem(project, item, s.set) || checkFormula(project, item, { src: s.to }, scope, names)); names.add(s.set); }
      else if ('return' in s) say(checkFormula(project, item, { src: s.return }, scope, names));
      else if ('if' in s) { say(checkFormula(project, item, { src: s.if, kind: 'test' }, scope, names)); const a = new Set(names), b = new Set(names); look(s.then || [], a); look(s.else || [], b); for (const n of [...a, ...b]) names.add(n); }
    }
  };
  look(computed.steps, new Set());
  if (!out.length && !answers(computed.steps)) out.push({ message: computed.steps.length ? 'These steps can finish without an answer. End with Return and the answer.' : 'Add a step. The last one is Return, with the answer.', step: null });
  return out;
}
// the whole app's: [{ item, message, step }]
export function computedProblems(project, scope) {
  const items = computedIn(project);
  if (!items.length) return [];
  const { loops } = planComputed(project);
  return items.flatMap((item) => (loops.has(item.key) ? [{ item, message: loops.get(item.key), step: null }] : checkComputed(project, item, scope).map((p) => ({ item, ...p }))));
}
// An action that would change a computed value: why it can't, or ''. entry: its catalog entry
export function writesComputed(project, action, entry) {
  const tableName = action[entry?.params?.find((p) => p.type === 'table')?.name], fields = project.variables.find((v) => v.table && v.name === tableName)?.table.fields || [];
  for (const p of entry?.params || []) {
    if (p.type === 'variable' && project.variables.some((v) => v.computed && v.name === action[p.name])) return notChanged(action[p.name]);
    const named = p.type === 'field' && ('value' in action) && !('op' in action) ? [action[p.name]] : p.type === 'fields' && !p.names ? Object.keys(action[p.name] || {}).filter((k) => String(action[p.name][k] ?? '').trim()) : [];
    const hit = fields.find((f) => f.computed && named.includes(f.name));
    if (hit) return notChanged(hit.name);
  }
  return '';
}
export const notChanged = (name) => `${name} is computed, so events can't change it. It keeps itself up to date.`;

// ---------- working it out ----------
// -> { value } or null when no Return was reached. seen(step, value): each step that ran, with what it gave
export function runSteps(steps, env, names, seen) {
  for (const s of steps) {
    if ('set' in s) { const v = evaluate(parse(s.to), env); names.set(s.set, v); seen?.(s, v); }
    else if ('return' in s) { const v = evaluate(parse(s.return), env); seen?.(s, v); return { value: v }; }
    else if ('if' in s) {
      const yes = evaluate(parse(testOf(s.if)), env);
      seen?.(s, yes);
      const got = runSteps((yes ? s.then : s.else) || [], env, names, seen);
      if (got) return got;
    }
  }
  return null;
}
// One answer. env: what formulas see (the engine's). row: for a column
export function answerOf(item, env, row = null, seen) {
  const names = new Map(), cols = item.table ? new Set(item.table.table.fields.map((f) => f.name)) : new Set();
  const own = { ...env,
    getVar: (n) => (names.has(n) ? names.get(n) : row && cols.has(n) ? row[n] ?? null : env.getVar(n)),
    getProp: (o, p) => (names.has(o) ? fieldOf(names.get(o), p, o) : row && o === 'row' ? fieldOf(row, p, 'row') : env.getProp(o, p)),
    owns: (n) => names.has(n) || cols.has(n) || env.owns(n) };
  let v;
  if (inSteps(item.computed)) {
    const got = runSteps(item.computed.steps, own, names, seen);
    if (!got) throw new ExprError('The steps finished without an answer. End with Return and the answer.');
    v = got.value;
  } else v = evaluate(parse(item.computed.f), own);
  if (Array.isArray(v) || isRecord(v)) throw new ExprError(`A computed value is one answer, but this is ${Array.isArray(v) ? 'a list' : 'a whole row'}.`);
  return item.table && typeof v === 'boolean' ? String(v) : v; // a cell holds words or a number
}

// The answers, kept fresh for one run of an app: the engine marks what changed, and they're worked out again when next read.
// A row whose own columns and everything else it uses are the same keeps its answer, so changing one row of many is quick.
export class ComputedValues {
  // rt: the engine. set(name, value) puts a variable's answer in without marking it changed
  constructor(rt, set) {
    const { order, loops } = planComputed(rt.project);
    Object.assign(this, { rt, set, order, loops, dirty: new Set(), said: new Map(), stamp: '', first: true });
    this.names = new Set(order.filter((i) => i.variable).map((i) => i.name));
    this.now = order.some((i) => i.uses.now);
    for (const i of order) { i.kept = new WeakMap(); i.turn = 0; }
  }
  mark(name) { this.dirty.add(name); }
  #time() { const d = this.rt.clock(); return `${d.getFullYear()} ${d.getMonth()} ${d.getDate()} ${d.getHours()} ${d.getMinutes()}`; }
  fresh() {
    const time = this.now ? this.#time() : '', later = time !== this.stamp;
    if (!this.dirty.size && !later && !this.first) return;
    const { rt, first } = this, dirty = this.dirty, moved = new Set(); // moved: computed values with a new answer this time
    this.dirty = new Set(); this.stamp = time; this.first = false;
    rt.computing = true;
    try {
      const env = rt.exprEnv({ picked: new Map(), loop: [], clicked: null, fn: null });
      for (const i of this.order) {
        if (this.loops.has(i.key)) { this.#say(i, this.loops.get(i.key)); if (first) this.#blank(i); continue; }
        const outer = first || (i.uses.now && later) || [...i.uses.outer].some((k) => moved.has(k) || dirty.has(k.slice(k.indexOf(':') + 1).split('.')[0]));
        if (i.variable) { if (outer) this.#variable(i, env, moved); continue; }
        if (outer) i.turn++;
        if (outer || dirty.has(i.table.name) || [...i.uses.own].some((c) => moved.has(`col:${i.table.name}.${c}`))) this.#column(i, env, moved);
      }
    } finally { rt.computing = false; }
  }
  #rows(i) { const rows = this.rt.rawValue(i.table.name); return Array.isArray(rows) ? rows : []; }
  #blank(i) { if (i.variable) this.set(i.name, null); else for (const r of this.#rows(i)) r[i.name] = i.field.type === 'number' ? null : ''; }
  #variable(i, env, moved) {
    let v = null, problem = '';
    try { v = answerOf(i, env); } catch (e) { if (!(e instanceof ExprError)) throw e; problem = e.message; }
    this.#say(i, problem);
    if (this.rt.rawValue(i.name) !== v) { this.set(i.name, v); moved.add(i.key); }
  }
  #column(i, env, moved) {
    const own = [...i.uses.own], blank = i.field.type === 'number' ? null : '';
    let problem = '';
    for (const [at, row] of this.#rows(i).entries()) {
      if (!isRecord(row)) continue;
      const was = i.kept.get(row);
      let v;
      if (was && was.turn === i.turn && own.every((c, k) => row[c] === was.from[k])) ({ v } = was);
      else {
        let bad = '';
        try { v = answerOf(i, env, row) ?? blank; } catch (e) { if (!(e instanceof ExprError)) throw e; v = blank; bad = `row ${at}: ${e.message}`; }
        i.kept.set(row, { turn: i.turn, from: own.map((c) => row[c]), v, bad });
      }
      problem ||= i.kept.get(row).bad;
      if (row[i.name] !== v) { row[i.name] = v; moved.add(i.key); }
    }
    this.#say(i, problem);
  }
  // a problem is said once, not each time it's worked out again
  #say(i, problem) {
    if ((this.said.get(i.key) || '') === problem) return;
    this.said.set(i.key, problem);
    if (problem) this.rt.reportError(null, `${i.label}, ${problem}`);
  }
}

// ---------- hard to read? ----------
// How deep formulas go inside formulas: max(0, daysBetween(a, if(…))) is 3. today() has nothing in it, so it isn't one
function depthOf(n) {
  if (!n || typeof n !== 'object') return 0;
  const inside = Math.max(0, ...(Array.isArray(n) ? n : Object.values(n)).map(depthOf));
  return inside + ((n.k === 'call' && n.args.length) || n.k === 'if' ? 1 : 0);
}
const ifs = (n) => (!n || typeof n !== 'object' ? 0 : (n.k === 'if' ? 1 : 0) + Object.values(n).reduce((a, x) => a + ifs(x), 0));
// worth offering to split: three deep, or a choice packed inside something else
export function hardToRead(src) {
  let n;
  try { n = parse(String(src ?? '')); } catch { return false; }
  return depthOf(n) >= 3 || (ifs(n) > 0 && !(n.k === 'if' && ifs(n) === 1)) || String(src).length > 90;
}

const SIGN = { '=': '==', '≠': '!=', '≤': '<=', '≥': '>=' };
const RANK = { '&': 1, '+': 2, '-': 2, '*': 3, '/': 3, '%': 3 };
const words = (s) => s.replace(/[{}]/g, (c) => c + c).replace(/\n/g, '\\n');
// a formula's tree, written out again
export function writeFormula(n) {
  const w = writeFormula;
  switch (n.k) {
    case 'num': return String(n.v);
    case 'str': return `"${words(n.v)}"`;
    case 'bool': return String(n.v);
    case 'list': return `[${n.items.map(w).join(', ')}]`;
    case 'var': return n.name;
    case 'prop': return `${n.obj}.${n.prop}`;
    case 'index': return `${w(n.e)}[${w(n.i)}]`;
    case 'field': return `${w(n.e)}.${n.name}`;
    case 'neg': return `-${n.e.k === 'bin' ? `(${w(n.e)})` : w(n.e)}`;
    case 'cmp': return `${w(n.l)} ${SIGN[n.op] ?? n.op} ${w(n.r)}`;
    case 'truth': return w(n.e);
    case 'logic': return [n.l, n.r].map((x) => (x.k === 'logic' && x.op !== n.op ? `(${w(x)})` : w(x))).join(` ${n.op} `);
    case 'if': return `if(${w(n.cond)}, ${w(n.yes)}, ${w(n.no)})`;
    case 'call': return `${n.name}(${n.args.map(w).join(', ')})`;
    case 'bin': {
      if (n.op === '&') { // "Hi {name}" was read as pieces joined with &, starting with ""
        const parts = [];
        let x = n;
        for (; x.k === 'bin' && x.op === '&'; x = x.l) parts.unshift(x.r);
        if (x.k === 'str' && x.v === '') return `"${parts.map((p) => (p.k === 'str' ? words(p.v) : `{${w(p)}}`)).join('')}"`;
      }
      const side = (x, right) => (x.k === 'bin' && (RANK[x.op] < RANK[n.op] || (right && RANK[x.op] === RANK[n.op])) ? `(${w(x)})` : w(x));
      return `${side(n.l, false)} ${n.op} ${side(n.r, true)}`;
    }
  }
  return '';
}

const CALLED = { daysBetween: 'days', minutesBetween: 'minutes', sum: 'total', average: 'usual', count: 'howMany', filter: 'chosen', find: 'found', if: 'picked', addDays: 'date', addWorkingDays: 'date', max: 'most', min: 'least', round: 'rounded' };
// One line as steps: what's packed inside comes out first, each with a name. It gives the same answer. taken: names in use
export function splitIntoSteps(src, taken = []) {
  const used = new Set(taken);
  const nameFor = (n) => { const base = CALLED[n.k === 'if' ? 'if' : n.name] || 'part'; let name = base, k = 2; while (used.has(name)) name = base + k++; used.add(name); return name; };
  const lift = (n, steps, packed) => {
    if (!n || typeof n !== 'object') return n;
    if (Array.isArray(n)) return n.map((x) => lift(x, steps, packed));
    if (packed && (n.k === 'if' || (n.k === 'call' && n.args.length))) {
      const name = nameFor(n), before = [];
      write(n, before, (to) => ({ set: name, to }));
      steps.push(...before);
      return { k: 'var', name };
    }
    if (n.k === 'if') return n; // its two sides are only worked out when they're chosen
    const inside = packed || n.k === 'call' || n.k === 'bin';
    return Object.fromEntries(Object.entries(n).map(([k, x]) => [k, x && typeof x === 'object' ? lift(x, steps, n.k === 'bin' ? packed || x.k === 'if' : inside) : x]));
  };
  const write = (n, steps, step) => {
    if (n.k === 'if') {
      const yes = [], no = [];
      write(n.yes, yes, step); write(n.no, no, step);
      steps.push({ if: writeFormula(n.cond), then: yes, else: no });
    } else { const plain = lift(n, steps, false); steps.push(step(writeFormula(plain))); }
  };
  const out = [];
  write(parse(src), out, (v) => ({ return: v }));
  return out;
}
