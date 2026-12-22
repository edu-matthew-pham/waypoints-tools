// How good the suggested spots are (src/core/closing-spots.js): closing tags are taken out of good pages one at a time, and
// the suggestion has to give the same page back.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { STARTERS, fromStarter } from '../../src/core/starters.js';
import { pageHtml } from '../../src/core/generate.js';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
const page = await browser.newPage();
const out = await build({ stdin: { contents: "export * from './structure.js'; export * from './closing-spots.js';", resolveDir: fileURLToPath(new URL('../../src/core', import.meta.url)) }, bundle: true, format: 'iife', globalName: 'S', write: false });
await page.addScriptTag({ content: out.outputFiles[0].text });
const run = (html) => page.evaluate((h) => {
  const s = S.structureOf(h, (t) => new DOMParser().parseFromString(t, 'text/html')), found = [], shape = (n) => n.tag + n.words + '(' + n.children.map(shape) + ')';
  const look = (n) => n.children.forEach((c) => { if (c.unclosed && (c.unclosed.holds.length || c.unclosed.copies)) found.push(S.spotsFor(c, n, h)); look(c); });
  look(s); return { shape: shape(s), spots: found[0] || [] };
}, html);
const put = (html, s) => { const l = html.split('\n'), end = `</${s.tag}>`; if (s.at === 'end') l[s.line - 1] += end; else l.splice(s.at === 'above' ? s.line - 1 : s.line, 0, end); return l.join('\n'); };

const PAGES = [
  '<h1>Pothos</h1>\n<p>Hard to kill.</p>\n<h2>Needs</h2>\n<ul>\n  <li>Light</li>\n  <li>Water</li>\n</ul>\n<p>Grows fast.</p>',
  '<nav>\n  <a href="a.html">A</a>\n</nav>\n<section>\n  <h1>Club</h1>\n  <p>Monday.</p>\n</section>\n<section>\n  <h2>Where</h2>\n  <p>Room 4</p>\n</section>\n<footer>\n  <p>Me</p>\n</footer>',
  '<div class="card-row">\n  <div class="card">\n    <h2>A</h2>\n  </div>\n  <div class="card">\n    <h2>B</h2>\n  </div>\n</div>\n<p>End</p>',
  '<section>\n  <h1>Trip</h1>\n  <section>\n    <h2>Day 1</h2>\n  </section>\n  <section>\n    <h2>Day 2</h2>\n  </section>\n</section>\n<p>End</p>', // sections inside a section, on purpose
];
for (const { id } of STARTERS) { const site = fromStarter(id); for (const p of site.pages) { const l = pageHtml(p, site).lines.map((x) => x.text); PAGES.push(l.slice(l.indexOf('<body>') + 1, l.indexOf('</body>')).join('\n')); } }

async function score(change) {
  const t = { right: 0, wrong: 0, quiet: 0 };
  for (const good of PAGES.map(change)) {
    const want = (await run(good)).shape;
    for (const m of good.matchAll(/<\/(h[1-6]|section|article|header|footer|main|nav|div|ul|ol)>/g)) {
      const cut = good.slice(0, m.index) + good.slice(m.index + m[0].length), r = await run(cut);
      if (r.shape === want) continue; // it changed nothing
      if (!r.spots.length) t.quiet++; else if ((await run(put(cut, r.spots[0]))).shape === want) t.right++; else t.wrong++;
    }
  }
  return t;
}

test('on indented pages the first spot is always right', async () => {
  const t = await score((h) => h); console.log('# indented:', JSON.stringify(t));
  assert.ok(t.right > 120); assert.equal(t.wrong + t.quiet, 0);
});
test('with no indenting it’s right nearly every time, or says nothing', async () => {
  const t = await score((h) => h.replace(/^[ \t]+/gm, '')); console.log('# not indented:', JSON.stringify(t));
  assert.ok(t.right / (t.right + t.wrong) > 0.93, JSON.stringify(t));
});
