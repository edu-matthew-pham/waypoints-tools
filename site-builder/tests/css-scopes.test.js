import test from 'node:test';
import assert from 'node:assert/strict';
import { exampleProject, packed, readProject, newNode, uid } from '../src/core/tree.js';
import { copyPage } from '../src/core/pages.js';
import { createComponent } from '../src/core/components.js';
import { pageHtml, linesToText, siteFiles, partTag } from '../src/core/generate.js';
import { blockedCss, analyzeCss } from '../src/core/custom-css.js';
import { encodeSite, decodeSite } from '../src/core/share-link.js';

test('page and inline text survive copies, saved templates, links and v13 upgrades', async () => {
  const p = exampleProject(), home = p.pages[0], hero = home.children[0];
  const old = siteFiles(p);
  assert.deepEqual(siteFiles(readProject({...packed(p), version:13})), old);
  home.customCss = '';
  hero.props.inlineCss = ' ';
  assert.deepEqual(siteFiles(p), old);
  home.customCss = '.hero { color: green }\n/* </style><img> */';
  hero.props.inlineCss = 'color: purple;\n--words: "a  &  b";';
  createComponent(p,hero,'Banner',uid);
  copyPage(p,home.id);
  const q = await decodeSite(await encodeSite(p));
  assert.equal(q.pages[1].customCss,home.customCss);
  assert.equal(q.components[0].template.props.inlineCss,hero.props.inlineCss);
  assert.equal(q.pages[1].children[0].props.inlineCss,hero.props.inlineCss);
  const html = siteFiles(q)[0].text;
  assert.match(html,/style.css">\n  <style>\n.hero/);
  assert.equal(html.match(/<\/style>/gi).length,1);
  assert.match(html,/style="color: purple;&#10;--words: &quot;a  &amp;  b&quot;;"/);
  assert.doesNotMatch(linesToText(pageHtml(home,p,{preview:true,paused:true}).lines),/<style>| style="/);
  for (const type of ['table','html','image','app','details']) {
    const node = newNode(type);
    node.props.inlineCss = 'color: red';
    assert.match(partTag(node,p),/ style="color: red">$/);
  }
});

test('only a resource attempt blocks distribution and only its own field is omitted', async () => {
  const p = exampleProject(), home = p.pages[0], hero = home.children[0];
  home.customCss = 'h1 { colour: blue; }';
  hero.props.inlineCss = 'color: purple;\nbackground: url(x)';
  assert.equal(blockedCss(p).nodeId,hero.id);
  assert.equal(blockedCss(p).line,2);
  assert.throws(()=>siteFiles(p));
  await assert.rejects(encodeSite(p));
  assert.doesNotMatch(linesToText(pageHtml(home,p,{preview:true}).lines),/url\(x\)/);
  hero.props.inlineCss = 'colour: green; /*';
  assert.ok(analyzeCss(hero.props.inlineCss,true).issues.length);
  assert.equal(analyzeCss('color: purple;',true).issues.length,0);
  await encodeSite(p);
  home.customCss = '@import "x";';
  assert.equal(blockedCss(p).pageId,home.id);
  assert.throws(()=>siteFiles(p));
});
