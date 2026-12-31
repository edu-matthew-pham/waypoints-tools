import test from 'node:test';
import assert from 'node:assert/strict';
import { exampleProject, uid, newNode } from '../src/core/tree.js';
import { siteFiles, siteCss, linesToText, pageHtml, partTag } from '../src/core/generate.js';
import { createComponent, renameComponent } from '../src/core/components.js';
import { applyComponentLook } from '../src/core/component-looks.js';
import { encodeSite, decodeSite } from '../src/core/share-link.js';

test('Your CSS is appended verbatim, including mistakes; only resource drafts block distribution', async () => {
  const p = exampleProject(), initial = linesToText(siteCss(p));
  p.customCss = 'h1 { colour: purple;\n.featured {';
  assert.equal(linesToText(siteCss(p)), initial + '\n' + p.customCss + '\n');
  assert.equal(linesToText(siteCss(p,{preview:true})), initial + '\n' + p.customCss + '\n');
  assert.equal(siteFiles(p).find(f => f.name === 'css/style.css').text, initial + '\n' + p.customCss + '\n');
  assert.equal((await decodeSite(await encodeSite(p))).customCss, p.customCss);
  p.customCss = 'h1 { background: url(https://example.test/x) }';
  assert.equal(linesToText(siteCss(p,{preview:true})), initial);
  assert.throws(() => siteFiles(p), /Your CSS, line 1/);
  await assert.rejects(encodeSite(p), /Your CSS, line 1/);
  p.customCss = ''; p.pages[0].html = '<style>h1 {';
  assert.match(siteFiles(p)[0].text, /<style>h1 \{/);
  await encodeSite(p);
});

test('extra classes go on one outer element, without duplicate or injected attributes', () => {
  const p = exampleProject(), home = p.pages[0];
  home.children[0].props.classes = ['hero', 'featured', 'x" bad="yes'];
  const h = home.children[0].children[0]; h.props.classes = ['featured'];
  const html = linesToText(pageHtml(home, p).lines);
  assert.match(html, /<section class="hero featured">/);
  assert.match(html, /<h1 class="featured">/);
  const img = newNode('image'); img.props.classes=['featured'];
  assert.match(partTag(img,p), /^<img class="featured" /);
  const app = newNode('app'); app.props.classes=['featured'];
  assert.match(partTag(app,p), /^<div class="app-frame app-frame-empty featured">/);
});

test('component display names cannot escape generated comments in CSS or HTML', () => {
  const p = exampleProject(), node = p.pages[0].children[0];
  const name = 'Banner */ h1 {background:url(https://example.test/x)} /* --> <style>bad</style>';
  const c = createComponent(p, node, name, uid);
  p.customCss = applyComponentLook(p, c, 'surface', 'solid');
  const css = linesToText(siteCss(p)), html = linesToText(pageHtml(p.pages[0],p).lines);
  assert.match(css, /\/\* My component: Banner \* \/ /);
  assert.doesNotMatch(css, /Banner \*\//);
  assert.doesNotMatch(css, /<\/style/i);
  assert.doesNotMatch(html, /--> <style>/);
  const old = c.className; p.customCss = '.' + old + ' {color: purple}';
  renameComponent(p,c.id,'New name'); assert.equal(c.className,old);
});
