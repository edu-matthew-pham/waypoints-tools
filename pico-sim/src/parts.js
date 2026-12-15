// The parts wired to the pretend Pico. A layout is a list of parts, so a new layout (a second keypad, say) is a new
// entry, not new code. Part types:
//   { type: 'buttons', pins: [2, ...], keys: 'asdf…' }          each button joins its pin to ground (read with a pull-up)
//   { type: 'keypad', rows: [2..5], cols: [6..9], keys: '…' }   a key joins its row and column (keypad.KeyMatrix numbers
//                                                                 keys row by row, from 0)
//   { type: 'stick', x: 26, y: 27, press: 16 }                  joystick on two ADC pins, its press switch on a pin
// 'buttons' and 'keypad' match the midi board's pretend profiles (playground-board/widgets/midi.js), computer keys too.
// Arrow keys move the stick while it has focus; Space or Enter on a focused control presses it.

const STICK = { type: 'stick', x: 26, y: 27, press: 16 };
const PEDAL = { type: 'pedal', pin: 10 };
export const LAYOUTS = {
  buttons: { label: '8 buttons (GP2–GP9)', parts: [{ type: 'buttons', pins: [2, 3, 4, 5, 6, 7, 8, 9], keys: 'asdfghjk' }, STICK, PEDAL] },
  keypad: { label: '4×4 keypad (GP2–GP9)', parts: [{ type: 'keypad', rows: [2, 3, 4, 5], cols: [6, 7, 8, 9], keys: '1234qwerasdfzxcv' }, STICK, PEDAL] },
};
const STORE = 'wp-picosim:parts';
const ADC_PINS = [26, 27, 28, 29];   // GP26 is ADC channel 0, and so on

export function mountParts(root, send) {
  let layout = pick();
  let release = [];                    // one function per drawn part: lets go of everything it holds

  root.innerHTML = '';
  const bar = el('div', 'parts-bar');
  const choose = el('select'); choose.setAttribute('aria-label', 'Parts on the pretend Pico');
  for (const [id, l] of Object.entries(LAYOUTS)) choose.append(new Option(l.label, id, false, id === layout));
  choose.addEventListener('change', () => { releaseAll(); layout = choose.value; remember(layout); draw(); });
  bar.append(choose);
  const row = el('div', 'parts-row'), hint = el('p', 'parts-hint');
  root.append(bar, row, hint);

  let keyMap = new Map();              // computer key -> { down, up }
  function draw() {
    row.innerHTML = ''; keyMap = new Map(); release = [];
    const parts = LAYOUTS[layout].parts;
    send({ wire: parts });
    const hints = [];
    parts.forEach((p, n) => {
      if (p.type === 'buttons') { row.append(buttonsPart(p)); hints.push(`Computer keys ${spaced(p.keys)} press the buttons.`); }
      else if (p.type === 'keypad') { row.append(keypadPart(p, n)); hints.push(`Computer keys ${p.keys.toUpperCase().match(/.{1,4}/g).join(' / ')} press the keypad rows.`); }
      else if (p.type === 'stick') { row.append(stickPart(p)); hints.push(`Drag the stick or use the arrow keys on it; hold Press for GP${p.press}.`); }
      else if (p.type === 'pedal') { row.append(pedalPart(p)); hints.push(`Hold Pedal for GP${p.pin} (sustain or kick).`); }
    });
    hint.textContent = hints.join(' ');
  }

  // ---- Buttons and keypads ----
  function grid(cls, cells) {
    const g = el('div', 'parts-grid ' + cls); const held = new Set();
    cells.forEach((c, i) => {
      const b = el('button', 'part', el('b', '', (c.key || '').toUpperCase()), el('small', '', c.name));
      b.title = c.title + (c.key ? ` (computer key ${c.key.toUpperCase()})` : ''); b.setAttribute('aria-label', c.title);
      const down = () => { if (held.has(i)) return; held.add(i); b.classList.add('down'); send(c.msg(true)); };
      const up = () => { if (!held.has(i)) return; held.delete(i); b.classList.remove('down'); send(c.msg(false)); };
      hold(b, down, up);
      if (c.key) keyMap.set(c.key, { down, up });
      release.push(up);
      g.append(b);
    });
    return g;
  }
  const buttonsPart = (p) => grid('buttons', p.pins.map((pin, i) => ({
    key: p.keys?.[i], name: 'GP' + pin, title: 'Button on GP' + pin, msg: (down) => ({ button: pin, down }),
  })));
  const keypadPart = (p, part) => grid('keypad', p.rows.flatMap((r, ri) => p.cols.map((c, ci) => {
    const i = ri * p.cols.length + ci;
    return { key: p.keys?.[i], name: 'key ' + i, title: `Key ${i}: row ${ri + 1} (GP${r}), column ${ci + 1} (GP${c})`, msg: (down) => ({ key: [part, ri, ci], down }) };
  })));

  // ---- Joystick and its press ----
  function stickPart(p) {
    const box = el('div', 'parts-stick'), stick = el('div', 'stick'), knob = el('div', 'knob');
    stick.append(knob); stick.tabIndex = 0;
    stick.setAttribute('role', 'slider'); stick.setAttribute('aria-label', `Joystick: X on GP${p.x}, Y on GP${p.y} (arrow keys move it)`);
    const chX = ADC_PINS.indexOf(p.x), chY = ADC_PINS.indexOf(p.y);
    let sx = 0, sy = 0;
    const adc = (v) => Math.round(2048 + v * 2047);
    function move(x, y) {
      if (x === sx && y === sy) return;
      sx = x; sy = y;
      knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
      stick.setAttribute('aria-valuetext', `X ${Math.round(x * 100)}%, Y ${Math.round(-y * 100)}%`);
      send({ adc: [chX, adc(x)] }); send({ adc: [chY, adc(y)] });
    }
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
    send({ adc: [chX, 2048] }); send({ adc: [chY, 2048] });

    const pressB = el('button', 'part press', el('b', '', 'Press'), el('small', '', 'GP' + p.press));
    pressB.title = `The stick's press switch on GP${p.press}`;
    let pressed = false;
    const set = (down) => { if (pressed === down) return; pressed = down; pressB.classList.toggle('down', down); send({ button: p.press, down }); };
    hold(pressB, () => set(true), () => set(false));
    release.push(() => set(false), home);
    box.append(stick, pressB);
    return box;
  }

  // ---- Foot pedal (a momentary switch on a pin, e.g. GP10 for sustain or kick) ----
  function pedalPart(p) {
    const b = el('button', 'part press', el('b', '', 'Pedal'), el('small', '', 'GP' + p.pin));
    b.title = `Foot pedal switch on GP${p.pin}`;
    b.setAttribute('aria-label', `Pedal on GP${p.pin}`);
    let pressed = false;
    const set = (down) => { if (pressed === down) return; pressed = down; b.classList.toggle('down', down); send({ button: p.pin, down }); };
    hold(b, () => set(true), () => set(false));
    release.push(() => set(false));
    return b;
  }

  function releaseAll() { for (const r of release) r(); }

  // ---- Computer keys (not while typing code or into the console) ----
  const onKey = (e) => {
    if (e.target.closest?.('input, textarea, select, .stick') || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = keyMap.get(e.key.toLowerCase());
    if (!k) return;
    e.preventDefault();
    if (e.type === 'keydown') { if (!e.repeat) k.down(); } else k.up();
  };
  document.addEventListener('keydown', onKey); document.addEventListener('keyup', onKey);
  window.addEventListener('blur', releaseAll);

  draw();
  return { layout: () => layout, parts: () => LAYOUTS[layout].parts, releaseAll };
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
const spaced = (s) => s.toUpperCase().split('').join(' ');
function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }
