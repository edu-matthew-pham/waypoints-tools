// Matching a form's boxes to a table's columns (2.83.0). It only ever suggests: nothing is matched until someone says yes, and
// once it is, renaming the box changes nothing. Rules only, no DOM; ui/form-match.js shows them.
import { OBJECT_KINDS } from './catalog.js';
import { behaviourOf, newBehaviour } from './behaviours.js';
import { cardsOf } from './cards.js';
import { codesOf } from './code-parts.js';
import { isPopup } from './components.js';
import { computedIn } from './computed.js';
import { functionsOf, paramNames } from './functions.js';
import { BOX_KINDS, NOT_SAVED, columnOf } from './form-row.js';
import { isOnline } from './online-source.js';
import { addObject, isTable, sizeOf } from './project.js';
import { nameProblem } from './rename.js';
import { stepNames } from '../../../event-core/computed.js';

const key = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const camel = (words) => String(words ?? '').normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean)
  .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join('');
const singular = (w) => (/ies$/i.test(w) ? w.slice(0, -3) + 'y' : /(ss|us)$/i.test(w) ? w : w.replace(/s$/i, ''));

// what a box is called on the screen: its label, or a Toggle's own words
export const labelOf = (o, i) => String((o.kind === 'toggle' ? (i.text === OBJECT_KINDS.toggle.props.text ? '' : i.text) : i.label) || '').trim();
// a name App Builder gave it, such as Input6, says nothing about it
const givenName = (o) => new RegExp(`^${OBJECT_KINDS[o.kind].base}\\d*$`).test(o.name);
const plainName = (o) => (givenName(o) ? '' : o.name.replace(/(Text)?(Input|Box|Field|Picker|Dropdown|Toggle|Slider|TickList|Ticks)\d*$/, '') || o.name);
// the names a column for this box could have, the best first
export function namesFor(o, i) {
  return [...new Set([camel(plainName(o)), camel(labelOf(o, i))])].filter((n) => n && !nameProblem(n, []));
}
// for looking something up, not for keeping
export const looksUp = (o, i) => /search|find|filter|look ?up/i.test(`${o.name} ${labelOf(o, i)}`);
export const columnType = (kind, inst) => (kind === 'slider' || (kind === 'input' && inst.takes === 'number') ? 'number' : kind === 'ticklist' ? 'list' : 'text');

// the pop-up panel a box is in, or '' for the screen itself: each is a form of its own
function panelId(screen, inst) {
  const all = screen.objects.flatMap((o) => o.instances.map((i) => [o.kind, i]));
  for (let up = all.find(([, i]) => i.id === inst.parent), n = 0; up && n < 50; up = all.find(([, i]) => i.id === up[1].parent), n++) if (isPopup(...up)) return up[1].id;
  return '';
}
// every box that could save to a column, by itself: not one on a card, and not one with copies
const boxes = (screen) => (screen?.objects || []).filter((o) => BOX_KINDS.includes(o.kind) && o.instances.length === 1).map((o) => ({ o, i: o.instances[0] })).filter(({ i }) => !cardsOf(screen, i));
const formOf = (screen, inst) => { const at = panelId(screen, inst); return boxes(screen).filter(({ i }) => panelId(screen, i) === at); };
const tablesOf = (project) => (project.variables || []).filter(isTable);
const tableNamed = (project, name) => tablesOf(project).find((v) => v.name === name);

// The table a box's form is for: the one most of its other boxes save to, or a Save button's. null if it isn't on a form yet
export function formTable(project, screen, inst) {
  const count = new Map(), at = panelId(screen, inst);
  for (const { i } of formOf(screen, inst)) { const t = i !== inst && columnOf(i.savesTo)?.[0]; if (t && tableNamed(project, t)) count.set(t, (count.get(t) || 0) + 1); }
  if (!count.size) for (const o of screen.objects) { const t = behaviourOf(o, 'savesForm')?.table; if (t && tableNamed(project, t) && o.instances.some((i) => panelId(screen, i) === at)) count.set(t, 1); }
  return tableNamed(project, [...count].sort((a, b) => b[1] - a[1])[0]?.[0]) || null;
}

// What to offer for a box that saves nowhere yet: { table, column } for one that fits, { table, add } for one to make, or null.
export function matchFor(project, screen, o, inst) {
  if (inst.savesTo || !BOX_KINDS.includes(o.kind) || o.instances.length !== 1 || cardsOf(screen, inst)) return null;
  const form = formTable(project, screen, inst), names = namesFor(o, inst), taken = new Set(formOf(screen, inst).map(({ i }) => i.savesTo));
  if (!names.length) return null;
  const free = (v, n) => v.table.fields.find((f) => !f.computed && !['picture', 'sound'].includes(f.type) && key(f.name) === key(n) && !taken.has(`${v.name}.${f.name}`));
  const fit = (v) => { // CustomerName is a customer's name
    const one = key(singular(v.name));
    for (const n of names) { const f = free(v, n) || (key(n).startsWith(one) && key(n) !== one && free(v, key(n).slice(one.length))); if (f) return { table: v.name, column: f.name }; }
    return null;
  };
  if (form) return fit(form) || (isOnline(form) ? null : { table: form.name, add: freeName(names[0], form.table.fields.map((f) => f.name)) });
  // not on a form yet: only when one table has it, as a guess between two would be a guess
  const found = tablesOf(project).map(fit).filter(Boolean);
  return found.length === 1 ? found[0] : null;
}
const freeName = (n, taken) => { let name = n; for (let k = 2; taken.includes(name); k++) name = n + k; return name; };

export function addColumn(project, tableName, name, type = 'text') {
  const v = tableNamed(project, tableName);
  if (!v || isOnline(v)) return false;
  v.table.fields.push({ name, type });
  for (const r of v.value) r[name] = type === 'number' ? null : type === 'list' ? [] : ''; // the rows there already have nothing in it yet
  return true;
}
export function useMatch(project, o, inst, match) {
  if (match.add && !addColumn(project, match.table, match.add, columnType(o.kind, inst))) return false;
  inst.savesTo = `${match.table}.${match.column || match.add}`;
  return true;
}

// a box that events or formulas read is doing a job already
function usedInEvents(project, screen) {
  const said = JSON.stringify([screen.events, project.allScreens?.events, (project.functions || []).map((f) => f.events), computedIn(project).map((i) => i.computed)]);
  return (name) => new RegExp(`(^|[^A-Za-z0-9_])${name}(?![A-Za-z0-9_])`).test(said);
}
// The boxes people could fill in for nothing: others in the same form save to a table, these don't, and no event reads them. [{ s, o, i, table }]
export function missedBoxes(project, only = null) {
  return (only ? [only] : project.screens || []).flatMap((s) => {
    if (!boxes(s).some(({ i }) => columnOf(i.savesTo))) return [];
    const used = usedInEvents(project, s);
    return boxes(s).filter(({ o, i }) => !i.savesTo && !used(o.name)).flatMap(({ o, i }) => {
      if (!formOf(s, i).some((x) => tableNamed(project, columnOf(x.i.savesTo)?.[0]))) return [];
      return [{ s, o, i, table: formTable(project, s, i).name }];
    });
  });
}

// ---- a table from a whole form ----
const hasButton = (screen) => screen.objects.some((o) => o.kind === 'button');
// The boxes of a screen that nothing saves or reads yet, or [] when it isn't a form: fewer than two, or no button to save with
// (labels say it's a form too, and then making the table adds the button)
export function looseForm(project, screen) {
  const all = boxes(screen);
  if (all.some(({ i }) => columnOf(i.savesTo)) || (!hasButton(screen) && all.some(({ o, i }) => !labelOf(o, i)))) return [];
  const used = usedInEvents(project, screen), at = all.map(({ i }) => panelId(screen, i)), loose = all.filter(({ o, i }, n) => !i.savesTo && !used(o.name) && at[n] === at[0]);
  return loose.length > 1 ? loose : [];
}
export function takenNames(project) {
  return [...(project.variables || []).map((v) => v.name), ...functionsOf(project).map((f) => f.name), ...codesOf(project).map((c) => c.name), ...paramNames(project), ...computedIn(project).flatMap((i) => [...stepNames(i.computed)])];
}
const plural = (w) => (/s$/i.test(w) ? w : /[^aeiou]y$/i.test(w) ? w.slice(0, -1) + 'ies' : /(x|ch|sh)$/i.test(w) ? w + 'es' : w + 's');
// { name, columns: [{ o, i, keep, name, type }], button } to start from: the table is named after the screen
export function tablePlan(project, screen) {
  const from = camel(screen.name.replace(/^(new|add|edit)\s+(an?\s+)?/i, '').replace(/\s+(form|details)$/i, '')), taken = takenNames(project), names = [];
  const name = from && !/^(screen|home|main|form|start|page)\d*$/.test(from) && !nameProblem(plural(from), []) ? plural(from) : 'records';
  const columns = looseForm(project, screen).map(({ o, i }, n) => {
    const own = freeName(namesFor(o, i)[0] || `column${n + 1}`, names); names.push(own);
    return { o, i, keep: !looksUp(o, i), name: own, type: columnType(o.kind, i) };
  });
  return { name: freeName(name, taken), columns, button: saveButton(screen), adds: !hasButton(screen) };
}
// the button that most likely saves it: called Save or something like it, or the only one. Not one that has a job already
function saveButton(screen) {
  const said = JSON.stringify(screen.events || []), free = screen.objects.filter((o) => o.kind === 'button' && !['opensForm', 'savesForm', 'removesRow'].some((b) => behaviourOf(o, b)) && !said.includes(`"${o.name}"`));
  return free.find((o) => /^(save|add|submit|done|send|book)\b/i.test(o.instances[0]?.text || '')) || (free.length === 1 ? free[0] : null);
}
// why these names won't do, or ''
export function planProblem(project, { name, columns }) {
  const kept = columns.filter((c) => c.keep);
  if (!kept.length) return 'Tick at least one box.';
  const table = nameProblem(name, takenNames(project));
  if (table) return `${name || 'The table'}: ${table}.`;
  for (const [n, c] of kept.entries()) { const why = nameProblem(c.name, kept.slice(0, n).map((x) => x.name)); if (why) return `${c.name || 'A column'}: ${why}.`; }
  return '';
}
// remember: keep its rows between visits, as people expect of what they saved
// addTo: the screen to put a Save button on, when it has no button
export function makeTable(project, { name, columns, button, addTo = null }, { remember = true } = {}) {
  if (addTo && !button) {
    const last = columns.map((c) => c.i).sort((a, b) => a.y + a.h - b.y - b.h).at(-1), { obj, inst } = addObject(addTo, 'button', sizeOf(project, addTo), 'SaveButton');
    if (!addTo.objects.some((o) => o.name === 'SaveButton')) obj.name = 'SaveButton';
    Object.assign(inst, { text: 'Save', x: last.x, y: last.y + last.h + 14, w: last.w, h: 46 }); obj.behaviours = [newBehaviour('checksForm')];
    if (last.parent) { inst.parent = last.parent; if (last.tab) inst.tab = last.tab; }
    if (!last.parent && inst.y + 70 > sizeOf(project, addTo).h) addTo.height = Math.min(3000, inst.y + 70);
    button = obj;
  }
  project.variables.push({ name, table: { fields: columns.filter((c) => c.keep).map((c) => ({ name: c.name, type: c.type })) }, value: [], ...(remember ? { remember: true } : {}) });
  for (const c of columns) c.i.savesTo = c.keep ? `${name}.${c.name}` : NOT_SAVED;
  if (button) (button.behaviours ||= []).push({ ...newBehaviour('savesForm'), table: name, then: 'new' });
}
