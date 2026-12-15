// Builds index.html: one page with style.css, the app and the worker inlined (esbuild), plus lib/ as text.
// The CircuitPython firmware stays a separate file in firmware/ (named in firmware/firmware.json).
//   cd pico-sim && npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, here), 'utf8');
const bundle = async (entry, define = {}) => (await build({
  entryPoints: [fileURLToPath(new URL(entry, here))], bundle: true, minify: true, format: 'iife', write: false,
  target: 'es2022', legalComments: 'none', define,
})).outputFiles[0].text.trimEnd();

// lib/<package>/*.py, as { 'adafruit_midi/note_on.py': '...' }
const lib = {};
for (const pkg of readdirSync(new URL('lib/', here))) {
  if (!statSync(new URL(`lib/${pkg}`, here)).isDirectory()) continue;
  for (const f of readdirSync(new URL(`lib/${pkg}/`, here)).filter((f) => f.endsWith('.py')).sort()) lib[`${pkg}/${f}`] = read(`lib/${pkg}/${f}`);
}
const firmware = JSON.parse(read('firmware/firmware.json'));
const worker = await bundle('src/worker.js');
const app = await bundle('src/app.js', { WORKER_SRC: JSON.stringify(worker), LIB_FILES: JSON.stringify(lib), FIRMWARE: JSON.stringify(firmware) });
const js = app.replace(/<script/gi, '<\\x73cript').replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pico simulator (prototype)</title>
<style>${read('src/style.css')}</style>
</head>
<body>
<header>
  <h1>Pico simulator <small>(prototype)</small></h1>
  <span class="fw" id="fw"></span>
  <button class="primary" id="run" title="Run (Ctrl+Enter)">▶ Run</button>
  <button id="stop" disabled>■ Stop</button>
  <button id="reset" title="Put the starting program back">↺ Reset</button>
  <span id="status">Write code.py, then press Run.</span>
  <span class="spacer"></span>
  <button id="sound" title="The simulator's own sound (a simple synth; drums on channel 10)"></button>
</header>
<main>
  <section class="panel"><h2>code.py</h2><textarea id="code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="code.py"></textarea><p id="also" class="also"></p></section>
  <div class="side">
    <section class="panel"><h2>Pretend Pico</h2>
      <div class="pico"><div class="board" title="Raspberry Pi Pico"><span id="led" title="Onboard LED (board.LED)"></span></div><span id="speed">Not running.</span></div>
      <div id="parts" class="parts"></div>
    </section>
    <section class="panel midi"><h2>MIDI out</h2><ul id="midi"></ul></section>
    <section class="panel console"><h2>Serial console</h2><pre id="serial" aria-live="polite"></pre>
      <input id="typed" placeholder="Type into the console (the REPL) and press Enter" aria-label="Type into the serial console"></section>
  </div>
</main>
<script>${js}
</script>
</body>
</html>
`;
if ((html.match(/<script/gi) || []).length !== 1 || (html.match(/<\/script/gi) || []).length !== 1) throw new Error('index.html must have exactly one <script> element');
writeFileSync(new URL('index.html', here), html);
console.log(`index.html: ${(html.length / 1024).toFixed(0)} KB (worker ${(worker.length / 1024).toFixed(0)} KB)`);
