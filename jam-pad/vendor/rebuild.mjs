// Rebuilds jam-pad/vendor/spessasynth.min.js from pico-sim's installed spessasynth_lib + esbuild.
// Run from the repo root after `cd pico-sim && npm ci`:
//   node jam-pad/vendor/rebuild.mjs
import { createRequire } from 'node:module';
import { statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const picoSim = path.resolve(here, '..', '..', 'pico-sim');
const require = createRequire(path.join(picoSim, 'package.json'));
const { build } = require('esbuild');

const outfile = path.join(here, 'spessasynth.min.js');
await build({
  stdin: {
    contents: "export { WorkletSynthesizer } from 'spessasynth_lib';",
    resolveDir: picoSim,
    loader: 'js',
  },
  bundle: true,
  minify: true,
  format: 'iife',
  globalName: 'SpessaSynth',
  target: 'es2022',
  legalComments: 'none',
  outfile,
});
console.log(`spessasynth.min.js: ${(statSync(outfile).size / 1024).toFixed(1)} KB`);
