// Builds the mock-up: the real Site Builder, App Builder and app player with these settings put in while they're bundled.
// Nothing in either src/ changes. If a line it looks for has moved, it stops and says which.
//   cd app-builder && npm ci && cd ../site-builder && npm ci && node plans/app-size-mockup/build.mjs
import { build } from 'esbuild';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bindFullScreen } from './src/full-screen.js';
import { bindPageBehaviour } from './src/page-behaviour.js';
import { messageJoins } from './joins-messages.mjs';

const path = (p) => fileURLToPath(new URL(p, import.meta.url)), mine = (p) => JSON.stringify(path('src/' + p)), text = (p) => readFileSync(path(p), 'utf8');
const ALL = true; // put it in every place the line appears
// file: [[line to find, what to put there, ALL?]]. A real build would write these in src/
const JOINS = {
  'app-builder/src/player.js': [
    ["import { Runtime } from", `import { playSize } from ${mine('app-size.js')};\nimport { Runtime } from`],
    ['this.stage.setSize(sizeOf(project, project.screens.find((s) => s.id === screenId) || project.screens[0]));', 'const first = project.screens.find((s) => s.id === screenId) || project.screens[0]; this.stage.setSize(playSize(project, first, sizeOf(project, first)));'],
    ['this.stage.setSize(sizeOf(rt.project, scr));', 'this.stage.setSize(playSize(rt.project, scr, sizeOf(rt.project, scr)));'],
    ['this.on.onDraw?.(rt);', 'this.on.onDraw?.(rt); this.afterDraw?.(rt);'],
  ],
  'app-builder/src/app-player.js': [
    ["import { h } from './ui/dom.js';", `import { h } from './ui/dom.js';\nimport { fittedSize } from ${mine('app-size.js')};`],
    ['player.stage.fitTo(area, maxHeight || (() => area.clientHeight || innerHeight));', `const fit = project.fit != null, size = fittedSize(project); let full = false;
  area.classList.toggle('play-fit', fit);
  const room = maxHeight || (() => area.clientHeight || innerHeight);
  if (fit) player.afterDraw = () => { area.style.background = getComputedStyle(player.stage.el).backgroundColor; host.style.setProperty('--scale', player.stage.scale); };
  // Full screen: the page round it says so. The app grows to fit, and keeps its layout
  addEventListener('message', (e) => { if (e.source !== parent || !['app-player:full', 'app-player:page'].includes(e.data)) return; full = e.data === 'app-player:full'; dispatchEvent(new Event('resize')); });
  player.stage.fitTo(area, () => (fit ? room() * size.h / (size.h + size.foot) : room()), () => (fit || full ? 4 : 1));
  if (fit) new ResizeObserver(() => player.afterDraw()).observe(host);`],
    // A fitted app is one part of a page, so it doesn't take the keyboard as the page opens
    ['const restart = () => { player.start(project); player.focus(); };\n  restart();', 'const restart = () => { player.start(project); player.focus(); };\n  if (fit) player.start(project); else restart();'],
  ],
  'app-builder/src/views/run.js': [
    ["import { h } from '../ui/dom.js';", `import { h } from '../ui/dom.js';\nimport { notePast } from ${mine('app-part.js')};`],
    ['  let full = false;', '  runner.afterDraw = (rt) => notePast(stageHost, rt, S.project);\n  let full = false;'],
  ],
  'app-builder/src/views/design.js': [
    ["import { S, ", `import { drawFitLine, fitSettings } from ${mine('app-part.js')};\nimport { S, `],
    ["h('label', { class: 'f wide' }, h('span', {}, 'Page height (scrolls if taller)'), pageH),", "h('label', { class: 'f wide' }, h('span', {}, 'Page height (scrolls if taller)'), pageH), fitSettings(),"],
    ['stage.sync(items()); stage.setSelected(S.selId); }', "stage.sync(items()); stage.setSelected(S.selId); drawFitLine(stage); }\n  addEventListener('resize', () => S.project && drawFitLine(stage));"],
  ],
  'site-builder/src/core/types.js': [
    ['export const PAGE_HOLDS =', `const FILL = { name: 'fill', label: 'Let visitors open it full screen', kind: 'tick' };
TYPES.app.fields.push({ name: 'size', label: 'Size on the page', kind: 'app-size' }, FILL);
TYPES.section.fields.push(FILL);
export const PAGE_HOLDS =`],
  ],
  'site-builder/src/core/generate.js': [
    ["import { appBySlug, appPath } from './apps.js';", `import { appBySlug, appPath } from './apps.js';\nimport { BUTTON, boxTag, fitClass, hasBox, opensFull, sizeCss } from ${mine('markup.js')};`],
    ['class="app-frame${size}"', 'class="app-frame${size}${fitClass(a)}"'],
    ['const open = styledTag(tag, n.props, options);', "const plainTag = styledTag(tag, n.props, options), open = opensFull(n) && n.type !== 'app' ? withClasses(plainTag, ['can-fill']) : plainTag;"],
    ["else if (n.type === 'details') {\n      put(depth, open, n.id);", `else if (hasBox(n)) {
      put(depth, boxTag(n), n.id);
      if (opensFull(n)) put(depth + 1, BUTTON, n.id);
      put(depth + 1, open + close, n.id);
      put(depth, '</div>', n.id);
    }
    else if (opensFull(n) && n.type !== 'app') { put(depth, open, n.id); put(depth + 1, BUTTON, n.id); nodes(n.children, depth + 1); put(depth, close, n.id); }
    else if (n.type === 'details') {
      put(depth, open, n.id);`],
    ["  put(0, '</head>'); put(0, '<body>');", "  if (!options.preview && !isWritten(page) && [...walk(page)].some((f) => opensFull(f.node))) put(1, '<script src=\"js/full-screen.js\" defer></script>');\n  put(0, '</head>'); put(0, '<body>');"],
    ['  for (const c of project?.components || []) {\n    const css = componentCss(c);', "  for (const css of sizeCss(nodes, project)) put(css, ['app']);\n  for (const c of project?.components || []) {\n    const css = componentCss(c);"],
    ["    ...[...pictures].map((id) => ({ name: pictureFile(id)", "    ...(everything(project).some(opensFull) ? [{ name: 'js/full-screen.js', text: '// Full screen buttons. The page works without this file: the buttons just don’t show.\\n' + __FULL_SCREEN__ + '\\n\\nbindFullScreen(document);\\n' }] : []),\n    ...[...pictures].map((id) => ({ name: pictureFile(id)"],
  ],
  'site-builder/src/core/tree.js': [['...(typeof a.size === \'number\' && a.size >= 0 ? { size: Math.round(a.size) } : {}) });\n  }\n  // Duplicate', '...(typeof a.size === \'number\' && a.size >= 0 ? { size: Math.round(a.size) } : {}), ...(Array.isArray(a.fit) ? { fit: a.fit.map(Number) } : {}), ...(a.spare > 0 ? { spare: a.spare } : {}) });\n  }\n  // Duplicate']],
  'site-builder/src/core/apps.js': [
    ['  else delete entry.size;', '  else delete entry.size;\n  delete entry.fit; delete entry.spare; Object.assign(entry, next.facts);'],
    ["  </script>` : '';", "  </script>` : `<script>addEventListener('keydown', (e) => { if (e.key === 'Escape') parent.postMessage('app-player:escape', '*'); });</script>`;"],
  ],
  'site-builder/src/ui/app-upload.js': [
    ["import { pickFile } from './dom.js';", `import { pickFile } from './dom.js';\nimport { sizeFacts } from ${mine('markup.js')};`],
    ['return { name, device, left,', 'return { name, device, left, facts: sizeFacts(project),'],
  ],
  'site-builder/src/ui/app-field.js': [
    ['({ name, device, dataUrl, size, left })', '({ name, device, dataUrl, size, left, facts })', ALL],
    ['{ slug, name, device, data: kept.data, size }', '{ slug, name, device, data: kept.data, size, ...facts }'],
    ['{ name, device, data: kept.data, size });', '{ name, device, data: kept.data, size, facts });'],
  ],
  'site-builder/src/ui/props.js': [
    ["import { whyCss } from './css-why.js';", `import { whyCss } from './css-why.js';\nimport { appSizeField } from ${mine('builder-part.js')};`],
    ["if (f.kind === 'app') return", "if (f.kind === 'app-size') return appSizeField(id, renderProps, area);\n    if (f.kind === 'app') return"],
  ],
  'site-builder/src/ui/preview.js': [
    ["import { runPageBehaviour } from '../behaviour-runtime.js';", `import { runPageBehaviour } from '../behaviour-runtime.js';\nimport { bindPreview, canOpen, previewCss, previewFull, refitPreview, stopFull } from ${mine('builder-part.js')};`],
    ["    setView('edit');\n    focusPreview();\n  });", "    if (previewFull.close()) return;\n    setView('edit');\n    focusPreview();\n  });"],
    ["match(n.type === 'details' ?", "match(n.type === 'details' || n.props.fill === 'yes' ?"],
    ["  drawWords(edit?.id, true);\n  empty.hidden", `  if (using()) bindPreview(doc, scroller, fit, (what) => { for (const { el, player } of mountedApps) if (what !== 'app-player:full' || el.closest('.fills-screen')) player?.contentWindow?.postMessage(what, '*'); });
  else { stopFull(); for (const b of doc.querySelectorAll('.full-screen-button')) b.hidden = false; }
  drawWords(edit?.id, true);\n  empty.hidden`],
    ['ph.dataset.appSlug = slug;', 'ph.dataset.appSlug = slug; ph.title = el.title;'],
    ["  if (outlinesOn() && !using()) styles[2]", "  styles[2].textContent += previewCss;\n  if (outlinesOn() && !using()) styles[2]"],
    ["(!!doc.querySelector('details') ||", "(!!doc.querySelector('details, .full-screen-button') ||"],
    ["  frame.style.height = Math.max(", "  refitPreview();\n  frame.contentDocument.documentElement.style.setProperty('--window', scroller.clientHeight + 'px');\n  if (!previewFull.isOpen()) frame.style.height = Math.max("],
    ['liveApps.replaceChildren(...frames.filter(Boolean));', 'liveApps.replaceChildren(...frames.filter(Boolean)); fit();'], // the page may have moved while the app was read
    ['player.hidden = !el.getClientRects().length; }', "player.hidden = !el.getClientRects().length || (previewFull.isOpen() && !el.closest('.fills-screen')); }"],
    ["  const r = await fetch(new URL('../app-builder/app-player.js', location.href), { cache: 'no-cache' });\n  if (!r.ok) return '';\n  cachedPreviewPlayer = await r.text();", '  cachedPreviewPlayer = window.parent.mockPlayer;'],
  ],
};
const WHOLE = { 'site-builder/src/behaviour-dom.js': 'src/page-behaviour.js' };
for (const [file, changes] of Object.entries(messageJoins(mine))) JOINS[file] = [...(JOINS[file] || []), ...(changes || [])];
const joined = new Set();
const joins = { name: 'joins', setup(b) {
  b.onLoad({ filter: /[\\/](app-builder|site-builder)[\\/]src[\\/].*\.js$/ }, ({ path: file }) => {
    const key = file.replace(/\\/g, '/').replace(/^.*\/((app|site)-builder\/src\/)/, '$1');
    if (!JOINS[key]) return undefined;
    let contents = WHOLE[key] ? text(WHOLE[key]) : readFileSync(file, 'utf8');
    for (const [from, to, all] of JOINS[key]) {
      if (all ? !contents.includes(from) : contents.split(from).length !== 2) throw new Error(`${key} has moved on: can't find ${from}`);
      contents = contents.split(from).join(to);
    }
    joined.add(key);
    return { contents, loader: 'js' };
  });
} };
const SOURCES = { __FULL_SCREEN__: JSON.stringify(bindFullScreen.toString()), __PAGE_BEHAVIOUR_SOURCE__: JSON.stringify(bindPageBehaviour.toString()) };
const common = { bundle: true, minify: true, write: false, target: 'es2022', legalComments: 'none', plugins: [joins] };
const safe = (js) => js.trimEnd().replace(/<script/gi, '<\\x73cript').replace(/<!--/g, '<\\x21--');
const browser = async (entry) => safe((await build({ ...common, ...entry, format: 'iife', inject: [path('src/storage.js'), path('src/address.js')],
  define: { localStorage: 'mockStorage', indexedDB: 'mockDb', location: 'mockAddress', ...SOURCES, __AB_WITH_GRAPHS__: 'false' } })).outputFiles[0].text);

const appCss = text('../../../app-builder/src/style.css') + text('src/app-part.css');
const [builder, app, player] = await Promise.all([
  browser({ entryPoints: [path('src/builder-main.js')] }),
  browser({ entryPoints: [path('src/app-main.js')] }),
  browser({ stdin: { resolveDir: path('../../../app-builder/src'), sourcefile: 'mock-player.js', contents: `import { playApp } from './app-player.js';
    const s = document.createElement('style'); s.textContent = ${JSON.stringify(appCss)}; document.head.append(s);
    const el = document.querySelector('[data-app-player]'), box = document.createElement('div'); box.className = 'app-player'; el.after(box);
    playApp(box, JSON.parse(el.textContent));` } }),
]);

// The finished pages, made by the same generate.js
const temp = mkdtempSync(join(tmpdir(), 'app-size-')), made = join(temp, 'sites.mjs');
const node = await build({ ...common, stdin: { resolveDir: path('src'), sourcefile: 'node.js', contents: `export { makeSites } from './sites.js';\nexport { readEventText } from '../../../../app-builder/src/core/event-text-read.js';` }, format: 'esm', define: { ...SOURCES, __AB_WITH_GRAPHS__: 'false' } });
writeFileSync(made, node.outputFiles[0].text);
const { makeSites, readEventText } = await import(pathToFileURL(made).href);
rmSync(temp, { recursive: true });
const data = makeSites(JSON.parse(text('src/learn-twinkle.site.json')), JSON.parse(text('src/piano.app.json')), text('src/quiz.events.md'), readEventText);

const missed = Object.keys(JOINS).filter((k) => !joined.has(k));
if (missed.length) throw new Error('Never used: ' + missed.join(', '));
const page = (css, js, title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>${css}</style></head><body><div id="app"></div><script>${js}\n</script></body></html>`;
const parts = {
  player,
  builder: page(text('../../src/style.css') + text('src/builder-part.css'), builder, 'Site Builder'),
  app: page(appCss, app, 'App Builder'),
  ...data,
};
const inert = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const out = process.argv[2] || path('index.html');
writeFileSync(out, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Mock-up: apps in a page, their size and messages</title>
<style>
${text('src/shell.css')}</style>
</head>
<body>
<div id="mock"></div>
<script type="application/json" id="parts">${inert(parts)}</script>
<script>
${safe(text('src/shell.js').replace(/<\/script/gi, '<\\/script'))}
</script>
</body>
</html>
`);
console.log(`${out}: ${(readFileSync(out).length / 1024 / 1024).toFixed(1)} MB`);
if (process.env.PAGES) writeFileSync(process.env.PAGES, JSON.stringify(data));
