// Guide me through this step (issue log 18, 21 Dec 2026). Guided steps replay the clicks recorded with their video;
// open steps have no video. This works out the clicks from the step's solution app instead: the first event of the
// solution the student's app hasn't got (or the actions it's missing), as moves in the same form as a video's
// (targetsOf), so the tutorial leads them exactly as it leads a guided step. It compares apps, not the step's text
// check, so it keeps working if open-step checks become behaviour tests (issue log 26). Kept minimal: it only adds
// (events, conditions and actions on screens and All screens, plus the variables, lists and objects they use);
// functions and anything else are left to the student, with the checklist and 💡 Hint.
//
// One event level at a time: making an event, then its conditions and actions. Its sub-events and an Else below it
// are planned again once it exists, so every selector can name a real event by its id (a new event is the selected
// one while it's being made).
import { entryFor } from '../core/catalog.js';
import { itemText, joinWhens } from '../core/sheet-text.js';
import { functionsOf } from '../core/functions.js';
import { allScreensEvents } from '../core/shared.js';

const flat = (s) => String(s).replace(/\s+/g, '');
const live = (evs) => (evs || []).filter((e) => e.comment == null);
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

// Every event of a project with where it lives and its path of "here" texts, the way the sheet text writes them:
// { ev, list, i, parents: [ev...], path: ['when A', 'else'], home: { sheet: 'screen'|'all'|'function', name } }
function* walkAll(project) {
  const screens = project.screens || [];
  const here = (ev) => {
    const conds = joinWhens(ev, (ev.conds || []).map((c) => 'when ' + itemText('cond', c, screens)));
    return [...(ev.else ? ['else'] : []), ...(conds ? [conds] : [])].join(' and ') || 'always';
  };
  function* walk(list, parents, path, home) {
    const evs = live(list);
    for (let i = 0; i < evs.length; i++) {
      const ev = evs[i], p = [...path, here(ev)];
      yield { ev, list: evs, i, parents, path: p, home, line: `event: ${p.join(' > ')} | do: ${(ev.actions || []).map((a) => itemText('act', a, screens)).join('; ')}` };
      yield* walk(ev.children, [...parents, ev], p, home);
    }
  }
  yield* walk(allScreensEvents(project), [], [], { sheet: 'all' });
  for (const f of functionsOf(project)) yield* walk(f.events, [], [], { sheet: 'function', name: f.name });
  for (const s of screens) yield* walk(s.events, [], [], { sheet: 'screen', name: s.name });
}

// The student's event at the same place as one in the solution: same sheet, same path of "here" texts.
function matchIn(project, e) {
  for (const s of walkAll(project)) if (s.home.sheet === e.home.sheet && s.home.name === e.home.name && s.path.join(' > ') === e.path.join(' > ')) return s;
  return null;
}

function findEntry(project, ev) { for (const e of walkAll(project)) if (e.ev === ev) return e; return null; }

// Where the event lives: the Events tab, then its screen, All screens or function
function goTo(project, e, nav) {
  const out = [{ selector: "[data-ab='tab:events']", action: 'click', caption: 'Open the Events tab.', skipIf: nav.tab === 'events' }];
  if (e.home.sheet === 'function') {
    const f = functionsOf(project).find((x) => x.name === e.home.name);
    out.push({ selector: `.side [data-ab='function:${esc(e.home.name)}']`, action: 'click', caption: `Open the function ${e.home.name}.`, skipIf: !f || nav.sheet === 'fn:' + f.id });
  } else {
    const screen = e.home.sheet === 'screen' && (project.screens || []).find((s) => s.name === e.home.name);
    if (screen && (project.screens || []).length > 1) out.push({ selector: `[data-ab='screen:${esc(screen.name)}']`, action: 'click', caption: `Open the ${screen.name} screen.`, skipIf: nav.screenId === screen.id });
    const want = e.home.sheet === 'all' ? 'all' : 'screen';
    out.push({ selector: `[data-ab='sheet:${want}']`, action: 'click', caption: want === 'all' ? 'Open the All screens events.' : 'Open this screen’s events.', skipIf: (nav.sheet || 'screen') === want });
  }
  return out.filter((m) => !m.skipIf).map(({ skipIf, ...m }) => m);
}

// Making one event: add it (a new event, a sub-event of its parent, or an Else below the one before), then its
// conditions and actions. Only its own level: its sub-events are planned once it exists.
function levelMoves(solution, project, e, nav) {
  const screens = solution.screens || [];
  const out = goTo(project, e, nav);
  const what = e.path[e.path.length - 1];
  if (e.ev.else) {
    const before = matchIn(project, findEntry(solution, e.list[e.i - 1]));
    if (!before) return [];
    const cap = `Add an Else below the event “${before.path[before.path.length - 1]}”: choose ⋯, then Add an Else below.`;
    out.push({ selector: `.view-events .ev[data-id='${esc(before.ev.id)}'] > .ev-main [data-ab='event-menu']`, action: 'click', caption: cap },
      { selector: "[data-ab='menu:add-an-else-below']", action: 'click', caption: cap });
  } else if (e.parents.length) {
    const parent = matchIn(project, findEntry(solution, e.parents[e.parents.length - 1]));
    if (!parent) return [];
    const cap = `Add a sub-event to “${parent.path[parent.path.length - 1]}”: choose ⋯, then Add a sub-event.`;
    out.push({ selector: `.view-events .ev[data-id='${esc(parent.ev.id)}'] > .ev-main [data-ab='event-menu']`, action: 'click', caption: cap },
      { selector: "[data-ab='menu:add-a-sub-event']", action: 'click', caption: cap });
  } else {
    out.push({ selector: ".view-events [data-ab='add-event']", action: 'click', caption: what === 'always' ? 'A new event.' : `A new event: ${what.replace(/^when /, '').replace(/ and when /g, ' and ')}.` });
  }
  const sel = '.view-events .ev.sel';
  for (const c of e.ev.conds || []) out.push(...itemMoves('cond', c, sel, solution, project));
  if (e.ev.or && (e.ev.conds || []).length > 1) {
    const cap = 'Make any one of the conditions enough: choose ⋯, then Match any condition (OR).';
    out.push({ selector: `${sel} > .ev-main [data-ab='event-menu']`, action: 'click', caption: cap }, { selector: "[data-ab='menu:match-any-condition-or']", action: 'click', caption: cap });
  }
  for (const a of e.ev.actions || []) out.push(...itemMoves('act', a, sel, solution, project));
  return out;
}

// What an action does and to what, without its values: Set TotalText text, Add a row to Songs
function aim(a, kind = 'act') {
  const e = entryFor(kind, a.type);
  return [(a.not ? 'not ' : '') + a.type, ...(e?.params || []).filter((p) => !['expr', 'fields', 'args', 'screen'].includes(p.type)).map((p) => String(a[p.name] ?? ''))].join('|');
}
// The solution's actions this event of the student's hasn't got. One the student has with other values (Add a row to
// Songs, without the new field) is theirs to change, not one to add a second time: left out, so the checklist asks for it.
function toAdd(solution, project, e, have) {
  const say = (pr) => (a) => flat(itemText('act', a, pr.screens || []));
  const mine = have.ev.actions || [], got = new Set(mine.map(say(project))), sol = new Set((e.ev.actions || []).map(say(solution)));
  const other = mine.filter((a) => !sol.has(say(project)(a))).map((a) => aim(a));
  return (e.ev.actions || []).filter((a) => {
    if (got.has(say(solution)(a))) return false;
    const k = other.indexOf(aim(a));
    if (k < 0) return true;
    other.splice(k, 1);
    return false;
  });
}

// An event the solution has with other values in its conditions (the search, now looking at artists too): the student's
// is one to change, so a second beside it would run as well. Same place, same kind of conditions, and not in the solution.
function toChange(solution, project, e) {
  const conds = (ev) => (ev.conds || []).map((c) => aim(c, 'cond')).join('&');
  if (e.ev.else || !(e.ev.conds || []).length) return false;
  const up = (x) => x.path.slice(0, -1).join(' > ');
  for (const s of walkAll(project)) {
    if (s.home.sheet === e.home.sheet && s.home.name === e.home.name && up(s) === up(e) && !s.ev.else && conds(s.ev) === conds(e.ev) && !matchIn(solution, s)) return true;
  }
  return false;
}

// The event is there: just the actions it hasn't got
function missingActions(solution, project, e, have, nav) {
  const need = toAdd(solution, project, e, have);
  if (!need.length) return [];
  const sel = `.view-events .ev[data-id='${esc(have.ev.id)}']`;
  return [...goTo(project, e, nav), ...need.flatMap((a) => itemMoves('act', a, sel, solution, project))];
}

/** How much of the solution is still to add (events, their conditions and actions). Goes down as the student builds. */
export function leftToAdd(solution, project) {
  let n = 0;
  if (solution) for (const e of walkAll(solution)) {
    if (e.home.sheet === 'function') continue;
    const have = matchIn(project, e);
    n += have ? toAdd(solution, project, e, have).length : 1 + (e.ev.conds || []).length + (e.ev.actions || []).length;
  }
  return n;
}

// One condition or action: + Condition / + Action, its tile, its entry, each blank, then Add
function itemMoves(kind, item, evSel, solution, project) {
  const screens = solution.screens || [];
  const entry = entryFor(kind, item.type);
  if (!entry) return [];
  const words = itemText(kind, item, screens);
  const caption = `${kind === 'cond' ? 'Condition' : 'Action'}: ${words}.`;
  const objP = entry.params.find((p) => p.type === 'object');
  const out = [
    { selector: `${evSel} > .ev-main > .ev-${kind === 'cond' ? 'conds' : 'acts'} > [data-ab='add-${kind === 'cond' ? 'condition' : 'action'}']`, action: 'click', caption },
    { selector: objP ? `[data-ab='group:object:${esc(item[objP.name])}']` : `[data-ab='group:${esc(entry.category)}']`, action: 'click', caption },
    { selector: `[data-ab='entry:${esc(item.type)}']`, action: 'click', caption },
  ];
  for (const p of entry.params) {
    if (p === objP) continue;
    const v = item[p.name];
    if (p.type === 'expr') out.push({ selector: `dialog[open] [data-ab='param:${p.name}']`, action: 'type', text: String(v ?? ''), caption });
    else if (p.type === 'fields' || p.type === 'args') {
      for (const [k, x] of Object.entries(v || {})) if (String(x).trim() !== '') out.push({ selector: `dialog[open] [data-ab='${p.type === 'fields' ? 'value' : 'arg'}:${esc(k)}']`, action: 'type', text: String(x), caption });
    } else {
      // a dropdown: the value it should have (a screen is chosen by name: ids differ between apps)
      const choose = p.type === 'screen' ? (project.screens || []).find((s) => s.name === screens.find((x) => x.id === v)?.name)?.id ?? v : v;
      // a variable or list the student hasn't made yet: needs says what to make first (with its starting value)
      const sv = (p.type === 'variable' || p.type === 'list') && (solution.variables || []).find((x) => x.name === choose);
      const needs = sv ? { kind: p.type, name: sv.name, value: Array.isArray(sv.value) ? '' : String(sv.value) } : null;
      if (choose != null && choose !== '') out.push({ selector: `dialog[open] [data-ab='param:${p.name}']`, action: 'click', choose: String(choose), caption, ...(needs ? { needs } : {}) });
    }
  }
  if (item.not) out.push({ selector: "dialog[open] [data-ab='param:not']", action: 'click', caption });
  // (an entry with no blanks is added straight away, with no box to finish)
  if (entry.params.length) out.push({ selector: "dialog[open] [data-ab='done']", action: 'click', caption });
  return out;
}

/** The moves for the next event the student's app hasn't got that the solution has (in the solution's order), or []. */
export function planNext(solution, project, nav = {}) {
  if (!solution) return [];
  for (const e of walkAll(solution)) {
    if (e.home.sheet === 'function') continue; // functions aren't led (their list form, parameters, giving back a value)
    if (e.ev.else && e.i > 0 && !matchIn(project, findEntry(solution, e.list[e.i - 1]))) continue; // the event above it comes first
    if (e.parents.length && !matchIn(project, findEntry(solution, e.parents[e.parents.length - 1]))) continue; // and its parent
    const have = matchIn(project, e);
    if (!have && toChange(solution, project, e)) continue; // theirs to change, not one to add
    const moves = have ? missingActions(solution, project, e, have, nav) : levelMoves(solution, project, e, nav);
    if (moves.length) return moves;
  }
  return [];
}

