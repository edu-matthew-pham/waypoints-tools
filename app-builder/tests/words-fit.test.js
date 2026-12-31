// Words that fit in a Container, a Text's style, and buttons that do nothing (2.93.0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { growStacks, roomBelow } from '../src/ui/grow-stacks.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { deadButtons } from '../src/core/look-over.js';
import { problemsIn, saysTried, tryApp } from '../src/core/try-app.js';
import { TEMPLATES, buildTemplate } from '../src/templates.js';

const it = (id, kind, props) => ({ id, kind, props: { x: 0, y: 0, w: 300, h: 32, ...props } });
const box = (id, props) => it(id, 'container', { h: 100, padding: 10, gap: 10, border: false, layout: 'column', align: 'stretch', ...props });
const size = { w: 390, h: 700 };
const grown = (items, words) => Object.fromEntries(growStacks(items, new Map(Object.entries(words)), size));

test('a Text gets the room its words need, and its Container grows with it', () => {
  const items = [box('b'), it('a', 'text', { parent: 'b' }), it('c', 'button', { parent: 'b', h: 40 })];
  assert.deepEqual(grown(items, { a: 32 }), {}, 'words that fit change nothing');
  assert.deepEqual(grown(items, { a: 35 }), {}, 'nor do a few pixels');
  assert.deepEqual(grown(items, { a: 64 }), { a: 64, b: 134 });
  assert.deepEqual(grown([box('b', { h: 300 }), ...items.slice(1)], { a: 64 }), { a: 64 }, 'one with room to spare stays as it was');
  assert.deepEqual(grown([box('b', { scroll: true }), ...items.slice(1)], { a: 64 }), { a: 64 }, 'one that scrolls does too');
  assert.deepEqual(grown([items[0], it('a', 'text', { parent: 'b', fill: true })], { a: 200 }), {}, 'a thing that fills is left alone');
});

test('it stops at what is below it, and Formatted text only takes the room there is', () => {
  const below = it('z', 'button', { y: 120, h: 40 }), text = it('a', 'text', { parent: 'b', h: 80 });
  assert.deepEqual(grown([box('b'), text, below], { a: 300 }), { a: 300, b: 112 });
  assert.deepEqual(grown([box('b'), { ...text, kind: 'formatted' }, below], { a: 300 }), { a: 92, b: 112 });
  assert.equal(roomBelow({ x: 0, y: 0, w: 300, h: 100 }, [{ x: 320, y: 110, w: 50, h: 50 }], 700), 692, 'something beside it is not in the way');
  assert.equal(roomBelow({ x: 10, y: 10, w: 100, h: 50 }, [{ x: 0, y: 0, w: 200, h: 200 }], 700), 182, 'it stays on the Box it is drawn on');
});

test('a row in a column: the row grows, then the column', () => {
  const items = [box('b'), box('r', { parent: 'b', h: 40, padding: 0, layout: 'row' }), it('a', 'text', { parent: 'r' }), it('c', 'button', { parent: 'b', h: 30 })];
  assert.deepEqual(grown(items, { a: 90 }), { a: 90, r: 90, b: 150 });
});

const app = (body, top = '') => readEventText(`# App Test\n\n- event text: 3\n- level: 4\n${top}\n# Screen Home\n\n${body}\n`);
test('a Text’s style is read, written and kept, and only three are known', () => {
  const r = app('- A: text "One"; style: heading\n- B: text "Two"; style: Caption\n- C: text "Three"; style: normal');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.project.screens[0].objects.map((o) => o.instances[0].style), ['heading', 'caption', undefined]);
  const words = eventText(r.project); assert.match(words, /A: text "One".*style: heading/); assert.doesNotMatch(words, /Three".*style/);
  assert.match(app('- A: text "One"; style: huge').errors[0].message, /heading, normal or caption/);
});

const SAVE = '- Save: button "Save"';
test('a button nothing listens to is named, as a warning', () => {
  const r = app(SAVE), t = tryApp(r.project);
  assert.deepEqual(t.problems, []); assert.deepEqual(t.dead.map((d) => d.object), ['Save']);
  assert.match(problemsIn({ problems: t.dead }, r)[0].text, /Save: button/);
  assert.match(saysTried(t), /Nothing happens when you press Save: it has no event yet\./);
});

test('buttons that do something in another way are left out', () => {
  const none = (body, top) => { const r = app(body, top); assert.deepEqual(r.errors, []); assert.deepEqual(deadButtons(r.project).map((d) => d.object), []); };
  none(`${SAVE}\n\n## Save clicked\n- Toast "Hi"`);
  none(`${SAVE}\n\n## Save pressed\n- Toast "Hi"`);
  none(`${SAVE}\n  - behaviour ChecksForm`);
  none(`${SAVE}\n  - behaviour OneChosen`);
  none(`${SAVE}\n- Two: button "Two"\n\n## Keys clicked\n- Toast "Hi"`, '- group Keys = [Save, Two]\n');
  none('- Cards: cards; shows: jobs\n- Open: button "Open"; in: Cards\n\n## Cards.item clicked\n- Toast "Hi"', '- table jobs: name\n');
});

test('a click event inside a function is a mistake, said once and with its line', () => {
  const r = readEventText(`# App Test\n\n- event text: 3\n- level: 4\n- variable n = 0\n\n# Function Finish()\n\n- n = 1\n### Save clicked\n- n = 2\n\n# Screen Home\n\n${SAVE}\n\n## Screen starts\n- Finish()\n`);
  const t = tryApp(r.project), [p, ...rest] = problemsIn(t, r);
  assert.deepEqual(rest, []); assert.match(p.message, /never runs, as it’s inside the function Finish\(\)/); assert.match(p.text, /Save clicked/);
  assert.deepEqual(t.dead, [], 'and not a second time, as a button that does nothing');
});

test('no template has a button that does nothing', () => {
  for (const { id } of TEMPLATES) { const project = buildTemplate(id); if (project?.screens) assert.deepEqual(deadButtons(project).map((d) => d.object), [], id); }
});
