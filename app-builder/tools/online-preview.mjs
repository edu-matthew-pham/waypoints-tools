// Builds one page for trying online data (tests/online-preview/page.js). It isn't part of App Builder or the website.
//   node tools/online-preview.mjs <file.html>
// Open it from a website or a local server, not by double-clicking: Google refuses a page opened from a folder.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const at = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
export async function previewPage() {
  const out = await build({ entryPoints: [at('tests/online-preview/page.js')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', define: { __AB_WITH_GRAPHS__: 'false' } });
  const js = out.outputFiles[0].text.trimEnd().replace(/<script/gi, '<\\x73cript').replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Try a Google Sheet in App Builder</title>
<style>${readFileSync(at('src/style.css'), 'utf8')}
html, body { height: auto; overflow: auto; } #app { display: block; height: auto; } .preview { max-width: 860px; margin: 0 auto; padding: 24px 16px; } .preview h1 { font-size: 24px; margin: 0 0 8px; }</style></head>
<body><div id="app"></div><script>${js}</script></body></html>
`;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!process.argv[2]) throw new Error('Say where the page goes: node tools/online-preview.mjs <file.html>');
  writeFileSync(process.argv[2], await previewPage());
}
