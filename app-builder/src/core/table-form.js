// A form made from a table (2.86.0): a screen with a box for each column, a Save button, and the way in from where its rows show.
// The other way round from form-match.js, which makes a table from a form. Rules only, no DOM; ui/table-form.js offers it.
// What it makes is ordinary boxes and behaviours (form-row.js). A box it had to guess at is asked about, once, in plain words.
import { addObject, isTable, newScreen, sizeOf } from './project.js';
import { newBehaviour } from './behaviours.js';
import { isPopup, ticksHeight } from './components.js';
import { columnOf, formTables } from './form-row.js';
import { labelOf } from './form-match.js';
import { heldText, inputHeight } from './input-kinds.js';
import { allEvents } from '../../../event-core/events.js';
import { canChangeRows } from './table-view.js';
import { addBackAndRemove, freeOn, holdsDates, oneOf, wordsOf } from './show-rows.js';

const GAP = 14;
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const tableNamed = (project, name) => (project.variables || []).find((v) => v.name === name && isTable(v)) || null;
// the columns a person can fill in on a form
const fillable = (table) => table.table.fields.filter((f) => !f.computed && !['picture', 'sound'].includes(f.type));
const filled = (table, f) => (table.value || []).map((r) => r?.[f.name]).filter((v) => v != null && v !== '');

// ---- which tables have no form yet ----
const savedByEvents = (project, name) => [...project.screens.map((s) => s.events), project.allScreens?.events, ...(project.functions || []).map((f) => f.events)]
  .some((list) => allEvents(list || []).some((ev) => (ev.actions || []).some((a) => a.type === 'tableAdd' && a.table === name)));
export const hasForm = (project, name) => project.screens.some((s) => formTables(s).has(name)) || savedByEvents(project, name);
export const canHaveForm = (project, table) => isTable(table) && canChangeRows(table) && fillable(table).length > 0 && !hasForm(project, table.name);
// The table to offer a form for on this screen: one whose rows show here, or, on an empty screen, one that shows nowhere
export function formlessTable(project, screen) {
  const showing = (s) => s.objects.filter((o) => ['repeater', 'table', 'gallery'].includes(o.kind)).flatMap((o) => o.instances.map((i) => i.source)).filter(Boolean);
  const here = showing(screen).map((n) => tableNamed(project, n)).find((v) => v && canHaveForm(project, v));
  if (here || screen.objects.length) return here || null;
  const shown = new Set(project.screens.flatMap(showing)), left = project.variables.filter((v) => isTable(v) && !shown.has(v.name) && canHaveForm(project, v));
  return left.length === 1 ? left[0] : null; // two would be a guess
}

// ---- a box for each column ----
// { kind, set, ask }. ask: why it's a guess ('date' or 'list'), left out when the column says it itself
export function boxFor(project, table, f) {
  if (f.type === 'number') return { kind: 'input', set: { takes: 'number' } };
  const values = filled(table, f);
  if (f.type === 'list') { const all = [...new Set(values.flat().map((v) => String(v).trim()).filter(Boolean))]; return all.length ? { kind: 'ticklist', set: { options: all.join(', ') } } : { kind: 'input', set: {} }; }
  const other = f.type === 'link' ? tableNamed(project, f.to) : project.variables.find((v) => isTable(v) && v !== table && v.name.toLowerCase() !== f.name.toLowerCase() && oneOf(v.name).toLowerCase() === f.name.toLowerCase());
  const by = other?.table.fields.find((x) => !x.computed && ['text', 'link'].includes(x.type || 'text'));
  if (by) return { kind: 'dropdown', set: { source: other.name, field: by.name } };
  if (holdsDates(project, table, f)) return { kind: 'input', set: { takes: 'date' } };
  if (!values.length) return /(^|[a-z])(date|due|born|birthday)([A-Z]|$)|dueBack|^(date|due)/i.test(f.name) ? { kind: 'input', set: { takes: 'date' }, ask: 'date' } : { kind: 'input', set: /^(notes?|comments?|description|details|message)$/i.test(f.name) ? { takes: 'long' } : {} };
  const words = values.map(String), all = [...new Set(words)];
  if (words.every((v) => heldText('time', v) === v)) return { kind: 'input', set: { takes: 'time' } };
  if (words.some((v) => v.length > 60 || v.includes('\n'))) return { kind: 'input', set: { takes: 'long' } };
  // the same few words over and over look like a list to choose from
  if (words.length > 3 && all.length > 1 && all.length <= 6 && all.length * 2 <= words.length && all.every((v) => v.length <= 24 && !v.includes(',') && v.trim() === v)) return { kind: 'dropdown', set: { options: all.join(', ') }, ask: 'list' };
  return { kind: 'input', set: {} };
}

// Makes the form, and joins it to where the rows show. from: the screen it was asked for on.
// Returns { screen, asks: [{ id, why }] }, or null when there's nothing to make a form from
export function makeForm(project, tableName, from = null) {
  const table = tableNamed(project, tableName);
  if (!table || !canHaveForm(project, table)) return null;
  const single = wordsOf(oneOf(tableName)), base = sizeOf(project, null), w = Math.min(base.w - 48, 640), x = Math.round((base.w - w) / 2), asks = [];
  let name = single; for (let k = 2; project.screens.some((s) => s.name === name); k++) name = `${single} ${k}`;
  const empty = from && !from.objects.length && !(from.events || []).length, form = empty ? from : newScreen(name);
  if (empty) name = form.name; else project.screens.splice(from ? project.screens.indexOf(from) + 1 : project.screens.length, 0, form);
  const put = (kind, called, set) => { const made = addObject(form, kind, base, called); made.obj.name = freeOn({ objects: form.objects.filter((o) => o !== made.obj) }, called); Object.assign(made.inst, { x, w }, set); return made; };
  put('text', `${cap(oneOf(tableName))}Heading`, { y: 24, h: 34, text: single });
  let y = 72;
  for (const f of fillable(table)) {
    const { kind, set, ask } = boxFor(project, table, f), label = wordsOf(f.name), called = cap(f.name), savesTo = `${tableName}.${f.name}`;
    const { inst } = kind === 'input' ? put(kind, `${called}Input`, { y, label, ...set, h: inputHeight({ label, ...set }), savesTo })
      : kind === 'dropdown' ? put(kind, `${called}Picker`, { y, h: inputHeight({ label }), label, options: '', value: (set.options || '').split(', ')[0], ...set, savesTo })
      : put(kind, `${called}Ticks`, { y, label, ...set, h: ticksHeight(label, set.options.split(',').length), savesTo });
    if (ask) asks.push({ id: inst.id, why: ask });
    y += inst.h + GAP;
  }
  const lists = (s) => s.objects.filter((o) => ['repeater', 'table', 'gallery'].includes(o.kind) && o.instances.some((i) => i.source === tableName));
  const home = empty ? null : (from && lists(from).length ? from : project.screens.find((s) => s !== form && lists(s).length)) || null;
  put('button', 'SaveButton', { y, h: 46, text: 'Save' }).obj.behaviours = [newBehaviour('checksForm'), { ...newBehaviour('savesForm'), table: tableName, then: home ? home.name : 'new' }];
  if (y + 46 + 24 > base.h) form.height = y + 46 + 24;
  if (home) { joinTo(project, home, form, lists(home)[0], single); addBackAndRemove(project, form, tableName, home.name); }
  return { screen: form, asks };
}
const free = (screen, o) => !(o.behaviours || []).length && !JSON.stringify(screen.events || []).includes(`"${o.name}"`);
// the way in: a tap on a row opens it, and a button opens an empty one. A button that's there for it already is used
function joinTo(project, home, form, list, single) {
  const opens = () => ({ ...newBehaviour('opensForm'), screen: form.name });
  if (list.instances.length === 1 && free(home, list) && !isPopup(list.kind, list.instances[0])) list.behaviours = [opens()];
  const there = home.objects.find((o) => o.kind === 'button' && o.instances.length === 1 && !o.instances[0].parent && free(home, o) && /^(\+|new|add)\b|^\+/i.test(o.instances[0].text.trim()));
  if (there) { there.behaviours = [opens()]; return; }
  const size = sizeOf(project, home), low = Math.max(0, ...home.objects.filter((o) => !o.everyScreen).flatMap((o) => o.instances.filter((i) => !i.parent).map((i) => i.y + i.h))) + 12, at = list.instances[0];
  const name = freeOn(home, `New${single.replace(/\s+(\w)/g, (_, c) => c.toUpperCase())}Button`), { obj, inst } = addObject(home, 'button', size, name);
  obj.name = name;
  Object.assign(inst, { x: at.parent ? 24 : at.x, y: low, w: Math.min(at.w, 320), h: 46, text: `New ${single.toLowerCase()}` });
  if (low + 46 + 12 > size.h) home.height = low + 46 + 24;
  obj.behaviours = [opens()];
}

// ---- the questions ----
// { o, i, label, why } for the first guess that's still on the screen as it was guessed
export function nextAsk(screen, asks) {
  for (const { id, why } of asks || []) for (const o of screen.objects) for (const i of o.instances) {
    if (i.id !== id || !columnOf(i.savesTo) || (why === 'date' ? i.takes !== 'date' : o.kind !== 'dropdown')) continue;
    return { o, i, why, label: labelOf(o, i) || o.name };
  }
  return null;
}
// "No": the box takes any text
export function plainBox(screen, o, i) {
  if (o.kind === 'input') { delete i.takes; delete i.from; delete i.to; i.text = ''; return; }
  const kept = Object.fromEntries(['id', 'x', 'y', 'w', 'h', 'visible', 'vars', 'parent', 'label', 'savesTo'].filter((k) => k in i).map((k) => [k, i[k]]));
  for (const k of Object.keys(i)) delete i[k];
  Object.assign(i, { text: '' }, kept);
  o.kind = 'input'; o.name = freeOn({ objects: screen.objects.filter((x) => x !== o) }, o.name.replace(/Picker$/, 'Input'));
}
