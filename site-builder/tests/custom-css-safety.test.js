import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCss, cssInHtml } from '../src/core/custom-css.js';

test('ordinary CSS and width queries with source ranges and class mentions', () => {
  const source = '/* example */\n.featured, h1 { color: purple; padding: 8px; }\n@media (max-width: 600px) { .featured:hover { color: teal; transition: color 1s } }';
  const result = analyzeCss(source);
  assert.deepEqual(result.issues, []);
  assert.deepEqual(result.rules.map(r => [r.line, r.classes]), [[2, ['featured']], [3, ['featured']]]);
  assert.equal(source.slice(result.rules[0].start, result.rules[0].end), '.featured, h1');
  assert.ok(analyzeCss(':root { --accent: purple } h1 { color: var(--accent); background: linear-gradient(red, blue); }').ok);
});

test('loading functions and imports block independently of syntax errors, escapes or substitutions', () => {
  for (const css of [
    '@import "https://example.test/a.css";',
    String.raw`@\69mport 'https://example.test/a.css';`,
    'h1{background: url(https://example.test/a)}',
    String.raw`h1{background: u\72l("https://example.test/a")}`,
    'h1{background: image-set("https://example.test/a" 1x)}',
    'h1{--pic: url(a); background:var(--pic)}',
    'h1{--pic: "https://example.test/a";background: image-set(var(--pic) 1x)}',
    '@font-face{font-family: x;src:url(a)}',
    'h1 { color: red; background: url(a)',
    'h1 { content: "broken\n; background: url(a) }',
    String.raw`h1 { background: -webkit-image-\73 et("a" 1x); }`,
  ]) {
    const result = analyzeCss(css);
    assert.equal(result.ok, false, css);
    assert.ok(result.issues.some(i => i.unsafe && i.line >= 1), css);
  }
});

test('unfinished or misspelt CSS is advice, not blocked; arbitrary valid properties pass', () => {
  for (const css of ['h1{color: purple', 'h1{color: red padding: 8px}', 'h1{color: red; /* unfinished', 'h1{colour: purple}']) {
    const result = analyzeCss(css);
    assert.ok(result.ok, css); assert.ok(result.issues.length, css);
  }
  for (const css of ['h1 { transition: color 1s; animation: example 1s; }', 'h1 { future-property: value; }', 'h1{content: "url(a)"; /* @import a */}']) {
    assert.ok(analyzeCss(css).ok, css);
    assert.deepEqual(analyzeCss(css).issues, [], css);
  }
  assert.equal(analyzeCss('h1{}\n.x { colour: red }').issues[0].line, 2);
  assert.doesNotMatch(cssInHtml('h1{content:"</style><img src=https://example.test>"}'), /<\/style/i);
});
