// Functions: named, whole-app pieces of event sheet with parameters, as in Construct.
//
//   project.functions = [{ id, name, params: [name], copyPicked?: true, events: [event] }]
//
// A function starts as a list of actions: one event with no conditions ("when called, do ..."). Its "+ Condition"
// button (asSheet: true) turns it into a small event sheet (conditions, sub-events, Else), and it stays one.
//   project.functions[i].asSheet?: true   shown as an event sheet even while it has no conditions yet
// It is called by the action "Call SaveEntry with text = ..." or, once it sets a return value, as a value:
// Total(price, qty). Parameters have no type (like variables) and are plain names inside it. Objects are matched
// by name, like the All screens sheet: an action on an object the calling screen doesn't have is skipped there.
// A function can name values of its own (NAME_IT: days = 3). They start again at each call, nothing outside can see them, and
// they're not in the Variables list: localNames(fn) reads them from the blocks, so there's no list to keep in step.
// The calls are the engine's own blocks (events.js: CALL with fn and args, RETURN); the functions that need the tool's
// other blocks take its catalog first. No DOM in here.
import { newEvent, uid, allEvents, CALL, RETURN, NAME_IT } from './events.js';
import { computedIn, formulasOf } from './computed.js';
import { sharedEventsFor, itemObjects, objectNames } from './shared.js';

export const functionsOf = (project) => project?.functions || [];
export const findFunction = (project, name) => functionsOf(project).find((f) => f.name === name);
export const functionById = (project, id) => functionsOf(project).find((f) => f.id === id);

export function newFunction(project, base = 'MyFunction') {
  const taken = new Set(functionsOf(project).map((f) => f.name));
  let name = base, n = 2;
  while (taken.has(name)) name = base + n++;
  const fn = { id: uid('f'), name, params: [], events: [newEvent()] };
  (project.functions ||= []).push(fn);
  return fn;
}

// does this function give a value back (Set return value), so it can be used in a value box?
export const givesValue = (fn) => [...allEvents(fn?.events)].some((ev) => (ev.actions || []).some((a) => a.type === RETURN));
// the values it names for itself
export const localNames = (fn) => new Set([...allEvents(fn?.events)].flatMap((ev) => (ev.actions || []).filter((a) => a.type === NAME_IT && a.name).map((a) => a.name)));
// every plain name inside it: its parameters and the values it names
export const ownNames = (fn) => new Set([...(fn?.params || []), ...localNames(fn)]);
// shown as a plain list of actions: what students see first (no conditions, sub-events or Else)
export const showsAsList = (fn) => !fn.asSheet && isSequence(fn);
// a plain list of actions (no conditions, sub-events or Else)
export function isSequence(fn) {
  const evs = fn?.events || [];
  return evs.length <= 1 && !evs.some((ev) => ev.comment != null || ev.else || (ev.conds || []).length || (ev.children || []).length);
}

// every sheet in the project: [{ events, where }]
export function allSheets(project) {
  return [
    ...(project.screens || []).map((s) => ({ events: s.events, where: s.name })),
    { events: project.allScreens?.events || [], where: 'All screens' },
    ...functionsOf(project).map((f) => ({ events: f.events, where: f.name })),
  ];
}
// the functions an expression calls by name: Total(price, qty)
export function callsInExpr(src, names) {
  const out = [];
  const re = /([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
  const text = String(src ?? '').replace(/"[^"“”]*["“”]?|[“”][^"“”]*["“”]?/g, '""'); // not inside "text"
  let m;
  while ((m = re.exec(text))) if (names.has(m[1])) out.push(m[1]);
  return out;
}

// Where a function is used, as words for a "still used by" note: ['Home', 'All screens', 'Finish']
export function functionUsers(project, name) {
  const out = new Set();
  const names = new Set([name]);
  for (const { events, where } of allSheets(project)) {
    for (const ev of allEvents(events)) {
      for (const it of [...(ev.conds || []), ...(ev.actions || [])]) {
        if (it.type === CALL && it.fn === name) out.add(where);
        for (const v of Object.values(it)) {
          if (typeof v === 'string' && callsInExpr(v, names).length) out.add(where);
          else if (v && typeof v === 'object') for (const x of Object.values(v)) if (typeof x === 'string' && callsInExpr(x, names).length) out.add(where);
        }
      }
    }
  }
  for (const i of computedIn(project)) if (formulasOf(i.computed).some((x) => callsInExpr(x.src, names).length)) out.add(i.label); // a computed value
  return [...out];
}

// true if any function sets a return value (the editor then keeps offering it)
export const usesReturn = (project) => functionsOf(project).some(givesValue);
// every parameter of every function, and every value one names (a whole-app variable can't take these names)
export const paramNames = (project) => functionsOf(project).flatMap((f) => [...ownNames(f)]);

// the functions a list of events calls, following calls inside functions too
function reachable(project, events, out = new Set()) {
  const names = new Set(functionsOf(project).map((f) => f.name));
  for (const ev of allEvents(events)) {
    for (const it of [...(ev.conds || []), ...(ev.actions || [])]) {
      const called = it.type === CALL && it.fn ? [it.fn] : [];
      for (const v of Object.values(it)) {
        if (typeof v === 'string') called.push(...callsInExpr(v, names));
        else if (v && typeof v === 'object') for (const x of Object.values(v)) if (typeof x === 'string') called.push(...callsInExpr(x, names));
      }
      for (const n of called) {
        if (out.has(n)) continue;
        out.add(n);
        const f = findFunction(project, n);
        if (f) reachable(project, f.events, out);
      }
    }
  }
  return out;
}
// the screens whose events (their own or All screens events that run there) call a function, directly or not
export const screensCalling = (catalog, project, name) =>
  (project.screens || []).filter((s) => reachable(project, [...sharedEventsFor(catalog, project, s), ...(s.events || [])]).has(name));

// Warnings for a function's events: a part that mentions an object some calling screen doesn't have.
// There (as in Construct) a condition on it is false and an action on it does nothing. Returns [{ id, message }].
export function missingObjectNotes(catalog, project, fn) {
  const { conditions: CONDITIONS, actions: ACTIONS } = catalog;
  const callers = screensCalling(catalog, project, fn.name);
  const known = objectNames(project);
  const out = [];
  for (const ev of allEvents(fn.events)) {
    const names = new Set();
    for (const c of ev.conds || []) itemObjects(c, CONDITIONS[c.type], known, names);
    for (const a of ev.actions || []) itemObjects(a, ACTIONS[a.type], known, names);
    for (const n of names) {
      const lacking = callers.filter((s) => !s.objects.some((o) => o.name === n)).map((s) => s.name);
      if (lacking.length) out.push({ id: ev.id, message: `${lacking.join(', ')} ${lacking.length === 1 ? 'has' : 'have'} no ${n} but ${lacking.length === 1 ? 'calls' : 'call'} ${fn.name}: there, a condition on ${n} counts as false and an action on it does nothing.` });
    }
  }
  return out;
}
