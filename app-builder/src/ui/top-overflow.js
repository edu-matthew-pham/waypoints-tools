// The top bar on a narrow window (half a screen, a laptop, a tablet): what doesn't fit goes into a ⋯ More menu,
// rather than off the edge. 7 Dec 2026, Matthew: "on half screen mode, can't access the full navbar".
//
// Items that may move carry data-ov="n": the lowest n moves first. They are moved (not copied) into the menu, so their
// own click handlers keep working, and moved back when there's room again. fitTop() runs after each render of the bar
// and whenever it changes size.
import { h } from './dom.js';

export function fitTop(top) {
  const state = top._ov || (top._ov = setup(top));
  state.close();
  // put everything back where it was
  for (const [el, mark] of state.moved) mark.replaceWith(el);
  state.moved = [];
  state.panel.replaceChildren();
  top.append(state.btn, state.panel); // after a render, at the end again
  for (const g of top.querySelectorAll('.grp')) g.hidden = false;
  state.btn.hidden = true; // ⋯ takes room too: only count it once something has to move
  const over = () => top.scrollWidth > top.clientWidth; // even 1px: a bar that is 1px too wide scrolls sideways
  const items = [...top.querySelectorAll('[data-ov]')].filter((el) => !state.panel.contains(el))
    .sort((a, b) => Number(a.dataset.ov) - Number(b.dataset.ov));
  for (const el of items) {
    if (!over()) break;
    state.btn.hidden = false;
    const mark = document.createComment('ov');
    el.replaceWith(mark);
    state.moved.push([el, mark]);
  }
  // in the menu, in the bar's own order (not the order they moved in)
  const inBar = (el) => state.moved.find(([x]) => x === el)[1];
  const ordered = state.moved.map(([el]) => el)
    .sort((a, b) => (inBar(a).compareDocumentPosition(inBar(b)) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  state.panel.append(...ordered);
  for (const g of top.querySelectorAll('.grp')) g.hidden = ![...g.children].some((c) => !c.hidden);
  state.btn.hidden = !state.moved.length;
}

function setup(top) {
  const btn = h('button', { class: 'btn icon-only top-more-btn', type: 'button', 'data-ab': 'more', 'aria-haspopup': 'true', 'aria-expanded': 'false', title: 'More' },
    h('span', { 'aria-hidden': 'true' }, '⋯'), h('span', { class: 'lbl' }, 'More'));
  const panel = h('div', { class: 'top-more', 'data-ab': 'more-menu', hidden: true });
  const state = { btn, panel, moved: [] };
  const onDoc = (e) => { if (!panel.contains(e.target) && !btn.contains(e.target) && !e.target.closest?.('.popmenu')) state.close(); };
  const onKey = (e) => { if (e.key === 'Escape') { state.close(); btn.focus(); } };
  state.close = () => {
    if (panel.hidden) return;
    panel.hidden = true; btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', onDoc, true); document.removeEventListener('keydown', onKey, true);
  };
  state.open = () => {
    panel.hidden = false; btn.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', onDoc, true); document.addEventListener('keydown', onKey, true);
    panel.querySelector('button:not(:disabled), select, input')?.focus();
  };
  btn.addEventListener('click', () => (panel.hidden ? state.open() : state.close()));
  // a button in the menu does its thing (it may open its own menu from where it is), then the menu closes
  panel.addEventListener('click', (e) => { if (e.target.closest('button')) setTimeout(state.close); });
  panel.addEventListener('change', () => setTimeout(state.close));
  let frame = 0;
  new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => fitTop(top)); }).observe(top);
  return state;
}
