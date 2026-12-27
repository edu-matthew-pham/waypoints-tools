// h('button', { class: 'x', onclick: fn, disabled: false }, 'text', child) -> element. Text is always text, never HTML.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((k) => k != null && k !== false));
  return el;
}

// Double-tapping on a touch screen: WebKit doesn't fire dblclick from touch taps, so watch two close touch clicks.
// Timed by when each tap happened (timeStamp), not when the page got to it: on a slow device the first tap's work can hold up the second.
export function onDoubleTap(el, fn) {
  let touchAt = 0, last = null;
  el.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch' && e.isPrimary) touchAt = e.timeStamp; });
  el.addEventListener('click', (e) => {
    const now = e.timeStamp;
    if (now - touchAt > 150) { last = null; return; }
    if (last && now - last.t < 400 && Math.hypot(e.clientX - last.x, e.clientY - last.y) <= 30) {
      last = null; fn(e);
    } else last = { t: now, x: e.clientX, y: e.clientY };
  });
}

// Put the hidden file box in the page before opening it (iPadOS Safari can drop change on a detached one), then tidy it away.
export function pickFile(accept, onFile, { multiple = false } = {}) { // multiple: onFile gets a list
  document.querySelector('input[data-file-picker]')?.remove();
  const input = h('input', { type: 'file', accept, multiple, 'data-file-picker': '', hidden: true, style: 'display:none', tabindex: '-1', 'aria-hidden': 'true' });
  const clean = () => input.remove();
  input.addEventListener('change', () => { const all = [...input.files]; clean(); if (all.length) onFile(multiple ? all : all[0]); }, { once: true });
  input.addEventListener('cancel', clean, { once: true });
  document.body.append(input);
  input.click();
}
