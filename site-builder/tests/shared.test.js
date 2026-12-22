// The navbar and the one footer, on the five-page portfolio starter (tests/starters: its longer middle sections are left out)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { footersReplaced, settle, sharedBefore } from '../src/core/shared.js';
import { aboveFooter, add, dropAim, duplicate, move, movePlace, newProject, placeFor, readProject, remove, setProp, walk } from '../src/core/tree.js';
import { addPage, brokenLinks, copyPage, removePage, renamePage } from '../src/core/pages.js';
import { readSaved, saveText } from '../src/core/file.js';
import { linesToText, pageHtml, siteCss, siteFiles } from '../src/core/generate.js';
import { checkHtml } from '../src/core/check.js';

const portfolio = () => readProject(JSON.parse(readFileSync(new URL('./starters/portfolio.site.json', import.meta.url), 'utf8')));
const on = (project, page, fn) => { const was = sharedBefore(page), r = fn(); settle(project, was); return r; };
const html = (p, i) => linesToText(pageHtml(p.pages[i], p).lines), nav = (p, i) => /<nav class="navbar">[\s\S]*?<\/nav>/.exec(html(p, i))?.[0];
const kinds = (page) => page.children.map((n) => n.type).join(' ');

test('a navbar goes on every built page, fills itself in, marks the page, and leaves out pages that are unticked', () => {
  const p = portfolio(), [home, trail, , , about] = p.pages;
  const bar = on(p, trail, () => add(p.pages[1], null, 'navbar'));
  for (const page of p.pages) assert.equal(page.children[0], bar);
  for (const page of p.pages.slice(1, 4)) page.menu = false;
  assert.equal(nav(p, 4), '<nav class="navbar">\n    <a class="navbar-name" href="index.html">Ari’s work</a>\n    <a href="index.html">Home</a>\n    <a href="about.html" aria-current="page">About</a>\n  </nav>');
  assert.equal((nav(p, 1).match(/<a /g)).length, 3); assert.doesNotMatch(nav(p, 1), /aria-current/, 'a page that isn’t in the menu marks nothing');
  assert.match(html(p, 0), /<!-- Component: Navbar \(the same on every page\) -->/);
  renamePage(p, about.id, 'Who am I & why'); assert.match(nav(p, 0), /<a href="who-am-i-why.html">Who am I &amp; why<\/a>/);
  bar.props.brand = ''; assert.doesNotMatch(nav(p, 0), /navbar-name/);
  assert.match(linesToText(siteCss(p)), /\.navbar \{/); assert.deepEqual(brokenLinks(p), []); for (let i = 0; i < 5; i++) assert.deepEqual(checkHtml(html(p, i).split('<body>')[1].split('</body>')[0]), []);
  assert.equal(add(home, null, 'navbar'), null); assert.match(placeFor(home, null, 'navbar').why, /already has a navbar/);
  on(p, home, () => remove(home, bar.id)); for (const page of p.pages) assert.doesNotMatch(kinds(page), /navbar/);
});

test('one footer for every page: it takes the place of the others, changes everywhere, and can be split up again', () => {
  const p = portfolio(), [home, trail] = p.pages, foot = trail.children.at(-1);
  assert.equal(footersReplaced(p, trail), 4);
  on(p, trail, () => setProp(trail, foot.id, 'shared', 'yes'));
  for (const page of p.pages) { assert.equal(page.children.at(-1), foot); assert.equal(kinds(page).match(/footer/g).length, 1); }
  on(p, home, () => setProp(home, foot.children[0].id, 'text', 'By Ari, 2027')); for (let i = 0; i < 5; i++) assert.match(html(p, i), /By Ari, 2027/);
  on(p, home, () => setProp(home, foot.id, 'shared', ''));
  assert.equal(new Set(p.pages.map((x) => x.children.at(-1).id)).size, 5); assert.equal(p.footer, null); for (let i = 0; i < 5; i++) assert.match(html(p, i), /By Ari, 2027/);
  const own = home.children.at(-1); on(p, home, () => setProp(home, own.id, 'shared', 'yes')); on(p, trail, () => remove(trail, own.id)); for (const page of p.pages) assert.doesNotMatch(kinds(page), /footer/);
});

test('shared parts stay first and last, can’t be copied, and new pages get them but typed ones don’t', () => {
  const p = portfolio(), [home] = p.pages, bar = on(p, home, () => add(home, null, 'navbar')), foot = home.children.at(-1);
  on(p, home, () => setProp(home, foot.id, 'shared', 'yes'));
  const hero = home.children[1], last = home.children.at(-2);
  assert.match(movePlace(home, bar.id, 'down').why, /stays at the top/); assert.match(movePlace(home, foot.id, 'up').why, /stays at the bottom/); assert.match(movePlace(home, hero.id, 'up').why, /already at the top/); assert.match(movePlace(home, last.id, 'down').why, /already at the bottom/);
  assert.match(dropAim(home, { id: foot.id }, hero.id).why, /stays at the bottom/); assert.deepEqual(aboveFooter(home, { type: 'hero' }, { id: bar.id, where: 'before' }), { id: bar.id, where: 'after' });
  assert.equal(duplicate(home, bar.id), null); assert.equal(duplicate(home, foot.id), null); assert.equal(on(p, home, () => add(home, bar.id, 'image')), home.children[1]);
  const fresh = on(p, home, () => addPage(p)); assert.equal(kinds(fresh), 'navbar footer'); const copy = on(p, home, () => copyPage(p, home.id)); assert.equal(copy.children[0], bar); assert.equal(kinds(copy), kinds(home));
  on(p, fresh, () => { fresh.html = '<nav></nav>'; }); assert.deepEqual(fresh.children, []); assert.ok(p.navbar && p.footer, 'writing a page doesn’t take them from the others');
  on(p, fresh, () => { delete fresh.html; }); assert.equal(kinds(fresh), 'navbar footer'); on(p, fresh, () => removePage(p, fresh.id)); assert.equal(p.navbar, bar);
});

test('files hold each shared part once, and open the same; older files still open', () => {
  const p = portfolio(), [home, trail] = p.pages; on(p, home, () => add(home, null, 'navbar')); on(p, home, () => setProp(home, home.children.at(-1).id, 'shared', 'yes')); trail.menu = false;
  const text = saveText(p), back = readSaved(new TextEncoder().encode(text));
  assert.equal(text.match(/"navbar"/g).length, 2, 'its name and its type'); assert.equal(text.match(/Made by Ari/g).length, 1);
  assert.equal(saveText(back), text); assert.equal(back.pages[3].children[0], back.navbar); assert.deepEqual(siteFiles(back), siteFiles(p));
  assert.equal(portfolio().navbar, null); assert.equal(newProject().navbar, null);
  const odd = JSON.parse(text); odd.navbar = { type: 'hero' }; odd.footer = { type: 'footer', props: {} }; odd.pages[0].children.push({ type: 'navbar', props: {} }); const o = readProject(odd); assert.ok(!o.navbar && !o.footer && !kinds(o.pages[0]).includes('navbar'));
  for (const page of back.pages) { const ids = [...walk(page)].map((f) => f.node.id); assert.equal(new Set(ids).size, ids.length); }
  const row = back.pages[1].children[2]; assert.equal(on(back, back.pages[1], () => move(back.pages[1], row.id, 'up')), row);
});
