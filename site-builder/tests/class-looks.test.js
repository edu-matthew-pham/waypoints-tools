import test from 'node:test';
import assert from 'node:assert/strict';
import { newNode, newProject, readProject, packed } from '../src/core/tree.js';
import { newPageEvent, resolvePageEvents, readPageEvents } from '../src/core/behaviour.js';
import { behaviourDescription } from '../src/core/behaviour-script.js';
import { prepareEvent } from '../src/core/behaviour-draft.js';
import { changeable, changesStyle, linkedCss, plainCss, startValue } from '../src/core/class-style.js';
import { addDecl, addRule, removeDecl, rulesFor } from '../src/core/css-edit.js';

const CSS_TEXT = '/* my looks */\n.chosen {\n  background: gold; /* start */\n  outline: 2px solid black;\n}\n\n.card.chosen { color: red; }\n';
const style = (more = {}) => ({ type: 'classStyle', target: { kind: 'class', value: 'chosen' }, property: 'background', value: 'khaki', ...more });
function fixture(css = CSS_TEXT) {
  const project = newProject(), page = project.pages[0], blue = newNode('actionButton'), tip = newNode('heading');
  project.customCss = css; blue.props.text = 'Blue'; blue.props.anchor = 'blue'; tip.props.classes = ['chord']; page.children = [blue, tip];
  return { project, page, blue, tip };
}
const resolve = (f, actions) => { f.page.events = [newPageEvent(f.blue.id, actions)]; return resolvePageEvents(f.project, f.page)[0]; };

test('a look is edited in place: comments and other lines stay', () => {
  const rule = () => rulesFor(CSS_TEXT, '.chosen').at(-1);
  assert.equal(addDecl(CSS_TEXT, rule(), 'font-weight', 'bold'), CSS_TEXT.replace('solid black;', 'solid black;\n  font-weight: bold;'));
  assert.equal(removeDecl(CSS_TEXT, rule().decls[1]), CSS_TEXT.replace('\n  outline: 2px solid black;', ''));
  assert.equal(addRule('', '.new', 'background', 'gold'), '.new {\n  background: gold;\n}\n');
  assert.equal(rulesFor('.a { color: red; ', '.a'), null);
});

test('only the line an event changes gets a variable, and keeps its value as the start', () => {
  const css = linkedCss(CSS_TEXT, [style()]);
  assert.equal(css, CSS_TEXT.replace('background: gold', 'background: var(--chosen-background, gold)'));
  assert.equal(linkedCss(css, [style()]), css);
  assert.equal(changesStyle(css, 'chosen', 'background'), true);
  assert.equal(startValue(css, 'chosen', 'background'), 'gold');
  assert.deepEqual(changeable(css, 'chosen'), ['background']);
  assert.equal(linkedCss('', [style()]), '');
});

test('values that could load a file or add other CSS are refused', () => {
  for (const bad of ['', ' ', 'url(a.png)', 'var(--x)', 'red; position: fixed', 'red}', 'r\\65 d', 'red !important', 'image-set("a")', 'x'.repeat(101)]) assert.equal(plainCss(bad), false, bad);
  for (const good of ['gold', '#b17a11', 'rgb(1 2 3)', '12px']) assert.equal(plainCss(good), true, good);
});

test('set class style saves, reads back, and asks for repair when its line goes', () => {
  const f = fixture(linkedCss(CSS_TEXT, [style()]));
  assert.deepEqual(resolve(f, [style()]).errors, []);
  assert.deepEqual(behaviourDescription(f.project, f.page)[0].actions[0], { type: 'classStyle', className: 'chosen', property: 'background', variable: '--chosen-background', value: 'khaki' });
  assert.deepEqual(readProject(packed(f.project)).pages[0].events, f.page.events);
  f.project.customCss = CSS_TEXT;
  assert.match(resolve(f, [style()]).errors[0], /needs a background line/);
  f.project.customCss = '';
  assert.ok(resolve(f, [style()]).errors.length);
  for (const bad of [style({ value: 'url(x)' }), style({ property: 'position' }), style({ choices: [['C', 'red']] })]) assert.throws(() => readPageEvents([newPageEvent(f.blue.id, [bad])]), /malformed/);
});

test('saving an event writes the variable without touching the project being edited', () => {
  const f = fixture();
  const prepared = prepareEvent(f.project, f.page.id, { button: f.blue.id, actions: [style()] });
  assert.match(prepared.customCss, /var\(--chosen-background, gold\)/);
  assert.equal(f.project.customCss, CSS_TEXT);
});

test('several classes, and clear classes, which leaves the classes from Design', () => {
  const f = fixture();
  const target = { kind: 'part', value: f.tip.id };
  f.tip.props.anchor = 'tip';
  const add = { type: 'changeClass', operation: 'add', stateClass: 'chosen  big', target };
  const prepared = prepareEvent(f.project, f.page.id, { button: f.blue.id, actions: [add] });
  assert.equal(prepared.row.actions[0].stateClass, 'chosen big');
  assert.throws(() => prepareEvent(f.project, f.page.id, { button: f.blue.id, actions: [{ ...add, operation: 'toggle' }] }), /Only Add class and Remove class/);
  const clear = newNode('actionButton'); clear.props.text = 'Clear'; clear.props.anchor = 'clear'; f.page.children.push(clear);
  f.page.events = [prepared.row, newPageEvent(clear.id, [{ type: 'changeClass', operation: 'clear', target: { kind: 'class', value: 'chord' } }])];
  const rows = resolvePageEvents(f.project, f.page);
  assert.deepEqual(rows.map((r) => r.errors), [[], []]);
  assert.deepEqual(rows[1].actions[0].classes, ['chosen', 'big']);
  assert.deepEqual(readProject(packed(f.project)).pages[0].events, f.page.events);
  // Another event adding one of the same classes to the same part still conflicts
  f.page.events.push(newPageEvent(clear.id, [{ type: 'changeClass', operation: 'remove', stateClass: 'big', target }]));
  assert.ok(resolvePageEvents(f.project, f.page)[0].errors.length);
});
