import test from 'node:test';
import assert from 'node:assert/strict';
import { addDecl, addRule, lineAt, put, removeDecl, rulesFor, setValue, slots } from '../src/core/css-edit.js';
import { builtUses, kindOfValue, kindSelector, linkedDecl, listFor, unitsFor, words, wrapLinked } from '../src/core/css-controls.js';
import { safePreviewCss } from '../src/core/custom-css.js';
import { add, exampleProject, newNode, newProject } from '../src/core/tree.js';

test('css-edit slots, put, addRule placement, and rulesFor metadata', () => {
  const css = '.card {\n  border: 2px solid #1f4e5f; /* keep */\n  padding: 1rem;\n}\n';
  const rules = rulesFor(css, '.card');
  assert.equal(rules.length, 1);
  assert.equal(rules[0].decls[0].line, 2);
  assert.equal(rules[0].decls[0].important, false);

  const s = slots(rules[0].decls[0]);
  assert.equal(s.length, 3);
  assert.deepEqual(s.map((x) => [x.kind, x.value, x.unit ?? '']), [
    ['number', '2', 'px'],
    ['style', 'solid', ''],
    ['colour', '#1f4e5f', ''],
  ]);

  const updated = put(css, s[0], '4px');
  assert.match(updated, /border: 4px solid #1f4e5f; \/\* keep \*\//);
  assert.equal(lineAt(css, rules[0].decls[1].start), 3);

  // addRule: general at top (first=true), component at explicit offset, single-part at end (default)
  const withTop = addRule(css, '.hero', 'padding', '2rem', true);
  assert.ok(withTop.startsWith('.hero {\n  padding: 2rem;\n}\n\n.card {'));
  const withEnd = addRule(css, '.special', 'color', 'teal');
  assert.ok(withEnd.endsWith('\n\n.special {\n  color: teal;\n}\n'));
  const withNote = addRule('', '.banner', 'border', '1px solid var(--line)', false, { note: '/* My component: Banner */\n' });
  assert.equal(withNote, '/* My component: Banner */\n.banner {\n  border: 1px solid var(--line);\n}\n');
});

test('css-controls grammar picks suitable controls via css-tree lexer', () => {
  assert.equal(kindOfValue('color'), 'colour');
  assert.equal(kindOfValue('background'), 'colour');
  assert.equal(kindOfValue('outline-color'), 'colour');
  assert.equal(kindOfValue('padding'), 'size');
  assert.equal(kindOfValue('letter-spacing'), 'size');
  assert.equal(kindOfValue('font-size'), 'size');
  assert.equal(kindOfValue('opacity'), 'number');
  assert.equal(kindOfValue('z-index'), 'number');
  assert.equal(kindOfValue('text-align'), 'list');
  assert.equal(kindOfValue('position'), 'list');
  assert.equal(kindOfValue('box-shadow'), 'text');
  assert.equal(kindOfValue('transform'), 'text');
  assert.equal(kindOfValue('--my-var'), 'text');
  assert.equal(kindOfValue('not-a-real-css-prop'), 'text');

  assert.ok(words('text-align', null).includes('center'));
  assert.equal(words('padding', null), null);
  assert.deepEqual(listFor('text-align', null), ['left', 'center', 'right', 'justify']);
  assert.ok('rem' in unitsFor('padding'));
  assert.ok('%' in unitsFor('width'));
  assert.equal('%' in unitsFor('border'), false);
});

test('kindSelector skips bare div for Container so visual controls never write a div {} rule', () => {
  const project = newProject();
  const container = add(project.pages[0], null, 'container');
  const card = newNode('card');
  const heading = newNode('heading');
  assert.equal(kindSelector(container, project), null);
  assert.equal(kindSelector(card, project), '.card');
  assert.equal(kindSelector(heading, project), 'h2');
});

test('builtUses counts matching parts across built pages', () => {
  const project = exampleProject();
  const cards = builtUses(project, '.card');
  assert.equal(cards.length, 3);
  assert.equal(builtUses(project, 'h1').length, 1);
  assert.deepEqual(builtUses(project, null), []);
});

test('linkedDecl detects and preserves Set class style var(--name-prop, start) wrappers', () => {
  const css = '.chosen {\n  background: var(--chosen-background, gold);\n  color: var(--other, black);\n}\n';
  const [rule] = rulesFor(css, '.chosen');
  const bg = linkedDecl(rule.decls[0], '.chosen');
  assert.deepEqual(bg, { variable: '--chosen-background', start: 'gold' });
  assert.equal(wrapLinked(bg, 'teal'), 'var(--chosen-background, teal)');
  assert.equal(linkedDecl(rule.decls[1], '.chosen'), null);
  assert.equal(linkedDecl(rule.decls[0], 'h1'), null);
  assert.equal(wrapLinked(null, 'teal'), 'teal');
});

test('safePreviewCss strips only unsafe top-level rules and fails closed on broken unsafe CSS', () => {
  const mixed = '/* My component: Banner */\n.banner {\n  border: 1px solid var(--line);\n}\n\nh1 {\n  background: url(https://example.test/a.png);\n}\n';
  const kept = safePreviewCss(mixed);
  assert.match(kept, /\.banner \{/);
  assert.doesNotMatch(kept, /url\(/);

  // Entirely unsafe single rule -> empty
  assert.equal(safePreviewCss('h1 { background: url(https://example.test/x) }'), '');
  // Broken syntax alongside unsafe token -> fail closed
  assert.equal(safePreviewCss('.banner { border: 1px solid red; } h1 { background: url(a)'), '');
  // Safe unfinished CSS still passes through untouched
  const unfinished = 'h1 { color: purple; }\n.featured {';
  assert.equal(safePreviewCss(unfinished), unfinished);
});
