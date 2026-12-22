// What a real browser makes of typed HTML (src/core/structure.js), in Chromium, as only a browser knows.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { MISTAKES } from '../mistakes.js';
import { exampleProject, add } from '../../src/core/tree.js';
import { TYPES } from '../../src/core/types.js';
import { pageHtml } from '../../src/core/generate.js';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
const page = await browser.newPage();
const out = await build({ entryPoints: [fileURLToPath(new URL('../../src/core/structure.js', import.meta.url))], bundle: true, format: 'iife', globalName: 'S', write: false });
await page.addScriptTag({ content: out.outputFiles[0].text });
const read = (html) => page.evaluate((h) => S.structureOf(h, (t) => new DOMParser().parseFromString(t, 'text/html')), html);

// One line for each thing: indented by how deep it is, with its line and anything unusual
const list = (node, depth = 0) => node.children.flatMap((c) => [
  '  '.repeat(depth) + c.tag + (c.line ? ' ' + c.line : '') + (c.added ? ' added' : '') + (c.copyOf ? ' copy of ' + c.copyOf : '') + (c.unclosed ? ` open, holds ${c.unclosed.holds.map((h) => h.tag).join(' ') || 'nothing'}` : ''),
  ...list(c, depth + 1)]);
const is = async (html, want) => { const s = await read(html); assert.deepEqual(list(s), want, html); return s; };

const LESSON = '<h1>Looking after a pothos</h1>\n<p>A pothos is a hard plant to kill.</p>\n<img src="images/plant.svg" alt="A green plant in a pot">\n<h2>What it needs</h2>\n<ul>\n  <li>Some light</li>\n  <li>Water once a week</li>\n  <li>A pot with holes</li>\n</ul>';

test('Lesson 1: five things on the page, and without </h2> the list is inside the heading', async () => {
  const s = await is(LESSON, ['h1 1', 'p 2', 'img 3', 'h2 4', 'ul 5', '  li 6', '  li 7', '  li 8']);
  assert.equal(s.children.length, 5); assert.equal(s.traced, true);
  assert.deepEqual(s.children[2].attrs, { src: 'images/plant.svg', alt: 'A green plant in a pot' });
  assert.deepEqual(s.children[4].children.map((c) => c.words), ['Some light', 'Water once a week', 'A pot with holes']);
  const broken = await is(LESSON.replace('</h2>', ''), ['h1 1', 'p 2', 'img 3', 'h2 4 open, holds ul', '  ul 5', '    li 6', '    li 7', '    li 8']);
  assert.equal(broken.children[3].words, 'What it needs'); // not the list's words too
});

test('the other ways to leave a tag open', async () => {
  await is('<h1>\nMy Dog\n<h1>\n<p>Brown</p>', ['h1 1', 'h1 3 open, holds p', '  p 4']); // slash forgotten
  await is('<h1>Chess<\\h1>\n<p>Tuesday</p>', ['h1 1 open, holds p', '  p 2']);
  await is('<article>\n<p>a</p>\n</aritcle>\n<p>b</p>', ['article 1 open, holds p p', '  p 2', '  p 4']);
  await is('<div class="card">\n<h2>a</h2>\n<p>b</p>', ['div 1 open, holds h2 p', '  h2 2', '  p 3']);
  await is('<h1>Title\n<p>a</p>\n<h2>Next</h2>', ['h1 1 open, holds p', '  p 2', 'h2 3']); // the next heading ends it
  await is('<h1>One <em>two</em>', ['h1 1 open, holds nothing', '  em 1']);
  await is('<h1>Title</h2>\n<p>a</p>', ['h1 1', 'p 2']); // any heading's end will do
});

test('one inside another of the same kind: the lines of them all, and only the outermost is marked', async () => {
  const s = await is('<section>\n<h1>a</h1>\n<section>\n<p>b</p>\n</section>\n<!-- </section> -->\n<footer>c</footer>', ['section 1 open, holds h1 section footer', '  h1 2', '  section 3', '    p 4', '  footer 7']);
  assert.deepEqual(s.children[0].unclosed.among, { opened: [1, 3], closed: [5] });
  const cards = await read('<div>\n<div>\n<p>a</p>\n<div>\n<p>b</p>\n</div>\n</div>\n<p>c</p>');
  assert.deepEqual(cards.children[0].unclosed.among, { opened: [1, 2, 4], closed: [6, 7] });
  const two = await read('<div>\n<div>\n<div>\n<p>b</p>\n</div>\n<p>c</p>'); // two missing, one end
  assert.deepEqual(two.children[0].unclosed.among, { opened: [1, 2, 3], closed: [5] }); assert.equal(two.children[0].children[0].unclosed, undefined);
  const none = await read('<div>\n<div>\n<p>b</p>'); assert.equal(none.children[0].unclosed.among, undefined); assert.equal(none.children[0].children[0].unclosed.line, 2);
  assert.equal((await read('<p>One <b>two</p>\n<p>Three</p>\n<p>Four</p>')).children[0].children[0].unclosed.copies, 1);
});

test('leaving out </p>, </li> or </td> works, so nothing is said to be open', async () => {
  await is('<p>One\n<p>Two\n<ul>\n<li>a\n<li>b\n</ul>', ['p 1', 'p 2', 'ul 3', '  li 4', '  li 5']);
});

test('what the browser put in or repeated', async () => {
  await is('<table>\n<tr><td>a</td></tr>\n</table>', ['table 1', '  tbody added', '    tr 2', '      td 2']);
  await is('<p>a</p>\n</p>\n<p>b</p>', ['p 1', 'p added', 'p 3']);
  await is('<p>One <b>two</p>\n<p>Three</p>', ['p 1', '  b 1 open, holds nothing', 'b copy of 1', '  p 2']);
});

test('tags that aren’t tags, and things that count as one', async () => {
  await is('<!-- <p>old</p> -->\n<svg><circle r="1"/></svg>\n<textarea><b>x</b></textarea>\n<style>p > a { }</style>\n<img alt="a > b" src="x">\n<P CLASS=big>y</P>', ['svg 2', 'textarea 3', 'style 4', 'img 5', 'p 6']);
  assert.deepEqual(await read(''), { tag: 'body', words: '', children: [], traced: true });
  assert.equal((await read('Just words')).words, 'Just words');
  assert.equal((await read('<template><p>a</p></template><p>b</p>')).traced, true);
});

test('a half-typed tag: the structure is still right, and lines are kept as far as it', async () => {
  const s = await is('<h1>Chess Club</h1>\n<p>Tuesday</p>\n<a href="https://\n<h2>Who</h2>\n<p class="x">Anyone</p>', ['h1 1', 'p 2', 'a', '  p']);
  assert.equal(s.traced, false);
});

test('every mistake example: never a trace of the numbering, and the lines are real', async () => {
  for (const [name, html] of MISTAKES) {
    const s = await read(html), lines = html.split('\n'), text = JSON.stringify(s);
    assert.doesNotMatch(text, /data-structure-tag/, name);
    const walk = (n) => n.children.forEach((c) => { if (c.line) assert.match(lines[c.line - 1].toLowerCase(), new RegExp('<' + c.tag), name); walk(c); });
    walk(s);
    if (!/half way/i.test(name)) assert.equal(s.traced, true, name);
  }
});

test('a page made by the builder gives the same structure, with nothing added or open', async () => {
  const project = exampleProject(), p = project.pages[0];
  for (const t of Object.keys(TYPES).filter((k) => TYPES[k].group)) add(p, null, t);
  const text = pageHtml(p, project).lines.map((l) => l.text), s = await read(text.slice(text.indexOf('<body>') + 1, text.indexOf('</body>')).join('\n'));
  assert.equal(s.traced, true); assert.doesNotMatch(list(s).join('\n'), /added|copy|open/);
  assert.ok(list(s).length > 20);
});

test('a long page is quick enough to read at every pause in typing', async () => {
  const ms = await page.evaluate((h) => { const t = performance.now(); for (let i = 0; i < 5; i++) S.structureOf(h, (x) => new DOMParser().parseFromString(x, 'text/html')); return (performance.now() - t) / 5; }, (LESSON + '\n').repeat(100));
  console.log(`# 900 lines: ${ms.toFixed(0)} ms`);
  assert.ok(ms < 500, `${ms} ms`);
});
