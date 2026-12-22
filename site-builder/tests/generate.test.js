// The generated files: valid, plain, matched to the outline, and the same in the zip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { LAYOUTS, TYPES } from '../src/core/types.js';
import { PICTURES } from '../src/core/pictures.js';
import { add, exampleProject, move, newProject, setProp, walk } from '../src/core/tree.js';
import { cleanHref, cssInUse, cssNews, linesToText, pageHtml, siteCss, siteFiles, writtenAt, zipName } from '../src/core/generate.js';
import { makeZip, readZip } from '../../shared/zip.js';

// The HTML standard's own rules (html-validate's "standard" set)
const checker = new HtmlValidate({ extends: ['html-validate:standard'] });
async function assertValid(html, note = '') {
  const r = await checker.validateString(html);
  assert.ok(r.valid, note + '\n' + r.results.flatMap((x) => x.messages.map((m) => `${m.line}: ${m.message} (${m.ruleId})`)).join('\n') + '\n' + html);
}
const html = (project) => linesToText(pageHtml(project.pages[0], project).lines);
const css = (project) => linesToText(siteCss(project));

test('the example site', async () => {
  const p = exampleProject(), h = html(p);
  await assertValid(h);
  assert.match(h, /<!-- Component: Hero -->\n {2}<section class="hero">\n {4}<h1>Come outside with Bush Club<\/h1>/);
  assert.match(h, /<div class="card-row" id="what-we-do">/);
  assert.match(h, /href="#what-we-do"/);
  assert.doesNotMatch(h, /data-|undefined|null/, 'nothing of the builder in the code');
  for (const { node } of walk(p.pages[0])) assert.ok(!h.includes(node.id));
});

test('every element and component, and an empty page, is valid HTML', async () => {
  await assertValid(html(newProject()), 'empty page');
  for (const type of Object.keys(TYPES).filter((t) => TYPES[t].group)) {
    const p = newProject(); add(p.pages[0], null, type);
    await assertValid(html(p), type);
  }
});

test('pages made by a random student stay valid', async () => {
  let seed = 3; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const types = Object.keys(TYPES);
  for (let k = 0; k < 40; k++) {
    const p = newProject(), page = p.pages[0];
    for (let i = 0; i < 25; i++) {
      const all = [...walk(page)].map((f) => f.node), pick = all[rnd(all.length || 1)];
      if (rnd(3) || !pick) add(page, pick?.id, types[rnd(types.length)]); else move(page, pick.id, ['up', 'down', 'in', 'out'][rnd(4)]);
    }
    await assertValid(html(p), 'page ' + k);
  }
});

test('what a student types is text, never code', async () => {
  const p = newProject(), page = p.pages[0], nasty = '"><script>alert(1)</script> & <b>';
  page.title = nasty;
  for (const type of ['heading', 'paragraph', 'image', 'link', 'button', 'list', 'hero']) {
    const n = add(page, null, type);
    for (const f of ['text', 'alt', 'href', 'anchor']) if (f in n.props) setProp(page, n.id, f, nasty);
  }
  const h = html(p);
  assert.doesNotMatch(h, /<script|<b>/);
  await assertValid(h);
  for (const bad of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', '']) assert.equal(cleanHref(bad), '#');
  assert.equal(cleanHref('www.abc.net.au'), 'https://www.abc.net.au');
  for (const ok of ['https://example.com/a?b=1', 'mailto:a@b.c', '#top', 'about.html']) assert.equal(cleanHref(ok), ok);
});

test('each part of the outline knows its lines', () => {
  const p = exampleProject(), { lines, ranges } = pageHtml(p.pages[0]);
  for (const { node, parent } of walk(p.pages[0])) {
    const [a, b] = ranges[node.id];
    assert.ok(a <= b && lines[a].node === node.id && lines[b].node === node.id);
    if (parent) assert.ok(a > ranges[parent.id][0] && b < ranges[parent.id][1]);
  }
});

test('CSS: theme first, only the parts in use, and a fourth card adds none', () => {
  const p = exampleProject(), before = css(p);
  assert.match(before, /^\/\* Theme.*\n:root \{/);
  const row = p.pages[0].children[1];
  add(p.pages[0], row.id, 'card');
  assert.equal(css(p), before);
  assert.doesNotMatch(before, /hero-centred/);
  setProp(p.pages[0], p.pages[0].children[0].id, 'layout', 'centred');
  assert.match(css(p), /\.hero-centred/); assert.match(html(p), /class="hero hero-centred"/);
  assert.doesNotMatch(css(newProject()), /\.hero|\.card|footer|img/);
  const names = (s) => new Set([...s.matchAll(/var\((--[a-z-]+)\)/g)].map((m) => m[1]));
  for (const v of names(css(p))) assert.ok(css(p).includes(`${v}:`), v + ' is set');
  assert.equal((css(p).match(/\{/g)).length, (css(p).match(/\}/g)).length);
});

test('the zip holds exactly the generated files, and every file the page asks for', async () => {
  const p = exampleProject(), files = siteFiles(p);
  assert.deepEqual(files.map((f) => f.name), ['index.html', 'css/style.css', 'images/forest.svg', 'images/desk.svg', 'images/river.svg']);
  const back = await readZip(makeZip(files.map((f) => ({ name: f.name, bytes: new TextEncoder().encode(f.text) }))));
  for (const f of files) assert.equal(new TextDecoder().decode(back.get(f.name)), f.text);
  for (const [, path] of html(p).matchAll(/(?:src|href)="([^"#:]+)"/g)) assert.ok(back.has(path), path);
  assert.equal(zipName(p), 'bush-club-website.zip');
  for (const pic of Object.values(PICTURES)) assert.ok(pic.alt && pic.svg.startsWith('<svg xmlns'));
});

test('rows and columns: valid, one set of rules however many there are, middles a second class', async () => {
  const p = newProject(), page = p.pages[0];
  for (const l of Object.keys(LAYOUTS)) add(page, null, 'row', l);
  const hero = add(page, null, 'hero'); add(page, hero.id, 'row', 'pictureText');
  await assertValid(html(p));
  assert.match(html(p), /<!-- Layout: Row -->\n {2}<div class="row">\n {4}<div class="column"><\/div>/);
  assert.match(html(p), /<div class="row row-middle">\n {4}<img/);
  assert.equal(css(p).match(/^\.row \{/gm).length, 1); assert.match(css(p), /\.row-middle/);
  assert.doesNotMatch(css(newProject()), /\.row|\.column/);
});

test('what a change did to style.css, in words', () => {
  const p = newProject(), page = p.pages[0];
  const after = (fn) => { const was = cssInUse(p); fn(); return cssNews(was, cssInUse(p)); };
  let row;
  assert.equal(after(() => { row = add(page, null, 'row', 'columns2'); }), 'Added the row rules to style.css.');
  assert.equal(after(() => add(page, null, 'row', 'columns3')), 'No new CSS: it shares the row rules.');
  assert.equal(after(() => setProp(page, row.id, 'align', 'middle')), 'Added the middle row rules to style.css.');
  assert.equal(after(() => add(page, null, 'heading')), '', 'plain elements have no rules of their own');
  assert.equal(after(() => add(page, null, 'hero')), 'Added the button and hero rules to style.css.');
  assert.equal(after(() => { page.children = []; }), 'Took the button, hero, row and middle row rules out of style.css: nothing uses them now.');
});

test('a written page: exactly what was typed, between the page’s own lines', () => {
  const p = newProject(), page = p.pages[0], typed = '<h1>Hi</h1>\n   <p class="card">odd   spaces</p>\n\n<img src="images/plant.svg" alt="A plant">';
  page.html = typed;
  const out = html(p), [from, to] = writtenAt(page);
  assert.equal(out.split('<body>\n')[1].split('\n</body>')[0], typed);
  assert.deepEqual(out.split('\n').slice(from, to), typed.split('\n'));
  assert.match(css(p), /\.card \{/); assert.match(css(p), /^img \{/m); assert.doesNotMatch(css(p), /\.hero|\.button/); // only what it uses
  assert.deepEqual(siteFiles(p).map((f) => f.name), ['index.html', 'css/style.css', 'images/plant.svg']);
  page.html = '<!-- <img src="images/hills.svg"> --><img src="cat.png"><img'; assert.deepEqual(siteFiles(p).map((f) => f.name), ['index.html', 'css/style.css']);
});

test('HTML copied out of a built page looks the same when it’s written', () => {
  const built = exampleProject(), wrote = newProject();
  const text = html(built);
  wrote.pages[0].html = text.slice(text.indexOf('<body>\n') + 7, text.indexOf('\n</body>')); wrote.look = built.look;
  assert.equal(css(wrote), css(built));
});
