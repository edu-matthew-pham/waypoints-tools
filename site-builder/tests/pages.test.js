import test from 'node:test';
import assert from 'node:assert/strict';
import { addPage, brokenLinks, canMovePage, copyPage, followLink, linkPlaces, movePage, removePage, renamePage } from '../src/core/pages.js';
import { add, exampleProject, readProject, walk } from '../src/core/tree.js';
import { siteFiles } from '../src/core/generate.js';
import { checkHtml } from '../src/core/check.js';

const files = (p) => p.pages.map((x) => x.file);
function site() { const p = exampleProject(), about = addPage(p, 'About us'), news = addPage(p, 'News'); news.html = '<h1 id="top">News</h1>\n<a href="about-us.html">About</a>'; return { p, home: p.pages[0], about, news }; }

test('file names come from page names, are never the same, and home is always index.html', () => {
  const { p, home, about } = site();
  assert.deepEqual(files(p), ['index.html', 'about-us.html', 'news.html']);
  for (const [name, file] of [['index', 'index-2.html'], ['News', 'news-2.html'], ['Café & Bar!', 'cafe-bar.html'], ['???', 'page.html'], ['', 'page.html'], ['About us', 'about-us.html']]) { renamePage(p, about.id, name); assert.equal(about.file, file, name); }
  renamePage(p, home.id, 'Start'); assert.equal(home.file, 'index.html');
  assert.deepEqual(siteFiles(p).map((f) => f.name).filter((n) => n.endsWith('.html')), files(p));
  assert.equal(addPage(p).name, 'Page 4');
});

test('renaming a page brings picked links along, and leaves typed HTML alone', () => {
  const { p, home, about, news } = site(), a = add(home, null, 'link'), b = add(home, null, 'button');
  a.props.href = 'about-us.html'; b.props.href = 'about-us.html#team'; const typed = news.html;
  renamePage(p, about.id, 'Our team');
  assert.deepEqual([a.props.href, b.props.href, news.html], ['our-team.html', 'our-team.html#team', typed]);
  assert.equal(about.title, 'Our team'); about.title = 'Mine'; renamePage(p, about.id, 'X'); assert.equal(about.title, 'Mine');
  assert.deepEqual(brokenLinks(p).map((l) => l.href), ['x.html#team', 'about-us.html']);
});

test('copy, move and delete; the home page stays first', () => {
  const { p, home, about, news } = site();
  const c = copyPage(p, home.id); assert.deepEqual(files(p), ['index.html', 'home-copy.html', 'about-us.html', 'news.html']);
  const ids = p.pages.flatMap((x) => [...walk(x)].map((f) => f.node.id)); assert.equal(new Set(ids).size, ids.length);
  assert.ok(!canMovePage(p, home.id, 1) && !canMovePage(p, c.id, -1) && canMovePage(p, c.id, 1));
  assert.ok(movePage(p, c.id, 1)); assert.deepEqual(files(p), ['index.html', 'about-us.html', 'home-copy.html', 'news.html']);
  assert.equal(removePage(p, home.id), null); assert.equal(removePage(p, news.id), c); assert.equal(removePage(p, about.id), c);
});

test('a link works only if it would work in the exported site', () => {
  const { p, home, about, news } = site(), go = (h, from = news) => followLink(p, from, h);
  for (const [h, to] of [['index.html', home], ['about-us.html', about], ['./about-us.html', about], ['#top', news], ['index.html#what-we-do', home]]) assert.equal(go(h).page, to, h);
  for (const h of ['https://a.b', 'mailto:a@b.c', '//a.b/c']) assert.ok(go(h).web, h);
  assert.equal(go('images/hills.svg').file, 'images/hills.svg');
  for (const [h, re] of [['about-us', /Did you mean about-us\.html/], ['about.html', /Did you mean about-us\.html/], ['/about-us.html', /Did you mean about-us/], ['About-Us.html', /Did you mean about-us/], ['about us.html', /Did you mean about-us/], ['/', /Did you mean index/], ['home.html', /Did you mean index/], ['shop.html', /Your pages are: index\.html, about-us\.html, news\.html/],
    ['', /anywhere yet/], ['#', /anywhere yet/], ['#nope', /Nothing on this page has the id nope/], ['index.html#nope', /Nothing on index\.html/], ['www.a.b', /https:\/\/www\.a\.b/], ['javascript:alert(1)', /can’t start with javascript/]]) assert.match(go(h).why || 'worked', re, h);
  assert.deepEqual(linkPlaces(p, news).map((x) => x.href), ['index.html', 'about-us.html', 'news.html', '#top', 'index.html#what-we-do']);
  assert.match(checkHtml('<p>x</p>\n<a href="about">A</a>', (h) => go(h).why || '')[0].text, /about-us/);
});

test('files are kept when a site is opened again, and made safe if they were changed by hand', () => {
  const { p } = site(); p.pages[1].file = 'about-us-2.html';
  assert.deepEqual(files(readProject(JSON.parse(JSON.stringify(p)))), ['index.html', 'about-us-2.html', 'news.html']);
  p.pages[0].file = 'x.html'; p.pages[1].file = '../evil.html'; p.pages[2].file = 'index.html';
  assert.deepEqual(files(readProject(JSON.parse(JSON.stringify(p)))), ['index.html', 'about-us.html', 'news.html']);
  p.pages[1].file = 'news.html'; p.pages[2].file = 'news.html'; assert.deepEqual(files(readProject(p)), ['index.html', 'news.html', 'news-2.html']);
});

test('a link to one of the student’s own pictures goes somewhere', () => {
  const p = { ...exampleProject(), uploads: [{ file: 'dog.jpg', data: 'media:0011aabb', type: 'image/jpeg' }] }, [home] = p.pages;
  assert.deepEqual(followLink(p, home, 'images/dog.jpg'), { file: 'images/dog.jpg' }); assert.match(followLink(p, home, 'images/cat.jpg').why, /no file/);
});
