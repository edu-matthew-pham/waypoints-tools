// Builds index.html for the mock-up, from the real src/ plus the files here. Nothing in src/ is changed.
//   cd site-builder && npm ci && node plans/visual-css-mockup/build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => new URL(p, import.meta.url), path = (p) => fileURLToPath(here(p));
// The only joins to the real tool, made in the bundle's copy: a real build would write these three lines in src/
const JOINS = {
  'props.js': [["import { whyCss } from './css-why.js';", `import { whyCss } from './css-why.js';\nimport { controls } from ${JSON.stringify(path('src/controls.js'))};`],
    ['    componentSection(n),\n    classSettings', '    controls(n, area), componentSection(n),\n    classSettings']],
  'css-why.js': [['function snapshot(', 'export function snapshot(']],
};
const joins = { name: 'joins', setup(b) {
  b.onLoad({ filter: /src[\\/]ui[\\/](props|css-why)\.js$/ }, ({ path: file }) => {
    let contents = readFileSync(file, 'utf8');
    for (const [from, to] of JOINS[file.split(/[\\/]/).at(-1)]) { if (contents.split(from).length !== 2) throw new Error(`${file} has moved on: can't find ${from}`); contents = contents.replace(from, () => to); }
    return { contents, loader: 'js' };
  });
} };
const out = await build({ entryPoints: [path('src/main.js')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', plugins: [joins],
  inject: [path('src/storage.js')], define: { localStorage: 'mockStorage', indexedDB: 'mockDb' } });
const js = out.outputFiles[0].text.trimEnd().replace(/<script/gi, '<\\x73cript').replace(/<!--/g, '<\\x21--');
const css = readFileSync(here('../../src/style.css'), 'utf8') + readFileSync(here('src/mock.css'), 'utf8');
writeFileSync(here('index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Mock-up: visual controls for CSS</title>
<style>
${css}</style>
</head>
<body>
<div id="app"></div>
<script>
${js}
</script>
</body>
</html>
`);
console.log('index.html written');
