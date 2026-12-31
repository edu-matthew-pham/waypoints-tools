// Builds index.html: one self-contained page (style.css inlined, src/ bundled and minified by esbuild).
//   cd app-builder && npm install && npm run build
import { build, transform } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = new URL('..', import.meta.url);
const lf = (s) => String(s).replace(/\r\n/g, '\n');
const graphLicense = lf(readFileSync(new URL('node_modules/jsxgraph/LICENSE.MIT', here), 'utf8'));
const css = lf(readFileSync(new URL('src/style.css', here), 'utf8'));
// An exported app carries the look with it, so that copy is made smaller (about 30 KB)
// an exported app has no editor in it, so it doesn't carry the editor's look either
const smallCss = (await transform(css.replace(/\/\* editor only:[\s\S]*?\/\* end editor only \*\//g, ''), { loader: 'css', minify: true, legalComments: 'none' })).code.trim();
// The Add menus' purpose chips come from the guide's sections (guide-src/purposes.mjs); write them before bundling
{
  const { load } = await import('js-yaml');
  const { purposesModule } = await import('../guide-src/purposes.mjs');
  writeFileSync(new URL('src/core/block-purposes.js', here), purposesModule(load(readFileSync(new URL('guide-src/guide.yml', here), 'utf8'))));
}
// The ready-made components (components/<release>/) as one module, so every app, link and exported file has them offline
writeFileSync(new URL('src/core/ready-made-files.js', here), (await import('./ready-made-files.mjs')).readyMadeModule());
const out = await build({ entryPoints: [fileURLToPath(new URL('src/app.js', here))], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', define: { __AB_WITH_GRAPHS__: 'true' } });
// Inline in a <script> element, the text "<script" (e.g. inside an Embed sample's HTML) after a "<!--" (the bundle has
// one) would stop the real </script> from closing it, and the page would be blank. esbuild already writes "</script"
// as "<\/script"; write "<script" as "<\x73cript", which reads the same in a string, template or regex.
const js = out.outputFiles[0].text.trimEnd().replace(/<script/gi, '<\\x73cript');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>App Builder</title>
<meta name="description" content="Design interactive apps and widgets with visual event blocks, then run or share them in your browser.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Learning Waypoints">
<meta property="og:title" content="App Builder | Learning Waypoints">
<meta property="og:description" content="Design interactive apps and widgets with visual event blocks, then run or share them in your browser.">
<meta property="og:url" content="https://tools.learningwaypoints.com/app-builder/">
<meta property="og:image" content="https://tools.learningwaypoints.com/app-builder/share-preview.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="App Builder editor showing a practice tracker app">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="App Builder | Learning Waypoints">
<meta name="twitter:description" content="Design interactive apps and widgets with visual event blocks, then run or share them in your browser.">
<meta name="twitter:image" content="https://tools.learningwaypoints.com/app-builder/share-preview.jpg">
<!-- JSXGraph (MIT):
${graphLicense}
-->
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<script>${js}
</script>
</body>
</html>
`;
if ((html.match(/<script/gi) || []).length !== 1 || (html.match(/<\/script/gi) || []).length !== 1) throw new Error('index.html must have exactly one <script> element');
writeFileSync(new URL('index.html', here), html);
console.log(`index.html: ${(html.length / 1024).toFixed(0)} KB`);

// Standalone player shell (player-shell.html): player-only bundle (core/ + stage, no editor/CodeMirror/templates)
// fetched by Share -> Export web app (.html) to produce lightweight runnable single-file apps (ROADMAP §17).
for (const graphs of [false, true]) {
const playerOut = await build({ entryPoints: [fileURLToPath(new URL('src/standalone-player.js', here))], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', define: { __AB_WITH_GRAPHS__: String(graphs), __AB_OWN_PARTS__: 'true' } });
const playerJs = playerOut.outputFiles[0].text.trimEnd().replace(/<script/gi, '<\\x73cript');
const shell = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__AB_TITLE__</title>
${graphs ? '<!-- JSXGraph (MIT):\n' + graphLicense + '\n-->' : ''}
<style>${smallCss}</style>
</head>
<body>
<div id="app"></div>
<script>window.__AB_PROJECT__=/*__AB_PROJECT__*/null;
${playerJs}
</script>
</body>
</html>
`;
if ((shell.match(/<script/gi) || []).length !== 1 || (shell.match(/<\/script/gi) || []).length !== 1) throw new Error('player shell must have exactly one <script> element');
const name = graphs ? 'player-shell-graphs.html' : 'player-shell.html';
writeFileSync(new URL(name, here), shell);
console.log(`${name}: ${(shell.length / 1024).toFixed(0)} KB`);
}

// app-player.js: the player on its own as one file, for any page that frames an app (later Site Builder's exported
// sites, as apps/app-player.js). Everything an app can use is in it (graphs, instruments, MIDI, trained models), and the
// look (style.css), so it needs nothing else. Two ways to use it, after <script src="app-player.js"></script>:
//   <div data-app-player data-src="app.json"></div>            the app's file, fetched (needs a web server)
//   <script type="application/json" data-app-player>{…}</script>  the app written in the page (works opened from a folder)
//   AppPlayer.play(element, project)                           from a script: → { player, project, restart() }
{
  const entry = `
import { playApp } from './app-player.js';
const css = ${JSON.stringify(smallCss)};
function addLook() {
  if (document.getElementById('app-player-style')) return;
  const s = document.createElement('style'); s.id = 'app-player-style'; s.textContent = css;
  document.head.append(s);
}
function play(el, project, opts) { addLook(); return playApp(el, project, opts); }
function problem(el, text) { el.textContent = text; el.className = 'play-error'; }
async function boot() {
  for (const el of document.querySelectorAll('[data-app-player]')) {
    if (el.tagName === 'SCRIPT') {
      const box = document.createElement('div'); box.className = 'app-player'; el.after(box);
      try { play(box, JSON.parse(el.textContent), { grow: el.hasAttribute('data-grow') || location.hash === '#grow' }); } catch (e) { problem(box, 'This app could not be played: ' + e.message); }
    } else if (el.dataset.src) {
      try {
        const res = await fetch(el.dataset.src);
        if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
        play(el, await res.json());
      } catch (e) { problem(el, 'This app could not be loaded (' + el.dataset.src + '): ' + e.message); }
    }
  }
}
window.AppPlayer = { play };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
`;
  const out = await build({ stdin: { contents: entry, resolveDir: fileURLToPath(new URL('src/', here)), sourcefile: 'app-player-entry.js' }, bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', define: { __AB_WITH_GRAPHS__: 'true' } });
  const js = `/* App Builder player (tools.learningwaypoints.com/app-builder) — plays one App Builder app. Built from app-builder/src by tools/build.mjs.\n   JSXGraph (MIT):\n${graphLicense.replace(/\*\//g, '* /')}\n*/\n` + out.outputFiles[0].text.replace(/<script/gi, '<\\x73cript'); // Site Builder writes it into a page, so as above
  writeFileSync(new URL('app-player.js', here), js);
  console.log(`app-player.js: ${(js.length / 1024).toFixed(0)} KB`);
}

// My apps (my-apps.html): the player, with the apps and records in someone's own drive (src/my-apps.js)
{
  const out = await build({ entryPoints: [fileURLToPath(new URL('src/my-apps.js', here))], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', define: { __AB_WITH_GRAPHS__: 'true' } });
  const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>My apps</title>
<!-- JSXGraph (MIT):
${graphLicense}
-->
<style>${smallCss}</style>
</head>
<body>
<div id="app"></div>
<script>${out.outputFiles[0].text.trimEnd().replace(/<script/gi, '<\\x73cript')}
</script>
</body>
</html>
`;
  if ((page.match(/<script/gi) || []).length !== 1 || (page.match(/<\/script/gi) || []).length !== 1) throw new Error('my-apps.html must have exactly one <script> element');
  writeFileSync(new URL('my-apps.html', here), page);
  console.log(`my-apps.html: ${(page.length / 1024).toFixed(0)} KB`);
}

// The Scanner's reader (src/scan-worker.js), on its own: only an app with a Scanner fetches it. ZXing for JavaScript is MIT.
{
  const out = await build({ entryPoints: [fileURLToPath(new URL('src/scan-worker.js', here))], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none' });
  const js = `/* Reads QR codes and barcodes for App Builder's Scanner. Built from app-builder/src/scan-worker.js by tools/build.mjs.\n   ZXing for JavaScript (github.com/zxing-js/library):\n${readFileSync(new URL('node_modules/@zxing/library/LICENSE', here), 'utf8').replace(/\*\//g, '* /')}\n*/\n` + out.outputFiles[0].text;
  writeFileSync(new URL('scanner/1/reader.js', here), js);
  console.log(`scanner/1/reader.js: ${(js.length / 1024).toFixed(0)} KB`);
}

// PDF.js legacy build (pdf/1/): lazy-loaded only in apps with a PDF object. Apache-2.0.
{
  const pdfDir = new URL('pdf/1/', here);
  mkdirSync(pdfDir, { recursive: true });
  const srcBase = new URL('node_modules/pdfjs-dist/legacy/build/', here);
  for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
    copyFileSync(new URL(f, srcBase), new URL(f, pdfDir));
  }
  copyFileSync(new URL('node_modules/pdfjs-dist/LICENSE', here), new URL('LICENSE', pdfDir));
  console.log('pdf/1/pdf.min.mjs + pdf.worker.min.mjs copied');
}

// Portable CLI checker (checker.mjs): zero-dependency Node 20+ bundle so coding agents or sandboxed LLMs
// can validate and simulate Event Text before handing it back to App Builder (ROADMAP §9 step 3, §17).
const checkerOut = await build({ entryPoints: [fileURLToPath(new URL('tools/check-app.mjs', here))], bundle: true, minify: true, platform: 'node', format: 'esm', write: false, target: 'node20', legalComments: 'none' });
writeFileSync(new URL('checker.mjs', here), checkerOut.outputFiles[0].text);
console.log(`checker.mjs: ${(checkerOut.outputFiles[0].text.length / 1024).toFixed(0)} KB`);

// The guide, "Blocks and event text" (guide/index.html): every block as a block and as event text, with a Try it app
// each, built from the catalog and examples here (guide-src/), so it always matches this App Builder. Its pictures
// (guide/<section>.png) come from tools/guide-pictures.mjs, run by hand after a section app or the look changes.
const { load: loadYaml } = await import('js-yaml');
const { guideData } = await import('../guide-src/data.mjs');
const { guidePage, guideProblems } = await import('../guide-src/render.mjs');
const words = loadYaml(readFileSync(new URL('guide-src/guide.yml', here), 'utf8'));
const data = await guideData();
const bad = guideProblems(data, words);
if (bad.length) throw new Error('guide-src/guide.yml:\n  ' + bad.join('\n  '));
const guide = guidePage(data, words);
writeFileSync(new URL('guide/index.html', here), guide);
console.log(`guide/index.html: ${(guide.length / 1024).toFixed(0)} KB, ${data.blocks.length} blocks`);

// Shared graph and optional reading template are vendored from a pinned release.
await import('./check-shared-components.mjs');

// The For teachers page (teachers.html; tools/teachers-page.mjs): eight showcase cards and the full template list.
const { teachersPage } = await import('./teachers-page.mjs');
writeFileSync(new URL('teachers.html', here), teachersPage());
console.log('teachers.html written');

