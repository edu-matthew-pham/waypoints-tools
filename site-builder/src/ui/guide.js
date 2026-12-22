// Guiding: a ring around the place the current part of a step is done, with that part lit in the lesson panel. It shows where to
// go, not what to do there, and locks nothing: on another page or tab, the ring shows the way back. It's gone once they're there
// and typing, and when the step is done. Everything is worked out from the site and the screen, so it can't get out of step.
import { h } from './dom.js';
import { isWritten } from '../core/generate.js';
import { PLACES } from '../core/lesson-guide.js';
import { onChange, page, pickedNode, state } from '../state.js';

const PAUSE = 700, LOOK = 8000; // a pause in typing, as for ticks; time to look at a tab they were sent to
let ring, panel, isSo, step = null, over = new Map(), opened = 0, moved = true, movedAt = 0, shown = null, timer = 0; // over: step key -> parts done

// met(check) -> is it so on the site now?
export function mountGuide(met) {
  isSo = met; ring = h('div', { class: 'guide-ring', 'aria-hidden': 'true', hidden: true }); document.body.append(ring);
  onChange((what) => { if (what === 'project') { moved = true; movedAt = isWritten(page()) ? Date.now() : 0; } });
  addEventListener('scroll', place, true); addEventListener('resize', place);
}
// The step to guide, or null for none. el: the panel, just drawn
export function guide(s, el) {
  if (s?.key !== step?.key) { opened = 0; shown = null; }
  moved = true; step = s; panel = el; clearInterval(timer); timer = s ? setInterval(place, 200) : 0; place();
}
export const forgetGuide = () => { over = new Map(); opened = 0; };

const kindOf = (p) => (isWritten(p) ? 'typed' : 'built'), onPage = (kind) => kindOf(page()) === kind;
const hasPage = (kind) => state.project.pages.find((p) => kindOf(p) === kind);
const see = (sel) => [...document.querySelectorAll(sel)].find((e) => e.checkVisibility()) || null;
const isOpen = (tab) => see(`#panel-${tab}`)?.getAttribute('aria-selected') === 'true';

function isOver(g) {
  const p = PLACES[g.at];
  if (g.until) return moved && isSo(g.until); // only the site can change this
  if (p.over === 'page') return Boolean(hasPage(g.page));
  if (p.over === 'picked') return onPage(g.page) && pickedNode()?.type === p.pick;
  if (p.over !== 'open' || !onPage(g.page) || !isOpen(g.at.toLowerCase())) { opened = 0; return false; }
  opened ||= Date.now(); return Date.now() - opened > LOOK;
}
// What the ring goes round: the place, or the way to it. null: nothing, as they're there
function target(g) {
  const p = PLACES[g.at], there = hasPage(g.page);
  if (state.view === 'preview') return see('[data-do=preview]');
  if (!there) return state.view === 'code' ? see('[data-do=full]') : see('[data-do=add-page]');
  if (!onPage(g.page)) return state.view === 'code' ? see('[data-do=full]') : see(`nav [data-page="${there.id}"]`);
  if (p.over === 'open' && isOpen(g.at.toLowerCase())) return null;
  if (p.tab && !isOpen(p.tab)) return see(`#panel-${p.tab}`);
  const it = see(p.find); if (it) return it;
  if (state.view === 'code') return see('[data-do=full]');
  if (g.at === 'Add') return see('.add summary');
  return p.pick ? see('.tree') || see('#panel-outline') : null; // pick one first: which one is theirs to find
}
function place() {
  if (!step) { ring.hidden = true; return; }
  if (Date.now() - movedAt < PAUSE) return; // still typing
  const parts = step.guide; let at = over.get(step.key) || 0;
  while (at < parts.length && isOver(parts[at])) { at++; opened = 0; moved = true; }
  over.set(step.key, at); moved = false;
  light(at < parts.length ? at : -1);
  const el = at < parts.length ? target(parts[at]) : null, typing = el?.contains(document.activeElement) && document.activeElement.matches('input, textarea, select');
  if (el && !typing && el !== shown?.el && !inSight(el)) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); shown = { el };
  const r = el && !typing && inSight(el); ring.hidden = !r; if (!r) return;
  Object.assign(ring.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.right - r.left + 12 + 'px', height: r.bottom - r.top + 12 + 'px' });
}
// The part of it that isn't scrolled out of sight
function inSight(el) {
  let { left, top, right, bottom } = el.getBoundingClientRect(); const cut = (x) => { left = Math.max(left, x.left); top = Math.max(top, x.top); right = Math.min(right, x.right); bottom = Math.min(bottom, x.bottom); };
  for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflow)) cut(p.getBoundingClientRect());
  cut({ left: 7, top: 7, right: innerWidth - 7, bottom: innerHeight - 7 });
  return right - left > 8 && bottom - top > 8 ? { left, top, right, bottom } : null;
}
function light(at) {
  const list = panel.querySelectorAll('.words > ol > li'), now = list[at];
  if (now?.classList.contains('now')) return;
  list.forEach((li) => { li.classList.toggle('now', li === now); if (li === now) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  if (now && at) now.scrollIntoView({ block: 'nearest' }); // the first part stays under what the step is about
}
