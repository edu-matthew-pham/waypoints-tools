// The Embed bridge (ROADMAP §13, phase 2): an Embed's page and the app's events pass named values to each other.
//
//   page -> app:  parent.postMessage({ name: 'period', value: 1.42 }, '*')
//                 runs "Sim sends period"; Sim.period is the latest value
//   app -> page:  "Send gravity = 5 to Sim" posts { name: 'gravity', value: 5 } to the page's window
//
// An Embed lists the names it sends and the names it listens for (Properties), so the event sheet can offer them,
// expressions can check Sim.period, and the copyable prompt can tell an AI chat what to make.
// Messages are data, never code: a name (a short identifier the Embed lists) and one plain value (text, a number,
// true or false). Anything else is dropped. Which window a message came from is the renderer's check (ui/stage.js).

export const MAX_TEXT = 1000;
const NAME = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;
// an Embed's own property names, which a message can't use
export const RESERVED = new Set(['text', 'x', 'y', 'w', 'h', 'visible', 'page', 'sends', 'listens']); // PROP_NAMES (project.js) and the Embed's own

// "period, angle" -> ['period', 'angle']: names only, no repeats, none of the Embed's own property names
export function messageNames(s) {
  const out = [];
  for (const n of String(s ?? '').split(/[\s,;]+/)) if (NAME.test(n) && !RESERVED.has(n) && !out.includes(n)) out.push(n);
  return out;
}
// the words in a names box that can't be used, to say so in Properties
export function badNames(s) {
  return String(s ?? '').split(/[\s,;]+/).filter((n) => n && (!NAME.test(n) || RESERVED.has(n)));
}

// one plain value, or undefined if it isn't one
export function plainValue(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return v.length <= MAX_TEXT ? v : undefined;
  return undefined;
}

// A message from a page, checked: { name, value } or null. Only names the Embed lists in Sends are let through.
export function readMessage(data, sends) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const { name } = data;
  if (typeof name !== 'string' || !NAME.test(name) || !messageNames(sends).includes(name)) return null;
  const value = plainValue(data.value);
  return value === undefined ? null : { name, value };
}

// The copyable prompt for an AI chat: one self-contained HTML file that talks to App Builder by these messages.
export function embedPrompt({ what = '', sends = '', listens = '' } = {}) {
  const out = messageNames(sends), inn = messageNames(listens);
  const lines = [
    `Make ${what.trim() ? what.trim() : 'an interactive simulation'} as ONE self-contained HTML file: all scripts and styles inside it, no other files. If you need a library, load it from a CDN link. It will be shown inside an app, in a box about 480 by 320 pixels, so make it fit and resize with the box.`,
    'It runs in a sandboxed iframe: do not use localStorage, cookies, pop-up windows or alert().',
  ];
  if (out.length) {
    lines.push('', 'Tell the app about these values by posting a message to the page around it, whenever one changes (and once at the start):');
    for (const n of out) lines.push(`  parent.postMessage({ name: '${n}', value: /* ${n}: a number or short text */ }, '*');`);
  }
  if (inn.length) {
    lines.push('', 'The app may send these to it; listen for them and update the simulation:');
    lines.push("  window.addEventListener('message', (e) => { const { name, value } = e.data || {}; /* ... */ });");
    for (const n of inn) lines.push(`  name '${n}': value is a number or short text`);
  }
  if (out.length || inn.length) lines.push('', 'Each message is { name, value } with one plain value: a number, short text, true or false. Use exactly these names.');
  lines.push('', 'Reply with the whole HTML file only.');
  return lines.join('\n');
}

// Starter HTML templates for students writing their own small Embed module in App Builder (Phase 3).
export function embedStarterHtml({ sends = '', listens = '', kind = 'bridge' } = {}) {
  const out = messageNames(sends), inn = messageNames(listens);
  if (kind === 'synth') {
    return `<!doctype html>
<meta charset="utf-8">
<style>body{margin:0;font:14px system-ui;padding:12px;background:#161822;color:#f1f5f9}</style>
<p id="info">Mini Web Audio Synth (send playNote = 60 or wave = "triangle")</p>
<script>
let ctx = null, wave = 'triangle';
const freq = (n) => 440 * Math.pow(2, (n - 69) / 12);
function playNote(n) {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = wave; o.frequency.value = freq(Number(n) || 60);
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.48);
  document.getElementById('info').textContent = 'Played note ' + n + ' (' + wave + ')';
}
window.addEventListener('message', (e) => {
  const { name, value } = e.data || {};
  if (name === 'playNote') playNote(value);
  if (name === 'wave') wave = String(value);
});
</script>`;
  }
  if (kind === 'canvas') {
    return `<!doctype html>
<meta charset="utf-8">
<style>html,body,canvas{margin:0;width:100%;height:100%;display:block;background:#111827}</style>
<canvas id="c"></canvas>
<script>
const c = document.getElementById('c'), g = c.getContext('2d');
let colour = '#38bdf8', x = 0.5, y = 0.5;
function draw() {
  c.width = c.clientWidth || 300; c.height = c.clientHeight || 200;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = colour;
  g.beginPath(); g.arc(x * c.width, y * c.height, 26, 0, Math.PI * 2); g.fill();
}
c.addEventListener('pointerdown', (e) => {
  const r = c.getBoundingClientRect();
  x = (e.clientX - r.left) / r.width; y = (e.clientY - r.top) / r.height;
  draw();
  parent.postMessage({ name: '${out[0] || 'x'}', value: Math.round(x * 100) }, '*');
});
window.addEventListener('message', (e) => {
  const { name, value } = e.data || {};
  if (name === '${inn[0] || 'colour'}') { colour = String(value); draw(); }
});
window.addEventListener('resize', draw);
draw();
</script>`;
  }
  const sendName = out[0] || 'value';
  const listenCases = inn.length
    ? inn.map((n) => `  if (name === '${n}') out.textContent = '${n} = ' + value;`).join('\n')
    : `  out.textContent = name + ' = ' + value;`;
  return `<!doctype html>
<meta charset="utf-8">
<style>body{margin:0;padding:14px;font:15px system-ui;display:flex;flex-direction:column;gap:10px}button{padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;cursor:pointer}</style>
<button id="btn">Send ${sendName}</button>
<div id="out">Waiting for messages…</div>
<script>
let count = 0;
const out = document.getElementById('out');
document.getElementById('btn').onclick = () => {
  count++;
  parent.postMessage({ name: '${sendName}', value: count }, '*');
};
window.addEventListener('message', (e) => {
  const { name, value } = e.data || {};
${listenCases}
});
</script>`;
}
