import test from 'node:test';
import assert from 'node:assert/strict';
import { checkHtml } from '../src/core/check.js';
import { exampleProject, add } from '../src/core/tree.js';
import { TYPES } from '../src/core/types.js';
import { linesToText, pageHtml } from '../src/core/generate.js';

const one = (html, line, re) => { const f = checkHtml(html); assert.equal(f.length, 1, html + '\n' + JSON.stringify(f)); assert.equal(f[0].line, line, html + '\n' + f[0].text); assert.match(f[0].text, re); };

test('good HTML gets no messages', () => {
  for (const ok of ['', 'Just words', '<h1>Hi</h1>\n<p>One <strong>two</strong> <a href="#x">three</a><br>four</p>', '<ul>\n  <li>A</li>\n  <li>B\n    <ol><li>C</li></ol>\n  </li>\n</ul>',
    '<img src="images/hills.svg" alt="">', "<img src='images/plant.svg' alt='A \"plant\"' />", '<!-- <p> not closed -->\n<p>x</p>', '<P>Capital</P>', '<p>5 < 6 and a<b</p>'.replace('a<b', 'a &lt; b'), '<p>I <3 you</p>',
    '<table><tr><td>1<td>2<tr><td>3</table>', '<div class="card"><h2>x</h2></div>', '<style>p > a { color: red }</style>', '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>', '<my-thing>x</my-thing>', '<hr>\n<a id="here"></a>', '<input disabled value=3>',
    '<p\n  class="x"\n>y</p>', '<a href="https://a.b/?x=1&y=2">q</a>', '<h1>\n  Long\n</h1>\n<h1>Two</h1>', '<button>Go</button>', '<blockquote><p>q</p></blockquote>']) assert.deepEqual(checkHtml(ok), [], ok);
});

test('nothing the builder writes gets a message', () => {
  const p = exampleProject(), page = p.pages[0];
  for (const t of Object.keys(TYPES).filter((k) => TYPES[k].group)) add(page, null, t);
  const text = linesToText(pageHtml(page).lines);
  assert.deepEqual(checkHtml(text.slice(text.indexOf('<body>') + 6, text.indexOf('</body>'))), []);
});

test('the common mistakes, each with one message on the right line', () => {
  one('<h1>Hi</h1>\n<p>Never closed', 2, /<p> is never closed\. Add <\/p>/);
  one('<p>One\n<p>Two</p>', 1, /<p> is never closed/);
  one('<p>One\n<h2>Two</h2>', 1, /<p> is never closed/);
  one('<h1>Title<h1>\n<p>x</p>', 1, /add a slash: <\/h1>/);
  one('<h1>Title</h2>', 1, /starts as <h1> but ends with <\/h2>/);
  one('<h1>Title\n<p>x</p>', 1, /<h1> is never closed/);
  one('<p>x</p>\n</div>', 2, /<\/div> has nothing to close/);
  one('<p>\n<b><i>x</b></i></p>', 2, /wrong way round\. Close <i> first/);
  one('<p><strong>x</p>', 1, /<strong> is never closed/);
  one('<ul>\n<li>A\n<li>B</li>\n</ul>', 2, /<li> is never closed/);
  one('<li>A</li>', 1, /only works inside a list/);
  one('<ul>\n<p>x</p>\n</ul>', 2, /Only <li> goes straight inside <ul>/);
  one('<p\n<b>x</b></p>', 1, /<p> is missing its >/);
  one('<h1>x</h1\n<p>y</p>', 1, /<\/h1> is missing its >/);
  one('<a href="https://a.b>x</a>\n<p class="y">z</p>', 1, /href is missing its closing "/);
  one('<img src="images/hills.svg alt="Hills">', 1, /src is missing its closing "/);
  one('<img src=images/hills.svg" alt="Hills">', 1, /src is missing its opening "/);
  one('<a href=“x”>y</a>', 1, /straight quotes/);
  one('<image src="x">', 1, /isn’t an HTML tag\. Did you mean <img>/);
  one('<heading>x</heading>', 1, /Did you mean <h1>/); one('<zzz>x</zzz>', 1, /Check the spelling/);
  one('< p>x', 1, /Take out the space/);
  one('<p />', 1, /doesn’t close itself/); one('<img src="images/hills.svg" alt=""></img>', 1, /doesn’t need closing/);
  one('<p>x</p>\n<!-- oops', 2, /comment is never closed/);
  one('<body>\n<p>x</p>\n</body>', 1, /already on your page/); one('<!DOCTYPE html>', 1, /already at the top/);
  one('<img alt="x">', 1, /needs a src/); one('<img src="images/hills.svg">', 1, /Add alt=/); one('<img src="cat.png" alt="x">', 1, /no picture called cat\.png.*images\/hills\.svg/);
  one('<img src="https://a.b/c.png" alt="x">', 1, /other websites/);
  one('<a>x</a>', 1, /needs an href/); one('<script>if (a < b) {}</script>', 1, /don’t run/);
});

test('it always finishes, whatever is typed, and at every point while typing', () => {
  const good = '<h1 class="a">Hi</h1>\n<ul>\n  <li><a href="#x">B</a></li>\n</ul>\n<img src="images/hills.svg" alt="H">\n<!-- c -->\n<p>x<br>y</p>';
  for (let n = 0; n <= good.length; n++) for (const f of checkHtml(good.slice(0, n))) assert.ok(f.line >= 1 && f.line <= good.split('\n').length && f.text);
  let seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n, bits = ['<', '>', '</', '/>', '"', "'", '=', ' ', '\n', 'p', 'h1', 'li', 'ul', 'a href', 'img src', '<!--', '-->', '<script>', 'x', '“'];
  for (let k = 0; k < 3000; k++) checkHtml(Array.from({ length: rnd(25) }, () => bits[rnd(bits.length)]).join(''));
  const t = Date.now(); checkHtml('<p>x\n'.repeat(20000)); assert.ok(Date.now() - t < 2000);
});
