import test from 'node:test';
import assert from 'node:assert/strict';
import { blockChecks, contain } from '../src/core/contain.js';
import { add, newProject } from '../src/core/tree.js';
import { linesToText, pageHtml, pagesWithFixes } from '../src/core/generate.js';

test('HTML with nothing to put right comes back exactly as typed', () => {
  for (const s of ['', 'words & 3 < 4', '<h3>Hi</h3>\n<p>One<p>Two', '<ul><li>a<li>b<ul><li>c</ul></ul>', '<table><tr><td>1<td>2<tr><td>3</table>', '<dl><dt>a<dd>b</dl>', '<IMG SRC="a.png"><br/><hr>', '<style>\np { color: red }\n</style>', '<script>if (1 < 2) "</b>"</script>', '<!-- a <b> note -->', '<svg viewBox="0 0 9 9"><title>x</title><path d="M0 0"/></svg>',
    '<select><option>a<option>b</select>', '<a href=x title=\'a "b"\'>link</a>', '<div\n  class="card">\n<b>x</b></div>', '<details><summary>a</summary>b</details>', '<textarea></b></textarea>']) assert.deepEqual(contain(s), { html: s, changed: false }, s);
});
test('what’s missing is added, and what’s extra left out, with a comment that says so', () => {
  const is = (typed, re) => { const r = contain(typed); assert.ok(r.changed, typed); assert.match(r.html, re); };
  is('<style>\np {}', /^<style>\np \{\}\n<\/style> <!-- added by Site Builder: this style wasn’t closed -->$/);
  is('<div><b>x', /^<div><b>x<\/b> <!-- added by .* b .*-->\n<\/div> <!-- added by .* div wasn’t closed -->$/);
  is('<a href="x>go</a>', /^<a href="x>go<\/a>"> <!-- .*wasn’t finished -->/); is('<!-- hm', /^<!-- hm --> <!-- .*comment/); is('</div></section>x', /^<!-- left out by Site Builder: an extra closing div --><!-- .* section -->x$/);
});
test('the code after a block is whole, the typing is kept, and there’s always something said', () => {
  const p = newProject(), [home] = p.pages, block = add(home, null, 'html'), next = add(home, null, 'heading'); block.props.html = '<p>ok</p>'; assert.deepEqual(pagesWithFixes(p), []);
  block.props.html = '<style>h2 {'; next.props.text = 'After'; const { lines, ranges } = pageHtml(home, p), text = linesToText(lines);
  assert.match(text, /<style>h2 \{\n +<\/style> <!-- added by Site Builder[^\n]*-->\n +<\/div>\n +<h1>After<\/h1>/); assert.equal(block.props.html, '<style>h2 {'); assert.match(lines[ranges[next.id][0]].text, /After/); assert.deepEqual(pagesWithFixes(p), [home]);
  for (const s of ['<style>', '<b>', '</section></div>', '<!--', '<div class="a', '<', '<body>', '<plaintext>', '<select><div>', '<svg><g>']) assert.ok(!contain(s).changed || blockChecks(s, []).length, s);
});
