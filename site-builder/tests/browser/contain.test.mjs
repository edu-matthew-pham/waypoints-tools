// Custom HTML blocks, checked by a real browser: whatever is typed, what comes after the block is untouched
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { contain } from '../../src/core/contain.js';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
const LIST = ['<b>ok</b>', '<div>open', '<p>open', '<b>bold', '<div><b>x</div>', '<b><p>x</b>y</p>', '<p><div>x</p>y</div>', '<ul><li>one', '<style>p{color:red}', '<script>let a=1', '<script><!-- <script>', '<textarea>hi', '<title>x', '<!-- note', '<!--', '<!-->', '</div>', '</div></div>', '<h2>a</h3>',
  '<div class="a', '<div class="a>x</div>', '<a href="x>link</a>', '<img src="a.png" alt="x', "<img alt='it's>", '<div', '<', '</', '</div', '<!', '<?php', '<table><tr><td>x', '<table><b>x', '<select><option>a', '<svg><g>', '<svg><style>a{}', '<svg><title>x', '<svg><div>x', '<math><mi>x', '<details><summary>x</summary>', '<button>go', '<form>',
  '</article>', '</section></div>', '</body>', '</html>', '<body>', '<frameset>', '<iframe src="x">', '<noscript>x', '<template>x', '<plaintext>x', '<xmp>x', '<a><a>x', '<nobr><nobr>x', '<option>x', '<td>x', '</br>', '</p>', '<div<b>x', '<div a="b"c="d>', '<div =">', '<x-y>z', '</textarea>', '<textarea></texta', '<li></ul>', '<select><div>x', '<object><param>', '<marquee>x'];
const page = (block) => `<!DOCTYPE html><html><head></head><body><section class="text-section"><div class="custom-html">\n${block}\n</div><p id="next">Next <i>words</i></p></section><h2 id="after">After</h2></body></html>`;
// '' if all is well; how: 'read' as the preview does, or 'load' as a visitor's browser does, with scripts on
const escaped = (p, blocks, how) => p.evaluate(async ([list, how]) => list.map(([typed, html]) => {
  let d; if (how === 'read') d = new DOMParser().parseFromString(html, 'text/html'); else { const f = document.body.appendChild(document.createElement('iframe')); d = f.contentDocument; d.open(); d.write(html); d.close(); }
  const s = d.querySelector('body > .text-section'), box = s?.firstElementChild, n = d.querySelector('#next'), a = d.querySelector('#after');
  const ok = box?.className === 'custom-html' && box.nextSibling === n && n?.innerHTML === 'Next <i>words</i>' && s.lastChild === n && a?.previousElementSibling === s && a?.innerHTML === 'After' && d.body.lastElementChild === a && d.body.children.length === 2;
  if (how !== 'read') document.body.lastElementChild.remove();
  return ok ? '' : typed + '   →   ' + html.slice(html.indexOf('custom-html">') + 14, html.indexOf('</div><p id="next"')) + '   →   ' + d.body.innerHTML.slice(0, 300);
}).filter(Boolean), [blocks.map((b) => [b, page(contain(b).html)]), how]);

test('no mistake gets out of a block, in the preview or in a visitor’s browser', async () => {
  const p = await browser.newPage(); assert.deepEqual(await escaped(p, LIST, 'read'), []); assert.deepEqual(await escaped(p, LIST, 'load'), []);
});
test('thousands of random mixes of them don’t either', async () => {
  let seed = 7; const r = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const bits = [...LIST, 'words', '\n', '</b>', '</p>', '</style>', '</script>', '-->', '"', "'", '>', '</table>', '</select>', '</svg>', '</a>', '</li>', '</template>', '</button>', '</form>', '<br>', '<hr/>', '<h1>', '<span class="x">', '</span>', '<em>', '</em>', '&amp;', '</ul>', '<ol>', '<dl><dt>', '</title>', '<foreignObject>', '<desc>'], p = await browser.newPage();
  const mixes = Array.from({ length: 6000 }, () => Array.from({ length: 1 + r(6) }, () => bits[r(bits.length)]).join('')); const bad = await escaped(p, mixes, 'read'); assert.equal(bad.length, 0, bad.length + ' got out:\n' + bad.sort((a, b) => a.length - b.length).slice(0, 12).join('\n'));
});
