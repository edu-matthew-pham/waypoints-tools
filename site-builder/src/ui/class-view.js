// What a class touches. Press a class to see its look, the parts that have it and the events that use it.
// The outlines are drawn over the page, never in it, so none of this can end up in someone's site.
import { h } from './dom.js';
import { page, setView, state } from '../state.js';
import { onFit, previewElement, previewFrame } from './preview.js';
import { expandCss, findClass } from './css-editor.js';
import { analyzeCss } from '../core/custom-css.js';
import { classRule } from '../core/class-style.js';
import { addedClasses, isMatch, stateClasses } from '../core/behaviour-messages.js';

let open = null, layer = null, bar = null, counts = null;
const rows = () => page().events || [];
const targetsOf = (a) => (isMatch(a) ? a.choices.map(([, t]) => t) : a.type === 'changeClass' ? [a.target] : []).filter((t) => t.value);
const namesIn = (a) => (a.type === 'classStyle' ? [a.target.value] : stateClasses(a));
const names = () => [...new Set(rows().flatMap((r) => [...(r.conds[0].type === 'pressedAny' ? [r.conds[0].target] : []),
  ...r.actions.flatMap((a) => [...namesIn(a), ...targetsOf(a).filter((t) => t.kind === 'class').map((t) => t.value)])]))];
const WORDS = { match: 'matches it to the value', add: 'adds it', remove: 'removes it', toggle: 'toggles it' };
// What one event does with the class, in the words its actions have
function does(row, name) {
  const out = row.conds[0].type === 'pressedAny' && row.conds[0].target === name ? ['starts when a part with it is pressed'] : [];
  for (const a of row.actions) {
    if (a.type === 'classStyle' && a.target.value === name) out.push(`sets its ${a.property}`);
    else if (stateClasses(a).includes(name)) out.push(WORDS[a.operation]);
    else if (a.operation === 'clear' && addedClasses(page()).includes(name)) out.push('can clear it');
    if (targetsOf(a).some((t) => t.kind === 'class' && t.value === name)) out.push(a.operation === 'clear' ? 'clears classes on it' : `changes class ${a.stateClass} on it`);
  }
  return [...new Set(out)];
}
const doc = () => previewFrame()?.contentDocument;
const partsWith = (name) => (name && doc() ? [...doc().getElementsByClassName(name)] : []);
const elementsFor = (t) => (t.kind === 'class' ? partsWith(t.value) : [previewElement(t.value)].filter(Boolean));
// The parts an event could put it on
const couldHave = (name) => [...new Set(rows().flatMap((r) => r.actions).filter((a) => a.operation !== 'remove' && stateClasses(a).includes(name)).flatMap(targetsOf).flatMap(elementsFor))];

export function clearOutlines() { layer?.remove(); layer = null; }
function outline(has, could = []) {
  clearOutlines();
  const frame = previewFrame();
  if (!frame || state.view !== 'behaviour') return;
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
const count = (n) => `${n} ${n === 1 ? 'part' : 'parts'}`;
// The counts in words, as the outlines are hidden from a screen reader
function countNow() {
  if (!counts?.isConnected) return;
  const has = partsWith(open), more = couldHave(open).filter((el) => !has.includes(el)).length;
  const words = `${has.length}/${more}`;
  if (counts.dataset.is === words) return;
  counts.dataset.is = words;
  counts.replaceChildren(h('span', { class: 'key has', 'aria-hidden': 'true' }), `${count(has.length)} ${has.length === 1 ? 'has' : 'have'} it`,
    ...(more ? [h('span', { class: 'key could', 'aria-hidden': 'true' }), `${more}${has.length ? ' more' : ''} could get it`] : []));
}
function showOpen() {
  if (state.view !== 'behaviour' || !open) return clearOutlines();
  countNow(); outline(partsWith(open), couldHave(open));
}
// Again whenever the page is laid out again: a new size, a picture that loads, the end of a run
onFit(showOpen);
// Pointing at an action, or tabbing to it, outlines what it would change
export function pointing(a) {
  if (!namesIn(a).length && a.operation !== 'clear') return {};
  const show = () => (a.type === 'classStyle' ? outline(partsWith(a.target.value)) : outline(namesIn(a).flatMap(partsWith), targetsOf(a).flatMap(elementsFor)));
  return { onmouseenter: show, onmouseleave: showOpen, onfocus: show, onblur: showOpen };
}
export function classArea() { return bar = h('div', { class: 'class-view' }); }
export function drawClasses(rowsArea) {
  const all = names();
  if (!all.includes(open)) open = null;
  const press = (name) => { open = open === name ? null : name; drawClasses(rowsArea); bar.querySelector(`[data-class="${CSS.escape(name)}"]`)?.focus(); };
  const chips = all.map((name) => h('button', { type: 'button', 'data-class': name, 'aria-pressed': String(open === name), onclick: () => press(name) }, name));
  bar.replaceChildren(...(all.length ? [h('div', { class: 'class-chips', role: 'group', 'aria-label': 'Classes these events use' }, h('span', {}, 'Classes'), ...chips)] : []));
  counts = null;
  if (open) {
    const css = state.project.customCss || '', rule = analyzeCss(css).rules.filter((r) => r.classes.includes(open)).at(-1), own = classRule(css, open);
    const events = rows().map((r, i) => ({ r, i, d: does(r, open) })).filter((e) => e.d.length);
    counts = h('dd', { class: 'class-counts' });
    bar.append(h('dl', { class: 'class-card' },
      h('dt', {}, 'Looks like'), h('dd', {},
        own?.decls.length ? h('code', {}, own.decls.map((d) => `${d.name}: ${d.value}`).join('\n')) : h('span', {}, rule ? 'Its CSS is in another rule.' : 'No CSS of its own. It’s only a name to find parts by.'),
        rule ? h('button', { type: 'button', onclick: () => { clearOutlines(); setView('edit'); expandCss(rule, {}); } }, `Your CSS · line ${rule.line}`) : null,
        h('button', { type: 'button', onclick: () => findClass(open) }, 'Find it across the site')),
      h('dt', {}, 'On the page now'), counts,
      h('dt', {}, 'Events'), h('dd', {}, ...events.map(({ r, i, d }) => h('button', { type: 'button', onclick: () => rowsArea.querySelector(`[data-row="${CSS.escape(r.id)}"]`)?.scrollIntoView({ block: 'nearest' }) }, `Event ${i + 1} ${d.join(', and ')}`)))));
  }
  requestAnimationFrame(showOpen);
}
