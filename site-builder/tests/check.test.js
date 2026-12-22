import test from 'node:test';
import assert from 'node:assert/strict';
import { checkHtml } from '../src/core/check.js';
import { exampleProject, add } from '../src/core/tree.js';
import { MISTAKES } from './mistakes.js';
import { TYPES } from '../src/core/types.js';
import { linesToText, pageHtml } from '../src/core/generate.js';

const one = (html, line, re) => { const f = checkHtml(html); assert.equal(f.length, 1, html + '\n' + JSON.stringify(f)); assert.equal(f[0].line, line, html + '\n' + f[0].text); assert.match(f[0].text, re); };

test('good HTML gets no messages', () => {
  for (const ok of ['', 'Just words', '<h1>Hi</h1>\n<p>One <strong>two</strong> <a href="#x">three</a><br>four</p>', '<ul>\n  <li>A</li>\n  <li>B\n    <ol><li>C</li></ol>\n  </li>\n</ul>',
    '<img src="images/hills.svg" alt="">', "<img src='images/plant.svg' alt='A \"plant\"' />", '<!-- <p> not closed -->\n<p>x</p>', '<P>Capital</P>', '<p>5 < 6 and a<b</p>'.replace('a<b', 'a &lt; b'), '<p>I <3 you</p>',
    '<table><tr><td>1</td></tr></table>', '<ul><li><p>a</p></li></ul>', '<pre>h1 { color: red; }</pre><code>id="x"</code>', '<p>a</p>\n\n<p>{ not css }</p>', '<h2>x</h2><h1>y</h1><h2>z</h2>', '<div class="card"><h2>x</h2></div>', '<style>p > a { color: red }</style>', '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>', '<my-thing>x</my-thing>', '<hr>\n<a id="here"></a>', '<input disabled value=3>',
    '<p\n  class="x"\n>y</p>', '<a href="https://a.b/?x=1&y=2">q</a>', '<h1>\n  Long\n</h1>\n<h1>Two</h1>', '<button>Go</button>', '<blockquote><p>q</p></blockquote>']) assert.deepEqual(checkHtml(ok), [], ok);
});

test('nothing the builder writes gets a message', () => {
  const p = exampleProject(), page = p.pages[0];
  for (const t of Object.keys(TYPES).filter((k) => TYPES[k].group)) add(page, null, t);
  const text = linesToText(pageHtml(page).lines);
  assert.deepEqual(checkHtml(text.slice(text.indexOf('<body>') + 6, text.indexOf('</body>'))), []);
});

test('the common mistakes, each with one message on the right line', () => {
  one('<h1>Hi</h1>\n<h2>Never closed', 2, /<h2> is never closed\. Add <\/h2>/); one('<h1>Hi</h1>\n<p>Never closed', 2, /works, but add <\/p>/);
  one('<p>One\n<p>Two</p>', 1, /works, but add <\/p>/);
  one('<p>One\n<h2>Two</h2>', 1, /works, but add <\/p>/);
  one('<p>One <h2>Two</h2></p>', 1, /A <h2> can’t go inside a paragraph/); one('<li>x</p></li>'.replace(/^/, '<ul>') + '</ul>', 1, /<\/p> has nothing to close/); one('<setion>x</setion>', 1, /Did you mean <section>/);
  one('<h1>Title<h1>\n<p>x</p>', 1, /add a slash: <\/h1>/);
  one('<h1>Title</h2>', 1, /starts as <h1> but ends with <\/h2>/);
  one('<h1>Title\n<p>x</p>', 1, /<h1> is never closed/);
  one('<p>x</p>\n</div>', 2, /<\/div> has nothing to close/);
  one('<p>\n<b><i>x</b></i></p>', 2, /wrong way round\. Close <i> first/);
  one('<p><strong>x</p>', 1, /<strong> is never closed/);
  one('<ul>\n<li>A\n<li>B</li>\n</ul>', 2, /works, but add <\/li>/);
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
  one('<img alt="x">', 1, /needs a src/); one('<img src="images/hills.svg">', 1, /Add alt=/); one('<img src="cat.png" alt="x">', 1, /no picture called cat\.png.*river.*written like images\/river\.svg/);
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

for (const [name, html, want] of MISTAKES) test('mistake: ' + name, () => {
  const got = checkHtml(html), all = JSON.stringify(got);
  assert.equal(got.length, want.length, all);
  want.forEach((w, i) => { const tip = w[0] === 'tip', [line, ...has] = tip ? w.slice(1) : w; assert.equal(got[i].line, line, all); assert.equal(!!got[i].tip, tip, all); for (const x of has) assert.ok(got[i].text.includes(x), x + ' in ' + all); });
});

test('one inside another of the same kind: nobody can say which was left open, so the message names them all', () => {
  const [f, ...more] = checkHtml('<section>\n<h1>a</h1>\n<section>\n<p>b</p>\n</section>\n<p>c</p>');
  assert.equal(more.length, 0); assert.match(f.text, /^One of these <section>s is never closed\. Add <\/section>/); assert.deepEqual(f.lines, [1, 3]); assert.equal(f.unclosed, 0);
  const cards = checkHtml('<div>\n<div>\n<p>a</p>\n<div>\n<p>b</p>\n</div>\n</div>'); assert.deepEqual(cards.map((x) => x.lines), [[1, 2, 4]]);
  // beside each other, or with none closed, it's plain which
  assert.equal(checkHtml('<section>\n<p>a</p>\n</section>\n<section>\n<p>b</p>')[0].lines, undefined);
  assert.deepEqual(checkHtml('<section>\n<section>\n<p>b</p>').map((x) => [x.line, x.lines]), [[1, undefined], [2, undefined]]);
});

test('a student’s own pictures: fine by name, and offered when a name is wrong', () => {
  const own = [{ file: 'my-dog.jpg' }, { file: 'beach.png' }], says = (src, uploads = own) => checkHtml(`<img src="${src}" alt="x">`, undefined, uploads).map((f) => f.text).join();
  assert.equal(says('images/my-dog.jpg'), ''); assert.equal(says('./images/beach.png'), ''); assert.equal(says('images/river.svg'), '');
  for (const src of ['images/My Dog.JPG', 'my-dog.jpg', 'images/my-dog.png', 'images/my-dgo.jpg', 'images/my%20dog.jpg']) assert.match(says(src), /Did you mean images\/my-dog\.jpg\?$/, src);
  assert.match(says('images/cat.jpg'), /Yours: images\/my-dog\.jpg and images\/beach\.png\. You can also use river, /);
  assert.match(says('images/my-dog.jpg', []), /no picture called.*You can use river/); assert.match(says('images/my-dog.jpg', null), /no picture called/); // not in this site
  assert.match(says('images/zebra.jpg', Array.from({ length: 9 }, (_, i) => ({ file: `holiday-${i}.jpg` }))), /holiday-8\.jpg and 4 more\./);
  assert.match(says('images/.jpg', [{ file: 'picture.png' }]), /Yours: images\/picture\.png/);
});
