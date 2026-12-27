// An app's size on the page, and keeping it in view: the HTML and CSS, the site file and the text form.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HtmlValidate } from 'html-validate';
import { add, newProject, readProject } from '../src/core/tree.js';
import { cssInUse, linesToText, siteCss, siteFiles } from '../src/core/generate.js';
import { readSiteText } from '../src/core/site-text-read.js';

function site(props = {}, device = 'wide') {
  const project = newProject();
  project.apps = [{ slug: 'strip', name: 'Strip', device, data: 'data:application/json;base64,e30=' }];
  Object.assign(add(project.pages[0], null, 'app').props, { app: 'strip', title: 'Strip' }, props);
  return project;
}
const index = (p) => siteFiles(p).find((f) => f.name === 'index.html').text;
const css = (p) => linesToText(siteCss(p));

test('with nothing picked, and for Normal, the page and its CSS are as before', () => {
  for (const props of [{ size: '' }, { keep: '' }, { size: '', keep: '' }]) {
    assert.equal(index(site(props)), index(site()));
    assert.equal(css(site(props)), css(site()));
  }
  assert.doesNotMatch(index(site()) + css(site()), /app-part|#grow/);
});

test('each size puts a box round the app, with only the rules it needs, and valid HTML', async () => {
  const check = new HtmlValidate({ extends: ['html-validate:standard'] });
  for (const [props, classes, grow] of [
    [{ size: 'wide' }, 'app-part app-part-wide', true],
    [{ size: 'whole' }, 'app-part app-part-whole', true],
    [{ keep: 'yes' }, 'app-part app-part-keep', false],
    [{ size: 'wide', keep: 'yes' }, 'app-part app-part-wide app-part-keep', true],
    [{ size: 'whole', keep: 'yes' }, 'app-part app-part-whole', true], // kept there, it would hide the rest of the page
  ]) {
    const project = site(props), html = index(project), rules = css(project);
    assert.ok(html.includes(`<div class="${classes}">\n    <iframe class="app-frame app-frame-wide" src="apps/strip/index.html${grow ? '#grow' : ''}"`), html);
    for (const name of ['app-part-wide', 'app-part-whole', 'app-part-keep']) assert.equal(rules.includes('.' + name), classes.includes(name), `${name} for ${classes}`);
    assert.equal((await check.validateString(html)).valid, true, classes);
  }
  assert.deepEqual([...cssInUse(site({ size: 'wide' })).keys()], ['app', 'wide app', 'app box', 'wide on the page']);
});

test('an app inside something else takes the space there, whatever was saved', () => {
  const project = site({ size: 'whole', keep: 'yes' }), [app] = project.pages[0].children.splice(0);
  const row = add(project.pages[0], null, 'row');
  const column = add(project.pages[0], row.id, 'column');
  column.children.push(app);
  assert.doesNotMatch(index(project) + css(project), /app-part|#grow/);
});

test('the site file keeps the two settings and drops a bad one', () => {
  const kept = (props) => readProject(structuredClone(site(props))).pages[0].children[0].props;
  assert.equal(kept({ size: 'whole' }).size, 'whole');
  assert.equal(kept({ keep: 'yes' }).keep, 'yes');
  assert.equal(kept({ size: 'huge', keep: 'maybe' }).size, undefined);
  assert.equal(kept({ size: 'huge', keep: 'maybe' }).keep, undefined);
  assert.equal(Object.hasOwn(kept({}), 'size'), false);
});

test('text for an app can give its size and keep it in view', () => {
  const read = (line) => readSiteText(`# Site S\n# Page Home\n${line}\n`, { allowApp: true });
  const props = (line) => { const r = read(line); assert.deepEqual(r.errors, [], line); return r.project.pages[0].children[0].props; };
  assert.equal(props('- App strip, wide: Strip').size, 'wide');
  assert.equal(props('- App strip, whole page: Strip').size, 'whole');
  assert.equal(props('- App strip, wide, keep in view: Strip').keep, 'yes');
  assert.equal(props('- App strip: Strip').size, undefined);
  assert.match(read('- App strip, huge: Strip').errors[0].message, /It can have: wide/);
  assert.match(read('- Row\n  - Column\n    - App strip, wide: Strip').errors[0].message, /straight on the page/);
});
