// Mock-up, a suggestion: what a class touches. Press a class to see its look, the parts that have it, and the events that use it.
// The outlines are drawn over the page, never in it, so none of this can end up in someone's site.
import { h } from '../../../src/ui/dom.js';
import { page, setView, state } from '../../../src/state.js';
import { previewFrame } from '../../../src/ui/preview.js';
import { expandCss } from '../../../src/ui/css-editor.js';
import { analyzeCss } from '../../../src/core/custom-css.js';
import { ruleLines } from './look-table.js';

let open = null, layer = null, bar = null;
const rows = () => page().events || [];
const targetsOf = (a) => (a.type === 'match' ? a.choices.map(([, t]) => t) : a.type === 'changeClass' ? [a.target] : []).filter((t) => t.kind === 'class').map((t) => t.value);
// What each event does with the class, in the words its actions have
const does = (row, name) => [...(row.conds[0].type === 'pressedAny' && row.conds[0].target === name ? ['starts when a part with it is pressed'] : []),
  ...row.actions.flatMap((a) => (a.type === 'classStyle' && a.target.value === name ? [`sets its ${a.property}`] : a.stateClass === name ? [{ match: 'matches it to the value', add: 'adds it', remove: 'removes it', toggle: 'toggles it' }[a.type === 'match' ? 'match' : a.operation]] : targetsOf(a).includes(name) ? [`changes class ${a.stateClass} on it`] : []))];
const names = () => [...new Set(rows().flatMap((r) => [...r.actions.flatMap((a) => (a.type === 'classStyle' ? [a.target.value] : a.stateClass ? [a.stateClass] : [])), ...(r.conds[0].type === 'pressedAny' ? [r.conds[0].target] : []), ...r.actions.flatMap(targetsOf)]))];
const partsWith = (name) => { const doc = previewFrame()?.contentDocument; return doc && name ? [...doc.getElementsByClassName(name)] : []; };
// The parts an event could put it on
const couldHave = (name) => [...new Set(rows().flatMap((r) => r.actions).filter((a) => a.stateClass === name).flatMap(targetsOf).flatMap(partsWith))];

export function clearOutlines() { layer?.remove(); layer = null; }
function outline(has, could = []) {
  clearOutlines();
  const frame = previewFrame();
  if (!frame) return;
  layer = h('div', { class: 'class-outlines', 'aria-hidden': 'true' });
  for (const [all, kind] of [[could.filter((el) => !has.includes(el)), 'could'], [has, 'has']]) for (const el of all) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const box = h('i', { class: kind });
    Object.assign(box.style, { left: `${frame.offsetLeft + r.left - 3}px`, top: `${frame.offsetTop + r.top - 3}px`, width: `${r.width + 6}px`, height: `${r.height + 6}px` });
    layer.append(box);
  }
  frame.after(layer);
}
const showOpen = () => (open ? outline(partsWith(open), couldHave(open)) : clearOutlines());
// Pointing at an action, or tabbing to it, outlines what it would change
export function pointing(a) {
  const name = a.type === 'classStyle' ? a.target.value : a.stateClass;
  if (!name) return {};
  const show = () => outline(partsWith(name), a.type === 'classStyle' ? [] : targetsOf(a).flatMap(partsWith));
  return { onmouseenter: show, onmouseleave: showOpen, onfocus: show, onblur: showOpen };
}
const count = (n) => `${n} ${n === 1 ? 'part' : 'parts'}`;
export function classArea() { return bar = h('div', { class: 'class-view' }); }
export function drawClasses(rowsArea) {
  const all = names();
  if (!all.includes(open)) open = null;
  const press = (name) => { open = open === name ? null : name; drawClasses(rowsArea); bar.querySelector(`[data-class="${name}"]`)?.focus(); };
  const chips = all.map((name) => h('button', { type: 'button', 'data-class': name, 'aria-pressed': String(open === name), onclick: () => press(name) }, name));
  bar.replaceChildren(...(all.length ? [h('div', { class: 'class-chips' }, h('span', {}, 'Classes'), ...chips)] : []));
  if (open) {
    const has = partsWith(open).length, could = couldHave(open), more = could.filter((el) => !partsWith(open).includes(el)).length;
    const rule = analyzeCss(state.project.customCss || '').rules.filter((r) => r.classes.includes(open)).at(-1), lines = ruleLines(open);
    bar.append(h('dl', { class: 'class-card' },
      h('dt', {}, 'Looks like'), h('dd', {}, lines.length ? h('code', {}, lines.join('\n')) : 'No CSS of its own. It’s only a name to find parts by.', rule ? h('button', { type: 'button', onclick: () => { clearOutlines(); setView('edit'); expandCss(rule, {}); } }, `Your CSS · line ${rule.line}`) : null),
      h('dt', {}, 'On the page now'), h('dd', {}, h('span', { class: 'key has' }), `${count(has)} ${has === 1 ? 'has' : 'have'} it`, could.length ? [h('span', { class: 'key could' }), `${more}${has ? ' more' : ''} could get it`] : null),
      h('dt', {}, 'Events'), h('dd', {}, rows().map((r, i) => [i, does(r, open)]).filter(([, d]) => d.length).map(([i, d]) => h('button', { type: 'button', onclick: () => rowsArea.querySelector(`[data-row="${rows()[i].id}"]`)?.scrollIntoView({ block: 'nearest' }) }, `Event ${i + 1} ${d.join(', and ')}`)))));
  }
  requestAnimationFrame(showOpen); setTimeout(() => { if (state.view === 'behaviour') showOpen(); }, 400);
}
