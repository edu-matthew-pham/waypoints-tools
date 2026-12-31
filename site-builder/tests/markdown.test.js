// The Markdown a sentence can use
import test from 'node:test';
import assert from 'node:assert/strict';
import { asTyped, changeLinks, linksIn, parse, plainWords, removeLink, setLink, splitSentence, toggleMark } from '../src/core/markdown.js';
import { linesToText, pageHtml, sentence, siteFiles } from '../src/core/generate.js';
import { brokenLinks, addPage, renamePage } from '../src/core/pages.js';
import { VERSION, add, newProject, readProject, setProp } from '../src/core/tree.js';
import { readSaved, saveText } from '../src/core/file.js';
import { describe } from '../src/core/types.js';
import { createComponent } from '../src/core/components.js';
import { HtmlValidate } from 'html-validate';

const is = (list) => { for (const [md, html] of list) assert.equal(sentence(md), html, md); };
// '|' marks what's selected
const at = (s) => { const from = s.indexOf('|'), to = s.lastIndexOf('|'); return from === to ? [s.replace('|', ''), from, from] : [s.replaceAll('|', ''), from, to - 1]; };
const show = (r) => r && r.text.slice(0, r.from) + '|' + r.text.slice(r.from, r.to) + '|' + r.text.slice(r.to);
const bold = (s) => show(toggleMark(...at(s), '**')), italic = (s) => show(toggleMark(...at(s), '*'));

test('bold, italic and links become tags, inside each other too', () => is([
  ['Meet **every Thursday** at *lunch*.', 'Meet <strong>every Thursday</strong> at <em>lunch</em>.'], ['Read [our guide](our-guide.html) first', 'Read <a href="our-guide.html">our guide</a> first'],
  ['**a *b* c**', '<strong>a <em>b</em> c</strong>'], ['*a **b** c*', '<em>a <strong>b</strong> c</em>'], ['***both***', '<strong><em>both</em></strong>'], ['**a *b***', '<strong>a <em>b</em></strong>'], ['*a **b***', '<em>a <strong>b</strong></em>'],
  ['**[a](b.html)**', '<strong><a href="b.html">a</a></strong>'], ['[**a** b](c.html#d)', '<a href="c.html#d"><strong>a</strong> b</a>'], ['**a** and **b**', '<strong>a</strong> and <strong>b</strong>'],
  ['[wiki](https://en.wikipedia.org/wiki/Moon_(film))', '<a href="https://en.wikipedia.org/wiki/Moon_(film)">wiki</a>'], ['(*x*), "**y**"!', '(<em>x</em>), "<strong>y</strong>"!'],
]));
test('what doesn’t make sense stays as typed, and nothing typed can become a tag', () => is([
  ['5 * 3 * 2', '5 * 3 * 2'], ['5*3*2', '5*3*2'], ['** not bold **', '** not bold **'], ['**unfinished', '**unfinished'], ['a ** b', 'a ** b'], ['****', '****'], ['*', '*'], ['* item', '* item'], ['snake_case_name', 'snake_case_name'],
  ['[no address]', '[no address]'], ['[a] (b)', '[a] (b)'], ['[a](b c)', '[a](b c)'], ['[](b)', '[](b)'], ['a \\*b\\* \\[c\\](d)', 'a *b* [c](d)'], ['C:\\new', 'C:\\new'], ['<b>x</b> **<i>**', '&lt;b&gt;x&lt;/b&gt; <strong>&lt;i&gt;</strong>'],
  ['[x](javascript:alert(1))', '<a href="#">x</a>'], ['[x](a"onclick=b)', '<a href="a&quot;onclick=b">x</a>'], ['', ''],
]));
test('Bold and Italic: on, off, whole words, and tidy when some of it already is', () => {
  assert.equal(bold('Meet |every Thursday| now'), 'Meet **|every Thursday|** now'); assert.equal(bold('Meet **|every Thursday|** now'), 'Meet |every Thursday| now'); assert.equal(bold('Meet |**every Thursday**| now'), 'Meet |every Thursday| now');
  assert.equal(bold('Meet ev|er|y day'), 'Meet **|every|** day'); assert.equal(bold('Meet ev|ery'), 'Meet **|every|**'); assert.equal(bold('Meet| every |day'), 'Meet **|every|** day'); assert.equal(bold('a | b'), null);
  assert.equal(italic('**|x|**'), '***|x|***'); assert.equal(italic('***|x|***'), '**|x|**'); assert.equal(bold('***|x|***'), '*|x|*'); assert.equal(bold('|a **b** c|'), '**|a b c|**'); assert.equal(bold('|a **b| c** d'), '**|a b c|** d');
  assert.equal(bold('read [|our guide|](a.html)'), 'read [**|our guide|**](a.html)'); assert.equal(bold('|read [our| guide](a.html)'), '**|read [our guide](a.html)|**'); assert.equal(bold('**one tw|o** three|'), '**|one two three|**');
  for (const s of ['a |b c| d', '|a|', 'x **|y|** z', '*a |b| c*', '|a *b* c|']) for (const f of [bold, italic]) assert.equal(f(f(s))?.replaceAll('|', '').replaceAll('*', ''), at(s)[0].replaceAll('*', ''), s); // never loses a word
});
test('Link: make one, change where it goes, take it off', () => {
  const link = (s, href) => show(setLink(...at(s), href)), off = (s) => show(removeLink(...at(s)));
  assert.equal(link('Read |our guide| first', 'a.html'), 'Read [|our guide|](a.html) first'); assert.equal(link('Read [our| guide](a.html) first', 'b.html'), 'Read [|our guide|](b.html) first'); assert.equal(off('Read [our| guide](a.html) first'), 'Read |our guide| first');
  assert.equal(link('|see [1]|', 'a.html'), '[|see \\[1\\]|](a.html)'); assert.equal(link('|x|', 'https://a.b/c (d)'), '[|x|](https://a.b/c%20%28d%29)'); assert.equal(link('a **b| c** d|', 'x'), 'a [|**b c** d|](x)'); assert.equal(off('no |link|'), null);
  assert.deepEqual(linksIn('[a](b) **[c](d)** \\[e](f)'), ['b', 'd']); assert.equal(changeLinks('[a](b) [c](b)', () => 'zz'), '[a](zz) [c](zz)');
});
test('splitting a sentence keeps both halves whole', () => {
  const split = (s) => splitSentence(...at(s)).join(' / ');
  assert.equal(split('a **b | c** d'), 'a **b** / **c** d'); assert.equal(split('**|a** b'), ' / **a** b'); assert.equal(split('**a|** b'), '**a** / b'); assert.equal(split('**a *b| c* d**'), '**a *b*** / ***c* d**'); assert.equal(split('see [our| guide](a.html) now'), 'see [our guide](a.html) / now'); assert.equal(split('one| two'), 'one / two');
  for (const s of ['**a *b*** / ***c* d**']) for (const half of s.split(' / ')) assert.doesNotMatch(sentence(half), /\*/);
});
test('on a site: only sentences have it, links are checked and follow a renamed page, the outline shows words', async () => {
  const p = newProject(), [home] = p.pages, about = addPage(p, 'About'); const para = add(home, null, 'paragraph'), head = add(home, null, 'heading');
  setProp(home, para.id, 'text', 'Read **[about us](about.html#team)** or [this](nope.html).'); setProp(home, head.id, 'text', '**Not** bold');
  const html = () => linesToText(pageHtml(home, p).lines); assert.match(html(), /<p>Read <strong><a href="about.html#team">about us<\/a><\/strong> or <a href="nope.html">this<\/a>\.<\/p>/); assert.match(html(), /<h1>\*\*Not\*\* bold<\/h1>/);
  assert.deepEqual(brokenLinks(p).map((l) => l.href), ['about.html#team', 'nope.html']); renamePage(p, about.id, 'Our team'); assert.match(para.props.text, /\(our-team\.html#team\)/);
  assert.match(describe(para), /Read about us/); assert.equal(plainWords(para.props.text), 'Read about us or this.');
  const r = await new HtmlValidate({ extends: ['html-validate:standard'], rules: { 'no-trailing-whitespace': 'off' } }).validateString(siteFiles(p).find((f) => f.name === 'index.html').text); assert.ok(r.valid, JSON.stringify(r.results[0]?.messages));
});
test('sites from before this look just as they did, and new ones open as saved', () => {
  const p = newProject(), para = add(p.pages[0], null, 'paragraph'), old = (text) => { setProp(p.pages[0], para.id, 'text', text); const d = JSON.parse(saveText(p)); d.version = 3; return readProject(d).pages[0].children[0].props.text; };
  for (const t of ['**wow** [a](b)', 'C:\\*x\\*', 'plain', '5 * 3']) assert.equal(sentence(old(t)), t); assert.equal(old('5 * 3'), '5 * 3'); assert.equal(asTyped('hello'), 'hello');
  setProp(p.pages[0], para.id, 'text', '**wow**'); assert.equal(readSaved(new TextEncoder().encode(saveText(p))).pages[0].children[0].props.text, '**wow**');
  assert.ok(parse('*a '.repeat(3000)).length, 'quick even when nothing matches');
});
test('My components keep the bold in their sentences, and stars from before version 9 stay stars in them too', () => {
  const p = newProject(), [home] = p.pages, cards = add(home, null, 'cards'), card = cards.children[0], text = card.children.find((c) => c.type === 'paragraph');
  setProp(home, text.id, 'text', '**Free** entry'); const made = createComponent(p, card, 'Event card', () => 'c1'); assert.ok(made);
  const copy = add(home, cards.id, 'card', undefined, p.components[0]); assert.match(linesToText(pageHtml(home, p).lines), /<p><strong>Free<\/strong> entry<\/p>[\s\S]*<p><strong>Free<\/strong> entry<\/p>/); assert.ok(copy);
  const words = (q) => q.components[0].template.children.find((c) => c.type === 'paragraph').props.text, data = JSON.parse(saveText(p));
  assert.equal(words(readProject(data)), '**Free** entry'); for (const version of [7, 8]) assert.equal(sentence(words(readProject({ ...data, version }))), '**Free** entry');
});
test('a version 8 site opens with its stars and brackets just as typed, everywhere, and stays that way once saved again', () => {
  const typed = '**Free** entry, *bring* [a hat](hat.html), 5*3 \\* C:\\[x]', p = newProject(), [home] = p.pages, all = [];
  const put = (n) => { setProp(home, n.id, 'text', typed); all.push(n.id); };
  put(add(home, null, 'paragraph')); const list = add(home, null, 'list'); put(list.children[0]);
  const section = add(home, null, 'section'); put(section.children[1]); createComponent(p, section, 'Notice', () => 'c1'); add(home, section.id, 'section', undefined, p.components[0]);
  const table = add(home, null, 'table'); table.props.headers = [typed, 'b']; table.props.rows = [[typed, 'c']]; const form = add(home, null, 'form'); form.props.fields = [{ label: typed, kind: 'text' }]; form.props.submit = typed;
  const old = { ...JSON.parse(saveText(p)), version: 8 }, seen = typed.replace(/&/g, '&amp;'), html = (q) => linesToText(pageHtml(q.pages[0], q).lines);
  const count = (q) => html(q).split(seen).length - 1; // paragraph, list item, text section, its copy, two table cells, a form label and its button
  const opened = readProject(old); assert.equal(count(opened), 8); assert.doesNotMatch(html(opened), /<strong>|<em>|<a /); assert.deepEqual(brokenLinks(opened), []);
  const again = readSaved(new TextEncoder().encode(saveText(opened))); assert.equal(JSON.parse(saveText(opened)).version, VERSION); assert.equal(count(again), 8); assert.equal(html(again), html(opened));
  const copy = add(again.pages[0], null, 'section', undefined, again.components[0]); assert.ok(copy); assert.equal(count(again), 9, 'a new copy of the saved component too');
  // from version 9 the same words are Markdown in sentences, and still plain in tables and forms
  const now = html(readProject({ ...old, version: 9 })); assert.equal(now.split('<strong>Free</strong> entry, <em>bring</em> <a href="hat.html">a hat</a>').length - 1, 4); assert.equal(now.split(seen).length - 1, 4);
});
