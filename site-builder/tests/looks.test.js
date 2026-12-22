import test from 'node:test';
import assert from 'node:assert/strict';
import { COLOURS, STYLES, changed, choose, contrast, lookVars, newLook, readLook } from '../src/core/looks.js';
import { exampleProject, readProject } from '../src/core/tree.js';
import { linesToText, pageHtml, siteCss } from '../src/core/generate.js';

const css = (p) => linesToText(siteCss(p)), rules = (p) => css(p).slice(css(p).indexOf('/* The whole page */'));
const readable = (look, name) => {
  const { colours: c, style: s } = lookVars(look), on = (v) => (v === 'none' ? c.background : c[v.slice(6, -1)]);
  for (const [text, back] of [[c.text, c.background], [c.text, c.soft], [c.link, c.background], [c.link, c.soft], [on(s['hero-text']), on(s['hero-background'])],
    [on(s['button-text']), on(s['button-background'])], [c.text, on(s['card-background'])]]) assert.ok(contrast(text, back) >= 4.5, `${name}: ${text} on ${back}`);
};

test('words can be read in every style and palette, and on any colour a student picks', () => {
  assert.ok(Math.abs(contrast('#ffffff', '#000000') - 21) < 0.01);
  for (const style in STYLES) for (const colours in COLOURS) {
    readable({ style, colours, own: {} }, `${style}, ${colours}`);
    for (const c of ['#ffff00', '#ff0000', '#777777', '#767676', '#0000ff', '#000000', '#ffffff', '#33cc99']) readable({ style, colours, own: { primary: c, accent: c } }, `${style}, ${colours}, ${c}`);
    for (let v = 0; v < 256; v += 5) for (const c of [[v, v, v], [v, 128, 255 - v], [255, v, 0]]) { const background = '#' + c.map((x) => x.toString(16).padStart(2, '0')).join(''); readable({ style, colours, own: { background } }, `${style}, ${colours}, background ${background}`); }
  }
});

test('a look only changes the top of style.css: the rules and the HTML stay the same', () => {
  const p = exampleProject(), was = [rules(p), linesToText(pageHtml(p.pages[0]).lines)], seen = new Set();
  for (const style in STYLES) for (const colours in COLOURS) {
    p.look = { style, colours, own: { corners: 'round' } }; seen.add(css(p));
    assert.deepEqual([rules(p), linesToText(pageHtml(p.pages[0]).lines)], was);
  }
  assert.equal(seen.size, Object.keys(STYLES).length * Object.keys(COLOURS).length);
});

test('a student’s changes sit on top, until they choose that half afresh', () => {
  const look = newLook();
  look.own = { primary: '#123456', corners: 'round', headings: 'serif' };
  let v = lookVars(look);
  assert.equal(v.colours.primary, '#123456'); assert.equal(v.style.radius, '20px'); assert.match(v.style['heading-font'], /Georgia/);
  choose(look, 'colours', 'berry'); v = lookVars(look);
  assert.equal(v.colours.primary, COLOURS.berry.vars.primary); assert.equal(v.style.radius, '20px');
  choose(look, 'style', 'playful'); assert.deepEqual(look.own, {});
});

test('reading a look: older sites keep theirs, and nothing odd gets into the CSS', () => {
  const p = JSON.parse(JSON.stringify(exampleProject())); delete p.look;
  assert.deepEqual(readProject(p).look, { style: 'playful', colours: 'ocean', own: {} });
  assert.deepEqual(readLook({ style: 'clean', colours: 'constructor', own: { primary: 'red;} body{', accent: '#ABCDEF', corners: 'toString', headings: 'serif' } }),
    { style: 'clean', colours: 'ocean', own: { accent: '#ABCDEF', headings: 'serif' } });
  const kept = { style: 'editorial', colours: 'night', own: { primary: '#abcdef' } };
  assert.deepEqual(readLook(JSON.parse(JSON.stringify(kept))), kept);
});

test('knows when a half has been changed, and when it is back as it was', () => {
  const look = newLook();
  assert.ok(!changed(look, 'style') && !changed(look, 'colours'));
  look.own.primary = '#123456'; assert.ok(changed(look, 'colours') && !changed(look, 'style'));
  look.own.primary = COLOURS.ocean.vars.primary; look.own.corners = 'soft'; assert.ok(!changed(look, 'colours') && !changed(look, 'style')); // the same as Clean's own
  look.own.corners = 'round'; assert.ok(changed(look, 'style'));
});
