// The small icon beside a target's name on the event sheet, for what kind of thing it is: a button, a text, a variable.
// The same drawings as Add an object and the window where you choose a condition or action (component-ui.js).
import { h } from './dom.js';
import { COMPONENTS } from '../core/components.js';
import { ICONS, iconOf, kindLabel } from './component-ui.js';

const KINDS = { variable: ['variables', 'Variable'], list: ['list', 'List'], table: ['table', 'Table'], function: ['function', 'Function'], newName: ['named', 'Just for these steps'] };
const SECTIONS = { Screen: 'screen', System: 'system', Keyboard: 'keyboard', Variables: 'variables', Music: 'keys', Export: 'export', Lists: 'list', Tables: 'table', Functions: 'function' };

// [the drawing, the kind in words], or null for a target that's missing
export function targetKind(name, entry, item, scope) {
  const prm = entry.params.find((p) => name === `{${p.name}}`);
  if (!prm) return [ICONS[SECTIONS[name]], ''];
  if (KINDS[prm.type]) return [ICONS[KINDS[prm.type][0]], KINDS[prm.type][1]];
  const o = scope.objects.find((x) => x.name === item[prm.name]);
  return o ? [iconOf(o, ICONS[o.kind]), o.kind === 'group' ? 'Group' : kindLabel(o, COMPONENTS[o.kind]?.label)] : null;
}

export function targetIcon(name, entry, item, scope) {
  const [drawing, kind] = targetKind(name, entry, item, scope) || [];
  if (!drawing) return null;
  // the kind is in words too, as a tooltip and for a screen reader; System's own name already says it
  const el = h('span', { class: 'it-ic', ...(kind ? { role: 'img', 'aria-label': kind, title: kind } : { 'aria-hidden': 'true' }) });
  el.innerHTML = drawing;
  return el;
}
// one of those drawings by its name, for a sheet that isn't made of blocks (the steps of a computed value)
export function sheetIcon(kind) {
  const el = h('span', { class: 'it-ic', 'aria-hidden': 'true' });
  el.innerHTML = ICONS[kind];
  return el;
}
