// Putting a list in order while an app runs: a grip on each row, for something with the Reorders behaviour (core/behaviours.js).
// The grip is what's dragged, so a list still scrolls under a finger, and a row can still be tapped. With a keyboard: Tab to
// it, then the arrow keys. on.reorder(id, from, to) does it; from and to count the rows that are showing.
import { h } from './dom.js';

const EDGE = 36, STEP = 8; // how near the end of the list a drag starts it scrolling, and how fast
export function wireReorder(stage) {
  const { el, on } = stage;
  const say = h('div', { class: 'sr-only', role: 'status', 'data-ab': 'reorder-says' });
  stage.host.append(say);
  let drag = null, then = null; // then: the row to go back to once it's drawn in its new place

  const rowsOf = (w) => [...w.querySelectorAll('.lst-row')].filter((r) => r.closest('.w') === w);
  const wordsOf = (row) => [...row.children].filter((c) => !c.matches('.grip')).length ? (row.querySelector('td:not(:empty), .card-title, .w-text')?.textContent || row.textContent).replace(/⠿/g, '').trim() : row.textContent.replace(/⠿/g, '').trim();

  // where it would go if it were let go here: the place it would have among the rows showing
  function placeAt(x, y) {
    const { rows, from, across } = drag;
    let near = from, best = Infinity;
    rows.forEach((r, i) => {
      const b = r.getBoundingClientRect(), d = Math.hypot(across ? x - (b.left + b.width / 2) : 0, y - (b.top + b.height / 2));
      if (d < best) { best = d; near = i; }
    });
    return near;
  }
  function show(to) {
    drag.to = to;
    drag.rows.forEach((r, i) => { r.classList.toggle('goes-before', i === to && to < drag.from); r.classList.toggle('goes-after', i === to && to > drag.from); });
  }
  function scroller(w) { return [...w.querySelectorAll('.lst, .tbl-scroll, .cards')].find((x) => x.scrollHeight > x.clientHeight + 1) || null; }
  function creep() {
    if (!drag) return;
    const s = drag.scroll, b = s?.getBoundingClientRect();
    if (b && drag.moved) {
      const by = drag.y < b.top + EDGE ? -STEP : drag.y > b.bottom - EDGE ? STEP : 0;
      if (by) { s.scrollTop += by; show(placeAt(drag.x, drag.y)); }
    }
    drag.frame = requestAnimationFrame(creep);
  }
  function stop(done) {
    if (!drag) return;
    const { w, from, to, rows, grip, frame } = drag;
    cancelAnimationFrame(frame);
    drag = null;
    for (const r of rows) r.classList.remove('goes-before', 'goes-after', 'going');
    if (done && to !== from) move(w, from, to, false); else grip.focus({ preventScroll: true });
  }
  function move(w, from, to, byKey) {
    const rows = rowsOf(w), words = wordsOf(rows[from]);
    if (to < 0 || to >= rows.length) return;
    then = { id: w.dataset.id, to };
    on.reorder?.(w.dataset.id, from, to);
    if (byKey) say.textContent = `${words || 'It'} is now ${to + 1} of ${rows.length}`;
  }

  function newGrip() {
    const g = h('button', { type: 'button', class: 'grip', title: 'Drag to put it somewhere else, or use the arrow keys' }, h('span', { 'aria-hidden': 'true' }, '⠿'));
    const mine = () => { const w = g.closest('.w'), row = g.closest('.lst-row'); return { w, row, rows: rowsOf(w), from: rowsOf(w).indexOf(row) }; };
    g.addEventListener('click', (e) => { if (!stage.pick) e.stopPropagation(); }); // the row isn't chosen by it
    g.addEventListener('pointerdown', (e) => {
      if (stage.pick || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      stop(false);
      const at = mine(), tops = new Set(at.rows.map((r) => Math.round(r.getBoundingClientRect().top)));
      drag = { ...at, grip: g, to: at.from, x: e.clientX, y: e.clientY, across: tops.size < at.rows.length, scroll: scroller(at.w), moved: false };
      g.setPointerCapture(e.pointerId);
      g.focus({ preventScroll: true }); // so Escape is heard
      at.row.classList.add('going');
      creep();
    });
    g.addEventListener('pointermove', (e) => { if (!drag || drag.grip !== g) return; drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; show(placeAt(e.clientX, e.clientY)); });
    g.addEventListener('pointerup', (e) => { e.stopPropagation(); if (drag?.grip === g) stop(true); });
    g.addEventListener('pointercancel', () => { if (drag?.grip === g) stop(false); });
    g.addEventListener('keydown', (e) => {
      if (stage.pick || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' && drag) { e.preventDefault(); e.stopPropagation(); stop(false); return; }
      const by = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
      if (!by && e.key !== 'Enter' && e.key !== ' ') return;
      e.stopPropagation(); // the app's own keys don't hear it
      if (!by || drag) return;
      e.preventDefault();
      const { w, from } = mine();
      move(w, from, from + by, true);
    });
    g.addEventListener('keyup', (e) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); });
    return g;
  }

  // after each drawing: a list draws its rows again when they change, so the grips go back on
  function drawn() {
    for (const [id, n] of stage.nodes) {
      const wanted = !!stage.items.get(id)?.reorders;
      if (!wanted && !n.grips) continue;
      n.grips = wanted;
      n.wrap.classList.toggle('reorders', wanted);
      if (drag?.w === n.wrap && !drag.row.isConnected) { cancelAnimationFrame(drag.frame); drag = null; } // its row went while it was held
      for (const row of rowsOf(n.wrap)) {
        const on = row.matches('tr') ? row.lastElementChild : row, had = [...on.children].find((c) => c.matches('.grip'));
        if (!wanted) { had?.remove(); continue; }
        const g = had || newGrip(), label = `Move ${wordsOf(row) || `row ${Number(row.dataset.index) + 1}`}`;
        if (!had) on.append(g);
        if (g.getAttribute('aria-label') !== label) g.setAttribute('aria-label', label);
      }
    }
    if (!then) return;
    const n = stage.nodes.get(then.id), g = n && rowsOf(n.wrap)[then.to]?.querySelector('.grip');
    then = null;
    g?.focus({ preventScroll: true }); g?.closest('.lst-row').scrollIntoView({ block: 'nearest' });
  }
  return { drawn };
}
