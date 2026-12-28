// Dragging while an app runs: the pointer, a tap and then a tap, and the keyboard. It says what the person did and where
// things are drawn; what that means is the runtime's (core/runtime.js, dragging), through stage.on.
//
// An item with drag: 'move' has the Draggable behaviour. One with drag: 'tell' only has events that listen for a drag.
import { h } from './dom.js';

const SLOP = 6; // a finger always moves a little: less than this is a tap
const STEP = 10; // one arrow key
const OWN_USE = 'input, select, textarea, audio, video, iframe, canvas'; // these need the pointer themselves
const ARROWS = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

export function wireDrag(stage, spoken) {
  const { el, on } = stage;
  const say = h('div', { class: 'sr-only', role: 'status', 'data-ab': 'drag-says' });
  stage.host.append(say);
  let press = null; // the pointer is down on something that can be dragged: { id, pointer, sx, sy, moving, … }
  let held = null; // picked up by a tap or a key, waiting for a place: { id, at (once arrow keys have moved it) }
  let swallow = false; // the browser sends a click after a drag: it isn't one

  const wrapOf = (id) => stage.nodes.get(id)?.wrap;
  const itemOf = (w) => stage.items.get(w?.dataset.id);
  // app pixels, whatever size the stage is shown at
  const point = (e) => toApp(e.clientX, e.clientY);
  function toApp(cx, cy) { const r = el.getBoundingClientRect(); return { x: (cx - r.left) / stage.scale - el.clientLeft, y: (cy - r.top) / stage.scale - el.clientTop }; }
  function rectOf(node) { const r = node.getBoundingClientRect(); return { ...toApp(r.left, r.top), w: r.width / stage.scale, h: r.height / stage.scale }; }
  const innerOf = (id) => { const body = stage.nodes.get(id)?.body; return body ? rectOf(body) : null; };
  const has = (r, p) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const fit = (id, p) => { const { w, h: tall } = stage.items.get(id).props; return { x: Math.max(0, Math.min(stage.size.w - w, p.x)), y: Math.max(0, Math.min(stage.size.h - tall, p.y)) }; };
  const middle = (id, at) => { const { w, h: tall } = stage.items.get(id).props; return { x: at.x + w / 2, y: at.y + tall / 2 }; };
  // the topmost place under a point
  const placeAt = (targets, p) => targets.filter((t) => wrapOf(t) && has(rectOf(wrapOf(t)), p))
    .sort((a, b) => (wrapOf(a).compareDocumentPosition(wrapOf(b)) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1))[0] ?? null;
  // what a tap or a press on this element would pick up: the nearest thing around it that can be dragged
  function grabbed(node) {
    if (node.closest(OWN_USE)) return null;
    for (let w = node.closest('.w'); w && el.contains(w); w = w.parentElement.closest('.w')) if (itemOf(w)?.drag) return itemOf(w);
    return null;
  }
  const nameOf = (id) => stage.nodes.get(id)?.inner.textContent.trim() || spoken(stage.items.get(id)?.name ?? '');
  const mark = (cls, ids) => { for (const [id, n] of stage.nodes) n.wrap.classList.toggle(cls, ids.includes(id)); };
  const landing = (id, onto) => ({ onto, rect: onto && rectOf(wrapOf(onto)), inner: onto && innerOf(onto) });
  // a short slide to where it lands, for things the behaviour moves (events that move things decide for themselves)
  function glide(id) { const w = wrapOf(id); if (!w) return; w.classList.add('drag-glide'); setTimeout(() => w.classList.remove('drag-glide'), 220); }

  // ---------- the mouse, a finger or a pen ----------
  el.addEventListener('pointerdown', (e) => {
    swallow = false;
    if (stage.pick || e.button !== 0 || !e.isPrimary) return;
    const p = point(e), it = grabbed(e.target);
    on.pointer?.(p.x, p.y);
    if (it) press = { id: it.id, tells: it.drag === 'tell', pointer: e.pointerId, sx: e.clientX, sy: e.clientY, p, moving: false };
  });
  el.addEventListener('pointermove', (e) => {
    const p = point(e);
    if (e.isPrimary) on.pointer?.(p.x, p.y);
    if (!press || e.pointerId !== press.pointer) return;
    if (!press.moving) {
      if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) < SLOP) return;
      const it = stage.items.get(press.id);
      if (!it) { press = null; return; }
      putDown();
      const r = rectOf(wrapOf(press.id));
      press.dx = Math.min(press.p.x - r.x, it.props.w); press.dy = Math.min(press.p.y - r.y, it.props.h); // one stretched by its container shrinks back
      if (!on.pickUp?.(press.id, { x: press.p.x - press.dx, y: press.p.y - press.dy })) { press = null; return; }
      press.moving = true;
      press.targets = on.dropTargets?.(press.id) || [];
      el.setPointerCapture(e.pointerId); // on the stage, as taking it out of a container moves its element
      wrapOf(press.id).classList.add('dragging');
    }
    if (!stage.items.has(press.id)) { stop(); return; } // an event took it away, or changed the screen
    const at = fit(press.id, { x: p.x - press.dx, y: p.y - press.dy });
    on.dragTo?.(press.id, at);
    press.over = placeAt(press.targets, press.tells ? p : middle(press.id, at));
    mark('drop-over', press.over ? [press.over] : []);
  });
  function stop() {
    const was = press;
    press = null;
    mark('drop-over', []); mark('dragging', []);
    return was;
  }
  const end = (e) => {
    if (!press || e.pointerId !== press.pointer) return;
    const { id, moving, over, tells } = stop();
    if (!moving) return;
    swallow = true;
    setTimeout(() => { swallow = false; }, 60);
    if (!stage.items.has(id)) return;
    if (!tells) glide(id);
    if (e.type === 'pointercancel') { on.cancelDrag?.(id); return; }
    const name = nameOf(id), where = over && nameOf(over);
    on.letGo?.(id, landing(id, over));
    if (!tells) say.textContent = where ? `${name} dropped on ${where}.` : `${name} let go.`;
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('dragstart', (e) => { if (grabbed(e.target)) e.preventDefault(); }); // a picture's own dragging

  // ---------- a tap, then a tap ----------
  function hold(id, byKey = false) {
    putDown();
    held = { id };
    const targets = on.dropTargets?.(id) || [], places = targets.map(nameOf).filter(Boolean), free = on.dropsAnywhere?.(id);
    decorate();
    const how = [targets.length && (byKey ? 'Press Tab to choose where it goes, then Enter.' : 'Tap where it goes.'), free && byKey && 'The arrow keys move it. Enter lets go.', byKey && 'Escape puts it back.'].filter(Boolean).join(' ');
    say.textContent = `${nameOf(id)} picked up. ${places.length && places.length < 6 ? `It can go on ${places.join(', ')}. ` : ''}${how}`;
    if (byKey && targets.length && !free) focusOn(targets[0]);
  }
  function putDown() {
    if (!held) return;
    const { id, at } = held;
    held = null;
    if (at) on.cancelDrag?.(id);
    decorate();
  }
  function drop(onto, byKey) {
    const { id, at } = held, name = nameOf(id), where = nameOf(onto);
    held = null;
    if (at) on.cancelDrag?.(id); // the arrow keys had lifted it: this is one whole drag of its own
    glide(id);
    on.dropOnto?.(id, onto, { from: rectOf(wrapOf(id)), rect: rectOf(wrapOf(onto)), inner: innerOf(onto) });
    decorate();
    say.textContent = `${name} dropped on ${where}.`;
    if (byKey) refocus = id;
  }
  function dropHere(id, at, byKey) {
    held = null;
    if (!byKey && !on.pickUp?.(id, rectOf(wrapOf(id)))) { decorate(); return; }
    glide(id);
    const to = fit(id, at), onto = placeAt(on.dropTargets?.(id) || [], middle(id, to));
    on.dragTo?.(id, to);
    on.letGo?.(id, landing(id, onto));
    decorate();
    say.textContent = onto ? `${nameOf(id)} dropped on ${nameOf(onto)}.` : `${nameOf(id)} let go.`;
    if (byKey) refocus = id;
  }
  // before the stage's own click: a tap that drops something isn't a click on the place
  el.addEventListener('click', (e) => {
    if (stage.pick) return;
    const eat = () => { e.stopImmediatePropagation(); e.preventDefault(); };
    if (swallow) { swallow = false; eat(); return; }
    const byKey = e.detail === 0, mine = grabbed(e.target), p = point(e); // Enter on a button is a click from nowhere
    if (held && mine?.id !== held.id) {
      const targets = on.dropTargets?.(held.id) || [];
      const onto = byKey ? targets.find((t) => wrapOf(t)?.contains(e.target)) : placeAt(targets, p);
      if (onto) { drop(onto, byKey); eat(); return; }
      if (!byKey && !mine && on.dropsAnywhere?.(held.id)) {
        const { w, h: tall } = stage.items.get(held.id).props;
        dropHere(held.id, { x: p.x - w / 2, y: p.y - tall / 2 }, false); eat(); return;
      }
    }
    if (held?.at && mine?.id === held.id) { dropHere(held.id, held.at, true); eat(); return; }
    if (mine?.drag === 'move' && held?.id !== mine.id) hold(mine.id, byKey);
    else if (!byKey || mine) putDown();
  }, true);

  // ---------- the keyboard ----------
  // Keys that pick up, move and drop don't reach the app's own key events.
  el.addEventListener('keydown', (e) => {
    if (stage.pick || e.ctrlKey || e.metaKey || e.altKey) return;
    const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    const go = e.key === 'Enter' || e.key === ' ';
    if (e.key === 'Escape' && press?.moving) { const { id } = stop(); on.cancelDrag?.(id); swallow = true; eat(); return; }
    const w = e.target.classList?.contains('w') ? e.target : null; // a button inside sends a click for Enter and Space
    if (!held) { if (go && w && itemOf(w)?.drag === 'move') { hold(w.dataset.id, true); if (itemOf(w).flipped !== undefined) on.click?.(w.dataset.id); eat(); } return; }
    const { id } = held, onHeld = wrapOf(id)?.contains(e.target);
    if (e.key === 'Escape') { putDown(); focusOn(id); say.textContent = `${nameOf(id)} put back.`; eat(); return; }
    if (!held.at && stage.items.get(id)?.keys && (ARROWS[e.key] || /^[wasd]$/i.test(e.key))) { putDown(); return; } // Moves with keys has it from here
    if (ARROWS[e.key] && onHeld && on.dropsAnywhere?.(id)) {
      if (!held.at) { const r = rectOf(wrapOf(id)); held.at = { x: r.x, y: r.y }; on.pickUp?.(id, held.at); }
      const [dx, dy] = ARROWS[e.key];
      held.at = fit(id, { x: held.at.x + dx, y: held.at.y + dy });
      on.dragTo?.(id, held.at);
      eat(); return;
    }
    if (ARROWS[e.key]) { eat(); return; }
    if (e.key === 'Tab') { // round the places and back to the held one, not through everything between them. Escape leaves
      const stops = [id, ...(on.dropTargets?.(id) || [])].filter(focusable), now = stops.findIndex((s) => focusable(s) === document.activeElement);
      if (stops.length > 1) { focusOn(stops[(now + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]); eat(); }
      return;
    }
    if (!go || !w) return;
    if (onHeld) { if (held.at) dropHere(id, held.at, true); else { putDown(); say.textContent = `${nameOf(id)} put down.`; } eat(); return; }
    if ((on.dropTargets?.(id) || []).includes(w.dataset.id)) { drop(w.dataset.id, true); eat(); }
  }, true);

  const focusable = (id) => { const n = stage.nodes.get(id); return n && (n.wrap.tabIndex >= 0 ? n.wrap : n.inner.matches('button') && !n.inner.disabled ? n.inner : null); };
  function focusOn(id) { focusable(id)?.focus({ preventScroll: false }); }

  // ---------- how it looks, after each draw ----------
  let refocus = null; // after a keyboard drop: back to the same thing, or the next one that can still be dragged
  function decorate() {
    if (held && stage.items.get(held.id)?.drag !== 'move') held = null; // gone, or an event turned it off
    const targets = held ? on.dropTargets?.(held.id) || [] : [];
    for (const [id, n] of stage.nodes) {
      const drag = stage.items.get(id)?.drag, w = n.wrap, moves = drag === 'move', place = targets.includes(id), mine = n.inner.matches('button');
      if (!drag && !place && !n.drags) continue;
      n.drags = !!drag || place;
      w.classList.toggle('can-drag', !!drag);
      w.classList.toggle('held', held?.id === id);
      w.classList.toggle('drop-ok', place);
      const stopFor = (moves || place) && !mine; // a Button is a stop for Tab already
      if (stopFor) w.tabIndex = 0; else w.removeAttribute('tabindex');
      const role = stopFor ? (n.body ? 'group' : 'button') : null;
      if (role) w.setAttribute('role', role); else w.removeAttribute('role');
      const target = mine ? n.inner : w;
      if (moves) target.setAttribute('aria-roledescription', 'draggable'); else target.removeAttribute('aria-roledescription');
      if (moves && role !== 'group') target.setAttribute('aria-pressed', String(held?.id === id)); else target.removeAttribute('aria-pressed');
      if (stopFor && (n.body || !n.inner.textContent.trim())) w.setAttribute('aria-label', spoken(stage.items.get(id).name ?? '')); else w.removeAttribute('aria-label');
    }
  }
  return {
    drawn() {
      decorate();
      if (refocus) {
        const id = refocus; refocus = null;
        const next = stage.items.get(id)?.drag === 'move' ? id : [...stage.items.values()].find((i) => i.drag === 'move' && i.props.visible !== false)?.id;
        if (next) focusOn(next); else el.focus({ preventScroll: true });
      }
    },
    putDown,
    clear() { press = null; held = null; refocus = null; swallow = false; say.textContent = ''; },
  };
}
