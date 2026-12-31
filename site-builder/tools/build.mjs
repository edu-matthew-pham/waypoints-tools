// Builds index.html (one self-contained page) and app-ai.js (loaded on demand when "Include an app" is used).
//   cd site-builder && npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { bindPageEvents } from '../src/behaviour-dom.js';
import { bindFullScreen } from '../src/full-screen.js';
import { bindOneChosen } from '../src/one-chosen.js';
import { bindSiteValues, startSiteValues } from '../src/site-values.js';
import { starterApps } from './starter-apps.mjs';

const lf = (s) => String(s).replace(/\r\n/g, '\n');
const SOURCES = { __PAGE_BEHAVIOUR_SOURCE__: JSON.stringify(lf(bindPageEvents.toString())), __ONE_CHOSEN_SOURCE__: JSON.stringify(lf(bindOneChosen.toString())), __FULL_SCREEN_SOURCE__: JSON.stringify(lf(bindFullScreen.toString())), __SITE_VALUES_SOURCE__: JSON.stringify(lf([bindSiteValues, startSiteValues].map(String).join('\n\n'))) }; // copied into exported sites as they're written
import { fileURLToPath } from 'node:url';

const here = new URL('..', import.meta.url);
writeFileSync(new URL('src/core/starter-apps.js', here), starterApps()); // before bundling, as the templates use it
const css = lf(readFileSync(new URL('src/style.css', here), 'utf8'));
const out = await build({ entryPoints: [fileURLToPath(new URL('src/app.js', here))], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none', define: SOURCES });
// "<script" and "<!--" inside the bundle's own strings would confuse the page's real <script> element
const js = lf(out.outputFiles[0].text.trimEnd()).replace(/<script/gi, '<\\x73cript').replace(/<!--/g, '<\\x21--');
writeFileSync(new URL('index.html', here), lf(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Site Builder (prototype)</title>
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
`));

const appAiOut = await build({ entryPoints: [fileURLToPath(new URL('src/app-ai-bundle.js', here))], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'none' });
writeFileSync(new URL('app-ai.js', here), lf(appAiOut.outputFiles[0].text));
console.log('index.html and app-ai.js written');
