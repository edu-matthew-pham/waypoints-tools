import test from 'node:test';
import assert from 'node:assert/strict';
import { createComponent } from '../src/core/components.js';
import { readSaved, saveText } from '../src/core/file.js';
import { copyPage, addPage } from '../src/core/pages.js';
import { exampleProject, newNode, packed, readProject, duplicate, uid, linkShared } from '../src/core/tree.js';
import { siteFiles } from '../src/core/generate.js';
import { encodeSite, decodeSite } from '../src/core/share-link.js';

const roundTrip = p => readSaved(new TextEncoder().encode(saveText(p)));

test('site rules and extra classes survive files, shared roots, component starters and copying', async () => {
  const p = exampleProject(), home = p.pages[0], hero = home.children[0];
  p.customCss = '/* Keep this draft */\n.featured { color:';
  hero.props.classes = ['Featured', 'featured'];
  p.navbar = newNode('navbar');
  p.navbar.props.classes = ['menu-extra'];
  const comp = createComponent(p, hero, 'Club banner', uid);
  addPage(p, 'Events');
  linkShared(p);
  const copy = copyPage(p, home.id);
  const clone = duplicate(home, hero.id);
  assert.deepEqual(clone.props.classes, hero.props.classes);
  assert.notEqual(clone.props.classes, hero.props.classes);
  assert.deepEqual(copy.children[0].props.classes, hero.props.classes);
  for (const reopened of [roundTrip(p), await decodeSite(await encodeSite(p))]) {
    assert.equal(reopened.customCss, p.customCss);
    assert.deepEqual(reopened.components[0].template.props.classes, comp.template.props.classes);
    assert.deepEqual(reopened.navbar.props.classes, ['menu-extra']);
    assert.equal(reopened.pages[2].children[0], reopened.navbar);
    assert.deepEqual(reopened.pages[0].children[1].props.classes, hero.props.classes);
    assert.deepEqual(reopened.pages[1].children[1].props.classes, hero.props.classes);
  }
});

test('old projects open with no extra fields or export differences', () => {
  const p = exampleProject();
  const old = {...packed(p), version: 11};
  const opened = readProject(old);
  assert.ok(!Object.hasOwn(opened, 'customCss'));
  assert.ok(!Object.hasOwn(opened.pages[0].children[0].props, 'classes'));
  assert.deepEqual(siteFiles(opened), siteFiles(p));
});

test('saved CSS retains drafts while invalid class tokens cannot become markup', () => {
  const p = exampleProject(), hero = p.pages[0].children[0];
  p.customCss = 'h1 {\r\n  color: purple;\r\n}';
  hero.props.classes = ['featured', 'featured', '.wrong', 'two words', 'x" onclick="bad', 2, 'Other'];
  const opened = roundTrip(p);
  assert.equal(opened.customCss, 'h1 {\n  color: purple;\n}');
  assert.deepEqual(opened.pages[0].children[0].props.classes, ['featured', 'Other']);
});
