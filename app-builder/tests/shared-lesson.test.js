// shared/lesson.js: the lesson format, read for any tool. (tests/tutorial.test.js covers what App Builder makes of it.)
import test from 'node:test';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';
import { LESSON_BASE, lessonFromLink, lessonSource, readLesson, region } from '../../shared/lesson.js';

const LESSON = `---
title: Same page, two ways
---
Before the steps.

## Count the things

\`\`\`step
check: { type: question, q: "How many?", options: ["9", "5"], answer: 1, feedback: ["Fold the list."], explain: Five. }
\`\`\`

How many?

## Make it yours

\`\`\`step
hint: ["Only the words.", { text: "Copy a line." }]
check: { type: reflect, text: "Four things in the list." }
\`\`\`

Change the words.

- One more \`<li>\`

## No step here

Only words.

\`\`\`test
name: hidden
\`\`\`

\`\`\`code page.html#plant
<h1>Hi</h1>
\`\`\`

\`\`\`teacher
goals: [I can say what is inside what.]
struggle: secret
\`\`\`
`;

test('a lesson is read the same way for every tool: its sections, their settings, goals and quiz', () => {
  const l = readLesson(LESSON.replace(/\n/g, '\r\n'), yaml);
  assert.equal(l.meta.title, 'Same page, two ways'); assert.deepEqual(l.sections.map((s) => [s.n, s.title]), [[1, 'Count the things'], [2, 'Make it yours'], [3, 'No step here']]);
  assert.equal(l.sections[1].body.trim(), 'Change the words.\n\n- One more `<li>`'); assert.equal(l.sections[1].config.check.text, 'Four things in the list.'); assert.equal(l.sections[2].config, null);
  assert.deepEqual(l.goals, ['I can say what is inside what.']); assert.deepEqual(l.quiz, [{ q: 'How many?', options: ['9', '5'], answer: 1, feedback: ['Fold the list.'], explain: 'Five.' }]);
  assert.equal(region(l.files['page.html'], 'plant'), '<h1>Hi</h1>'); assert.doesNotMatch(JSON.stringify(l.sections), /secret|hidden/, 'teacher notes and tests never reach students');
  assert.throws(() => readLesson('# Hi', yaml), /frontmatter/);
});
test('a published lesson brings the files beside it', () => {
  const s = lessonSource(JSON.stringify({ title: 'x', files: { 'lesson.md': LESSON, 'page.html': '<p>', 'n.json': 3 } })); assert.equal(s.md, LESSON); assert.deepEqual(s.files, { 'page.html': '<p>' });
  assert.deepEqual(lessonSource(LESSON), { md: LESSON, files: {} }); assert.throws(() => lessonSource('{'), /couldn’t be read/); assert.throws(() => lessonSource('{}'), /isn’t a lesson/);
});
test('links open lessons only from Learning Waypoints, its repos or this computer', () => {
  const at = (q, o) => lessonFromLink(new URLSearchParams(q), 'https://tools.learningwaypoints.com/site-builder/', o);
  assert.deepEqual(at('lesson=code/site-builder/same-page-two-ways'), { url: LESSON_BASE + 'code/site-builder/same-page-two-ways/source.json', id: 'code/site-builder/same-page-two-ways' });
  assert.equal(at(''), null); assert.match(at('tutorial=https://example.com/lesson.md').error, /only from Learning Waypoints/); assert.match(at('lesson=../x', { example: 'code/site-builder/x' }).error, /code\/site-builder\/x/); assert.equal(at('tutorial=http://localhost:3000/l/lesson.md').id, 'localhost:3000/l');
});
