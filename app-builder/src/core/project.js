// Project model helpers (plain JSON in, plain JSON out; no DOM).
//
// project = { version, name, features, variables:[variable], screens:[screen], allScreens:{ events:[event] }, functions:[function] }
//           (features: the education layer's levels, edu/features.js; core only carries it; allScreens: core/shared.js; functions: core/functions.js)
// variable= { name, value, remember? }              value: a number or text, an array (a list), or for a table
//           { name, table:{ fields:[{name,type}] }, value:[record], remember? }   record = { field: value }
//           type is 'text', 'number', 'picture' or 'sound'. remember: kept in the browser between visits (Run, not the project file)
// screen  = { id, name, objects:[object], events:[event] }
// object  = { name, kind, instanceVars:[{name,value}], instances:[instance] }
// instance= { id, x, y, w, h, text, visible, vars:{} }
// event   = { id, else, conds:[{type,...params}], actions:[{type,...params}], children:[event] }
// A standalone comment is an empty event row with a single-line comment string. It never runs.

import { moneyValue } from './money-columns.js';
import { computedIn, settleComputed, typedFields } from '../../../event-core/computed.js';
import { instrumentVoice } from './instruments.js';
import { cleanInput, inputValue } from './input-kinds.js';
import { givesValue, localNames, ownNames } from './functions.js';
import { SIZES, fitOf } from '../../../shared/app-size.js';
import { OBJECT_KINDS, joinActions } from './catalog.js';
import { BEHAVIOUR_VALUES, behaviourOf, behaviourNames, cleanBehaviours, hasSides, leftOut, startValues, BEHAVIOURS } from './behaviours.js';
import { cleanCards, onCard, placeOnCard } from './cards.js';
import { readableProps, storedProp, insideLayout, isContainerKind, tabNames } from './components.js';
import { countFromZero, POSITIONS_FROM } from './count-from-0.js';
import { imageNames, soundNames } from './assets.js';
import { messageNames } from './embed-bridge.js';
import { hasExtension, enabledExtensions } from './extensions.js';
import { BOX_KINDS, columnOf } from './form-row.js';
import { isOnline, isSheet } from './online-source.js';
import { cleanSupabase, ownsUser } from './supabase.js';
import { cleanEveryScreen, withEveryScreen } from './every-screen.js';
import { uid, newEvent } from '../../../event-core/events.js';
import { fieldValue, parseValue } from '../../../event-core/values.js';

export { uid, newEvent } from '../../../event-core/events.js'; // ids and new events: the shared engine's

// Screen size of the app being built. Web page is the default; Phone is a per-project option.
export const DEVICES = {
  web:   { ...SIZES.web, label: 'Web page' },
  wide:  { ...SIZES.wide, label: 'Widescreen' },
  phone: { ...SIZES.phone, label: 'Phone' },
};
// App visual themes (16 Dec 2026): applied to the stage so apps look polished out of the box.
export const THEMES = {
  light:    { label: 'Light' },
  dark:     { label: 'Dark' },
  warm:     { label: 'Warm' },
  contrast: { label: 'High contrast' },
};
export function sizeOf(project, scr) {
  const base = DEVICES[project?.device] || DEVICES.web;
  const h = scr?.height && Number(scr.height) > base.h ? Math.min(3000, Math.round(Number(scr.height))) : base.h;
  return h === base.h ? base : { w: base.w, h, viewH: base.h, label: base.label };
}
export const PROP_NAMES = ['text', 'x', 'y', 'w', 'h', 'visible'];


export function newScreen(name = 'Screen') { return { id: uid('s'), name, objects: [], events: [] }; }
export function newProject(name = 'My app') {
  return { version: POSITIONS_FROM, name, device: 'web', features: { level: 4 }, variables: [], screens: [newScreen('Home')] }; // New: everything offered; lessons set a level
}

export function uniqueObjectName(screen, base) {
  const names = new Set(screen.objects.map((o) => o.name));
  let n = 1;
  while (names.has(base + n)) n++;
  return base + n;
}

// base: the name to start from, when it isn't the kind's own (a ready-made component)
export function addObject(screen, kind, size = DEVICES.web, base = OBJECT_KINDS[kind].base) {
  const k = OBJECT_KINDS[kind];
  const name = uniqueObjectName(screen, base);
  const bottom = screen.objects.flatMap((o) => o.instances).reduce((m, i) => Math.max(m, i.y + i.h), 8);
  const y = Math.min(bottom + 16, size.h - k.props.h - 8);
  const inst = { id: uid('i'), x: Math.round((size.w - k.props.w) / 2), y, w: k.props.w, h: k.props.h, text: k.props.text, visible: true, vars: {}, ...(k.extra || {}) };
  const obj = { name, kind, instanceVars: [], instances: [inst] };
  // a menu goes across the top, and on every screen
  if (kind === 'menu') { obj.everyScreen = true; Object.assign(inst, { x: 0, w: size.w, ...(bottom <= 8 ? { y: 0 } : {}) }); }
  screen.objects.push(obj);
  return { obj, inst };
}

// screen: where it is, so that what's inside a Container or Tabs is copied too
export function duplicateInstance(obj, inst, size = DEVICES.web, screen = null) {
  const copy = JSON.parse(JSON.stringify(inst));
  copy.id = uid('i');
  copy.x = Math.min(inst.x + 16, size.w - inst.w);
  copy.y = Math.min(inst.y + inst.h + 12, size.h - inst.h);
  const boxes = [[inst.id, copy.id]], inside = [];
  for (const [from, to] of boxes) for (const { obj: o, inst: i } of childrenOf(screen, from)) {
    const c = { ...JSON.parse(JSON.stringify(i)), id: uid('i'), parent: to };
    inside.push([o, c]);
    boxes.push([i.id, c.id]);
  }
  for (const [, c] of [[obj, copy], ...inside]) delete c.savesTo; // only one box can save to a column
  obj.instances.push(copy);
  for (const [o, c] of inside) o.instances.push(c);
  return copy;
}

export function findInstance(screen, id) {
  for (const obj of screen.objects) {
    const inst = obj.instances.find((i) => i.id === id);
    if (inst) return { obj, inst };
  }
  return null;
}

export function childrenOf(screen, parentId, tabName = null) {
  const out = [];
  for (const obj of screen?.objects || []) {
    for (const inst of obj.instances || []) {
      if (inst.parent !== parentId) continue;
      if (tabName != null && (inst.tab || '') !== tabName) continue;
      out.push({ obj, inst });
    }
  }
  return out;
}

export function ancestorsOf(screen, instId) {
  const out = [];
  const seen = new Set([instId]);
  let cur = findInstance(screen, instId)?.inst?.parent;
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    out.push(cur);
    cur = findInstance(screen, cur)?.inst?.parent;
  }
  return out;
}

export function descendantsOf(screen, parentId) {
  const out = [];
  const queue = [parentId];
  const seen = new Set([parentId]);
  while (queue.length) {
    const pid = queue.shift();
    for (const hit of childrenOf(screen, pid)) {
      if (seen.has(hit.inst.id)) continue;
      seen.add(hit.inst.id);
      out.push(hit);
      queue.push(hit.inst.id);
    }
  }
  return out;
}

export function canReparent(screen, childId, targetParentId) {
  if (!targetParentId) return true; // moving to screen root is always allowed
  if (childId === targetParentId) return false;
  const target = findInstance(screen, targetParentId);
  if (!target || !isContainerKind(target.obj.kind)) return false;
  if (ancestorsOf(screen, targetParentId).includes(childId)) return false;
  // no cards on cards, however deep
  const isCards = (id) => findInstance(screen, id)?.obj.kind === 'repeater';
  if ([targetParentId, ...ancestorsOf(screen, targetParentId)].some(isCards) && [childId, ...descendantsOf(screen, childId).map((d) => d.inst.id)].some(isCards)) return false;
  return true;
}

export function reparentInstance(screen, childId, targetParentId, { tab = null, side = null, x = null, y = null, insertBeforeId = null } = {}) {
  const hit = findInstance(screen, childId);
  if (!hit || !canReparent(screen, childId, targetParentId)) return false;
  const { obj, inst } = hit;
  if (!targetParentId) {
    delete inst.parent;
    delete inst.tab;
    delete inst.side;
    delete inst.fill;
  } else {
    const target = findInstance(screen, targetParentId);
    inst.parent = targetParentId;
    if (target.obj.kind === 'tabs') {
      const names = tabNames(target.inst.tabs);
      inst.tab = tab && names.includes(tab) ? tab : (target.inst.value || names[0] || '');
    } else {
      delete inst.tab;
    }
    if (side === 'back' && hasSides(target.obj)) inst.side = side; else delete inst.side;
    const targetLayout = insideLayout(target.obj.kind, target.inst);
    if (targetLayout === 'free') delete inst.fill;
  }
  if (x != null) inst.x = Math.max(0, Math.round(x));
  if (y != null) inst.y = Math.max(0, Math.round(y));
  const cards = findInstance(screen, targetParentId);
  if (cards?.obj.kind === 'repeater') placeOnCard(screen, cards.inst, inst);
  if (insertBeforeId && insertBeforeId !== childId) {
    const fromIdx = screen.objects.indexOf(obj);
    const beforeObj = findInstance(screen, insertBeforeId)?.obj;
    const toIdx = beforeObj ? screen.objects.indexOf(beforeObj) : -1;
    if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
      screen.objects.splice(fromIdx, 1);
      const nextIdx = screen.objects.indexOf(beforeObj);
      screen.objects.splice(nextIdx, 0, obj);
    }
  }
  return true;
}

export function moveChildOrder(screen, childId, delta) {
  const hit = findInstance(screen, childId);
  if (!hit || !delta) return false;
  const parentId = hit.inst.parent || null;
  const tab = hit.inst.tab || null;
  const siblings = parentId
    ? childrenOf(screen, parentId, tab)
    : screen.objects.flatMap((o) => o.instances.filter((i) => !i.parent).map((i) => ({ obj: o, inst: i })));
  const idx = siblings.findIndex((s) => s.inst.id === childId);
  const swapIdx = idx + (delta > 0 ? 1 : -1);
  if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return false;
  const aObj = siblings[idx].obj;
  const bObj = siblings[swapIdx].obj;
  if (aObj === bObj) return false;
  const aPos = screen.objects.indexOf(aObj);
  const bPos = screen.objects.indexOf(bObj);
  if (aPos < 0 || bPos < 0) return false;
  screen.objects[aPos] = bObj;
  screen.objects[bPos] = aObj;
  return true;
}

export function deleteInstance(screen, id, { deleteChildren = false } = {}) {
  const hit = findInstance(screen, id);
  if (!hit) return;
  deleteOne(screen, id, hit, deleteChildren);
  const here = new Set(screen.objects.map((o) => o.name)); // a printed page's list doesn't keep the name of something that's gone
  for (const o of screen.objects) for (const b of o.behaviours || []) if (b.leaveOut) b.leaveOut = leftOut(b.leaveOut).filter((n) => here.has(n)).join(', ');
}
function deleteOne(screen, id, hit, deleteChildren) {
  if (deleteChildren) {
    const desc = descendantsOf(screen, id).map((d) => d.inst.id);
    for (const did of desc) {
      const dh = findInstance(screen, did);
      if (!dh) continue;
      dh.obj.instances = dh.obj.instances.filter((i) => i.id !== did);
      if (!dh.obj.instances.length) screen.objects = screen.objects.filter((o) => o !== dh.obj);
    }
  } else {
    const parentOfDeleted = hit.inst.parent || null;
    const tabOfDeleted = hit.inst.tab || null;
    for (const { inst: ch } of childrenOf(screen, id)) {
      if (parentOfDeleted) {
        ch.parent = parentOfDeleted;
        if (tabOfDeleted) ch.tab = tabOfDeleted; else delete ch.tab;
        delete ch.side;
      } else {
        delete ch.side;
        delete ch.parent;
        delete ch.tab;
        delete ch.fill;
        ch.x = Math.max(0, Math.round((hit.inst.x || 0) + (ch.x || 0)));
        ch.y = Math.max(0, Math.round((hit.inst.y || 0) + (ch.y || 0)));
      }
    }
  }
  hit.obj.instances = hit.obj.instances.filter((i) => i.id !== id);
  if (!hit.obj.instances.length) screen.objects = screen.objects.filter((o) => o !== hit.obj);
}

// A table is a variable holding a list of records with named fields; a list is a plain array.
export const isTable = (v) => !!v?.table;
export const isList = (v) => Array.isArray(v?.value) && !v.table;
// a computed value (event-core/computed.js): a column or variable that works out its own answer
export { isComputed, typedFields } from '../../../event-core/computed.js';
export const tableFields = (v) => (v?.table?.fields || []).map((f) => f.name);
// picture: a picture made while the app runs (a media reference) or the name of a built-in or uploaded picture
// sound: a recording made while the app runs (a media reference) or the name of a built-in or uploaded sound
export const FIELD_TYPES = [['text', 'Text'], ['number', 'Number'], ['list', 'List'], ['picture', 'Picture'], ['sound', 'Sound']];

// Linked tables (advanced): a field of type 'link' holds the first field's value (the key) of a row in another
// table, such as a song's playlist naming a row of playlists. It is text underneath, so For each + a condition
// finds "the songs in this playlist"; the sidebar shows a dropdown of that table's keys and marks broken links.
export const linkKeys = (project, tableName) => {
  const t = project.variables.find((v) => v.name === tableName && v.table);
  const key = t?.table.fields[0]?.name;
  return key ? t.value.map((r) => String(r[key] ?? '')) : [];
};
// tables that link to this one: [{ table, field }]
export const linksTo = (project, tableName) => project.variables.filter(isTable)
  .flatMap((v) => v.table.fields.filter((f) => f.type === 'link' && f.to === tableName).map((f) => ({ table: v, field: f })));
// a key changed in the sidebar: rows that linked to the old key follow it
export function renameKey(project, tableName, from, to) {
  if (from === to || from === '') return 0;
  let n = 0;
  for (const { table, field } of linksTo(project, tableName)) for (const r of table.value) if (r[field.name] === from) { r[field.name] = to; n++; }
  return n;
}
// The nested view (read only): each row of a table with, inside it, the rows of a table that link to it, e.g.
// playlists with their songs. "Store flat, send nested": built to look at and copy, never stored or edited.
export function nestedView(project, parentName, childName, fieldName) {
  const parent = project.variables.find((v) => v.name === parentName && v.table);
  const child = project.variables.find((v) => v.name === childName && v.table);
  const key = parent?.table.fields[0]?.name;
  if (!parent || !child || !key) return [];
  return parent.value.map((r) => ({ ...r, [childName]: child.value.filter((c) => c[fieldName] === r[key])
    .map((c) => Object.fromEntries(Object.entries(c).filter(([k]) => k !== fieldName))) }));
}

// a table is deleted: fields that linked to it become plain text (their values stay)
export function unlinkTable(project, tableName) {
  for (const { field } of linksTo(project, tableName)) { field.type = 'text'; delete field.to; }
}

// What a Table object shows: its chosen columns (blank = every field, in order) of the table it shows.
export function tableColumns(project, inst) {
  const v = project.variables.find((x) => x.name === inst.source && x.table);
  const all = tableFields(v);
  const want = String(inst.columns || '').split(',').map((x) => x.trim()).filter(Boolean);
  return want.length ? want.filter((f) => all.includes(f)) : all;
}

export function newTable(name) { return { name, table: { fields: [{ name: 'name', type: 'text' }] }, value: [] }; }

// A value typed into a table cell, turned into the field's type: event-core/values.js
export { fieldValue } from '../../../event-core/values.js';

// Text copied from a spreadsheet: rows on lines, cells split by tabs (or commas when there are no tabs).
// Quoted cells may hold tabs, commas or new lines ("a ""quoted"" word" as spreadsheets write it).
export function parseCells(text) {
  const src = String(text ?? '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  if (src === '') return [];
  // one column of money, as a spreadsheet copies it: the comma in $1,450 isn't between two cells
  const lines = src.split('\n').filter((l) => l.trim()), money = lines.filter((l) => moneyValue(l) !== null).length;
  const sep = src.includes('\t') ? '\t' : money && money >= lines.length - (moneyValue(lines[0]) === null ? 1 : 0) ? null : ',';
  const rows = [[]];
  let cell = '', i = 0, quoted = false;
  while (i < src.length) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i += 2; continue; }
      if (c === '"') { quoted = false; i++; continue; }
      cell += c; i++; continue;
    }
    if (c === '"' && cell === '') { quoted = true; i++; continue; }
    if (c === sep) { rows.at(-1).push(cell); cell = ''; i++; continue; }
    if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); i++; continue; }
    cell += c; i++;
  }
  rows.at(-1).push(cell);
  return rows.map((r) => r.map((x) => x.trim()));
}

// Paste cells into a table, starting at a row (1-based) and field; rows are added as needed. A first row that
// repeats the field names is skipped. Nothing changes if any number field gets text: { error } says where.
// $1,450 in a number column is 1450. An empty text column that's given only money becomes a number column, when toNumber(field) allows it.
// Returns { rows, skipped } (skipped: cells past the last field, which are left out), and money: the columns whose values had a $.
export function pasteRows(table, text, { row = 1, field, toNumber = () => false } = {}) {
  const fields = typedFields(table.table.fields); // a computed column fills itself in
  let cells = parseCells(text);
  let col = Math.max(0, fields.findIndex((f) => f.name === field));
  if (cells.length > 1 && cells[0].every((c, i) => fields[col + i] && c.toLowerCase() === fields[col + i].name.toLowerCase())) cells = cells.slice(1);
  if (!cells.length) return { rows: 0, skipped: 0 };
  const pasted = (f) => cells.map((r) => r[fields.indexOf(f) - col] ?? '').filter((c) => c !== ''), money = new Set();
  const turned = fields.filter((f, n) => n && f.type === 'text' && pasted(f).length && pasted(f).every((c) => moneyValue(c) !== null)
    && table.value.every((r, i) => (i >= row - 1 && i < row - 1 + cells.length) || (r[f.name] ?? '') === '') && toNumber(f));
  let skipped = 0;
  const writes = [];
  for (const [ri, r] of cells.entries()) {
    for (const [ci, c] of r.entries()) {
      const f = fields[col + ci];
      if (!f) { if (c !== '') skipped++; continue; }
      const type = turned.includes(f) ? 'number' : f.type, dollars = type === 'number' ? moneyValue(c) : null;
      if (dollars !== null) money.add(f.name);
      const res = dollars !== null ? { value: dollars } : fieldValue(type, c);
      if (res.error) return { error: `row ${row + ri}, ${f.name}: ${res.error}` };
      writes.push([row - 1 + ri, f.name, res.value]);
    }
  }
  for (const f of turned) { f.type = 'number'; for (const r of table.value) r[f.name] = fieldValue('number', moneyValue(r[f.name]) ?? r[f.name]).value ?? null; }
  for (const [ri, name, value] of writes) {
    while (table.value.length <= ri) table.value.push(Object.fromEntries(fields.map((f) => [f.name, f.type === 'number' ? null : f.type === 'list' ? [] : ''])));
    table.value[ri][name] = value;
  }
  return { rows: cells.length, skipped, ...(money.size ? { money: [...money], turned: turned.map((f) => f.name) } : {}) };
}

export function groupsOf(project) { return project?.groups || []; }
export function groupMembers(project, name) { return groupsOf(project).find((g) => g.name === name)?.members || null; }
export function objectMatchesKinds(o, kinds) {
  if (!kinds) return true;
  if (o.kind !== 'group') return kinds.includes(o.kind);
  return (o.memberKinds?.length || 0) > 0 && o.memberKinds.every((k) => kinds.includes(k));
}

function groupInfo(project, screen, g) {
  const byName = new Map((screen?.objects || []).map((o) => [o.name, o]));
  let present = g.members.map((n) => byName.get(n)).filter(Boolean);
  if (!present.length && project?.screens) {
    const all = new Map();
    for (const s of project.screens) for (const o of s.objects || []) if (!all.has(o.name)) all.set(o.name, o);
    present = g.members.map((n) => all.get(n)).filter(Boolean);
  }
  const memberKinds = [...new Set(present.map((o) => o.kind))];
  const vars = present.length
    ? present[0].instanceVars.map((v) => v.name).filter((n) => present.every((o) => o.instanceVars.some((v) => v.name === n)))
    : [];
  const behaviours = present.length ? (present[0].behaviours || []).map((b) => b.id).filter((id) => present.every((o) => o.behaviours?.some((b) => b.id === id))) : [];
  return { present, memberKinds, vars, behaviours };
}

import { withWebPage } from "./web-page.js";
import { CODE_VALUES, cleanCodes, codeWords, codesOf, signature } from "./code-parts.js";
import { cleanMessages } from "../../../shared/app-messages.js";

// a Text input that takes a number also has .value
// a box that saves to a column can say if it's different from the row that's open: Amount.changed
export const savesSomewhere = (o) => BOX_KINDS.includes(o.kind) && o.instances.some((i) => columnOf(i.savesTo));
const givesNumber = (o) => o.kind === 'input' && o.instances[0]?.takes === 'number';

// fn (optional): the function being edited, for the values it names
export function scopeFor(project, screen, fn) {
  screen = withWebPage(project, withEveryScreen(project, screen));
  const objs = (screen?.objects || []).map((o) => ({ name: o.name, kind: o.kind, ...(o.virtualPage ? {virtualPage:true} : {}), vars: o.instanceVars.map((v) => v.name),
    ...(o.behaviours?.length ? { behaviours: o.behaviours.map((b) => b.id), dropOn: behaviourOf(o, 'draggable')?.dropOn } : {}),
    ...(givesNumber(o) ? { number: true } : {}), ...(savesSomewhere(o) ? { saves: true } : {}),
    ...(o.kind === 'embed' ? { sends: messageNames(o.instances[0]?.sends), listens: messageNames(o.instances[0]?.listens) } : {}) }));
  const groups = groupsOf(project).map((g) => {
    const { memberKinds, vars, behaviours } = groupInfo(project, screen, g);
    return { name: g.name, kind: 'group', members: [...g.members], memberKinds, vars, ...(behaviours.length ? { behaviours } : {}) };
  });
  return {
    objects: [...objs, ...groups],
    groups: groupsOf(project).map((g) => ({ name: g.name, members: [...g.members] })),
    variables: project.variables.filter((v) => !Array.isArray(v.value)).map((v) => v.name),
    fn: fn?.name ?? '',
    params: [...(fn?.params || [])],
    locals: [...localNames(fn)],
    lists: project.variables.filter(isList).map((v) => v.name),
    tables: project.variables.filter(isTable).map((v) => v.name),
    onlineTables: project.variables.filter(isOnline).map((v) => v.name),
    sheetTables: project.variables.filter(isSheet).map((v) => v.name),
    tableFields: Object.fromEntries(project.variables.filter(isTable).map((v) => [v.name, tableFields(v)])),
    computed: new Set(computedIn(project).map((i) => i.label)), // total, hires.lateFee: events read these and never change them
    screens: project.screens.map((s) => ({ id: s.id, name: s.name })),
    functions: (project.functions || []).map((f) => ({ name: f.name, params: [...f.params], gives: givesValue(f) }))
      .concat(codesOf(project).map((c) => ({ name: c.name, ...signature(c), gives: false, code: true }))), // called the same way
    codes: codesOf(project).map((c) => c.name),
    pictures: imageNames(project),
    sounds: soundNames(project),
  };
}

// Scope for expression checking: { vars:Set, objects:Map<name,Set<prop>>, start, functions:Map<name,params>, params:Set }
// start = starting values, used to preview what a value box will give before the app runs.
// fn (optional): the function being edited; its parameters and the values it names are plain names in its value boxes.
export function exprScopeFor(project, screen, fn) {
  screen = withWebPage(project, withEveryScreen(project, screen));
  const objStarts = Object.fromEntries((screen?.objects || []).map((o) => {
    const i = o.instances[0] || {};
    const k = OBJECT_KINDS[o.kind] || {};
    const vals = { text: i.text ?? '', x: i.x ?? 0, y: i.y ?? 0, w: i.w ?? 0, h: i.h ?? 0, visible: i.visible !== false };
    for (const [key, v] of Object.entries(k.extra || {})) vals[key] = i[key] ?? v;
    for (const name of readableProps(o.kind)) if (!(name in vals) && storedProp(o.kind, name) in vals) vals[name] = vals[storedProp(o.kind, name)]; // Card.width, Title.colour
    if (givesNumber(o)) vals.value = inputValue(i);
    if (k.exposes?.includes('playing')) vals.playing = false;
    if (k.exposes?.includes('enabled')) vals.enabled = true;
    for (const b of o.behaviours || []) if (BEHAVIOURS[b.id]) vals[BEHAVIOURS[b.id].name] = startValues(b);
    for (const iv of o.instanceVars) vals[iv.name] = i.vars && iv.name in i.vars ? i.vars[iv.name] : iv.value;
    return [o.name, vals];
  }));
  const groupEntries = groupsOf(project).map((g) => {
    const { present, vars } = groupInfo(project, screen, g);
    if (present.length && objStarts[present[0].name]) objStarts[g.name] = { ...objStarts[present[0].name] };
    const props = new Set([...PROP_NAMES, ...vars]);
    if (present.length) {
      for (const p of behaviourNames(present[0])) if (present.every((o) => behaviourNames(o).includes(p))) props.add(p);
      const firstReadable = [...readableProps(present[0].kind), ...(OBJECT_KINDS[present[0].kind]?.exposes || [])];
      for (const p of firstReadable) {
        if (present.every((o) => readableProps(o.kind).includes(p) || (OBJECT_KINDS[o.kind]?.exposes || []).includes(p))) props.add(p);
      }
    }
    return [g.name, props];
  });
  const start = {
    vars: Object.fromEntries(project.variables.map((v) => [v.name, v.value])),
    objects: objStarts,
  };
  return {
    start,
    fields: new Set(project.variables.filter(isTable).flatMap(tableFields).concat(codeWords(project))),
    vars: new Set([...project.variables.map((v) => v.name), ...ownNames(fn)]),
    params: ownNames(fn),
    pictures: imageNames(project),
    sounds: soundNames(project),
    functions: new Map((project.functions || []).map((f) => [f.name, f.params])),
    codes: new Set(codesOf(project).map((c) => c.name)),
    inside: BEHAVIOUR_VALUES, // what comes after a behaviour's name: Card.Draggable.enabled
    // an Embed's values are the names it sends (Sim.period)
    objects: new Map([
      ...(screen?.objects || []).map((o) => [o.name, new Set([...PROP_NAMES, ...readableProps(o.kind), ...(OBJECT_KINDS[o.kind]?.exposes || []), ...behaviourNames(o), ...o.instanceVars.map((v) => v.name), ...(givesNumber(o) ? ['value'] : []), ...(savesSomewhere(o) ? ['changed'] : []), ...(onCard(screen, o) ? ['index', 'row'] : []),
        ...(o.kind === 'embed' ? messageNames(o.instances[0]?.sends) : [])])]),
      ...groupEntries,
      ...codesOf(project).map((c) => [c.name, new Set(CODE_VALUES)]), // OrderList.result
      ...(hasExtension(project, 'music') ? [['MIDI', new Set(['note', 'velocity', 'channel', 'cc', 'value', 'device', 'input'])]] : []),
      ...(hasExtension(project, 'maps') ? [['Location', new Set(['lat', 'lon', 'accuracy'])]] : []),
      ...(hasExtension(project, 'supabase') && !ownsUser(project) ? [['User', new Set(['organiser'])]] : []), // who's using the app
      ...(hasExtension(project, 'model') ? [['Model', new Set(['label', 'confidence', 'scores', 'classes', 'probs'])]] : []),
    ]),
  };
}

export function isIdentifier(s) { return /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && s !== 'true' && s !== 'false'; }

// "12" -> 12, anything else stays text
export { parseValue } from '../../../event-core/values.js';

export function checkProject(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.screens) || !p.screens.length) throw new Error('This file is not an app project.');
  if (p.webPage !== undefined) {
    const m = cleanMessages(p.webPage);
    if (m) p.webPage = { sends: m.sends.join(", "), listens: m.listens.join(", "), choices: m.choices };
    else delete p.webPage;
  }
  if (p.fit !== undefined) { // a bad setting is dropped, not a reason to refuse the file
    const fit = fitOf(p.fit);
    if (fit === undefined) delete p.fit; else p.fit = fit;
  }
  if (p.undo !== undefined && p.undo !== true) delete p.undo; // Undo after removing (undo-removing.js): the same
  if (p.phones !== undefined && p.phones !== true) delete p.phones; // Rearrange on phones (phone-layout.js): on, or not there
  if (p.plan !== undefined && (typeof p.plan !== 'string' || !p.plan.trim() || p.plan.length > 20000)) delete p.plan; // the plan it was made from (app-plan.js)
  if (p.appId !== undefined && !/^[a-z0-9]{12,32}$/.test(p.appId)) delete p.appId; // whose records it uses (records.js)
  p.variables ||= [];
  for (const v of p.variables) if (v.table) { v.table.fields ||= []; if (!Array.isArray(v.value)) v.value = []; }
  for (const v of p.variables) for (const f of v.table?.fields || []) if (f.type === 'link' && !p.variables.some((t) => t.table && t.name === f.to && t !== v)) { f.type = 'text'; delete f.to; }
  settleComputed(p);
  cleanSupabase(p);
  p.allScreens ||= { events: [] }; // the All screens sheet (core/shared.js)
  p.allScreens.events ||= [];
  p.functions ||= []; // core/functions.js
  for (const f of p.functions) { f.id ||= uid('f'); f.params ||= []; f.events ||= []; if (!f.events.length) f.events.push(newEvent()); }
  cleanCodes(p);
  if (Array.isArray(p.groups)) p.groups = p.groups.filter((g) => g && g.name).map((g) => ({ name: String(g.name), members: Array.isArray(g.members) ? g.members.map(String) : [] }));
  if (p.extensions !== undefined) { p.extensions = enabledExtensions(p); if (!p.extensions.length) delete p.extensions; } // the ids they have now
  joinActions(p); // actions that have joined another one
  p.assets ||= [];
  p.sounds ||= [];
  // a ready-made component is only ever its name, version and settings (core/ready-made.js): no HTML can come with it
  if (Array.isArray(p.pages)) p.pages = p.pages.filter((a) => a && typeof a === 'object').map((a) => (a.component === undefined ? a : { name: String(a.name), component: String(a.component), version: String(a.version), settings: a.settings }));
  p.device ||= 'phone'; // projects from before the Web page option were phone-sized
  p.features ||= { level: 4 }; // older projects: nothing hidden
  const seen = new Set();
  for (const s of p.screens) {
    s.objects ||= []; s.events ||= [];
    for (const o of s.objects) {
      o.instanceVars ||= []; o.instances ||= [];
      cleanBehaviours(o);
      if (o.kind === 'lineargraph') for (const i of o.instances) {
        const value = Number(i.value ?? 1), intercept = Number(i.intercept ?? 1);
        i.value = Number.isFinite(value) ? Math.max(-5, Math.min(5, value)) : 1;
        i.intercept = Number.isFinite(intercept) ? intercept : 1;
      }
      if (o.kind === 'input') for (const i of o.instances) cleanInput(i);
      for (const i of o.instances) if ('savesTo' in i && (!BOX_KINDS.includes(o.kind) || typeof i.savesTo !== 'string' || !i.savesTo.trim())) delete i.savesTo;
      if (o.kind === 'ticklist') for (const i of o.instances) i.chosen = Array.isArray(i.chosen) ? i.chosen.filter((c) => typeof c === 'string') : [];
      if (o.kind === 'piano') for (const i of o.instances) if (!instrumentVoice(i.instrument)) i.instrument = 'Piano';
      // every copy needs its own id (selecting, dragging and picking go by id): rename any repeat
      for (const i of o.instances) { let id = String(i.id ?? ''); if (!id || seen.has(id)) { let n = 1; while (seen.has(`${id || 'i'}-${n}`)) n++; id = `${id || 'i'}-${n}`; } i.id = id; seen.add(id); }
    }
    // clean dangling or cyclic container parent links on this screen, and sides of things that aren't on a card
    const byId = new Map();
    for (const o of s.objects) for (const i of o.instances) byId.set(i.id, { obj: o, inst: i });
    for (const o of s.objects) {
      for (const i of o.instances) {
        if (!i.parent) continue;
        const target = byId.get(i.parent);
        if (!target || !isContainerKind(target.obj.kind) || i.parent === i.id) { delete i.parent; delete i.tab; delete i.fill; delete i.side; continue; }
        if ('side' in i && (!hasSides(target.obj) || (i.side !== 'back' && i.side !== 'both'))) delete i.side;
        const walk = new Set([i.id]);
        let cur = i.parent, cycle = false;
        while (cur) {
          if (walk.has(cur)) { cycle = true; break; }
          walk.add(cur);
          cur = byId.get(cur)?.inst?.parent;
        }
        if (cycle) { delete i.parent; delete i.tab; delete i.fill; }
      }
    }
  }
  for (const s of p.screens) cleanCards(s);
  cleanEveryScreen(p);
  return countFromZero(p); // saved before positions counted from 0 (version 1): converted (core/count-from-0.js)
}
