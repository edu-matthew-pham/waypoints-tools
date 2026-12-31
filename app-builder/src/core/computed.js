// Computed values in App Builder: event-core/computed.js, with this app's own names and blocks. No DOM in here.
import { ExprError, evaluate, fmt, parse } from '../../../event-core/expr.js';
import { wordsFrom } from './cards.js';
import { answerOf, computedIn, computedProblems, inSteps, settleComputed, usesOf, writesComputed } from '../../../event-core/computed.js';
import { allEvents } from '../../../event-core/events.js';
import { ACTIONS } from './catalog.js';
import { exprScopeFor } from './project.js';
import { Runtime } from './runtime.js';

export { computedIn };
export const problemsIn = (project) => (computedIn(project).length ? computedProblems(project, exprScopeFor(project, null)) : []);

// events that would change a computed value: [{ id, message }], for the marks on an event sheet
export function computedNotes(project, events) {
  if (!computedIn(project).length) return [];
  return [...allEvents(events)].flatMap((ev) => (ev.actions || []).map((a) => writesComputed(project, a, ACTIONS[a.type])).filter(Boolean).map((message) => ({ id: ev.id, message })));
}

// The answers with the starting rows and values, before anything runs: { valueOf(item, row), how(item, row) }
export function startAnswers(project, opts = {}) {
  const rt = new Runtime(project, { random: () => 0, ...opts }).atStart();
  const env = rt.exprEnv({ picked: new Map(), loop: [], clicked: null, fn: null });
  const rowOf = (item, row) => (item.table ? rt.globals.get(item.table.name)[row] : null);
  return {
    valueOf: (item, row) => (item.table ? rowOf(item, row)?.[item.name] : rt.globals.get(item.name)),
    // words with { } in them, worked out
    words(text) {
      const start = Object.create(env, { getProp: { value: (o, p) => { if (!rt.globals.has(o)) throw new ExprError('only when the app runs'); return env.getProp(o, p); } } });
      try { return wordsFrom(text, (src) => fmt(evaluate(parse(src), start))); } catch (e) { if (!(e instanceof ExprError)) throw e; return text; }
    },
    // how one answer was reached: { value, problem, ran: Map(step -> what it gave), used: [{ name, value }] }
    how(item, row) {
      const ran = new Map(), record = rowOf(item, row), { own, outer } = usesOf(project, item);
      const used = [...own].map((name) => ({ name, value: record?.[name], column: true }))
        .concat([...outer].filter((k) => k.startsWith('var:')).map((k) => ({ name: k.slice(4), value: rt.globals.get(k.slice(4)) })),
          [...new Set([...outer].filter((k) => k.startsWith('rows:')).map((k) => k.slice(5)))].map((name) => ({ name, value: `${rt.globals.get(name).length} rows` })));
      let value = null, problem = '';
      rt.computing = true;
      try { value = answerOf(item, env, record, (step, v) => ran.set(step, v)); } catch (e) { if (!(e instanceof ExprError)) throw e; problem = e.message; } finally { rt.computing = false; }
      return { value, problem, ran, used };
    },
  };
}
// a table's rows as the app starts, with the computed columns worked out, for the Design tab
let rowsFor = '', rowsNow = null;
const forNow = (project) => { const now = JSON.stringify([project.variables, project.functions]); if (now !== rowsFor) { rowsFor = now; rowsNow = new Map(); } return rowsNow; };
// a Text's own words as the app starts
export function startWords(project, text) {
  const kept = forNow(project), key = `"${text}`;
  if (!kept.has(key)) kept.set(key, startAnswers(project).words(text));
  return kept.get(key);
}
export function startRows(project, name) {
  const v = project.variables.find((x) => x.name === name), rows = Array.isArray(v?.value) ? v.value : undefined, columns = computedIn(project).filter((i) => i.table === v);
  if (!rows?.length || !columns.length) return rows;
  forNow(project);
  if (!rowsNow.has(name)) { const got = startAnswers(project); rowsNow.set(name, rows.map((r, n) => ({ ...r, ...Object.fromEntries(columns.map((i) => [i.name, got.valueOf(i, n) ?? ''])) }))); }
  return rowsNow.get(name);
}
export const describe = (computed) => { // under the name: the formula, or how many steps
  if (!inSteps(computed)) return computed.f || 'no formula yet';
  const count = (steps) => (steps || []).reduce((n, s) => n + ('note' in s ? 0 : 1) + count(s.then) + count(s.else), 0), n = count(computed.steps);
  return `${n} step${n === 1 ? '' : 's'}`;
};
export { settleComputed };
