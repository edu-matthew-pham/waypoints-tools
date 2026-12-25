// Full screen on an app or a Text section: the HTML, the CSS, the script, the site file and the text form.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { add, newProject, readProject } from '../src/core/tree.js';
import { linesToText, pageHtml, siteCss, siteFiles } from '../src/core/generate.js';
import { readSiteText } from '../src/core/site-text-read.js';
import { addPage } from '../src/core/pages.js';

function site(app = {}, section = {}) {
  const project = newProject(), page = project.pages[0];
  project.apps = [{ slug: 'strip', name: 'Strip', device: 'wide', data: 'data:application/json;base64,e30=' }];
  Object.assign(add(page, null, 'app').props, { app: 'strip', title: 'Strip' }, app);
  Object.assign(add(page, null, 'section').props, section);
  return project;
}
const index = (p) => siteFiles(p).find((f) => f.name === 'index.html').text;
const names = (p) => siteFiles(p).map((f) => f.name);
const css = (p) => linesToText(siteCss(p));
const yes = { fill: 'yes' };

test('with nothing ticked, the page, its CSS and its files are as before', () => {
  assert.equal(index(site({ fill: '' }, { fill: '' })), index(site()));
  assert.equal(css(site({ fill: '' }, { fill: '' })), css(site()));
  assert.deepEqual(names(site({ fill: '' })), names(site()));
  assert.doesNotMatch(index(site()) + css(site()) + names(site()), /full-screen|can-fill|fills-screen/);
});

test('a ticked part gets a button that stays hidden, and only pages that use it get the script', async () => {
  const check = new HtmlValidate({ extends: ['html-validate:standard'] });
  const button = '<button class="full-screen-button" type="button" hidden>Full screen</button>';
  for (const [project, html] of [
    [site(yes), `<div class="app-part can-fill">\n    ${button}\n    <iframe class="app-frame app-frame-wide" src="apps/strip/index.html"`],
    [site({ ...yes, size: 'wide', keep: 'yes' }), `<div class="app-part can-fill app-part-wide app-part-keep">\n    ${button}\n    <iframe `],
    [site({}, yes), `<section class="text-section can-fill">\n    ${button}\n    `],
  ]) {
    addPage(project);
    assert.ok(index(project).includes(html), index(project));
    assert.ok(index(project).includes('<script src="js/full-screen.js" defer></script>'));
    assert.doesNotMatch(siteFiles(project).find((f) => f.name === 'page-2.html').text, /<script/);
    assert.match(css(project), /\.fills-screen \{/);
    assert.equal((await check.validateString(index(project))).valid, true, html);
    const js = siteFiles(project).find((f) => f.name === 'js/full-screen.js').text;
    assert.match(js, /function bindFullScreen/);
    assert.match(js, /\nbindFullScreen\(document\);\n$/);
    assert.doesNotThrow(() => new Function(js));
  }
  assert.doesNotMatch(linesToText(pageHtml(site(yes).pages[0], site(yes), { preview: true }).lines), /<script/);
});

test('an empty section still has its button, and inline CSS still points at its own line', () => {
  const project = site(yes, yes), [app, section] = project.pages[0].children;
  section.children = [];
  app.props.inlineCss = 'border: 0';
  assert.match(index(project), /can-fill">\n {4}<button class="full-screen-button"[^\n]+\n {2}<\/section>/);
  const line = pageHtml(project.pages[0], project).lines.find((l) => l.inlineCss);
  assert.match(line.text, /<iframe .*style="border: 0"/);
});

test('an app in a column can have it, without the sizes; one with no app chosen can’t', () => {
  const project = site({ ...yes, size: 'whole', keep: 'yes' }), [app] = project.pages[0].children.splice(0, 1);
  const row = add(project.pages[0], null, 'row'), column = add(project.pages[0], row.id, 'column');
  column.children.push(app);
  assert.match(index(project), /<div class="app-part can-fill">/);
  assert.doesNotMatch(css(project), /app-part-whole|app-part-keep/);
  assert.match(css(project), /\.app-part \{/);
  assert.doesNotMatch(index(site({ ...yes, app: '' })), /full-screen/);
});

test('a page called Full screen keeps its own script name', () => {
  const project = site(yes);
  addPage(project, 'Full screen');
  assert.equal(project.pages[1].file, 'full-screen.html');
  assert.ok(names(project).includes('js/full-screen-button.js'));
  assert.match(index(project), /src="js\/full-screen-button\.js"/);
});

test('the site file keeps the tick and drops a bad one', () => {
  const kept = (v) => readProject(structuredClone(site({ fill: v }, { fill: v }))).pages[0].children.map((n) => n.props.fill);
  assert.deepEqual(kept('yes'), ['yes', 'yes']);
  assert.deepEqual(kept('maybe'), [undefined, undefined]);
  assert.equal(Object.hasOwn(readProject(site()).pages[0].children[1].props, 'fill'), false);
});

test('text for an app can turn it on, inside something else too', () => {
  const read = (line) => { const r = readSiteText(`# Site S\n# Page Home\n${line}\n`, { allowApp: true }); assert.deepEqual(r.errors, [], line); return r.project.pages[0].children[0]; };
  assert.deepEqual({ ...read('- App strip, wide, full screen: Strip').props, app: '' }, { app: '', title: 'Strip', size: 'wide', fill: 'yes' });
  assert.equal(read('- Row\n  - Column\n    - App strip, full screen: Strip').children[0].children[0].props.fill, 'yes');
});
