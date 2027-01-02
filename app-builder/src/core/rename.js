// Renaming that keeps the app working: every event and expression that mentions the old name is updated.
// Expressions are rewritten token by token (text in "quotes" is never touched).
import { COLUMN_SETTINGS } from './components.js';
import { CONDITIONS, ACTIONS } from './catalog.js';
import { BEHAVIOURS, leftOut } from './behaviours.js';
import { livePieces } from './printed-page.js';
import { formatFilterSpec, parseFilterSpec } from './row-filters.js';
import { columnOf } from './form-row.js';
import { headingsOf, headingText } from './table-view.js';
import { highlight, FUNCTION_NAMES, LOOP_NAMES, LOOP_WORDS } from '../../../event-core/expr.js';
import { computedIn, mapFormulas } from '../../../event-core/computed.js';
import { isIdentifier } from './project.js';
import { NAME_IT, allEvents } from '../../../event-core/events.js';
import { eachCardFormula } from './cards.js';
import { allScreensEvents, objectNames } from './shared.js';
import { functionsOf, findFunction, localNames } from './functions.js';
import { codesOf } from './code-parts.js';

// The sheets whose objects are matched by name (any screen's): the All screens sheet and every function's body
const wholeAppSheets = (project) => [allScreensEvents(project), ...functionsOf(project).map((f) => f.events)];
// A behaviour's formula (MustBeFilledIn's when) is changed as an event's would be: each is an item in an event of its own
const FORMULA = { params: ['live', ...new Set(Object.values(BEHAVIOURS).flatMap((b) => b.settings).filter((x) => x.type === 'formula').map((x) => x.name))].map((name) => ({ name, type: 'expr' })) };
const formulaSettings = (b) => (BEHAVIOURS[b.id]?.settings || []).filter((x) => x.type === 'formula' && b[x.name]);
const ruled = (screen) => [...screen.events, { rules: screen.objects.flatMap((o) => o.behaviours || []).flatMap((b) => [...(formulaSettings(b).length ? [b] : []), ...livePieces(b)]) }];
// each sheet's events with the object names its expressions can mean: every screen, then the whole-app sheets
const sheets = (project) => {
  const all = objectNames(project);
  return [
    ...project.screens.map((s) => ({ events: ruled(s), objects: new Set(s.objects.map((o) => o.name)) })),
    ...wholeAppSheets(project).map((events) => ({ events, objects: all })),
  ];
};

const RESERVED = new Set([...FUNCTION_NAMES(), ...LOOP_WORDS, 'Pictures', 'Sounds', 'Screen', 'true', 'false', 'and', 'or', 'not']);

// Why a new name can't be used, or '' if it's fine. taken = names already in use.
export function nameProblem(name, taken) {
  if (!name) return 'Type a name';
  if (!isIdentifier(name)) return 'Use letters, numbers and _ only, and don’t start with a number';
  if (RESERVED.has(name)) return `"${name}" is a built-in word; pick another name`;
  if (taken.includes(name)) return `There is already something called ${name}`;
  return '';
}

// the computed columns and variables: fix(formula, its table or undefined)
const eachComputed = (project, fix) => { for (const i of computedIn(project)) (i.variable || i.field).computed = mapFormulas(i.computed, (src) => fix(src, i.table)); };

function rewrite(src, fn) {
  return highlight(String(src ?? '')).map(([k, t]) => (k === 'name' ? fn(t) : t)).join('');
}

// visit every condition/action in a list of events (and sub-events)
function eachItem(events, cb) {
  for (const ev of events || []) {
    for (const c of ev.conds || []) cb(c, CONDITIONS[c.type]);
    for (const a of ev.actions || []) cb(a, ACTIONS[a.type]);
    for (const b of ev.rules || []) cb(b, FORMULA);
    eachItem(ev.children, cb);
  }
}
const exprParams = (entry) => (entry?.params || []).filter((p) => p.type === 'expr');
// rewrite every value box of an item: expr params, the per-field boxes of "Add a row" and a function call's boxes
function eachExpr(item, entry, fn) {
  for (const p of exprParams(entry)) item[p.name] = fn(item[p.name]);
  for (const p of (entry?.params || []).filter((x) => ['fields', 'args'].includes(x.type))) {
    const vals = item[p.name] || {};
    for (const k of Object.keys(vals)) vals[k] = fn(vals[k]);
  }
}

// the formulas on cards someone designed (core/cards.js). fix(formula, the screen's object names)
const eachCard = (screens, fix, only) => { for (const s of screens) { const names = new Set(s.objects.map((o) => o.name)); eachCardFormula(s, (src) => fix(src, names), only); } };

export function renameVariable(project, from, to) {
  const v = project.variables.find((x) => x.name === from);
  if (!v) return;
  v.name = to;
  eachCard(project.screens, (src, objects) => rewrite(src, (t) => (t === from ? to : t.startsWith(from + '.') && !objects.has(from) ? to + t.slice(from.length) : t)));
  eachComputed(project, (src, table) => (table?.table.fields.some((f) => f.name === from) ? src // there, the name is the column's
    : rewrite(src, (t) => (t === from ? to : t.startsWith(from + '.') ? to + t.slice(from.length) : t))));
  for (const t of project.variables) for (const f of t.table?.fields || []) if (f.type === 'link' && f.to === from) f.to = to;
  for (const s of project.screens) for (const o of s.objects) for (const i of o.instances) if (i.source === from) i.source = to; // List and Table components showing it
  eachSavesTo(project, (table, column) => (table === from ? `${to}.${column}` : null));
  renameTarget(project.screens, from, to, 'table');
  for (const { events, objects } of sheets(project)) {
    eachItem(events, (item, entry) => {
      for (const p of entry?.params || []) if (['variable', 'list', 'table'].includes(p.type) && item[p.name] === from) item[p.name] = to;
      // Download tables as Excel names its tables inside text: "loans, faults"
      if (item.type === 'exportXlsx' && /^"[^"{}]*"$/.test(item.tables)) item.tables = `"${item.tables.slice(1, -1).split(',').map((n) => (n.trim() === from ? n.replace(from, to) : n)).join(',')}"`;
      eachExpr(item, entry, (src) => rewrite(src, (t) => (t === from ? to : t.startsWith(from + '.') && !objects.has(from) ? to + t.slice(from.length) : t)));
    });
  }
}

// the boxes of a form and the column each saves to: fix(table, column) gives the new one, or null
function eachSavesTo(project, fix) {
  for (const s of project.screens) for (const o of s.objects) for (const i of o.instances) { const at = i.savesTo && columnOf(i.savesTo); i.savesTo = (at && fix(...at)) || i.savesTo; if (!i.savesTo) delete i.savesTo; }
}

// what a behaviour names (Draggable's dropOn, SavesForm's table)
function renameTarget(screens, from, to, type = 'target') {
  for (const s of screens) for (const o of s.objects) for (const b of o.behaviours || []) for (const set of BEHAVIOURS[b.id]?.settings || []) {
    if (set.type === type && b[set.name] === from) b[set.name] = to;
    if (set.type === 'leaves' && type === 'target' && b[set.name]) b[set.name] = leftOut(b[set.name]).map((n) => (n === from ? to : n)).join(', ');
  }
}

// project (optional): the All screens sheet and functions follow too, but only if no other screen still has an object
// called from (objects there are matched by name, so the others would lose their shared events).
// A screen: events keep its id, but a Menu says its name
export function renameScreen(project, screen, to) {
  const from = screen.name;
  screen.name = to;
  renameTarget(project.screens, from, to, 'screen');
  for (const s of project.screens) for (const o of s.objects) if (o.kind === 'menu') for (const i of o.instances) if (i.screens) i.screens = i.screens.split(',').map((n) => (n.trim() === from ? to : n.trim())).join(', ');
  // and so does a link in Formatted text
  for (const s of project.screens) for (const o of s.objects) if (o.kind === 'formatted') for (const i of o.instances) i.text = String(i.text ?? '').split(`](${from})`).join(`](${to})`);
}
export function renameObject(screen, from, to, project) {
  const o = screen.objects.find((x) => x.name === from);
  if (!o) return;
  o.name = to;
  for (const x of screen.objects) for (const i of x.instances) {
    const spec = i.filters && parseFilterSpec(i.filters);
    if (spec && spec.target === from) i.filters = formatFilterSpec({ ...spec, target: to });
  }
  eachCard([screen], (src) => rewrite(src, (t) => (t.startsWith(from + '.') ? to + t.slice(from.length) : t)));
  renameTarget([screen], from, to);
  if (o.kind === 'container' && !project?.screens.some((s) => s.name === from)) renameTarget([screen], from, to, 'screen'); // the pop-up panel a form is on
  const fix = (events) => eachItem(events, (item, entry) => {
    for (const p of entry?.params || []) if (p.type === 'object' && item[p.name] === from) item[p.name] = to;
    eachExpr(item, entry, (src) => rewrite(src, (t) => (t.startsWith(from + '.') ? to + t.slice(from.length) : t)));
  });
  fix(ruled(screen));
  if (project && !project.screens.some((s) => s !== screen && s.objects.some((x) => x.name === from))) {
    wholeAppSheets(project).forEach(fix);
    for (const g of project.groups || []) g.members = g.members.map((m) => (m === from ? to : m));
  }
}

// A Text input made into a Dropdown, or back: events that read or set what's in it go on doing that
const HOLDS = { input: ['text', 'setText'], dropdown: ['value', 'setChoice'] };
export function kindChanged(project, screen, name, was, now) {
  const from = HOLDS[was], to = HOLDS[now];
  if (!from || !to) return;
  const word = (src) => rewrite(src, (t) => (t === `${name}.${from[0]}` ? `${name}.${to[0]}` : t));
  eachCard([screen], word);
  const fix = (events) => eachItem(events, (item, entry) => { eachExpr(item, entry, word); if (item.type === from[1] && item.target === name) item.type = to[1]; });
  fix(ruled(screen));
  if (!project.screens.some((s) => s !== screen && s.objects.some((x) => x.name === name))) wholeAppSheets(project).forEach(fix);
}

export function renameGroup(project, from, to) {
  const g = (project.groups || []).find((x) => x.name === from);
  if (!g) return;
  g.name = to;
  renameTarget(project.screens || [], from, to);
  const fix = (events) => eachItem(events, (item, entry) => {
    for (const p of entry?.params || []) if (p.type === 'object' && item[p.name] === from) item[p.name] = to;
    eachExpr(item, entry, (src) => rewrite(src, (t) => (t.startsWith(from + '.') ? to + t.slice(from.length) : t)));
  });
  for (const s of project.screens || []) fix(ruled(s));
  wholeAppSheets(project).forEach(fix);
}

// an object's own variable (instance variable)
// project (optional): the All screens sheet follows too, unless another screen's objName still has a variable called from
export function renameInstVar(screen, objName, from, to, project) {
  const o = screen.objects.find((x) => x.name === objName);
  const iv = o?.instanceVars.find((x) => x.name === from);
  if (!iv) return;
  iv.name = to;
  for (const inst of o.instances) if (inst.vars && from in inst.vars) { inst.vars[to] = inst.vars[from]; delete inst.vars[from]; }
  const fix = (events) => eachItem(events, (item, entry) => {
    const objP = (entry?.params || []).find((p) => p.type === 'object');
    for (const p of entry?.params || []) if (p.type === 'instVar' && objP && item[objP.name] === objName && item[p.name] === from) item[p.name] = to;
    eachExpr(item, entry, (src) => rewrite(src, (t) => (t === `${objName}.${from}` ? `${objName}.${to}` : t)));
  });
  fix(ruled(screen));
  const stillThere = (s) => s !== screen && s.objects.some((x) => x.name === objName && x.instanceVars.some((v) => v.name === from));
  if (project && !project.screens.some(stillThere)) wholeAppSheets(project).forEach(fix);
}

// A field of a table. Its rows, the Table objects showing it, the actions that name it and every
// ".field" in a value box are updated. A ".field" on a row is changed wherever the name before the dot isn't
// an object (row.artist, View.clickedItem.artist, songs[0].artist), so another table's field with the same
// name changes too: rename fields that are only in one table, or check those boxes after.
export function renameField(project, tableName, from, to) {
  const v = project.variables.find((x) => x.name === tableName && x.table);
  const f = v?.table.fields.find((x) => x.name === from);
  if (!f) return;
  f.name = to;
  eachCard(project.screens, (src) => rewrite(src, (t) => (t === `row.${from}` ? `row.${to}` : t)), (cards) => cards.source === tableName);
  // a computed value names a column by itself (in its own table), after a dot, or in quotes: sum(hires, "lateFee")
  const quoted = new RegExp(`(\\b(?:sum|average|min|max|filter|find)\\(\\s*(?:filter\\(\\s*)?${tableName}\\s*,\\s*")${from}(")`, 'g');
  const daysOff = new RegExp(`(\\baddWorkingDays\\(.*?,\\s*(?:${tableName}|filter\\(\\s*${tableName}\\s*,[^()]*\\))\\s*,\\s*")${from}("\\s*\\))`, 'g');
  eachComputed(project, (src, table) => {
    const toks = highlight(String(src ?? ''));
    return toks.map(([k, t], i) => (k !== 'name' ? t : t === from ? (table === v || toks[i - 1]?.[1] === '.' ? to : t) : t.endsWith('.' + from) && (table === v || !t.startsWith('row.')) ? t.slice(0, -from.length) + to : t)).join('').replace(quoted, (all, a, b) => a + to + b).replace(daysOff, (all, a, b) => a + to + b);
  });
  if (v.source?.columns) v.source.columns = Object.fromEntries(Object.entries(v.source.columns).map(([k, h]) => [k === from ? to : k, h])); // still read from the same heading
  v.value = v.value.map((r) => Object.fromEntries(Object.entries(r).map(([k, x]) => [k === from ? to : k, x])));
  for (const s of project.screens) for (const o of s.objects) for (const i of o.instances) for (const k of ['headings', 'summary']) if (i.source === tableName && i[k]) i[k] = headingText(Object.entries(headingsOf({ headings: i[k] })).map(([n, words]) => [n === from ? to : n, words]));
  for (const s of project.screens) for (const o of s.objects) for (const i of o.instances) for (const k of ['columns', 'edits', 'money', 'also']) if (i.source === tableName && i[k]) i[k] = i[k].split(',').map((c) => (c.trim() === from ? to : c.trim())).join(', ');
  for (const s of project.screens) for (const o of s.objects) for (const i of o.instances) for (const k of COLUMN_SETTINGS) if (i.source === tableName && i[k] === from) i[k] = to;
  eachSavesTo(project, (table, column) => (table === tableName && column === from ? `${table}.${to}` : null));
  for (const { events, objects } of sheets(project)) {
    eachItem(events, (item, entry) => {
      const t = (entry?.params || []).find((p) => p.type === 'table');
      if (t && item[t.name] === tableName) {
        for (const p of entry.params) {
          if (p.type === 'field' && item[p.name] === from) item[p.name] = to;
          if (p.type === 'fields' && item[p.name] && from in item[p.name]) { item[p.name][to] = item[p.name][from]; delete item[p.name][from]; }
        }
      }
      eachExpr(item, entry, (src) => {
        const toks = highlight(String(src ?? ''));
        return toks.map(([k, tok], i) => {
          if (k !== 'name') return tok;
          const dot = tok.indexOf('.');
          if (dot > 0 && tok.slice(dot + 1) === from && !objects.has(tok.slice(0, dot))) return tok.slice(0, dot + 1) + to;
          if (dot < 0 && tok === from && toks[i - 1]?.[1] === '.') return to; // item(songs, 1).artist
          return tok;
        }).join('');
      });
    });
  }
}

// A function. Every "Call" action naming it and every use as a value, Total(price, qty), follows.
export function renameFunction(project, from, to) {
  const f = findFunction(project, from);
  if (!f) return;
  f.name = to;
  eachComputed(project, (src) => highlight(String(src ?? '')).map(([k, t]) => (k === 'fn' && t === from ? to : t)).join(''));
  for (const { events } of sheets(project)) {
    eachItem(events, (item, entry) => {
      for (const p of entry?.params || []) if (p.type === 'function' && item[p.name] === from) item[p.name] = to;
      eachExpr(item, entry, (src) => highlight(String(src ?? '')).map(([k, t]) => (k === 'fn' && t === from ? to : t)).join(''));
    });
  }
}

// A parameter of a function. Its uses inside the function (text, or row.field when it holds a row) follow, and
// every call's value for it keeps its place.
export function renameParam(project, fnName, from, to) {
  const f = findFunction(project, fnName);
  const i = f ? f.params.indexOf(from) : -1;
  if (i < 0) return;
  f.params[i] = to;
  eachItem(f.events, (item, entry) => eachExpr(item, entry, (src) => rewrite(src, (t) => (t === from ? to : t.startsWith(from + '.') ? to + t.slice(from.length) : t))));
  for (const { events } of sheets(project)) {
    eachItem(events, (item) => {
      if (item.type !== 'callFunction' || item.fn !== fnName || !item.args || !(from in item.args)) return;
      item.args = Object.fromEntries(Object.entries(item.args).map(([k, v]) => [k === from ? to : k, v]));
    });
  }
}

// A value a function names for itself. Its uses inside the function follow, and so does every line that names it.
export function renameLocal(events, from, to) {
  eachItem(events, (item, entry) => {
    if (item.type === NAME_IT && item.name === from) item.name = to;
    eachExpr(item, entry, (src) => rewrite(src, (t) => (t === from ? to : t.startsWith(from + '.') ? to + t.slice(from.length) : t)));
  });
}

// Add or remove a parameter. Calls get an empty box for a new one (flagged until filled); a removed one's value goes.
export function addParam(project, fnName, name) {
  const f = findFunction(project, fnName);
  if (f && !f.params.includes(name)) f.params.push(name);
}
export function removeParam(project, fnName, name) {
  const f = findFunction(project, fnName);
  if (!f) return;
  f.params = f.params.filter((p) => p !== name);
  for (const { events } of sheets(project)) eachItem(events, (item) => { if (item.type === 'callFunction' && item.fn === fnName && item.args) delete item.args[name]; });
}

// Names a new function can't have: other functions, whole-app variables, objects (they would read the same in code)
export const functionNamesTaken = (project, except) => [
  ...functionsOf(project).map((f) => f.name).filter((n) => n !== except),
  ...codesOf(project).map((c) => c.name).filter((n) => n !== except),
  ...project.variables.map((v) => v.name), ...objectNames(project),
];
// Names a parameter can't have: the function's other parameters, whole-app variables, objects, and the loop names
export const paramNamesTaken = (project, fn, except) => [
  ...fn.params.filter((n) => n !== except), ...localNames(fn), ...codesOf(project).map((c) => c.name),
  ...project.variables.map((v) => v.name), ...objectNames(project), ...LOOP_NAMES,
];
// Why a function can't use this name for a value, or ''. Naming the same value again is fine. scope: scopeFor(project, screen, fn)
export const localNameProblem = (scope, name) => {
  if (name && scope.params.includes(name)) return `${name} is given to ${scope.fn} when it's called. Pick another name for this value`;
  if (name && scope.variables.includes(name)) return `${name} is already a variable of the app. Pick another name, or use Set variable to change it`;
  return name ? nameProblem(name, [...scope.lists, ...scope.tables, ...scope.functions.map((f) => f.name), ...scope.codes, ...scope.objects.map((o) => o.name), ...LOOP_NAMES]) : 'Give this value a name';
};
// What's wrong with the values a function names, for its event sheet: [{ id, message }]
export function localNotes(scope, events) {
  const out = [], used = usedIn(events), said = new Set();
  for (const ev of allEvents(events)) for (const a of ev.actions || []) {
    if (a.type !== NAME_IT) continue;
    const why = localNameProblem(scope, a.name);
    if (why) out.push({ id: ev.id, message: `${why}.` });
    else if (!used.has(a.name) && !said.has(a.name)) out.push({ id: ev.id, message: `${a.name} is named here, but nothing in ${scope.fn} uses it.` });
    said.add(a.name);
  }
  return out;
}
// every plain name a function's formulas use
export function usedIn(events) {
  const used = new Set();
  eachItem(events, (item, entry) => eachExpr(item, entry, (src) => rewrite(src, (t) => { used.add(t.split('.')[0]); return t; })));
  return used;
}
