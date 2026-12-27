// The checks a lesson's steps are ticked by. Needs a browser's reader for the structure, so the walk-through is in
// tests/browser/lesson-ticks.test.mjs; here is what a lesson's settings may say, and what a saved file keeps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import yaml from 'js-yaml';
import { readCheck } from '../src/core/lesson-checks.js';
import { readLessonPart, readSaved, saveText } from '../src/core/file.js';
import { add, addAt, newProject } from '../src/core/tree.js';
import { readSteps } from '../src/lesson-steps.js';

const has = { has: 'ul', say: 'Look again.' };
test('a check says its page and one list of parts, and a slip in it is named', () => {
  assert.equal(readCheck(undefined), null); assert.deepEqual(readCheck({ page: 'typed', needs: [has] }), { page: 'typed', needs: [has] }); assert.deepEqual(readCheck({ page: 'built', 'in-order': [has, has] }), { page: 'built', order: [has, has] });
  for (const [bad, why] of [[{ needs: [has] }, /typed or built/], [{ page: 'typed' }, /one list/], [{ page: 'typed', needs: [] }, /one list/], [{ page: 'typed', needs: [has], 'in-order': [has] }, /one list/], [{ page: 'typed', needs: [{ ...has, cuont: 4 }] }, /“cuont”/], [{ page: 'typed', needs: [{ say: 'x' }] }, /has or changed/], [{ page: 'typed', needs: [{ has: 'ul' }] }, /has a say/]]) assert.throws(() => readCheck(bad), why);
});
test('in Lesson 1, the steps with something to check tick themselves and the rest are the student’s', () => {
  const { steps } = readSteps(readFileSync(new URL('./lessons/same-page-two-ways.json', import.meta.url), 'utf8'), yaml);
  assert.deepEqual(steps.map((s) => [s.key, s.ticks?.page ?? null, s.ticks?.needs?.length ?? s.ticks?.order.length ?? 0]), [['2', 'typed', 2], ['4.1', 'built', 6], ['4.2', null, 0], ['5', null, 0], ['6', 'typed', 2], ['7', 'built', 3]]);
});
test('a saved file keeps the lesson beside the site, never in it', () => {
  const p = newProject(), part = { id: 'code/a/b', step: '6', done: ['2'], seen: { 6: 1 } }, text = saveText(p, part);
  assert.deepEqual(readLessonPart(JSON.parse(text)), part); assert.equal('lesson' in readSaved(new TextEncoder().encode(text)), false); assert.equal('lesson' in JSON.parse(saveText(p)), false);
  assert.equal(readLessonPart({}), null); assert.equal(readLessonPart({ lesson: { id: 5 } }), null); assert.deepEqual(readLessonPart({ lesson: { id: 'x', step: 3, done: [1, 'a', {}], seen: { a: 'no', b: 2 } } }), { id: 'x', step: '', done: ['a'], seen: { b: 2 } });
});
test('the first heading on a page is its main one, and only the first', () => {
  const [home] = newProject().pages, first = add(home, null, 'heading'), second = add(home, null, 'heading'); assert.deepEqual([first.props.level, second.props.level], ['1', '2']);
  const [other] = newProject().pages; add(other, null, 'hero'); assert.equal(add(other, '', 'heading').props.level, '2', 'a hero has the main heading'); const [slot] = newProject().pages; assert.equal(addAt(slot, 'heading', null, 0).props.level, '1', 'from a + too');
});
test('the first two lessons: their checks, guides and questions can be read, and their parts match their numbers', () => {
  for (const [file, starter, from] of [['type-your-first-page', 'typed', ''], ['built-second', 'page.html#example', 'type-your-first-page']]) {
    const lesson = readSteps(readFileSync(new URL(`./lessons/${file}.md`, import.meta.url), 'utf8'), yaml); assert.deepEqual([lesson.starter, lesson.from], [starter, from]);
    for (const s of lesson.steps.filter((x) => x.ticks)) {
      const n = (s.body.match(/^\d+\. /gm) || []).length, parts = new Set([...(s.ticks.needs || s.ticks.order).map((r) => r.part), s.ask?.part].filter(Boolean));
      assert.equal(parts.size, n, s.title); assert.ok(s.guide.every((g) => g.label), s.title);
    }
  }
});
test('a slip in a new kind of check, or a question with nothing to ask, is named', () => {
  assert.throws(() => readCheck({ page: 'typed', needs: [{ did: 'dance', say: 'x' }] }), /“dance”/); assert.throws(() => readCheck({ page: 'typed', needs: [{ did: 'save', has: 'p', say: 'x' }] }), /has or changed/);
  assert.throws(() => readSteps('---\ntitle: T\n---\n\n## A\n\n```step\ntool: { name: site-builder, ask: 1 }\ncheck: { type: reflect, text: x }\n```\n\nHi', yaml), /needs a question/);
});
test('what a step uses names a step that’s there, and says which page it’s about', () => {
  const lesson = (uses, check = '\n  check: { page: typed, needs: [{ open: h1, say: x }] }') => `---\ntitle: T\n---\n## One\n\n\`\`\`step\ntool: site-builder\n\`\`\`\n\nWords.\n\n## Two\n\n\`\`\`step\ntool:\n  name: site-builder\n  uses: [${uses}]${check}\n\`\`\`\n\nWords.\n`;
  assert.deepEqual(readSteps(lesson('{ has: p, step: One, say: Needs it. }'), yaml).steps[1].uses, [{ has: 'p', step: 'One', say: 'Needs it.' }]);
  assert.throws(() => readSteps(lesson('{ has: p, step: Won, say: x }'), yaml), /no step called/); assert.throws(() => readSteps(lesson('{ has: p, say: x }'), yaml), /says step/); assert.throws(() => readSteps(lesson('{ has: p, step: One, say: x }', ''), yaml), /needs a check/);
});
test('a plan has an answer in every row, and steps show rows that are there', () => {
  const lesson = (rows, from = '[2]') => `---\ntitle: T\n---\n## One\n\n\`\`\`step\ntool: { name: site-builder, plan: ${rows} }\n\`\`\`\n\nWords.\n\n## Use\n\n\`\`\`step\ntool: { name: site-builder, from-plan: ${from} }\n\`\`\`\n\nWords.\n`, rows = '[{ ask: Who, answer: You, goes: Top }, { ask: What, answer: This, goes: Under }]';
  const l = readSteps(lesson(rows), yaml); assert.deepEqual([l.plan.map((r) => r.answer), l.steps.map((s) => s.fromPlan)], [['You', 'This'], [[], [2]]]);
  assert.throws(() => readSteps(lesson(rows, '[3]'), yaml), /isn’t in its plan/); assert.throws(() => readSteps(lesson('[{ ask: Who, goes: Top }]'), yaml), /ask, answer and goes/);
});
test('a check about events or CSS says which class, and what the event does', () => {
  const read = (r) => readCheck({ page: 'built', needs: [{ say: 'Look again.', ...r }] });
  assert.ok(read({ event: 'add', class: 'highlight', to: 'heading', count: 2 })); assert.ok(read({ changed: 'css', class: 'highlight' })); assert.ok(read({ did: 'event run' }));
  assert.throws(() => read({ event: 'paint', class: 'highlight' }), /add, remove or toggle/); assert.throws(() => read({ event: 'add' }), /need a class/);
  assert.throws(() => read({ changed: 'css' }), /need a class/); assert.throws(() => read({ has: 'h1', to: 'heading' }), /to goes with event/);
});
test('the lesson about events lets them add one, and its checks, guide and questions can be read', () => {
  const read = (f) => readFileSync(new URL('./lessons/' + f, import.meta.url), 'utf8'), l = readSteps(read('button-changes-page.md'), yaml);
  assert.equal(l.events, true); assert.equal(l.level, 3); assert.equal(l.steps.length, 5); assert.equal(readSteps(read('one-change.md'), yaml).events, false);
});
