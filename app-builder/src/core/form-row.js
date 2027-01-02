// One row of a table on a form (30 Dec 2026): which boxes belong to which column, and what goes between them.
// Used by the behaviours OpensForm, SavesForm and RemovesRow (behaviours.js). Rules only, no DOM and no running app.
//
// Each box says its own column, on its copy: inst.savesTo = 'hires.tool'. It's used both ways, to fill the box in and to
// save it, so a new box is added in one place. Nothing is guessed from its name or label (form-match.js only suggests).
import { fmt } from '../../../event-core/expr.js';
import { heldText, inputValue } from './input-kinds.js';
import { isPopup, tickedFrom } from './components.js';
import { BEHAVIOURS } from './behaviours.js';

const FORM = ['opensForm', 'savesForm', 'removesRow'];
// savesTo: "nothing" says a box isn't meant to be saved, such as a search. Leaving savesTo out says nobody has decided yet (form-match.js)
export const NOT_SAVED = 'nothing';
export const BOX_KINDS = ['input', 'dropdown', 'ticklist', 'toggle', 'slider'];

// 'hires.tool' -> ['hires', 'tool']
export const columnOf = (savesTo) => { const m = /^([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/.exec(String(savesTo ?? '').trim()); return m && [m[1], m[2]]; };
export const savesToTable = (inst, table) => columnOf(inst.savesTo)?.[0] === table;

// what a box has to put in its column. choice: a Dropdown's, as it reads now
export function boxValue(kind, props, choice = props.value) {
  switch (kind) {
    case 'input': return props.takes === 'number' ? inputValue(props) : props.text;
    case 'dropdown': return choice;
    case 'ticklist': return props.chosen || [];
    case 'toggle': return !!props.on;
    default: return props.value;
  }
}
// the props that show a row's value in a box
export function boxShowing(kind, props, value, options = []) {
  const words = value == null ? '' : fmt(value);
  switch (kind) {
    case 'input': return { text: heldText(props.takes, words) };
    case 'dropdown': return { value: words };
    case 'ticklist': return { chosen: tickedFrom(value ?? '', options) };
    case 'toggle': return { on: value === 1 || /^(true|yes|1)$/i.test(words) };
    default: { const n = Number(words); return words.trim() === '' || !Number.isFinite(n) ? {} : { value: Math.max(props.min ?? n, Math.min(props.max ?? n, n)) }; }
  }
}
// just the part of a box that a form fills in
export const boxHolds = (kind, props) => { const k = { input: 'text', ticklist: 'chosen', toggle: 'on' }[kind] || 'value'; return { [k]: props[k] }; };
// and with nothing in it. words: what a Text input starts with, when that's blanks to fill in
export const emptyBox = (kind, words) => ({ input: { text: words || '' }, ticklist: { chosen: [] }, toggle: { on: false } }[kind] || { value: '' });

// the tables a screen has a form for: what its boxes and buttons name
export function formTables(screen) {
  const out = new Set();
  for (const o of screen?.objects || []) {
    for (const i of o.instances || []) { const c = columnOf(i.savesTo); if (c) out.add(c[0]); }
    for (const b of o.behaviours || []) if (b.table) out.add(b.table);
  }
  return out;
}
// a pop-up panel on this screen, for a form that opens over it. As a screen, with only what's in it
export function panelNamed(screen, name) {
  const o = (screen?.objects || []).find((x) => x.name === name && x.instances.some((i) => isPopup(x.kind, i)));
  if (!o) return null;
  const inside = new Set(o.instances.map((i) => i.id));
  for (let was = -1; was !== inside.size;) { was = inside.size; for (const x of screen.objects) for (const i of x.instances) if (inside.has(i.parent)) inside.add(i.id); }
  return { name, objects: screen.objects.filter((x) => x !== o && x.instances.some((i) => inside.has(i.id))) };
}
export const inPanel = (screen, inst) => { const all = (screen?.objects || []).flatMap((o) => o.instances.map((i) => [o.kind, i])); for (let at = inst, n = 0; at && n < 50; n++) { const up = all.find(([, i]) => i.id === at.parent); if (up && isPopup(...up)) return true; at = up?.[1]; } return false; };
export const screenNamed = (project, name) => (project.screens || []).find((s) => s.name === name) || null;

// Where an object's form behaviours go, and what they do to a table: for the Map, and for checking an app against its plan
const LEADS = { opensForm: (b) => b.screen, savesForm: (b) => b.then, removesRow: (b) => b.then };
export const formWays = (project, o) => (o.behaviours || []).flatMap((b) => { const to = LEADS[b.id]?.(b) && screenNamed(project, LEADS[b.id](b)); return to ? [{ id: b.id, to }] : []; });
export const formChanges = (o) => (o.behaviours || []).flatMap((b) => (b.id === 'savesForm' ? [...(b.adds ? [{ type: 'tableAdd', table: b.table }] : []), { type: 'tableSet', table: b.table }] : b.id === 'removesRow' ? [{ type: 'tableRemove', table: b.table }] : []));

// What's wrong with an app's forms, before it runs: [{ s, o, message }]
export function formProblems(project) {
  const out = [], tables = new Map((project.variables || []).filter((v) => v.table).map((v) => [v.name, v]));
  for (const s of project.screens || []) for (const o of s.objects || []) {
    const say = (message) => out.push({ s, o, message });
    for (const i of o.instances || []) {
      if (!i.savesTo || i.savesTo === NOT_SAVED) continue;
      const [table, column] = columnOf(i.savesTo) || [], field = tables.get(table)?.table.fields.find((f) => f.name === column);
      if (!table) say(`${o.name} saves to "${i.savesTo}". Write a table and one of its columns, such as hires.tool.`);
      else if (!tables.has(table)) say(`${o.name} saves to ${i.savesTo}, but there's no table called ${table}.`);
      else if (!field) say(`${o.name} saves to ${i.savesTo}, but ${table} has no column called ${column}.`);
      else if (field.computed) say(`${o.name} saves to ${i.savesTo}, but ${column} is computed, so it works itself out.`);
      else if (o.instances.find((n) => n.savesTo === i.savesTo) !== i) say(`Two copies of ${o.name} save to ${i.savesTo}. Only one box can.`);
      else {
        const twin = s.objects.find((x) => x !== o && x.instances.some((n) => n.savesTo === i.savesTo));
        if (twin && s.objects.indexOf(twin) < s.objects.indexOf(o)) say(`${o.name} and ${twin.name} both save to ${i.savesTo}. Only one box can.`);
      }
    }
    for (const b of o.behaviours || []) {
      const { name } = BEHAVIOURS[b.id], where = b.id === 'opensForm' ? b.screen : b.then;
      if (FORM.includes(b.id) && where && !(where === 'new' && b.id === 'savesForm') && !screenNamed(project, where) && !(b.id === 'opensForm' && panelNamed(s, where))) { say(`${o.name} goes to ${where}, but there's no screen${b.id === 'opensForm' ? ' or pop-up panel' : ''} called that.`); continue; }
      if (b.id === 'savesForm' || b.id === 'removesRow') {
        if (!b.table) { say(`${o.name} has ${name}, but no table yet. Choose one, or write table: and its name.`); continue; }
        if (!tables.has(b.table)) { say(`${o.name} has ${name}, but there's no table called ${b.table}.`); continue; }
        if (b.id === 'savesForm' && !s.objects.some((x) => x.instances.some((i) => savesToTable(i, b.table)))) say(`${o.name} saves a form to ${b.table}, but no box on ${s.name} saves there. Give each box savesTo: "${b.table}.column".`);
      }
      if (b.id !== 'opensForm') continue;
      const to = b.screen ? screenNamed(project, b.screen) || panelNamed(s, b.screen) : s, has = formTables(to), shows = o.instances[0]?.source;
      if (!has.size) say(`${o.name} opens a form on ${to.name}, but no box there saves to a table.`);
      else if (o.kind !== 'button' && shows && !has.has(shows)) say(`${o.name} shows ${shows}, but the form on ${to.name} is for ${[...has].join(' and ')}.`);
    }
  }
  return out;
}
