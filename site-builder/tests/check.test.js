import test from 'node:test';
import assert from 'node:assert/strict';
import { checkHtml, inShort } from '../src/core/check.js';
import { exampleProject, add } from '../src/core/tree.js';
import { tagPairs } from '../src/core/tag-pairs.js';
import { MISTAKES } from './mistakes.js';
import { TYPES } from '../src/core/types.js';
import { linesToText, pageHtml } from '../src/core/generate.js';

const one = (html, line, re) => { const f = checkHtml(html); assert.equal(f.length, 1, html + '\n' + JSON.stringify(f)); assert.equal(f[0].line, line, html + '\n' + f[0].text); assert.match(f[0].text, re); };

test('good HTML gets no messages', () => {
  for (const ok of ['', '<p>Just words</p>', '<h1>Hi</h1>\n<p>One <strong>two</strong> <a href="#x">three</a><br>four</p>', '<ul>\n  <li>A</li>\n  <li>B\n    <ol><li>C</li></ol>\n  </li>\n</ul>',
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
  one('< p>x</p>', 1, /Take out the space/);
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

test('what beginners type first: words with no tag, a lost <, things inside a heading', () => {
  one('Netball', 1, /“Netball” isn’t inside a tag\. For a heading, write <h1>Netball<\/h1>/);
  one('<h1>Netball</h1>\nI like it.', 2, /For a sentence, write <p>I like it\.<\/p>/);
  one('<h1>A</h1>\nI <strong>really</strong> like it.', 2, /Put <p> before it/);
  one('<h1>Netball/h1>', 1, /\/h1> is missing its < at the start/); one('h1>Netball</h1>', 1, /^h1> is missing its </);
  one('<h1Netball</h1>', 1, /<h1> is missing its >/);
  one('<h1>Netball<p>I like it.</p></h1>', 1, /A <p> can’t go inside a heading\. Put <\/h1> before the <p>/);
  one('<h1>Netball\n<ul>\n<li>x</li>\n</ul>\n</h1>', 2, /A list can’t go inside a heading/); one('<h1>A <h2>b</h2></h1>', 1, /A <h2> can’t go inside a heading/);
  for (const ok of ['<h1>A <em>b</em> <img src="images/hills.svg" alt=""></h1>', '<div>Words in a box</div>', '<h1>x</h1>\n<hr>\n–', '<p>and/or > x</p>', '<p>a/b>c</p>']) assert.deepEqual(checkHtml(ok), [], ok);
});
test('a fix puts it right, and brings no new mistake', () => {
  let n = 0;
  for (const html of ['Netball', '<h1>A</h1>\nI like it.', '<h1>Netball', '<h1>Netball<h1>', '<h1>Netball</h1', '<h1Netball</h1>', '<h1 Netball</h1>', '<hl>Netball</hl>', '<h1>Netball</h2>', '< h1>Netball</h1>', '<h1>Netball</ h1>', '<h1>Netball<\\h1>', 'h1>Netball</h1>', '<h1>Netball/h1>', '<h1>N<p>x</p></h1>', '<p>x<p>', '<heading>x</heading>', '<img scr="images/hills.svg" alt="">', '<article>\nx\n</aritcle>', ...MISTAKES.map((m) => m[1])]) for (const f of checkHtml(html).filter((x) => x.fix)) {
    let t = html; for (const [a, b, put] of [...f.fix].sort((x, y) => y[0] - x[0])) t = t.slice(0, a) + put + t.slice(b);
    const now = checkHtml(t).filter((x) => !x.tip), was = checkHtml(html).filter((x) => !x.tip); n++;
    assert.equal(now.length, was.length - 1, `${html}\n-> ${t}\n${JSON.stringify(now)}`);
  }
  assert.ok(n > 20);
});
test('tags in pairs, and the ones with nothing to go with', () => {
  const alone = (html) => tagPairs(html).filter((t) => t.alone).map((t) => html.slice(t.from, t.to));
  const [a, , , b] = tagPairs('<h1>A <em>b</em></h1>'); assert.equal(a.mate, b); assert.equal(b.mate, a);
  assert.deepEqual(alone('<h1>x</h1><p>y<br></p><img src="a"><table><tr><td>1</table>'), []);
  assert.deepEqual(alone('<h1>x<h1>'), ['<h1>', '<h1>']); assert.deepEqual(alone('<h1>x</h2>'), ['<h1>', '</h2>']); assert.deepEqual(alone('<p>a<p>b</p>'), ['<p>']);
  assert.deepEqual(alone('<div><div>x</div>'), []); assert.deepEqual(alone('<!-- <p> --><style>p>a{}</style>'), []);
});
test('a few words for beside the tag', () => {
  const says = (html) => inShort(checkHtml(html)[0], html);
  for (const [html, words] of [['<h1>A</h2>', 'Make this </h1>'], ['<h1>A<h1>', 'Make this </h1>'], ['<hl>A</hl>', 'Make this <h1>'], ['<h1>A/h1>', 'Add the missing <'], ['<h1>A</h1', 'Add the missing >'], ['<h1>A', 'This needs its </h1>'], ['A', 'Put this in <h1>'],
    ['<h1>A<p>b</p></h1>', 'Put </h1> before this'], ['<img scr="images/hills.svg" alt="">', 'Change scr to src'], ['<img src="river.svg" alt="x">', 'Try images/river.svg'], ['<img src="images/hills.svg>', 'Look here']]) assert.equal(says(html), words, html);
});
test('an extra < or >, a closing quote too early, and pictures nearly named', () => {
  one('<h1>>A</h1>', 1, /extra > after <h1>/); one('<<h1>A</h1>', 1, /extra </); one('<h1>A<</h1>', 1, /extra </); one('<h1>A</h1>>', 1, /extra > after <\/h1>/); one('<ul>\n<li>x</li>>\n</ul>', 2, /extra >/); one('<p>x<.p>', 1, /needs a slash: <\/p>, not <\.p>/);
  one('<img src="images/river.svg" alt="A rive"r>', 1, /too early\. Put it after r/);
  for (const src of ['images/rivr.svg', 'river.svg', 'image/river.svg', 'images/river']) one(`<img src="${src}" alt="Water">`, 1, /Did you mean images\/river\.svg\?/);
  one('<img src="images/river.svg" alt="A plant in a pot">', 1, /goes with another picture/); assert.equal(checkHtml('<img src="images/river.svg" alt="A plant in a pot">')[0].tip, true);
  for (const ok of ['<p>a <span>></span> b</p>', '<p>1 > 0</p>', '<p>x >> y</p>', '<img src="images/plant.svg" alt="A plant in a pot">', '<a href="#b"class="c">x</a><p id="b">y</p>']) assert.deepEqual(checkHtml(ok), [], ok);
});

test('a numeric closing tag is flagged at the typo, not as an optional paragraph end', () => {
  const found = checkHtml('<p>Water\n</2>\n<p>Bring a bottle</p>');
  assert.equal(found.length, 1);
  assert.equal(found[0].line, 2);
  assert.equal(found[0].tip, undefined);
  assert.match(found[0].text, /<\/2>.*<\/p>/);
});
