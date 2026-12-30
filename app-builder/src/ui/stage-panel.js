// Pop-up panels: a Container with popup on, drawn in the middle of what can be seen, over everything else on the screen.
// It's open while it's visible. While it's open, what's behind it can't be used (the browser's own `inert` sees to the
// mouse, touch, Tab and screen readers), and it closes with ×, Escape, or a tap outside when it has no boxes to lose.
//
// Not the browser's <dialog>: that's laid over the whole browser window, so it would leave the app's own screen when the app
// is shown smaller, cover the app's messages and questions, and stop App Builder's Stop button while an app runs in it.
import { h } from './dom.js';
import { spoken } from './words.js';

export const isPanel = (it) => it?.kind === 'container' && !!it.props.popup;
const EDGE = 8, BOXES = 'input, select, textarea';

export function wirePanels(stage) {
  const { el, on } = stage;
  const back = h('div', { class: 'panel-back', hidden: true });
  let open = [], from = new Map(); // from: what had the keyboard before each one opened

  // the panel something is in, or is
  const panelOf = (id) => { for (let it = stage.items.get(id), n = 0; it && n < 50; it = stage.items.get(it.props.parent), n++) if (isPanel(it)) return it.id; return null; };
  function shown() {
    if (stage.design) { const id = panelOf(stage.selected); return id ? [id] : []; }
    const now = [...stage.items.values()].filter((it) => isPanel(it) && it.props.visible !== false).map((it) => it.id);
    return [...open.filter((id) => now.includes(id)), ...now.filter((id) => !open.includes(id))]; // the last one opened is on top
  }
  // the part of the app that can be seen, in the app's own pixels
  function seen() {
    const e = el.getBoundingClientRect(), box = stage.host.getBoundingClientRect(), v = window.visualViewport, s = stage.scale || 1;
    const top = Math.max(e.top, box.top, v?.offsetTop || 0), foot = Math.min(e.bottom, box.bottom, (v?.offsetTop || 0) + (v?.height || innerHeight));
    const left = Math.max(e.left, box.left, 0), right = Math.min(e.right, box.right, innerWidth);
    if (foot - top < 160 * s || right - left < 160 * s) return { x: 0, y: 0, w: stage.size.w, h: stage.size.viewH || stage.size.h };
    return { x: (left - e.left) / s, y: (top - e.top) / s, w: (right - left) / s, h: (foot - top) / s };
  }
  function place() {
    if (!open.length) return;
    const room = seen();
    for (const id of open) {
      const n = stage.nodes.get(id), p = stage.items.get(id)?.props;
      if (!n || !p) continue;
      const w = Math.min(stage.narrow ? room.w : p.w, room.w - EDGE * 2), tall = Math.min(n.panelTall || p.h, room.h - EDGE * 2);
      Object.assign(n.wrap.style, { left: `${Math.round(room.x + (room.w - w) / 2)}px`, top: `${Math.round(room.y + Math.max(EDGE, (room.h - tall) / 2))}px`, width: `${w}px`, height: `${tall}px` });
    }
  }
  function draw() {
    const was = open;
    open = shown();
    const top = open.at(-1);
    for (const [id, n] of stage.nodes) {
      const panel = isPanel(stage.items.get(id));
      n.wrap.classList.toggle('panel', panel);
      if (panel) {
        n.wrap.classList.toggle('panel-shut', !open.includes(id));
        n.wrap.style.zIndex = open.includes(id) ? 40 + open.indexOf(id) * 2 : '';
        n.wrap.setAttribute('role', 'dialog'); n.wrap.setAttribute('aria-label', stage.items.get(id).props.text || spoken(stage.items.get(id).name || 'Panel')); n.wrap.tabIndex = -1;
      }
      if (!stage.design && n.wrap.parentElement === el) { const off = !!top && id !== top; if (n.wrap.inert !== off) n.wrap.inert = off; }
    }
    if (open.length && !back.isConnected) el.append(back);
    back.hidden = !open.length; back.style.zIndex = 39 + Math.max(0, open.length - 1) * 2;
    place();
    if (stage.design || top === was.at(-1)) return;
    const at = document.activeElement, ours = !at || at === document.body || el.contains(at);
    if (top && !was.includes(top)) { // opened: the keyboard goes in, to its first box where that doesn't bring up a phone's keyboard
      from.set(top, el.contains(at) ? at : null);
      const wrap = stage.nodes.get(top).wrap;
      if (ours) ((matchMedia('(pointer: fine)').matches && [...wrap.querySelectorAll(BOXES)].find((x) => !x.disabled && x.getClientRects().length)) || wrap).focus({ preventScroll: true });
    } else if (ours) { // closed: back to where it was
      const to = from.get(was.at(-1));
      (to?.isConnected && to.getClientRects().length ? to : el).focus({ preventScroll: true });
    }
    for (const id of from.keys()) if (!open.includes(id)) from.delete(id);
  }
  const close = () => { if (open.length) on.closePanel?.(open.at(-1)); };
  if (!stage.design) {
    el.addEventListener('click', (e) => {
      if (stage.pick) return;
      if (e.target.closest('.cnt-x')) { e.stopImmediatePropagation(); on.closePanel?.(e.target.closest('.w').dataset.id); return; }
      if (e.target !== back) return;
      e.stopImmediatePropagation();
      if (!stage.nodes.get(open.at(-1))?.wrap.querySelector(BOXES)) close(); // half a form isn't lost to a slip
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open.length && !stage.pick && !e.isComposing) { e.preventDefault(); e.stopImmediatePropagation(); close(); } });
  }
  addEventListener('scroll', (e) => { if (open.length && e.target.contains?.(el)) place(); }, true);
  addEventListener('resize', place); window.visualViewport?.addEventListener('resize', place); window.visualViewport?.addEventListener('scroll', place);
  return { draw, place, get open() { return open; } };
}
