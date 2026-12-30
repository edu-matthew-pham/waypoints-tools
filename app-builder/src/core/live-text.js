// A Text that keeps itself up to date (2.85.0): "Total: {totalCost}" in its own words is worked out, with no event, as words on
// a card are (cards.js). An event that sets a Text's words is in charge of them, so its own are left as they're written.
import { LOOP_NAMES, check, parse } from '../../../event-core/expr.js';
import { onCard, wordsFrom } from './cards.js';
import { exprScopeFor } from './project.js';

// the objects an event sets the words of, by name. A group's members count
export function wordsSetByEvents(project) {
  const set = new Set(), each = (events) => { for (const ev of events || []) { for (const a of ev.actions || []) if (a.type === 'setText') set.add(a.target); each(ev.children); } };
  for (const sheet of [project.allScreens || {}, ...project.screens, ...(project.functions || [])]) each(sheet.events);
  for (const g of project.groups || []) if (set.has(g.name)) for (const m of g.members || []) set.add(m);
  return set;
}
// what's in { } in some words, when it's a formula this app could work out. A number on its own isn't, nor are {{ }}
export function formulasIn(words, scope) {
  const all = []; wordsFrom(words ?? '', (src) => { all.push(src); return ''; });
  return { all, good: all.filter((src) => src.trim() && !/^\s*[\d.]+\s*$/.test(src) && !check(src, scope)) };
}
const LUCK = /\b(random|choose|shuffle)\w*\s*\(/; // it would be a new answer each time anything changed
// item, row, index and what was clicked mean something only inside a loop or an event, unless the app has a variable of that name
function needsEvent(src, scope) {
  const vars = new Set(scope.vars), has = (n) => !!n && typeof n === 'object' && (LOOP_NAMES.some((w) => (n.k === 'var' ? n.name : n.k === 'prop' ? n.obj : null) === w && !vars.has(w)) || Object.values(n).some(has));
  return has(parse(src));
}
export const canLive = (words, scope) => { const { all, good } = formulasIn(words, scope); return good.length > 0 && good.length === all.length && !good.some((src) => LUCK.test(src) || needsEvent(src, scope)); };

// the Texts on a screen that keep themselves up to date: a Set of names
export function liveTexts(project, screen, set = wordsSetByEvents(project)) {
  const texts = (screen.objects || []).filter((o) => o.kind === 'text' && !set.has(o.name) && o.instances.some((i) => /\{/.test(i.text ?? '')) && !onCard(screen, o));
  if (!texts.length) return new Set();
  const scope = exprScopeFor(project, screen);
  return new Set(texts.filter((o) => o.instances.some((i) => canLive(i.text, scope))).map((o) => o.name));
}
