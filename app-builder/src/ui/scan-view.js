// QR codes: a QR code drawn as one shape, and a Scanner that reads QR codes and barcodes with the camera, from a picture,
// or typed. A hand-held barcode reader types what it reads and presses Enter, so the box is the way in for one of those.
import qrcode from 'qrcode-generator';
import { h } from './dom.js';
import { scanFile } from './scan-file.js';

const NS = 'http://www.w3.org/2000/svg';
// { n: squares along a side, path } for some words, or null when they're too long for a code (about 2,900 letters)
export function qrShape(words) {
  const bytes = new TextEncoder().encode(words), q = (() => {
    const was = qrcode.stringToBytes;
    qrcode.stringToBytes = () => [...bytes]; // letters such as é, as phones expect
    try { for (const level of ['M', 'L']) { try { const c = qrcode(0, level); c.addData(words, 'Byte'); c.make(); return c; } catch { /* too long for this level */ } } return null; } finally { qrcode.stringToBytes = was; }
  })();
  if (!q) return null;
  const n = q.getModuleCount(); let path = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!q.isDark(y, x)) continue;
    const from = x; while (x + 1 < n && q.isDark(y, x + 1)) x++;
    path += `M${from} ${y}h${x - from + 1}v1h-${x - from + 1}z`;
  }
  return { n, path };
}

export const qrUi = {
  make: () => h('div', { class: 'qrc' }),
  write: (el, p) => {
    const words = String(p.text ?? '').trim();
    if (el._words === words) return;
    el._words = words;
    const shape = words && qrShape(words);
    if (!shape) { el.replaceChildren(h('span', {}, words ? 'Too many words for a QR code' : 'No code yet')); return; }
    const svg = document.createElementNS(NS, 'svg'), dark = document.createElementNS(NS, 'path');
    for (const [k, v] of Object.entries({ viewBox: `-4 -4 ${shape.n + 8} ${shape.n + 8}`, role: 'img', 'aria-label': `QR code: ${words.length > 120 ? words.slice(0, 120) + '…' : words}`, 'shape-rendering': 'crispEdges' })) svg.setAttribute(k, v);
    dark.setAttribute('d', shape.path);
    svg.append(dark);
    el.replaceChildren(svg);
  },
};

const AGAIN = 1500, WIDE = 800; // milliseconds a code has to be away before it counts again; pixels across the picture looked at

export const scannerUi = ({ report, media, openCamera, drawnTo }) => ({
  make: (design) => {
    const el = h('div', { class: 'scn' }), msg = h('div', { class: 'scn-msg', role: 'status' }), view = h('div', { class: 'scn-view' }, h('div', { class: 'scn-aim', 'aria-hidden': 'true' }), msg);
    const off = design ? true : null, box = h('input', { type: 'text', 'aria-label': 'Type the code', placeholder: 'Or type the code', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', disabled: off });
    const stop = h('button', { type: 'button', class: 'scn-stop', hidden: true }, 'Stop camera');
    const form = h('div', { class: 'scn-type' }, box, h('button', { type: 'button', disabled: off, onclick: () => typed() }, 'OK'), h('button', { type: 'button', disabled: off, 'aria-label': 'Choose a picture of a code', title: 'Choose a picture of a code', onclick: () => choose(el, say) }, '\u{1F5BC}'));
    const start = h('button', { type: 'button', class: 'scn-start', disabled: off }, '📷 Scan a code');
    view.append(start, stop); el.append(view, form);
    const say = (t) => { if (msg.textContent !== t) msg.textContent = t; };
    Object.assign(el, { _view: view, _msg: msg, _start: start, _stop: stop, _say: say, _design: design, _drawn: drawnTo, _report: report, _last: { code: '', at: 0 } });
    if (design) return el;
    const typed = () => { const code = box.value.trim(); if (!code) { box.focus(); return; } box.value = ''; found(el, code, report); };
    // what's typed here isn't a change to the app until OK or Enter
    box.addEventListener('input', (e) => e.stopPropagation());
    box.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); typed(); });
    start.addEventListener('click', () => go(el));
    stop.addEventListener('click', () => { close(el); say(''); report(el, { ready: false }); });

    async function go(el) {
      if (el._stream || el._starting) return;
      if (!media.camera()) { say('The camera is off for this app. Type the code, or choose a picture of it.'); return; }
      el._starting = true; start.hidden = true;
      say('Starting the camera… (the browser may ask first)');
      const { stream, problem } = await openCamera();
      el._starting = false;
      if (!stream || !el.isConnected) { stream?.getTracks().forEach((t) => t.stop()); start.hidden = false; say(problem || ''); return; }
      el._stream = stream;
      const v = el._v = h('video', { playsinline: '', muted: '', autoplay: '' });
      v.muted = true; v.srcObject = stream; view.prepend(v);
      await v.play().catch(() => {});
      stop.hidden = false; el.classList.add('live');
      say('Hold a code in the square');
      report(el, { ready: true });
      try { await ready(el); } catch { close(el); say('The scanner couldn’t load. Check the internet, or type the code.'); report(el, { ready: false }); return; }
      look(el);
    }
    // one look at a time: the next starts when this one is done
    async function look(el) {
      const v = el._v;
      if (!el._stream) return;
      if (!el.isConnected || !el.offsetParent) { close(el); return; } // hidden: the camera isn't left on
      if (v.videoWidth) {
        const s = Math.min(1, WIDE / v.videoWidth), c = (el._c ||= document.createElement('canvas'));
        c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(v, 0, 0, c.width, c.height);
        const { code, kind } = await read(el, g.getImageData(0, 0, c.width, c.height)), now = Date.now(), last = el._last;
        if (!el._stream) return;
        // a barcode has little in it to say it was misread, so it has to be read the same way twice
        const sure = code && (kind === 'qr' || code === el._maybe);
        el._maybe = code || el._maybe;
        if (sure) {
          const fresh = code !== last.code || now - last.at > AGAIN;
          el._last = { code, at: now };
          if (fresh) found(el, code, report);
        }
      }
      el._next = setTimeout(() => look(el), 90);
    }
    return el;
  },
  write: (el, p) => { if (el._design) el._say(''); else if (!el._stream && !el._starting && !media.camera() && !el._msg.textContent) el._say('The camera is off for this app. Type the code, or choose a picture of it.'); el._start.hidden = !!el._stream || !!el._starting || (!el._design && !media.camera()); },
  read: (t) => (t.classList?.contains('scn') ? t._value : undefined),
  destroy: close,
});

function found(el, code, report) {
  el._say(`Read ${code.length > 60 ? code.slice(0, 60) + '…' : code}`);
  el.classList.remove('got'); void el.offsetWidth; el.classList.add('got');
  try { navigator.vibrate?.(50); } catch { /* not on this device */ }
  report(el, { code });
}
function close(el) {
  clearTimeout(el._next);
  el._stream?.getTracks().forEach((t) => t.stop()); el._stream = null;
  el._v?.remove(); el._v = null;
  el._worker?.terminate(); el._worker = null;
  el.classList.remove('live');
  if (el._stop) { el._stop.hidden = true; el._start.hidden = false; }
}
async function ready(el) {
  if (el._worker) return;
  const url = URL.createObjectURL(new Blob([await scanFile()], { type: 'text/javascript' }));
  el._worker = new Worker(url);
  // not straight away: Safari fetches it a moment later, and found nothing there, so no code was ever read (29 Dec 2026)
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function read(el, { width, height, data }) {
  return new Promise((ok) => {
    const w = el._worker, nothing = () => ok({ code: '', kind: '' });
    if (!w) { nothing(); return; }
    w.onmessage = (e) => ok(e.data); w.onerror = nothing;
    w.postMessage({ w: width, h: height, data }, [data.buffer]);
  });
}
// a picture of a code, from the device
function choose(el, say) {
  const input = h('input', { type: 'file', accept: 'image/*' });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file), had = !!el._stream;
    say('Looking…');
    try {
      await ready(el);
      const { code } = await (async () => { // big first, then smaller: a code that fills a sharp photo reads better small
        for (const most of [1600, 700]) { const c = await el._drawn(url, most), got = await read(el, c.getContext('2d').getImageData(0, 0, c.width, c.height)); if (got.code) return got; }
        return { code: '' };
      })();
      if (code) found(el, code, el._report); else say('No code was found in that picture. Try one that’s closer and sharper.');
    } catch { say('That picture couldn’t be read. Try another, or type the code.'); }
    URL.revokeObjectURL(url);
    if (!had) { el._worker?.terminate(); el._worker = null; }
  });
  input.click();
}
