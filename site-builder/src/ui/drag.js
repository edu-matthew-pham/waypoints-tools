// One drag for Add, the outline and the preview, so they all follow the same rule (core/tree.js dropAim): what's pointed at
// decides beside or inside, and Shift does the other one. Pointer events rather than the browser's own drag and drop: Shift can be read at any
// moment, the label can say what will happen before letting go, and it works by touch (press and hold).
import { h } from './dom.js';
import { LAYOUTS, TYPES, describe } from '../core/types.js';
import { componentById } from '../core/components.js';
import { aboveFooter, drop, dropAim, find } from '../core/tree.js';
import { commit, page, pick, say, state } from '../state.js';

const zones = []; // { el, aim(x, y, what, inside) -> { id, where } | { why } | { stay }, show(aim, following), clear() }
export const addZone = (z) => zones.push(z);

let now = null; // the drag under way: { what, x, y, shift, zone, aim, ghost, frame }
export const dragging = () => now?.what || null;

export function dragFrom(el, getWhat) {
  // No scrolling once a drag has started. Always listening, not added as the finger lands: by then the browser may already
  // have decided it's a scroll, and cancels the drag
  el.addEventListener('touchmove', (t) => { if (now && t.cancelable) t.preventDefault(); }, { passive: false });
  el.addEventListener('pointerdown', (e) => {
    if (e.button || now || !e.isPrimary) return;
    const what = getWhat(e);
    if (!what) return;
    const tile = e.target.closest('.tile'), touch = e.pointerType === 'touch', x0 = e.clientX, y0 = e.clientY;
    let timer = touch ? setTimeout(() => begin(what, x0, y0, false, tile), 350) : 0; // a finger that moves first is scrolling
    const move = (m) => {
      if (m.pointerId !== e.pointerId) return;
      if (e.pointerType === 'mouse' && !m.buttons) return done(); // let go outside the window, and nobody said (Firefox)
      const far = Math.hypot(m.clientX - x0, m.clientY - y0);
      if (!now) {
        if (touch) { if (far > 8) done(); return; }
        if (far < 5) return;
        begin(what, m.clientX, m.clientY, m.shiftKey, tile);
      }
      Object.assign(now, { x: m.clientX, y: m.clientY, shift: m.shiftKey }); aim();
    };
    const up = (u) => { if (u.pointerId !== e.pointerId) return; const was = now; done(); if (was) finish(was); };
    const cancel = (c) => { if (c.pointerId === e.pointerId) done(); };
    const key = (k) => {
      if (!now) return;
      if (k.key === 'Escape' && k.type === 'keydown') { k.preventDefault(); k.stopPropagation(); done(); say('Put back where it was.'); }
      if (k.key === 'Shift') { now.shift = k.type === 'keydown'; aim(); }
    };
    const menu = (c) => { if (touch) c.preventDefault(); }; // no long-press menu either
    const done = () => {
      clearTimeout(timer); timer = 0;
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel);
      removeEventListener('keydown', key, true); removeEventListener('keyup', key, true);
      removeEventListener('contextmenu', menu);
      if (now) end();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
    addEventListener('keydown', key, true); addEventListener('keyup', key, true);
    addEventListener('contextmenu', menu);
  });
}

// A photo dragged in from outside the browser (ui/drop-picture.js) lands by the same rule, with the same line
export function aimFrom(what, x, y, shift) {
  const zone = zones.find((z) => { const r = (z.scroller || z.el).getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  const a = zone && aboveFooter(page(), what, zone.aim(x, y, what, shift));
  for (const z of zones) if (a && 'where' in a) z.show(a, z !== zone); else z.clear();
  return a || null;
}
export const clearAim = () => zones.forEach((z) => z.clear());

const nodeOf = (what) => what.id && find(page(), what.id)?.node;
function begin(what, x, y, shift, tile) {
  const n = nodeOf(what);
  if (what.id && !n) return;
  const comp = what.componentId ? componentById(state.project, what.componentId) : null;
  now = { what, x, y, shift, tile, zone: null, aim: null, ghost: h('div', { class: 'ghost' }, h('strong', {}, n ? describe(n) : comp ? comp.name : (LAYOUTS[what.layout] || TYPES[what.type]).label), h('span'), h('small')) };
  document.body.append(now.ghost); document.body.classList.add('dragging');
  if (n) { document.body.classList.add('moving'); pick(n.id); } // picked as soon as it's lifted, so it's clear what's moving
  else now.tile?.classList.add('lifted');
  aim();
  const edge = () => { // near the top or bottom of a list or the preview, scroll it
    if (!now) return;
    const s = now.zone?.scroller || now.zone?.el;
    if (s) {
      const r = s.getBoundingClientRect(), by = now.y < r.top + 36 ? -8 : now.y > r.bottom - 36 ? 8 : 0, was = s.scrollTop;
      if (by) { s.scrollTop += by; if (s.scrollTop !== was) aim(); }
    }
    now.frame = requestAnimationFrame(edge);
  };
  now.frame = requestAnimationFrame(edge);
}
function aim() {
  const { x, y, what, shift, ghost } = now;
  const zone = zones.find((z) => { const r = (z.scroller || z.el).getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null;
  const a = zone && aboveFooter(page(), what, zone.aim(x, y, what, shift));
  Object.assign(now, { zone, aim: a });
  const lands = !!a && 'where' in a;
  for (const z of zones) if (lands) z.show(a, z !== zone); else z.clear(); // in both places, so each shows what the other will do
  const target = lands && a.id ? find(page(), a.id).node : null;
  const text = !zone ? 'Drag it onto the page' : lands ? `${{ inside: 'Inside', before: 'Before', after: 'After' }[a.where]} ${describe(target)}` : a.stay ? 'Stays here' : a.why;
  ghost.children[1].textContent = text;
  // the tip shows only where Shift would really do something different
  const over = !shift && zone && a?.over && dropAim(page(), what, a.over, true), to = over?.where && find(page(), over.id);
  const same = to && lands && over.where === 'inside' && (over.id === (a.where === 'inside' ? a.id : find(page(), a.id)?.parent?.id));
  ghost.children[2].textContent = to && !same && over.id !== what.id ? `Hold Shift: ${over.where} ${describe(to.node)}` : '';
  ghost.classList.toggle('no', !!a?.why);
  ghost.dataset.where = lands ? a.where : ''; ghost.dataset.target = lands ? a.id ?? '' : '';
  const w = ghost.offsetWidth, tall = ghost.offsetHeight;
  ghost.style.transform = `translate(${Math.max(4, Math.min(x + 14, innerWidth - w - 6))}px, ${Math.max(4, Math.min(y + 16, innerHeight - tall - 6))}px)`;
}
function end() {
  cancelAnimationFrame(now.frame); zones.forEach((z) => z.clear()); now.ghost.remove(); now.tile?.classList.remove('lifted'); now = null;
  document.body.classList.remove('dragging', 'moving');
  // the click that follows letting go isn't a click on something
  const eat = (e) => { e.stopPropagation(); e.preventDefault(); };
  addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 50);
}
function finish({ what, aim: a, ghost }) {
  if (!a || a.stay) return;
  if (a.why) return say(a.why);
  const comp = what.componentId ? componentById(state.project, what.componentId) : null;
  commit(() => { state.picked = drop(page(), comp ? { ...what, component: comp } : what, a.id, a.where).id; }, { message: `${what.type ? 'Added' : 'Moved'}: ${ghost.children[1].textContent.replace(/^./, (c) => c.toLowerCase())}.` });
}
