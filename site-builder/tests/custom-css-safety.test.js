import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCss, inspectHtmlCss } from '../src/core/custom-css.js';

test('ordinary CSS and width queries with source ranges and class mentions', () => {
  const source = '/* example */\n.featured, h1 { color: purple; padding: 8px; }\n@media (max-width: 600px) { .featured:hover { color: teal } }';
  const result = analyzeCss(source);
  assert.equal(result.ok, true, JSON.stringify(result.issues));
  assert.deepEqual(result.rules.map(r => [r.line, r.classes]), [[2, ['featured']], [3, ['featured']]]);
  assert.equal(source.slice(result.rules[0].start, result.rules[0].end), '.featured, h1');
  assert.ok(analyzeCss(':root { --accent: purple } h1 { color: var(--accent); background: linear-gradient(red, blue); }').ok);
  assert.ok(analyzeCss('color: red; padding: 1rem', 'declarationList').ok);
});

test('unsafe or unsupported syntax is inert, even with escapes, substitutions or quoted addresses', () => {
  for (const css of [
    '@import "https://example.test/a.css";',
    String.raw`@\69mport 'https://example.test/a.css';`,
    'h1{background: url(https://example.test/a)}',
    String.raw`h1{background: u\72l("https://example.test/a")}`,
    'h1{background: image-set("https://example.test/a" 1x)}',
    'h1{--pic: url(a); background:var(--pic)}',
    'h1{--pic: "https://example.test/a";background: image-set(var(--pic) 1x)}',
    '@font-face{font-family: x;src:url(a)}',
    'h1{background:paint(foo)}',
    'h1{color:purple; /* </style> */}',
    'h1{color: purple',
    'h1{color: red padding: 8px}',
    'h1{color: red; /* unfinished',
    'h1{unknown-property: 1}',
    'body:has(div:has(span)){color:red}',
  ]) {
    const result = analyzeCss(css);
    assert.equal(result.ok, false, css);
    assert.ok(result.issues[0].line >= 1, css);
  }
});

test('hand-written HTML CSS is checked after HTML decoding and with source location', () => {
  const html = '<h1>Hi</h1>\n<p style="color: purple">Safe</p>\n<svg><rect fill="u&#114;l(https://example.test/a)"/></svg>\n<style>@import "x";</style>\n<link rel="alternate stylesheet" href="x">';
  assert.equal(inspectHtmlCss(html).length, 3);
  assert.deepEqual(inspectHtmlCss(html).map(i => i.line), [3, 4, 5]);
  assert.deepEqual(inspectHtmlCss('<svg><path fill="red" stroke="black"/></svg><p style="max-width: 2rem">Hi</p>'), []);
  assert.deepEqual(inspectHtmlCss('<p>&lt;style&gt;url(a)&lt;/style&gt;</p>'), []);
});
