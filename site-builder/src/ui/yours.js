// "Change these first": the sample words still in a site made from a template. Clicking one goes to it, ready to type over.
import { h } from './dom.js';
import { toChange } from '../core/starters.js';
import { commit, goToPage, justAdded, page, pick, state } from '../state.js';

let area;
export function mountYours(el) { area = el; }
export function renderYours() {
  const list = state.project.starter?.hidden ? null : toChange(state.project);
  area.hidden = !list;
  if (!list) return area.replaceChildren();
  const had = area.contains(document.activeElement) && document.activeElement.dataset.first, done = list.filter((i) => !i.places.length).length;
  area.replaceChildren(h('div', { class: 'yours-head' }, h('h2', {}, 'Change these first'), h('span', {}, `${done} of ${list.length}`)),
    h('ul', {}, list.map((item, i) => { const n = item.places.length; return h('li', {}, h('button', { type: 'button', 'data-first': String(i), class: n ? (item.places.some(here) ? 'now' : '') : 'done', disabled: !n, onclick: () => go(item.places) },
      h('i', { 'aria-hidden': 'true' }, n ? '' : '✓'), item.label, h('small', {}, !n ? 'done' : n > 1 ? `${n} places` : ''))); })),
    h('button', { type: 'button', class: 'quiet', 'data-do': 'hide-first', onclick: () => commit(() => { state.project.starter.hidden = true; }, { message: done === list.length ? '' : 'Hidden. To see it again, click Page in the outline.' }) }, 'Hide this list'));
  if (had) area.querySelector(`[data-first="${had}"]`)?.focus();
}
const here = (place) => !!place.id && place.id === state.picked;
let last = null; // a page or site box can't be picked, so remember being sent there
// To the first place, or the next one if they're already at one of them
function go(places) {
  const key = (p) => p.page.id + ' ' + p.id + p.field, at = places.findIndex((p) => (p.id ? here(p) : key(p) === last)), to = places[(at + 1) % places.length];
  last = key(to);
  if (to.page !== page() && !(to.id && page().children.some((n) => n.id === to.id || n.children?.some((k) => k.id === to.id)))) goToPage(to.page.id);
  pick(to.id);
  if (to.field === 'text') return justAdded(to.id); // opens for typing on the page
  const box = document.querySelector(`.props [name="${to.field}"]`);
  box?.scrollIntoView({ block: 'nearest' }); box?.focus(); box?.select();
}
