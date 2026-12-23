// Every one-character slip in the tags of a lesson's typed steps: missing, doubled, swapped, or the key beside it. However it's mistyped, the step
// isn't done while something's wrong, and something says what. Reads the same checks the lesson panel does, so it takes seconds.
// For another lesson with typed steps, add it to LESSONS with what someone would type, a step at a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';

const LESSONS = [['type-your-first-page.md', ['<h1>Netball</h1>', '\n<p>I like it.</p>', '\n<img src="images/river.svg" alt="A river">', '\n<ul>\n  <li>One</li>\n  <li>Two</li>\n  <li>Three</li>\n</ul>']]];
const from = (f) => JSON.stringify(new URL(f, import.meta.url).pathname);
const code = (await build({ stdin: { contents: `export { readSteps } from ${from('../../src/lesson-steps.js')}; export { lookAt } from ${from('../../src/core/lesson-checks.js')}; export { checkHtml } from ${from('../../src/core/check.js')}; export { newProject } from ${from('../../src/core/tree.js')}; export { default as yaml } from 'js-yaml';`, resolveDir: new URL('../..', import.meta.url).pathname }, bundle: true, format: 'iife', globalName: 'S', write: false })).outputFiles[0].text;

for (const [file, typed] of LESSONS) test(`${file}: every slip is noticed`, async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }), p = await b.newPage(); await p.addScriptTag({ content: code });
  const out = await p.evaluate(([md, typed]) => {
    const { steps } = S.readSteps(md, S.yaml), parse = (t) => new DOMParser().parseFromString(t, 'text/html'), start = S.newProject(); start.pages[0].html = '';
    const at = (i, html) => { const project = structuredClone(start); project.pages[0].html = html; const f = S.checkHtml(html), bad = f.filter((x) => !x.tip); return { done: S.lookAt(steps[i].ticks, { project, start, parse }).ok && !bad.length, says: bad[0]?.text || f[0]?.text || '' }; };
    const beside = { a: 's', g: 'h', h: 'j', i: 'o', l: 'k', m: 'n', p: 'o', r: 't', s: 'a', u: 'i', c: 'x', 1: '2', '<': ',', '>': '.', '/': '.', '"': "'", '=': '-' };
    const words = (t) => t.replace(/>[^<>]*(?=<)/g, '>').replace(/alt="[^"]*"/, 'alt=""').replace(/\s+/g, ''); // their own words, and spaces, are theirs
    const r = { slips: 0, wrong: [], early: [], quiet: [] }; let before = '';
    typed.forEach((add, i) => {
      const right = at(i, before + add); if (!right.done) r.wrong.push(`${steps[i].title}: typed right, and not done: ${right.says}`);
      for (let n = 1; n < add.length; n++) if (at(i, before + add.slice(0, n)).done) r.early.push(add.slice(0, n));
      const seen = new Set([add]);
      for (let k = 0; k < add.length; k++) for (const t of [add.slice(0, k) + add.slice(k + 1), add.slice(0, k) + (add[k + 1] || '') + add[k] + add.slice(k + 2), add.slice(0, k) + add[k] + add.slice(k), add.slice(0, k) + (beside[add[k]] || add[k]) + add.slice(k + 1)]) {
        if (seen.has(t)) continue; seen.add(t); if (words(t) === words(add) && !/<<|>>/.test(t)) continue;
        r.slips++; const s = at(i, before + t); if (s.done) r.wrong.push(`${steps[i].title}: done, with ${t.trim()}`); else if (!s.says) r.quiet.push(t.trim());
      }
      before += add;
    });
    return r;
  }, [readFileSync(new URL(`../lessons/${file}`, import.meta.url), 'utf8'), typed]);
  await b.close();
  console.log(`# ${out.slips} slips`); assert.deepEqual(out.wrong, [], 'done only when it’s right'); assert.deepEqual(out.early, [], 'never done part way'); assert.deepEqual(out.quiet, [], 'something says what’s wrong'); assert.ok(out.slips > 200);
});
