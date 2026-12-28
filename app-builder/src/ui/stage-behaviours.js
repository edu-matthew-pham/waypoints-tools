// What behaviours look like while an app runs, beside dragging (stage-drag.js): the mark on the one that's chosen, a card
// turning over, and the arrows to press for Moves with keys. What they do is the runtime's (core/runtime.js), through stage.on.
//   item.chosen   true or false for an item with One chosen; left out for the rest
//   item.flipped  true or false for an item with Flips; left out for the rest. Its words are already the side that's showing
//   arrows        { across, upDown, keys: 'arrows' | 'wasd' | 'both' }: the ones to show, or null
import { h } from './dom.js';

const PAD = [['across', 'left', 'Left', 'ArrowLeft', 'a'], ['across', 'right', 'Right', 'ArrowRight', 'd'], ['upDown', 'up', 'Up', 'ArrowUp', 'w'], ['upDown', 'down', 'Down', 'ArrowDown', 's']];
const TURN = 260; // milliseconds a card takes to turn over
const NUDGE = 150; // milliseconds a press with no finger (a switch or a screen reader) counts as held

export function wireBehaviours(stage, spoken) {
  const { el, on } = stage;
  let shown = null; // which arrows are up
  const pad = h('div', { class: 'screen-arrows', role: 'group', 'aria-label': 'Move', hidden: true });
  stage.inner.after(pad);
  const say = h('div', { class: 'sr-only', role: 'status', 'data-ab': 'flip-says' });
  stage.host.append(say);

  // One pad, as on a game controller: a thumb can slide from one arrow to the next, and between two for a diagonal.
  // Each arrow is a real key press, so events that listen for that key hear it too. The keys on a keyboard light it up as well.
  const CENTRE = 12, SLANT = 0.42; // how near the middle counts as no arrow, and how far off straight is a diagonal
  const fingers = new Map(); // pointer id -> the arrows under it
  const held = new Set(); // the keys held on a keyboard, in small letters
  let buttons = {}, down = new Set();
  const light = () => { for (const [, place, , key, letter] of PAD) buttons[place]?.classList.toggle('on', down.has(place) || held.has(key.toLowerCase()) || held.has(letter)); };
  function press() {
    const now = new Set([...fingers.values()].flat());
    for (const [, place, , key, letter] of PAD) {
      if (now.has(place) === down.has(place)) continue;
      const name = shown.keys === 'wasd' ? letter : key;
      if (now.has(place) || !held.has(name.toLowerCase())) on.key?.(name, now.has(place)); // unless the keyboard still holds it
    }
    down = now;
    light();
  }
  function under(e) {
    const mids = Object.values(buttons).map((b) => b.getBoundingClientRect()).map((r) => [r.left + r.width / 2, r.top + r.height / 2]);
    const [x, y] = [0, 1].map((i) => (i ? e.clientY : e.clientX) - mids.reduce((sum, m) => sum + m[i], 0) / mids.length);
    const dx = shown.across ? x : 0, dy = shown.upDown ? y : 0;
    if (Math.hypot(dx, dy) < CENTRE) return [];
    return [Math.abs(dx) > Math.abs(dy) * SLANT && (dx < 0 ? 'left' : 'right'), Math.abs(dy) > Math.abs(dx) * SLANT && (dy < 0 ? 'up' : 'down')].filter(Boolean);
  }
  const put = (id, places) => { if (places) fingers.set(id, places); else fingers.delete(id); press(); };
  function arrow([, place, label]) {
    const b = h('button', { type: 'button', class: 'arrow-' + place, 'aria-label': label, 'data-ab': 'arrow:' + place });
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (!el.contains(document.activeElement)) el.focus({ preventScroll: true }); stage.drags?.putDown(); put(e.pointerId, [place]); });
    b.addEventListener('pointermove', (e) => { if (fingers.has(e.pointerId)) put(e.pointerId, under(e)); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, (e) => { if (fingers.has(e.pointerId)) put(e.pointerId, null); });
    b.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press isn't a menu
    b.addEventListener('click', (e) => { if (e.detail === 0) { put(place, [place]); setTimeout(() => { if (fingers.has(place)) put(place, null); }, NUDGE); } });
    return b;
  }
  function arrows(want) {
    if (JSON.stringify(want) === JSON.stringify(shown)) return;
    if (shown) on.keysReset?.(); // one that's under a finger goes away
    fingers.clear(); held.clear(); down = new Set();
    shown = want;
    pad.hidden = !want;
    const ways = PAD.filter(([way]) => want?.[way]);
    pad.classList.toggle('cross', ways.length === 4);
    pad.classList.toggle('tall', !!want && !want.across);
    buttons = Object.fromEntries(ways.map((way) => [way[1], arrow(way)]));
    pad.replaceChildren(...Object.values(buttons));
  }

  const moves = (key) => !!shown && PAD.some(([, , , name, letter]) => (shown.keys !== 'wasd' && key === name) || (shown.keys !== 'arrows' && key.toLowerCase() === letter));
  el.addEventListener('keydown', (e) => { if (!moves(e.key) || stage.pick || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input, textarea')) return; held.add(e.key.toLowerCase()); light(); });
  el.addEventListener('keyup', (e) => { if (held.delete(e.key.toLowerCase())) light(); });
  el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) { held.clear(); light(); } });

  // The words have changed already: it swings round from its edge. The words are said if it's the one being used
  function turn(n, flipped) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) n.inner.animate([{ transform: `perspective(900px) rotateY(${flipped ? -90 : 90}deg)` }, { transform: 'perspective(900px) rotateY(0deg)' }], { duration: TURN, easing: 'ease-out' });
    if (n.wrap.contains(document.activeElement)) say.textContent = `${flipped ? 'Back' : 'Front'}: ${n.inner.textContent.trim() || 'blank'}`;
  }

  // A Box, Text or Image that can be chosen or turned over is a button to the keyboard and a screen reader. A real Button is one already
  el.addEventListener('keydown', (e) => {
    const w = e.target;
    if (stage.pick || (e.key !== 'Enter' && e.key !== ' ') || !w.classList?.contains('choice')) return;
    e.preventDefault();
    if (!e.repeat) on.click?.(w.dataset.id);
  });
  function drawn() {
    for (const [id, n] of stage.nodes) {
      const { chosen, flipped, drag, name, props } = stage.items.get(id) || {}, picks = chosen !== undefined, can = picks || flipped !== undefined, w = n.wrap;
      if (n.flipped !== undefined && flipped !== undefined && n.flipped !== flipped) turn(n, flipped);
      n.flipped = flipped;
      w.classList.toggle('flipped', !!flipped);
      if (!can && !n.choice) continue;
      n.choice = can;
      w.classList.toggle('chosen', !!chosen);
      w.classList.toggle('wide', picks && props.w >= 160); // room for the tick beside the words
      if (drag === 'move') continue; // dragging has its own way to pick it up with a key
      const button = n.inner.matches('button') ? n.inner : w;
      w.classList.toggle('choice', can && button === w);
      if (picks) button.setAttribute('aria-pressed', String(chosen)); else button.removeAttribute('aria-pressed');
      if (button !== w) continue;
      if (can) { w.tabIndex = 0; w.setAttribute('role', 'button'); } else { w.removeAttribute('tabindex'); w.removeAttribute('role'); }
      if (can && !n.inner.textContent.trim()) w.setAttribute('aria-label', spoken(name ?? '')); else w.removeAttribute('aria-label');
    }
  }
  return { drawn, arrows, clear() { arrows(null); } };
}
