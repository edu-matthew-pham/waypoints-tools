// The Piano object's keys: two octaves, played by mouse, touch, or the keyboard (arrow keys move, Enter or Space plays).
// It only says which key went down or up, as { down: 60 } or { up: 60 }. runtime.js makes the sound, runs the events and
// says which keys are down and which are highlighted.
import { h } from './dom.js';
import { noteName, noteFull, PIANO_LOW, PIANO_HIGH } from '../core/instruments.js';

const NOTES = Array.from({ length: PIANO_HIGH - PIANO_LOW + 1 }, (_, i) => PIANO_LOW + i);
const isBlack = (note) => noteName(note).includes('#');
const WHITE = NOTES.filter((n) => !isBlack(n));
const spoken = (note) => noteFull(note).replace('#', ' sharp ');

export function makePiano(design) {
  const root = h('div', { class: 'piano', role: 'group', 'aria-label': 'Piano. Arrow keys move between the keys. Enter plays one' });
  root._keys = new Map(NOTES.map((n) => [n, h('button', { type: 'button', class: `pk ${isBlack(n) ? 'black' : 'white'}`, 'data-note': String(n), tabindex: !design && n === PIANO_LOW ? '0' : '-1',
    style: isBlack(n) ? `left:${((WHITE.indexOf(n - 1) + 1) / WHITE.length) * 100 - 2.5}%` : null })]));
  root.append(...root._keys.values());
  if (!design) wire(root);
  return root;
}

export function writePiano(root, p) {
  const down = p.keysDown || [], marked = p.marked || [], key = JSON.stringify([down, marked, p.noteNames]);
  if (root._drawn === key) return;
  root._drawn = key;
  for (const [n, el] of root._keys) {
    const hi = marked.includes(n);
    el.classList.toggle('dn', down.includes(n));
    el.classList.toggle('hi', hi);
    el.textContent = hi || (p.noteNames && !isBlack(n)) ? noteName(n) : '';
    el.setAttribute('aria-label', spoken(n) + (hi ? ', highlighted' : ''));
  }
}

function wire(root) {
  const send = (key) => { root._key = key; root.dispatchEvent(new Event('input', { bubbles: true })); };
  const noteOf = (el) => { const k = el?.closest?.('.pk'); return k && root.contains(k) ? Number(k.dataset.note) : null; };
  // each finger, or the mouse, plays the key it's on, so sliding along plays each key it crosses
  const pointers = new Map();
  const move = (id, note) => {
    const was = pointers.get(id);
    if (was === note) return;
    pointers.set(id, note);
    if (was !== null && ![...pointers.values()].includes(was)) send({ up: was });
    if (note !== null) send({ down: note });
  };
  root.addEventListener('pointerdown', (e) => {
    const note = noteOf(e.target);
    if (e.button !== 0 || note === null) return;
    try { root.setPointerCapture(e.pointerId); } catch { /* the pointer has already gone */ }
    pointers.set(e.pointerId, null);
    move(e.pointerId, note);
  });
  root.addEventListener('pointermove', (e) => { if (pointers.has(e.pointerId)) move(e.pointerId, noteOf(document.elementFromPoint(e.clientX, e.clientY))); });
  const end = (e) => { if (!pointers.has(e.pointerId)) return; move(e.pointerId, null); pointers.delete(e.pointerId); };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(type, end);

  let typed = null; // the note held with Enter or Space
  const letGo = () => { if (typed !== null) { const note = typed; typed = null; send({ up: note }); } };
  const go = (note) => {
    const el = root._keys.get(Math.max(PIANO_LOW, Math.min(PIANO_HIGH, note)));
    for (const k of root._keys.values()) k.tabIndex = k === el ? 0 : -1;
    el.focus();
  };
  // these keys are the Piano's while it has focus, so they don't also run the app's key events
  root.addEventListener('keydown', (e) => {
    const note = noteOf(e.target);
    if (note === null || e.ctrlKey || e.metaKey || e.altKey) return;
    const to = { ArrowRight: note + 1, ArrowUp: note + 1, ArrowLeft: note - 1, ArrowDown: note - 1, Home: PIANO_LOW, End: PIANO_HIGH }[e.key];
    if (to === undefined && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); e.stopPropagation();
    if (to !== undefined) { go(to); return; }
    if (typed === null) { typed = note; send({ down: note }); }
  });
  root.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); letGo(); } });
  root.addEventListener('focusout', letGo);
  root.addEventListener('focusin', (e) => { if (noteOf(e.target) !== null) for (const k of root._keys.values()) k.tabIndex = k === e.target ? 0 : -1; });
  // a screen reader's own click comes with no press or key: play the key for a moment
  root.addEventListener('click', (e) => {
    const note = noteOf(e.target);
    if (e.detail !== 0 || e.pointerType || note === null) return;
    send({ down: note });
    setTimeout(() => send({ up: note }), 400);
  });
}
