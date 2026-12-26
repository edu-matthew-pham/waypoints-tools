// What behaviours look like while an app runs, beside dragging (stage-drag.js): the mark on the one that's chosen, and the
// arrows to press for Moves with keys on a phone or tablet. What they do is the runtime's (core/runtime.js), through stage.on.
//   item.chosen   true or false for an item with One chosen; left out for the rest
//   arrows        { across, upDown, keys: 'arrows' | 'wasd' }: the ones to show, or null
import { h } from './dom.js';

const PAD = [['across', 'left', '◀', 'Left', 'ArrowLeft', 'a'], ['across', 'right', '▶', 'Right', 'ArrowRight', 'd'], ['upDown', 'up', '▲', 'Up', 'ArrowUp', 'w'], ['upDown', 'down', '▼', 'Down', 'ArrowDown', 's']];
const NUDGE = 150; // milliseconds a press with no finger (a switch or a screen reader) counts as held

export function wireBehaviours(stage, spoken) {
  const { el, on } = stage;
  let shown = null; // which arrows are up
  const pad = h('div', { class: 'touch-arrows', role: 'group', 'aria-label': 'Move', hidden: true });
  stage.inner.after(pad);

  // A real key press, so events that listen for that key hear it too
  function arrow([, place, sign, label, key, letter]) {
    const name = shown.keys === 'wasd' ? letter : key;
    let down = false;
    const set = (now) => { if (now === down) return; down = now; b.classList.toggle('on', now); on.key?.(name, now); };
    const b = h('button', { type: 'button', class: 'arrow-' + place, 'aria-label': label, 'data-ab': 'arrow:' + place }, sign);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => set(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press isn't a menu
    b.addEventListener('click', (e) => { if (e.detail === 0) { set(true); setTimeout(() => set(false), NUDGE); } });
    return b;
  }
  function arrows(want) {
    if (JSON.stringify(want) === JSON.stringify(shown)) return;
    if (shown) on.keysReset?.(); // one that's under a finger goes away
    shown = want;
    pad.hidden = !want;
    pad.replaceChildren(...(want ? PAD.filter(([way]) => want[way]).map(arrow) : []));
  }

  // A Box, Text or Image that can be chosen is a button to the keyboard and a screen reader. A real Button is one already
  el.addEventListener('keydown', (e) => {
    const w = e.target;
    if (stage.pick || (e.key !== 'Enter' && e.key !== ' ') || !w.classList?.contains('choice')) return;
    e.preventDefault();
    if (!e.repeat) on.click?.(w.dataset.id);
  });
  function drawn() {
    for (const [id, n] of stage.nodes) {
      const { chosen, drag, name } = stage.items.get(id) || {}, can = chosen !== undefined, w = n.wrap;
      if (!can && !n.choice) continue;
      n.choice = can;
      w.classList.toggle('chosen', !!chosen);
      if (drag === 'move') continue; // dragging has its own way to pick it up with a key
      const button = n.inner.matches('button') ? n.inner : w;
      w.classList.toggle('choice', can && button === w);
      if (can) button.setAttribute('aria-pressed', String(chosen)); else button.removeAttribute('aria-pressed');
      if (button !== w) continue;
      if (can) { w.tabIndex = 0; w.setAttribute('role', 'button'); } else { w.removeAttribute('tabindex'); w.removeAttribute('role'); }
      if (can && !n.inner.textContent.trim()) w.setAttribute('aria-label', spoken(name ?? '')); else w.removeAttribute('aria-label');
    }
  }
  return { drawn, arrows, clear() { arrows(null); } };
}
