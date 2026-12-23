import test from 'node:test';
import assert from 'node:assert/strict';
import { traceProperty } from '../src/core/css-cascade.js';

const trace = (site, page, inline = '', verified = true) => traceProperty({
  property: 'color', computed: 'rgb(128, 0, 128)',
  sources: [{ scope: 'site', text: site }, { scope: 'page', text: page }, { scope: 'inline', text: inline, depth: 0 }],
  matches: s => s === 'body' ? 1 : s === '.missing' ? -1 : 0,
  active: q => q.includes('375'), expands: p => p === 'color', verify: () => verified
});
test('only matching selectors count, then priority, inline, specificity and order', () => {
  const site = '.hero.club { color: blue }', page = '.missing, .hero { color: green }';
  assert.equal(trace(site,page).winner.scope,'site');
  assert.equal(trace(site,page,'color: purple').winner.scope,'inline');
  assert.equal(trace('.hero { color: purple }','.club { color: purple }').winner.scope,'page');
  assert.equal(trace(site,'.hero { color: green !important }','color: purple').winner.scope,'page');
  assert.equal(trace('body {color:red!important}',page).winner.scope,'page');
  assert.equal(trace('body {color:red}','').winner.depth,1);
  assert.equal(trace('', '@media (width: 375px) { h1 {\n color:red } }').winner.line,2);
  assert.equal(trace('', '@media (width: 768px) { h1 { color:red } }').winner,null);
});
test('uncertain or unverified results keep candidates without guessing', () => {
  for (const result of [trace('@layer x { p {color:red} }','p{color:red}'), trace('p{color:red}','','',false)]) {
    assert.equal(result.winner,null);
    assert.ok(result.candidates.length);
  }
});
