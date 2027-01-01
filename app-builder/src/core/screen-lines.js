// A screen as a list: a line for each thing on it, and the few settings people change most (2.88.0). No DOM; ui/objects-view.js
// draws it. Every setting is the object's own, the same as in Properties and event text, so nothing here is saved separately.
import { COMPONENTS, dropdownOptions, insideLayout, isPopup } from './components.js';
import { behaviourOf, newBehaviour } from './behaviours.js';
import { BOX_KINDS } from './form-row.js';
import { startMoney } from './money-columns.js';
import { childrenOf, findInstance, isTable } from './project.js';
import { INPUT_KINDS, changeKind, changeLabel } from './input-kinds.js';
import { USUAL, lineAs, makeWay, newBox, objectLine, readScreenText, screenText } from './screen-text.js';

export const WORDED = ['text', 'button', 'toggle'], LABELLED = ['input', 'dropdown', 'ticklist'];
const SHOWS = { table: ['columns', 'edits', 'money', 'summary'], repeater: ['titleField', 'bodyField', 'pictureField', 'colourField'], chart: ['xField', 'yField'] };
export const kindName = (k) => COMPONENTS[k]?.label || k;

// Top to bottom, with what's inside something under it. [{ o, i, deep, copy }]
export function linesOf(screen) {
  const out = [], seen = new Set();
  const add = (list, deep) => { for (const { o, i } of list) { if (seen.has(i.id)) continue; seen.add(i.id); out.push({ o, i, deep, copy: o.instances.indexOf(i) }); add(childrenOf(screen, i.id).map((c) => ({ o: c.obj, i: c.inst })), deep + 1); } };
  const all = screen.objects.flatMap((o) => o.instances.map((i) => ({ o, i })));
  add(all.filter(({ i }) => !i.parent || !findInstance(screen, i.parent)).sort((a, b) => !!a.i.popup - !!b.i.popup || a.i.y - b.i.y || a.i.x - b.i.x), 0);
  return out;
}
export const saysOf = (o, i) => (LABELLED.includes(o.kind) ? i.label : WORDED.includes(o.kind) ? i.text : '') || o.name;

const PLACE = { x: 'x', y: 'y', width: 'w', height: 'h' };
const num = (key, label, all) => ({ key, label, type: 'num', all });
export const SHARED = [num('x', 'X'), num('y', 'Y'), num('width', 'Width', true), num('height', 'Height', true), { key: 'visible', label: 'Visible at start', type: 'tick', all: true }];
export const FIELDS = {
  label: { key: 'label', label: 'Label', type: 'words' }, words: { key: 'words', label: 'Text', type: 'words' },
  takes: { key: 'takes', label: 'What people type', type: 'pick', all: true }, must: { key: 'must', label: 'Must be filled in', type: 'tick', all: true },
  options: { key: 'options', label: 'Options', type: 'words' }, savesTo: { key: 'savesTo', label: 'Saves to', type: 'pick' },
  shows: { key: 'shows', label: 'Shows', type: 'pick' }, colour: { key: 'colour', label: 'Colour', type: 'colour', all: true },
};
// a kind's own settings, in order. What isn't here is in Properties
export function ownFields(kind) {
  const f = FIELDS, out = [];
  if (LABELLED.includes(kind)) out.push(f.label); if (WORDED.includes(kind)) out.push(f.words);
  if (kind === 'input') out.push(f.takes); if (kind === 'dropdown' || kind === 'ticklist') out.push(f.options);
  if (suits(kind)) out.push(f.must); if (BOX_KINDS.includes(kind)) out.push(f.savesTo);
  if (SHOWS[kind]) out.push(f.shows); if (kind === 'text' || kind === 'button') out.push(f.colour);
  return out;
}
export const suits = (kind) => ['input', 'dropdown', 'ticklist', 'toggle'].includes(kind);
// a place inside a Column or Row isn't its own, and a pop-up panel is always in the middle
export function canSet(screen, o, i, key) {
  if (key === 'options') return !i.source;
  if (key === 'visible') return !isPopup(o.kind, i);
  if (key !== 'x' && key !== 'y') return true;
  const p = i.parent && findInstance(screen, i.parent);
  return !isPopup(o.kind, i) && (!p || insideLayout(p.obj.kind, p.inst) === 'free');
}

export function read(o, i, key) {
  if (PLACE[key]) return i[PLACE[key]];
  switch (key) {
    case 'visible': return i.visible !== false;
    case 'must': return !!behaviourOf(o, 'mustBeFilledIn');
    case 'words': return i.text ?? '';
    case 'colour': return i.color || '';
    case 'shows': return i.source || '';
    default: return i[key] ?? '';
  }
}
// Changes one setting. What it takes with it (room for a label, a table's own columns) is the same as in Properties
export function write(project, screen, o, i, key, v) {
  if (read(o, i, key) === v) return;
  const h = i.h;
  if (PLACE[key]) { const n = Math.round(Number(v)); if (v !== '' && Number.isFinite(n)) i[PLACE[key]] = Math.max(key === 'width' ? 24 : key === 'height' ? 20 : 0, n); return; }
  switch (key) {
    case 'visible': i.visible = !!v; break;
    case 'must': if (v) (o.behaviours ||= []).push(newBehaviour('mustBeFilledIn')); else o.behaviours = o.behaviours.filter((b) => b.id !== 'mustBeFilledIn'); break;
    case 'words': i.text = v; break;
    case 'label': if (o.kind === 'ticklist') i.label = v; else changeLabel(i, v); break;
    case 'takes': changeKind(i, v); break;
    case 'colour': i.color = v; break;
    case 'shows': i.source = v; for (const k of SHOWS[o.kind] || []) if (i[k]) i[k] = ''; if (o.kind === 'table') startMoney(project, i); break;
    case 'savesTo': if (v) i.savesTo = v; else delete i.savesTo; break;
    default: i[key] = v;
  }
  if (i.h > h) makeWay(project, screen, i, i.y + h);
}
export const optionsNeeded = (o, i) => LABELLED.includes(o.kind) && o.kind !== 'input' && !i.source && (i.options === USUAL || !dropdownOptions(i).length);
export const tablesFor = (project) => project.variables.filter(isTable).map((v) => v.name);

// Kind, for a box: a Text input that takes one kind of thing, or a Dropdown. The rest of its line stays (core/screen-text.js)
export const boxKinds = () => [...INPUT_KINDS.map((k) => ({ id: k.id, label: k.label, group: 'Text input' })), { id: 'dropdown', label: 'Dropdown', group: 'Choices' }];
export const canChangeKind = (o) => ['input', 'dropdown'].includes(o.kind) && o.instances.length === 1;
export const boxKind = (o, i) => (o.kind === 'dropdown' ? 'dropdown' : i.takes || '');
export function setBoxKind(project, screen, o, i, to) {
  if (o.kind === 'input' && to !== 'dropdown') return write(project, screen, o, i, 'takes', to);
  if (boxKind(o, i) === to) return undefined;
  const text = screenText(project, screen).split('\n'), n = text.findIndex((l) => objectLine(l) === o.name);
  text[n] = lineAs(text[n], to === 'dropdown' ? 'dropdown' : 'text input') + (to && to !== 'dropdown' ? `; takes: ${JSON.stringify(to)}` : '');
  readScreenText(project, screen, text.join('\n')).apply?.();
  return undefined;
}
// An empty box under the picked one, or under the last. → its id
export function addBox(project, screen, picked) {
  const box = newBox(project, screen, picked), text = screenText(project, screen).trimEnd().split('\n');
  let n = box.after ? text.findIndex((l) => objectLine(l) === box.after) + 1 : text.length;
  if (box.after) while (n < text.length && !objectLine(text[n])) n++;
  if (text.length === 1) text.push(''), n = 2;
  text.splice(n, 0, box.line);
  readScreenText(project, screen, text.join('\n')).apply?.();
  return screen.objects.find((o) => o.name === box.name)?.instances[0].id || null;
}
