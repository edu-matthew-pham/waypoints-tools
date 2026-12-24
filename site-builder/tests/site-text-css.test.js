import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import { readSiteText } from '../src/core/site-text-read.js';
import { siteText } from '../src/core/site-text.js';
import { buildPrompt } from '../src/core/ai-prompt.js';

const source = '# Site Chess club\n- css:\n  /* comment */\n  .featured { color: purple; padding: 8px; }\n  \n# Page Home\n- Heading 1: Club\n  @classes: featured\n# Page Events\n- css:\n  #event { color: green; }\n- Heading 1, id event: Friday\n  @classes: featured\n  @inline-css:\n    color: teal;\n    /* end */\n    ';
test('CSS at all scopes, relative whitespace and final blank line survive text round trip', () => {
  for (const reply of [source, 'Intro\n````text\n'+source+'\n````\nThanks']) {
    const r = readSiteText(reply);
    assert.deepEqual(r.errors, []);
    const p = r.project;
    assert.equal(p.customCss, '/* comment */\n.featured { color: purple; padding: 8px; }\n');
    assert.equal(p.pages[1].customCss, '#event { color: green; }');
    assert.deepEqual(p.pages[0].children[0].props.classes, ['featured']);
    assert.equal(p.pages[1].children[0].props.inlineCss, 'color: teal;\n/* end */\n');
    const q = readSiteText(siteText(p)).project;
    assert.equal(q.customCss, p.customCss);
    assert.deepEqual(q.pages[1].children[0].props, p.pages[1].children[0].props);
  }
});
test('CSS errors block only unsafe or misplaced input; advice keeps draft', () => {
  const prefix = '# Site Test\n# Page Home\n';
  for (const [body,line] of [['- css:\n  h1 {background:url(https://example.com/a)}',4],['- css:\n- Heading 1: Hi',3],['- css:\n  a {}\n- css:\n  b {}',5],['- Heading 1: Hi\n  @classes: .bad',4],['- Heading 1: Hi\n  @inline-css:\n    background: url(https://example.com/a)',5],['- Heading 1: Hi\n @classes: a',4]]) {
    const r=readSiteText(prefix+body); assert.equal(r.project,null,body); assert.equal(r.errors[0].line,line,body);
  }
  const shared = readSiteText('# Site A\n# Every page\n- css:\n  h1 {}\n# Page Home');
  assert.equal(shared.project,null); assert.equal(shared.errors[0].line,3);
  const r = readSiteText(prefix+'- css:\n  h1 { colour: red;\n- Heading 1: Hi');
  assert.ok(r.project); assert.ok(r.notes.some(n=>n.line===4));
  const list = readSiteText(prefix+'- List\n  - css:\n  - classes: featured');
  assert.deepEqual(list.errors, []); assert.deepEqual(list.project.pages[0].children[0].children.map(n=>n.props.text), ['css:', 'classes: featured']);
});
test('CSS prompt is optional and example reads', () => {
  assert.equal(buildPrompt(), buildPrompt({includeCss:false}));
  // Digests captured from 0.49.0 rather than comparing two calls to the new implementation.
  assert.equal(createHash('sha256').update(buildPrompt()).digest('hex'),'23d51d7f439119aab0fabd67cb9403004eb96e2dec9232a2c69afe62963fb6a2');
  assert.equal(createHash('sha256').update(buildPrompt({includeApp:true})).digest('hex'),'cff096e170ffcb5616f7eab83129fbeab57e7ef3f9a90507844c225c6acd35d8');
  const prompt=buildPrompt({includeCss:true}); assert.match(prompt, /@inline-css:/); assert.match(prompt, /@classes:/); assert.doesNotMatch(prompt,/Don’t write HTML, CSS or scripts|Don't write HTML, CSS or scripts/);
  const r=readSiteText(prompt.slice(prompt.indexOf('## An example'))); assert.deepEqual(r.errors,[]); assert.ok(r.project.customCss);
});

test('unused selectors are advice; writer declines unsupported look, media and typed content', () => {
  const r = readSiteText('# Site Test\n- css:\n  .not-used { color: red; }\n# Page Home\n- Heading 1: Hello');
  assert.ok(r.project); assert.match(r.notes[0].message,/No starting part uses class not-used/);
  const p = structuredClone(r.project);
  p.pages[0].html = '<h1>Typed</h1>';
  assert.throws(()=>siteText(p), /cannot represent/);
  delete p.pages[0].html;
  p.look.own.accent = '#ff0000';
  assert.throws(()=>siteText(p), /cannot represent/);
});
test('empty CSS blocks and nested parts roundtrip; literal dashed list items stay words', () => {
  const r = readSiteText('# Site A\n# Page Home\n- css:\n  \n- Show more: Hint\n  @classes: reveal\n  - List\n    - one\n    - css:\n    - classes: featured\n      @inline-css:\n        color: teal;');
  assert.deepEqual(r.errors, []);
  const p = r.project;
  assert.equal(p.pages[0].customCss, '');
  assert.deepEqual(p.pages[0].children[0].children[0].children.map(n=>n.props.text),['one','css:', 'classes: featured']);
  const round=readSiteText(siteText(p));
  assert.deepEqual(round.errors, []);
  assert.equal(round.project.pages[0].customCss,'');
});
