import test from 'node:test';
import assert from 'node:assert/strict';
import { DESCRIBE, checkHtml } from '../src/core/check.js';
import { putPicture } from '../src/core/put-picture.js';

const F = 'images/dog.png', TAG = `<img src="${F}" alt="[${DESCRIBE}]">`;
// | is the caret; [ ] is what ends up selected
const put = (s) => { const at = s.indexOf('|'), r = putPicture(s.replace('|', ''), at, F); return r.html.slice(0, r.from) + '[' + r.html.slice(r.from, r.to) + ']' + r.html.slice(r.to); };
const same = (from, to) => assert.equal(put(from), to, from);

test('a chosen picture goes where the caret is, on its own line where it can', () => {
  same('|', TAG); same('<h1>a</h1>\n|\n<p>b</p>', `<h1>a</h1>\n${TAG}\n<p>b</p>`); same('<h1>a</h1>\n|', `<h1>a</h1>\n${TAG}`);
  same('<div>\n  <p>a</p>|\n</div>', `<div>\n  <p>a</p>\n  ${TAG}\n</div>`); same('<div>\n  |<p>a</p>\n</div>', `<div>\n  ${TAG}\n  <p>a</p>\n</div>`);
  same('<div>\n|  <p>a</p>\n</div>', `<div>\n  ${TAG}\n  <p>a</p>\n</div>`); same('<p>one |two</p>', `<p>one ${TAG}two</p>`); same('<p>Bis|cuit is</p>', `<p>Biscuit${TAG} is</p>`);
});
test('never inside another tag, a comment or a style', () => {
  same('<p cla|ss="x">a</p>\n<p>b</p>', `<p class="x">a</p>\n${TAG}\n<p>b</p>`); same('<p>a</|p>', `<p>a</p>\n${TAG}`);
  same('<!-- a\n b| \nc -->\n<p>d</p>', `<!-- a\n b \nc -->\n${TAG}\n<p>d</p>`); same('<style>\np { c|olor: red }\n</style>', `<style>\np { color: red }\n</style>\n${TAG}`);
  same('<p>a</p>\n<p|\n<p>b</p>', `<p>a</p>\n<p\n${TAG}\n<p>b</p>`);
});
test('inside an <img>, only the address changes, and a description stays', () => {
  same('<img src="|" alt="My dog">', `<img src="${F}" alt="My dog[]">`); same('<img alt="My dog" class="big" src="images/old.png"|>', `<img alt="My dog[]" class="big" src="${F}">`);
  same('<img src="|">', `<img src="${F}" alt="[${DESCRIBE}]">`); same('<img |>', `<img src="${F}" alt="[${DESCRIBE}]" >`); same('<img src=old.png| width="3">', `<img src="${F}" alt="[${DESCRIBE}]" width="3">`);
  same('<img src="a.png|" alt="">', `<img src="${F}" alt="[]">`); same(`<img src="a|" alt="${DESCRIBE}">`, TAG); same('<img alt="the src=x one" sr|c="a">', `<img alt="the src=x one[]" src="${F}">`);
  same('<img\n  src="a|"\n  alt="b">', `<img\n  src="${F}"\n  alt="b[]">`);
});
test('a half-typed <img> is finished', () => {
  for (const s of ['<img|', '<img |', '<img src|', '<img src=|', '<img src="|', '<img src="images/|']) { same(s, TAG); same(`<h1>a</h1>\n  ${s}\n<p class="x">b</p>`, `<h1>a</h1>\n  ${TAG}\n<p class="x">b</p>`); }
  same('<img alt="My dog" src="|\n<p class="x">b</p>', `<img src="${F}" alt="My dog[]">\n<p class="x">b</p>`);
});
test('anywhere in a page: nothing they typed is lost, and it adds no new mistakes', () => {
  const page = '<!-- hi -->\n<h1 class="a">My dog</h1>\n<style>p > a { color: red }</style>\n<section>\n  <p>This is <b>Biscuit</b>.</p>\n  <hr>\n</section>\n<p>End &lt; here</p>\n';
  for (let i = 0; i <= page.length; i++) {
    const r = putPicture(page, i, F), tag = `<img src="${F}" alt="${DESCRIBE}">`;
    assert.equal(r.html.slice(r.from, r.to), DESCRIBE); assert.equal(r.html.replace(tag, '').replace(/\s/g, ''), page.replace(/\s/g, ''), String(i));
    assert.deepEqual(checkHtml(r.html, undefined, [{ file: 'dog.png' }]).filter((f) => !f.tip), [], `${i}\n${r.html}`);
  }
});
test('words nobody wrote over get a reminder, as a tip', () => {
  const [f, ...more] = checkHtml(`<img src="images/river.svg" alt="${DESCRIBE}">`); assert.deepEqual(more, []); assert.equal(f.tip, true); assert.match(f.text, /write over/);
  assert.deepEqual(checkHtml('<img src="images/river.svg" alt="A river">'), []);
});
