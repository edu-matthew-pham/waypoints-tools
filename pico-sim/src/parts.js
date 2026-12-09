// The parts wired to the pretend Pico, matching the midi board's pretend profiles (playground-board/widgets/midi.js):
//   buttons: 8 buttons on GP2–GP9 (each joins its pin to ground; read with a pull-up)
//   keypad:  a 4×4 keypad, rows GP2–GP5, columns GP6–GP9 (keypad.KeyMatrix numbers keys row by row)
// plus, on both, the joystick (X on GP26, Y on GP27) and its press on GP16.
// Same computer keys as the board: A S D F G H J K for the buttons; 1234 / QWER / ASDF / ZXCV for the keypad rows.
// Arrow keys move the stick while it has focus; Space or Enter on a focused control presses it.

export const LAYOUTS = {
  buttons: { label: '8 buttons (GP2–GP9)', keyboard: 'asdfghjk' },
  keypad: { label: '4×4 keypad (GP2–GP9)', keyboard: '1234qwerasdfzxcv' },
};
const STORE = 'wp-picosim:parts';

export function mountParts(root, send) {
  let layout = pick();
  const held = new Map();      // control index -> true while pressed (pointer or key)

  root.innerHTML = '';
  const bar = el('div', 'parts-bar');
  const choose = el('select'); choose.setAttribute('aria-label', 'Parts on the pretend Pico');
  for (const [id, l] of Object.entries(LAYOUTS)) choose.append(new Option(l.label, id, false, id === layout));
  choose.addEventListener('change', () => { releaseAll(); layout = choose.value; remember(layout); draw(); });
  bar.append(choose);
  const grid = el('div', 'parts-grid');
  const stickBox = el('div', 'parts-stick');
  const hint = el('p', 'parts-hint');
  root.append(bar, el('div', 'parts-row', grid, stickBox), hint);

  // ---- Buttons or keys ----
  let controls = [];
  function draw() {
    grid.innerHTML = ''; grid.className = 'parts-grid ' + layout;
    const keys = LAYOUTS[layout].keyboard;
    controls = [];
    const n = layout === 'keypad' ? 16 : 8;
    for (let i = 0; i < n; i++) {
      const b = el('button', 'part');
      const name = layout === 'keypad' ? 'key ' + i : 'GP' + (i + 2);
      const title = layout === 'keypad' ? `Key ${i}: row ${Math.floor(i / 4) + 1} (GP${Math.floor(i / 4) + 2}), column ${i % 4 + 1} (GP${i % 4 + 6})` : `Button on GP${i + 2}`;
      b.append(el('b', '', keys[i].toUpperCase()), el('small', '', name));
      b.title = title + ` (computer key ${keys[i].toUpperCase()})`; b.setAttribute('aria-label', title);
      hold(b, () => press(i, true), () => press(i, false));
      grid.append(b); controls.push(b);
    }
    hint.textContent = (layout === 'keypad' ? 'Computer keys 1234 / QWER / ASDF / ZXCV press the keypad rows.' : 'Computer keys A S D F G H J K press the buttons.')
      + ' Drag the stick or use the arrow keys on it; hold Press for GP16.';
  }
  function press(i, down) {
    if (!!held.get(i) === down) return;
    held.set(i, down); controls[i]?.classList.toggle('down', down);
    send(layout === 'keypad' ? { key: [Math.floor(i / 4), i % 4], down } : { button: 'GP' + (i + 2), down });
  }
  function releaseAll() { for (const [i, d] of held) if (d) press(i, false); held.clear(); pressBtn(false); }

  // ---- Joystick and its press ----
  const stick = el('div', 'stick'), knob = el('div', 'knob');
  stick.append(knob); stick.tabIndex = 0;
  stick.setAttribute('role', 'slider'); stick.setAttribute('aria-label', 'Joystick: X on GP26, Y on GP27 (arrow keys move it)');
  const pressB = el('button', 'part press', el('b', '', 'Press'), el('small', '', 'GP16'));
  pressB.title = 'The stick\'s press switch on GP16';
  stickBox.append(stick, pressB);
  let sx = 0, sy = 0;
  function move(x, y) {
    if (x === sx && y === sy) return;
    sx = x; sy = y;
    knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    stick.setAttribute('aria-valuetext', `X ${Math.round(x * 100)}%, Y ${Math.round(-y * 100)}%`);
    send({ adc: [0, adc(x)] }); send({ adc: [1, adc(y)] });
  }
  const adc = (v) => Math.round(2048 + v * 2047);
  function at(e) {
    const r = stick.getBoundingClientRect();
    let x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1;
    const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    move(x, y);
  }
  stick.addEventListener('pointerdown', (e) => { try { stick.setPointerCapture(e.pointerId); } catch { /* synthetic */ } stick.dataset.drag = '1'; at(e); });
  stick.addEventListener('pointermove', (e) => { if (stick.dataset.drag) at(e); });
  const home = () => { delete stick.dataset.drag; move(0, 0); };
  stick.addEventListener('pointerup', home); stick.addEventListener('pointercancel', home);
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  stick.addEventListener('keydown', (e) => { const k = arrows[e.key]; if (!k) return; e.preventDefault(); move(k[0] || sx, k[1] || sy); });
  stick.addEventListener('keyup', (e) => { const k = arrows[e.key]; if (!k) return; move(k[0] ? 0 : sx, k[1] ? 0 : sy); });
  stick.addEventListener('blur', () => move(0, 0));
  let pressed = false;
  function pressBtn(down) { if (pressed === down) return; pressed = down; pressB.classList.toggle('down', down); send({ button: 'GP16', down }); }
  hold(pressB, () => pressBtn(true), () => pressBtn(false));

  // ---- Computer keys (not while typing code or into the console) ----
  const onKey = (e) => {
    if (e.target.closest?.('input, textarea, select, .stick') || e.ctrlKey || e.metaKey || e.altKey) return;
    const i = LAYOUTS[layout].keyboard.indexOf(e.key.toLowerCase());
    if (i < 0) return;
    e.preventDefault();
    if (e.type === 'keydown') { if (!e.repeat) press(i, true); } else press(i, false);
  };
  document.addEventListener('keydown', onKey); document.addEventListener('keyup', onKey);
  window.addEventListener('blur', releaseAll);

  draw();
  return { layout: () => layout, releaseAll };
}

// A control held by pointer (mouse, touch, pen) or by Space/Enter while focused.
function hold(b, down, up) {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic */ } down(); });
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } });
  b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') up(); });
  b.addEventListener('blur', up);
}

function pick() {
  const q = new URLSearchParams(location.search).get('parts');
  if (q && LAYOUTS[q]) return q;
  try { const s = localStorage.getItem(STORE); if (s && LAYOUTS[s]) return s; } catch { /* storage off */ }
  return 'buttons';
}
function remember(v) { try { localStorage.setItem(STORE, v); } catch { /* storage off */ } }
function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }
