// How a table's rows are shown (2.84.0): Cards in a few ready looks or a design of your own, or a Table. No DOM; ui/show-rows.js
// draws the grid of columns. A look isn't kept anywhere: Cards made here are ordinary designed cards (cards.js), one Text for each
// column with its label in front, and the look is read back from them. So event text, old apps and events need nothing new.
import { addObject, childrenOf, deleteInstance, descendantsOf, isTable, newScreen, reparentInstance, sizeOf } from './project.js';
import { behaviourOf, behavioursFor, newBehaviour } from './behaviours.js';
import { cardWidth } from './cards.js';
import { COMPONENTS, isPopup } from './components.js';
import { columnOf } from './form-row.js';
import { startsAsMoney } from './money-columns.js';
import { missedBoxes } from './form-match.js';
import { heldText } from './input-kinds.js';
import { renameObject } from './rename.js';
import { headingsOf, headingText, namesOf, summariesFor, summaryOf } from './table-view.js';

export const LOOKS = [['stack', 'Cards, one under another'], ['grid', 'Cards, side by side'], ['short', 'Short list, one line each'], ['table', 'Table'], ['own', 'My own design']];
const DOT = ' · ', EDGE = 12, GAP = 6;
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
export const wordsOf = (name) => cap(name.replace(/_/g, ' ').replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase());
const tableOf = (project, name) => (project.variables || []).find((v) => v.name === name && isTable(v)) || null;

// A column of dates: what's in it is all dates, or it's where a date box saves
export function holdsDates(project, table, field) {
  if (field.type !== 'text') return false;
  const filled = (table.value || []).map((r) => r?.[field.name]).filter((v) => v != null && v !== '');
  if (filled.length) return filled.every((v) => typeof v === 'string' && heldText('date', v) === v);
  return (project.screens || []).some((s) => s.objects.some((o) => o.kind === 'input' && o.instances.some((i) => i.takes === 'date' && i.savesTo === `${table.name}.${field.name}`)));
}

// ---- one line of a card: "Days: {row.days}" ----
const ONE = /^([^{}]*)\{\s*(?:asDate\(\s*row\.([A-Za-z_]\w*)\s*\)|row\.([A-Za-z_]\w*))\s*\}$/;
const readOne = (text) => { const m = ONE.exec(text); return m && { name: m[2] || m[3], label: m[1].trim() }; };
const tidy = (label) => String(label ?? '').replace(/[{}·]/g, '').trim();
const lineFor = (project, table, { name, label }) => {
  const f = table.table.fields.find((x) => x.name === name), before = tidy(label);
  return `${before}${before && !/[$€£(]$/.test(before) ? ' ' : ''}{${holdsDates(project, table, f) ? `asDate(row.${name})` : `row.${name}`}}`;
};
// what's on a card, when it's only columns with labels: { short, on: [{ name, label, part }] }. null when it's somebody's own design
function readCard(screen, inst) {
  const parts = childrenOf(screen, inst.id).sort((a, b) => a.inst.y - b.inst.y || a.inst.x - b.inst.x), on = [];
  for (const { obj, inst: i } of parts) {
    if (obj.instances.length > 1 || obj.behaviours?.length) return null;
    const pic = obj.kind === 'image' && /^row\.([A-Za-z_]\w*)$/.exec(i.fromRow?.picture || '');
    if (pic) { on.push({ name: pic[1], label: '', part: obj }); continue; }
    if (obj.kind !== 'text' || i.x !== EDGE) return null;
    const pieces = i.text.split(DOT).map(readOne);
    if (pieces.some((x) => !x)) return null;
    if (pieces.length > 1) return parts.length === 1 ? { short: true, on: pieces.map((x) => ({ ...x, part: null })) } : null;
    on.push({ ...pieces[0], part: obj });
  }
  if (new Set(on.map((x) => x.name)).size < on.length) return null;
  return { short: false, on };
}

export function lookOf(screen, obj, inst) {
  if (obj.kind === 'table') return 'table';
  const card = readCard(screen, inst);
  return !card ? 'own' : card.short ? 'short' : inst.layout === 'stack' ? 'stack' : 'grid';
}

// The grid: every column of the table, those showing first and in their order. [{ name, on, label, heading, sum, money, computed }]
export function gridOf(project, screen, obj, inst) {
  const table = tableOf(project, inst.source);
  if (!table) return [];
  const fields = table.table.fields.filter((f) => f.type !== 'sound'), heads = headingsOf(inst), sums = summaryOf(inst), money = namesOf(inst.money);
  let on;
  if (obj.kind === 'table') on = (namesOf(inst.columns).length ? namesOf(inst.columns) : table.table.fields.map((f) => f.name)).map((name) => ({ name, label: '' }));
  else {
    on = readCard(screen, inst)?.on || [];
    if (!childrenOf(screen, inst.id).length) { // the plain card: a picture, a title and its details
      const pic = fields.find((f) => (inst.pictureField ? f.name === inst.pictureField : f.type === 'picture')), left = fields.filter((f) => f !== pic && f.name !== inst.colourField);
      on = [pic?.name, inst.titleField || left[0]?.name, inst.bodyField || left[1]?.name].filter((n, k, all) => n && all.indexOf(n) === k).map((name) => ({ name, label: '' }));
    }
  }
  const known = on.filter((x) => fields.some((f) => f.name === x.name));
  return [...known.map((x) => ({ ...x, on: true })), ...fields.filter((f) => !known.some((x) => x.name === f.name)).map((f) => ({ name: f.name, label: '', on: false }))]
    .map(({ name, label, on: showing }) => ({ name, label, on: showing, heading: heads[name] || '', sum: sums[name] || '', money: money.includes(name), computed: !!fields.find((f) => f.name === name).computed, picture: fields.find((f) => f.name === name).type === 'picture' }));
}

// What to start from: the first two columns, and any numbers and dates, with a label where a value on its own wouldn't say what it is
export function firstRows(project, table) {
  const fields = table.table.fields.filter((f) => f.type !== 'sound');
  const rows = fields.map((f, n) => { const plain = f.type === 'number' || holdsDates(project, table, f); return { name: f.name, on: n < 2 || plain || f.type === 'picture', label: plain && n ? wordsOf(f.name) + ':' : '', heading: wordsOf(f.name), money: startsAsMoney(f) }; });
  return [...rows.filter((r) => r.on), ...rows.filter((r) => !r.on)];
}

// Puts the grid on the screen, on Cards or a Table
export function useGrid(project, screen, obj, inst, rows, look = lookOf(screen, obj, inst)) {
  const table = tableOf(project, inst.source), on = rows.filter((r) => r.on);
  if (!table || !on.length) return false;
  if (obj.kind === 'table') {
    const all = table.table.fields.map((f) => f.name), names = on.map((r) => r.name);
    inst.columns = names.join() === all.join() ? '' : names.join(', ');
    const heads = headingText(rows.filter((r) => all.includes(r.name)).map((r) => [r.name, r.heading]));
    if (heads) inst.headings = heads; else delete inst.headings;
    const known = (r) => summariesFor(table.table.fields.find((f) => f.name === r.name)).includes(r.sum), sums = on.filter((r) => r.sum && known(r)).map((r) => `${r.name}: ${r.sum}`).join(', ');
    if (sums) inst.summary = sums; else delete inst.summary;
    const money = rows.filter((r) => r.money).map((r) => r.name).join(', ');
    if (money) inst.money = money; else delete inst.money;
    if (inst.edits) inst.edits = namesOf(inst.edits).filter((n) => names.includes(n)).join(', ');
    return true;
  }
  inst.layout = look === 'grid' ? 'grid' : 'stack';
  Object.assign(inst, { titleField: '', bodyField: '', pictureField: '' });
  const had = readCard(screen, inst), parts = new Map((had && !had.short ? had.on : []).map((x) => [x.name, x.part])), used = new Set(), wide = cardWidth(inst) - 2 * EDGE;
  const put = (part, kind, base, set) => {
    if (!part) { const made = addObject(screen, kind, sizeOf(project, screen), base); reparentInstance(screen, made.inst.id, inst.id); part = made.obj; }
    used.add(part); Object.assign(part.instances[0], set); return part.instances[0];
  };
  let y = EDGE;
  if (look === 'short') {
    const words = on.filter((r) => !r.picture && table.table.fields.find((f) => f.name === r.name).type !== 'picture');
    if (!words.length) return false;
    const line = had?.short || had?.on.length === 1 ? childrenOf(screen, inst.id).find((x) => x.obj.kind === 'text')?.obj : null;
    put(line, 'text', 'CardLine', { x: EDGE, y, w: wide, h: 24, text: words.map((r) => lineFor(project, table, r)).join(DOT) });
  } else for (const r of on) {
    const picture = table.table.fields.find((f) => f.name === r.name).type === 'picture', part = parts.get(r.name);
    const i = picture ? put(part, 'image', 'CardPicture', { x: EDGE, y, w: wide, ...(part ? {} : { h: 90 }), fromRow: { ...part?.instances[0].fromRow, picture: `row.${r.name}` } })
      : put(part, 'text', 'Card' + cap(r.name), { x: EDGE, y, w: wide, ...(part ? {} : { h: 24 }), text: lineFor(project, table, r) });
    y += i.h + GAP;
  }
  for (const { obj: o, inst: i } of childrenOf(screen, inst.id)) if (!used.has(o)) deleteInstance(screen, i.id, { deleteChildren: true });
  return true;
}

// ---- another look ----
// Events that name an object would be left with nothing to work on. Everything the app says, to look for a name in
const saidIn = (project, screen) => JSON.stringify([screen.events, project.allScreens?.events, (project.functions || []).map((f) => f.events), project.tests]);
const named = (said, name) => new RegExp(`(^|[^A-Za-z0-9_])${name}(?![A-Za-z0-9_])`).test(said);
// why a look can't be used, or ''
export function lookStops(project, screen, obj, inst, look) {
  const now = lookOf(screen, obj, inst), said = saidIn(project, screen);
  if (look === now || look === 'own' && obj.kind !== 'table') return '';
  const from = (o) => `Events use ${o.name}, so it stays as it is.`;
  if ((look === 'table') !== (obj.kind === 'table')) {
    if (obj.instances.length > 1) return `${obj.name} has copies, so it stays as it is.`;
    if (named(said, obj.name) || (project.groups || []).some((g) => g.members?.includes(obj.name))) return from(obj);
  }
  const lost = descendantsOf(screen, inst.id).map((d) => d.obj).find((o) => (now === 'own' || look === 'table' || look === 'short') && named(said, o.name));
  return lost ? from(lost) : '';
}
export function useLook(project, screen, obj, inst, look) {
  if (lookStops(project, screen, obj, inst, look)) return null;
  const table = tableOf(project, inst.source), now = lookOf(screen, obj, inst);
  if (look === now || !table) return { obj, inst };
  let rows = gridOf(project, screen, obj, inst);
  // coming from a Table, or from a design that isn't lines of columns, there are no labels to keep
  const fresh = firstRows(project, table), first = (n) => fresh.find((r) => r.name === n);
  if (now === 'own') rows = fresh; else if (now === 'table') rows = rows.map((r) => ({ ...r, label: first(r.name)?.label || '' }));
  if (look === 'table') rows = rows.map((r) => ({ ...r, heading: r.heading || first(r.name)?.heading || '', money: !!first(r.name)?.money }));
  if ((look === 'table') !== (obj.kind === 'table')) swapKind(project, screen, obj, inst, look === 'table' ? 'table' : 'repeater');
  if (look === 'table') inst.dates = 'words';
  useGrid(project, screen, obj, inst, rows, look === 'own' ? 'stack' : look);
  return { obj, inst };
}
const KEPT = ['id', 'x', 'y', 'w', 'h', 'visible', 'vars', 'parent', 'tab', 'side', 'fill', 'source', 'colourField', 'filterMode'];
function swapKind(project, screen, obj, inst, kind) {
  for (const { inst: i } of childrenOf(screen, inst.id)) deleteInstance(screen, i.id, { deleteChildren: true });
  const was = COMPONENTS[obj.kind].base, kept = Object.fromEntries(KEPT.filter((k) => k in inst).map((k) => [k, inst[k]]));
  for (const k of Object.keys(inst)) delete inst[k];
  Object.assign(inst, structuredClone(COMPONENTS[kind].extra), { text: '' }, kept);
  obj.kind = kind;
  if (obj.behaviours) { obj.behaviours = obj.behaviours.filter((b) => behavioursFor(kind).some((x) => x.id === b.id)); if (!obj.behaviours.length) delete obj.behaviours; }
  const to = obj.name.replace(new RegExp(`${was}(\\d*)$`), `${COMPONENTS[kind].base}$1`);
  if (to !== obj.name) renameObject(screen, obj.name, freeOn(screen, to), project);
}
export const freeOn = (screen, name) => { let n = name; for (let k = 2; screen.objects.some((o) => o.name === n); k++) n = name + k; return n; };

// ---- a screen to see them on ----
// A form that saves to a table nothing shows yet: the table's name, or ''
export function unshownTable(project, screen) {
  const save = screen.objects.find((o) => behaviourOf(o, 'savesForm')), table = save && tableOf(project, behaviourOf(save, 'savesForm').table);
  if (!table || missedBoxes(project, screen).length || !screen.objects.some((o) => o.instances.some((i) => columnOf(i.savesTo)?.[0] === table.name))) return '';
  if (save.instances.some((i) => i.parent) || screen.objects.some((o) => o.instances.some((i) => isPopup(o.kind, i)))) return ''; // a pop-up form is already beside its rows
  return project.screens.some((s) => s.objects.some((o) => COMPONENTS[o.kind]?.category !== 'Choices' && o.instances.some((i) => i.source === table.name))) ? '' : table.name;
}
export const oneOf = (w) => (/ies$/i.test(w) ? w.slice(0, -3) + 'y' : /(ss|us)$/i.test(w) ? w : w.replace(/s$/i, ''));

// A screen before the form, with the rows, a button for a new one, and the form set up to open, save and remove them
export function addRowsScreen(project, form, tableName, look) {
  const table = tableOf(project, tableName), base = wordsOf(tableName), size = sizeOf(project, null), w = Math.min(size.w - 48, 640), x = Math.round((size.w - w) / 2);
  let name = base; for (let k = 2; project.screens.some((s) => s.name === name); k++) name = `${base} ${k}`;
  const screen = newScreen(name), put = (kind, called, set, on = screen) => { const made = addObject(on, kind, sizeOf(project, on), called); made.obj.name = freeOn({ objects: on.objects.filter((o) => o !== made.obj) }, called); Object.assign(made.inst, set); return made; };
  project.screens.splice(project.screens.indexOf(form), 0, screen);
  const opens = () => [{ ...newBehaviour('opensForm'), screen: form.name }];
  put('button', `New${cap(oneOf(tableName))}Button`, { x, y: 24, w, h: 46, text: `New ${wordsOf(oneOf(tableName)).toLowerCase()}` }).obj.behaviours = opens();
  const list = put(look === 'table' ? 'table' : 'repeater', cap(tableName) + (look === 'table' ? 'Table' : 'Cards'), { x, y: 86, w, h: size.h - 110, source: tableName });
  list.obj.behaviours = opens();
  if (look === 'table') Object.assign(list.inst, { sorts: true, search: true, dates: 'words' });
  useGrid(project, screen, list.obj, list.inst, firstRows(project, table), look);
  behaviourOf(form.objects.find((o) => behaviourOf(o, 'savesForm')), 'savesForm').then = name;
  addBackAndRemove(project, form, tableName, name);
  return { screen, id: list.inst.id };
}
// Back and Remove, under a form's Save button. then: the screen its rows are on
export function addBackAndRemove(project, form, tableName, then) {
  const put = (called, set) => { const made = addObject(form, 'button', sizeOf(project, form), called); made.obj.name = freeOn({ objects: form.objects.filter((o) => o !== made.obj) }, called); Object.assign(made.inst, set); return made; };
  const save = form.objects.find((o) => behaviourOf(o, 'savesForm')), at = save.instances[0];
  // Back and Remove go under everything on the form, side by side
  const low = Math.max(...form.objects.filter((o) => !o.everyScreen).flatMap((o) => o.instances.map((i) => i.y + i.h))) + 12, half = Math.max(90, Math.floor((at.w - 12) / 2));
  if (low + 46 + 12 > sizeOf(project, form).h) form.height = low + 46 + 24;
  if (!form.objects.some((o) => o.kind === 'button' && /^(back|cancel|close)\b/i.test(o.instances[0].text))) {
    const back = put('BackButton', { x: at.x, y: low, w: half, h: 46, text: 'Back' });
    form.events.push({ id: `e${back.inst.id}`, else: false, conds: [{ type: 'onClicked', target: back.obj.name }], actions: [{ type: 'goBack' }], children: [] });
  }
  if (!form.objects.some((o) => behaviourOf(o, 'removesRow'))) put('RemoveButton', { x: at.x + half + 12, y: low, w: half, h: 46, text: 'Remove' }).obj.behaviours = [{ ...newBehaviour('removesRow'), table: tableName, then }];
}
