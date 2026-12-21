// Guided tutorials read from a Waypoints lesson (src/edu/tutorial.js). The fixture is a copy of the tutorials'
// "A practice tracker" (content/code/apps/practice-tracker), so this also notices if the lesson format moves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLesson, parseSource, ticks, region, targetsOf, triesOf, mentionedVariables, clipUrls, hintsOf, todo, missingUsed, evalRules, tutorialUrl, loadStarter, inlineFiles } from '../src/edu/tutorial.js';
import { sheetText } from '../src/core/sheet-text.js';
import { checkProject } from '../src/core/project.js';

const dir = new URL('./fixtures/practice-tracker/', import.meta.url);
const lesson = readFileSync(new URL('lesson.md', dir), 'utf8');
const app = readFileSync(new URL('app.json', dir), 'utf8');
const sheet = (name) => sheetText(checkProject(JSON.parse(region(app, name))));

test('a lesson becomes one tutorial step per App Builder build step (tasks split), after Try the finished app', () => {
  const t = parseLesson(lesson);
  assert.equal(t.steps[0].title, 'Try the finished app');
  assert.equal(t.steps[0].play, 'app.json#done');
  t.steps.shift();
  assert.equal(t.title, 'A practice tracker');
  assert.equal(t.starter, 'app.json#start');
  assert.equal(t.level, 2);
  assert.deepEqual(t.steps.map((s) => s.title), ['Build 1: make the screen', 'Build 2: count with a variable', 'Build 3: show the total', 'Build 4: use the entered minutes', 'Make it yours: Reset and sessions']);
  assert.equal(t.steps[4].check, null);
  assert.ok(t.steps[0].body.startsWith('1. On the **Design** tab'));
  assert.ok(!t.steps.some((s) => s.body.includes('```')), 'step blocks are not shown as text');
  assert.ok(t.steps.slice(0, 4).every((s) => s.check && s.guide === 'locked'), 'four locked, checked builds');
});

test('the clip gives the pointers, in order, with their captions', () => {
  const s = parseLesson(lesson).steps[2];
  assert.equal(s.targets[0].selector, "[data-ab='new-variable-name']");
  assert.equal(s.targets[0].action, 'type');
  assert.match(s.targets[0].caption, /variable remembers a number/);
  assert.ok(s.targets.some((x) => x.selector.includes("entry:onClicked")));
  assert.deepEqual(targetsOf([{ wait: 5 }, { press: 'Enter' }]), []);
});

test('steps tick as the lesson’s solutions are reached, and un-tick when undone', () => {
  const t = parseLesson(lesson);
  t.steps.shift(); // Try the finished app: nothing to tick
  assert.deepEqual(ticks(t, sheet('start')), [false, false, false, false, null]);
  // the lesson's sol-step-N regions are where step N starts (the step before it, done)
  assert.deepEqual(ticks(t, sheet('sol-step-2')).slice(0, 3), [true, false, false]);
  assert.deepEqual(ticks(t, sheet('sol-step-3')).slice(0, 3), [true, true, false]);
  assert.deepEqual(ticks(t, sheet('sol-step-4')), [true, true, true, false, null]);
  assert.deepEqual(ticks(t, sheet('done')), [true, true, true, true, null]);
  assert.deepEqual(ticks(t, sheet('sol-reset')), [true, true, true, true, null]);
  assert.deepEqual(ticks(t, sheet('sol-sessions')), [true, true, true, true, null]);
});

test('rules match the lesson page: spaces ignored, event phrases on one line, lacks', () => {
  const text = 'object A (button) text ""\nevent: when A is clicked | do: Add 1 to variable N\nevent: always | do: Set T text to N';
  assert.ok(evalRules({ contains: ['object  A (button)'] }, text)[0].ok);
  assert.ok(evalRules({ event: [['when A is clicked', 'Add 1']] }, text)[0].ok);
  assert.ok(!evalRules({ event: [['when A is clicked', 'Set T text']] }, text)[0].ok, 'phrases split across events do not count');
  assert.ok(!evalRules({ lacks: ['Add 1'] }, text)[0].ok);
});

test('the clip\u2019s expect: lines on the running app become Try it ticks; named variables are found', () => {
  const t = parseLesson(lesson);
  assert.deepEqual(t.steps[3].tries, [{ widget: 'TotalText', contains: '15', after: 'SaveButton' }]);
  assert.deepEqual(t.steps[2].tries, [], 'an expect on the editor (the event sheet) is not a try');
  assert.deepEqual(triesOf([{ expect: { selector: '.view-run .stage', contains: 'Glasses: 0 of 8' } }]), [{ widget: '', contains: 'Glasses: 0 of 8', after: '' }]);
  assert.deepEqual(mentionedVariables('beside *Minutes*, its value goes up; Sessions too', ['Minutes', 'Sessions']), ['Minutes']);
});

test('Stuck? help: the clip captions as hints, and the step\u2019s video only from the tutorials site', () => {
  const t = parseLesson(lesson);
  assert.equal(t.steps[2].clip, 'step-3', 'the website numbers every section, Try the finished app included');
  assert.equal(t.steps[2].title, 'Build 2: count with a variable');
  assert.ok(hintsOf(t.steps[2]).length >= 2);
  assert.equal(clipUrls(t.steps[2], 'https://tutorials.learningwaypoints.com/code/apps/practice-tracker/source.json').video, 'https://tutorials.learningwaypoints.com/code/apps/practice-tracker/clips/step-3.mp4');
  assert.equal(clipUrls(t.steps[2], 'http://localhost:8000/lesson.md'), null);
  assert.equal(clipUrls(t.steps[5], 'https://tutorials.learningwaypoints.com/x/source.json'), null, 'a step with no clip has no video');
});

test('a step\u2019s check as a still-to-do list in plain words, ticking as the project grows', () => {
  const t = parseLesson(lesson);
  const items = todo(t.steps[1].check.rules, sheet('start'));
  assert.deepEqual(items.map((i) => [i.type, i.kind, i.name, i.label, i.ok]), [
    ['object', 'text', '', 'a Text (text "Practice tracker")', false], ['object', 'input', 'MinutesInput', 'a Text input called MinutesInput', false], ['object', 'button', 'SaveButton', 'a Button called SaveButton (text "Save")', false], ['object', 'text', 'TotalText', 'a Text called TotalText (text "You\'ve practised 0 minutes")', false]]);
  assert.ok(todo(t.steps[1].check.rules, sheet('sol-step-2')).every((i) => i.ok));
  const b2 = todo(t.steps[2].check.rules, sheet('sol-step-2'));
  assert.deepEqual(b2.map((i) => [i.type, i.name, i.ok]), [['variable', 'Minutes', false], ['event', undefined, false]]);
  assert.deepEqual(todo(null, ''), []);
  const t2 = todo({ contains: ['object EntriesTable (table) text "" shows Entries'] }, '');
  assert.deepEqual([t2[0].type, t2[0].kind, t2[0].name, t2[0].label], ['object', 'table', 'EntriesTable', 'a Table called EntriesTable (shows Entries)']);
  assert.equal(t2[0].present, false);
  const t3 = todo({ contains: ['object EntriesTable (table) text "" shows Entries'] }, 'object EntriesTable (table) text ""');
  assert.deepEqual([t3[0].ok, t3[0].present], [false, true], 'there, but not showing Entries yet: settings left, not another table');
});

test('teacher notes, a second finished-app step and quizzes stay out', () => {
  const md = `---\ntitle: X\n---\n## Try it\n\n\`\`\`step\ntry: { playground: appbuilder, starter: "a.json#done" }\n\`\`\`\nlook\n\n## Build\n\n\`\`\`step\ntry: { playground: appbuilder, starter: "a.json#s", keep: b }\n\`\`\`\nDo it.\n\n## Quiz\n\n\`\`\`step\ncheck: { type: choice }\n\`\`\`\n\n\`\`\`teacher\nsecret: yes\n\`\`\`\n`;
  const t = parseLesson(md);
  assert.deepEqual(t.steps.map((s) => s.title), ['Try it', 'Build']);
  assert.equal(t.steps[0].play, 'a.json#done');
  assert.equal(t.steps[1].check, null);
  assert.throws(() => parseLesson('no frontmatter'));
  assert.throws(() => parseLesson('---\ntitle: X\n---\n## Q\n\n```step\ncheck: { type: choice }\n```\n'), /no App Builder build steps/);
});

test('the starter comes from beside the lesson, or from inside it', async () => {
  const t = parseLesson(lesson);
  const p = await loadStarter(t, 'http://localhost:8000/x/lesson.md', async (url) => { assert.equal(url, 'http://localhost:8000/x/app.json'); return app; });
  assert.equal(p.name, 'Practice tracker');
  const { files } = inlineFiles('```code a.json#s\n{"version":1}\n```\n');
  assert.equal(region(files['a.json'], 's'), '{"version":1}');
});

test('a lesson\u2019s source.json (the tutorials site) works like its lesson.md, starter included', async () => {
  const t = parseSource(JSON.stringify({ title: 'A practice tracker', files: { 'lesson.md': lesson, 'app.json': app } }));
  assert.equal(t.steps.length, 6);
  const p = await loadStarter(t, 'https://tutorials.learningwaypoints.com/x/source.json', async () => { throw new Error('should not fetch'); });
  assert.equal(p.name, 'Practice tracker');
  assert.throws(() => parseSource('{"files":{}}'), /isn.t a lesson/);
  assert.equal(parseSource(lesson).steps.length, 6);
});

test('tutorial links: ?lesson= names a lesson in the tutorials repo; ?tutorial= only from allowed sites', () => {
  const q = (s) => tutorialUrl(new URLSearchParams(s), 'https://tools.learningwaypoints.com/app-builder/');
  assert.equal(q('lesson=code/apps/practice-tracker').url, 'https://tutorials.learningwaypoints.com/code/apps/practice-tracker/source.json');
  assert.equal(q('tutorial=https://tutorials.learningwaypoints.com/code/apps/practice-tracker/').url, 'https://tutorials.learningwaypoints.com/code/apps/practice-tracker/source.json');
  assert.ok(q('tutorial=https://raw.githubusercontent.com/edu-matthew-pham/waypoints-tutorials/main/content/code/apps/practice-tracker/lesson.md').url);
  assert.ok(q('lesson=../../etc').error);
  assert.ok(q('tutorial=http://localhost:8000/l/lesson.md').url);
  assert.ok(q('tutorial=https://tutorials.learningwaypoints.com/a/lesson.md').url);
  assert.ok(q('tutorial=https://evil.example/lesson.md').error);
  assert.equal(q(''), null);
});

test('the list of guided tutorials (appbuilder-tutorials.json v1): courses, lessons grouped by unit, bad entries dropped', async () => {
  const { parseTutorialList, TUTORIAL_LIST } = await import('../src/edu/tutorial.js');
  assert.equal(TUTORIAL_LIST, 'https://tutorials.learningwaypoints.com/appbuilder-tutorials.json');
  const list = parseTutorialList({ v: 1, site: 'https://tutorials.learningwaypoints.com/', courses: [
    { path: 'code/apps', title: 'App Builder apps', units: [{ id: 'respond', title: 'Respond to the user' }, { id: 'media', title: 'Pictures and sound' }],
      lessons: [
        { slug: 'code/apps/practice-tracker', title: 'Your practice tracker', summary: 'Count minutes', unit: 'respond', optional: false },
        { slug: 'code/apps/water-sound', title: 'Goal reached', unit: 'media', optional: true },
        { slug: '../../etc', title: 'Bad' }, { slug: 'code/apps/no-title' }, null] },
    { path: 'code/empty', title: 'Nothing yet', lessons: [] }] });
  assert.equal(list.length, 1, 'a course with no usable lessons is left out');
  assert.equal(list[0].title, 'App Builder apps');
  assert.deepEqual(list[0].groups.map((g) => [g.title, g.lessons.map((l) => l.slug)]), [
    ['Respond to the user', ['code/apps/practice-tracker']], ['Pictures and sound', ['code/apps/water-sound']]]);
  assert.equal(list[0].groups[1].lessons[0].optional, true);
  assert.throws(() => parseTutorialList({ v: 2, courses: [] }), /newer form/);
});

test('the tutorials list in sections: a unit’s "section" names it; without one, each course is a section', async () => {
  const { tutorialSections } = await import('../src/edu/tutorial.js');
  const L = (slug, unit) => ({ slug: 'code/' + slug, title: slug, unit });
  const list = (withSections) => ({ v: 1, courses: [
    { path: 'code/apps', title: 'App Builder apps', units: [
      { id: 'respond', title: 'Apps that respond', ...(withSections ? { section: 'First apps' } : {}) },
      { id: 'track', title: 'Keep track', ...(withSections ? { section: 'First apps' } : {}) },
      { id: 'screens', title: 'Screens and lists', ...(withSections ? { section: 'More apps' } : {}) }],
      lessons: [L('apps/a', 'respond'), L('apps/b', 'track'), L('apps/c', 'screens')] },
    { path: 'code/data-apps', title: 'Data apps', units: [{ id: 'lists', title: 'Lists' }], lessons: [L('data-apps/d', 'lists')] }] });
  assert.deepEqual(tutorialSections(list(false)).map((s) => [s.title, s.groups.map((g) => g.unit)]), [['App Builder apps', ['respond', 'track', 'screens']], ['Data apps', ['lists']]]);
  assert.deepEqual(tutorialSections(list(true)).map((s) => [s.title, s.groups.map((g) => g.unit)]), [['First apps', ['respond', 'track']], ['More apps', ['screens']], ['Data apps', ['lists']]]);
});

test('an object a step\u2019s events use that the app lacks (e.g. still TextInput after the lesson renamed it) is asked for', () => {
  const t = parseLesson(lesson);
  assert.equal(t.names.MinutesInput, 'input');
  const b3 = t.steps.find((s) => /^Build 4/.test(s.title));
  const old = sheet('done').replace(/MinutesInput/g, 'TextInput');
  const names = new Set(['Title', 'TextInput', 'SaveButton', 'TotalText']);
  assert.deepEqual(missingUsed(t, b3, old, names).map((i) => [i.name, i.kind, i.label]), [['MinutesInput', 'input', "a Text input called MinutesInput (this step's events use it)"]]);
  assert.deepEqual(missingUsed(t, b3, sheet('done'), new Set([...names, 'MinutesInput'])), [], 'nothing missing once it is there');
});

// Breaking a step down (2 Dec 2026): parts at the clip's captions, the intro kept, one thing at a time on your own
import { partsOf, partAt, introOf, nextInstruction } from '../src/edu/tutorial.js';
test('a step in parts: runs of the clip that share a caption', () => {
  const ps = partsOf([{ caption: 'a' }, { caption: 'a' }, { caption: 'b' }, { caption: 'b' }, { caption: 'b' }]);
  assert.deepEqual(ps, [{ caption: 'a', from: 0, to: 2 }, { caption: 'b', from: 2, to: 5 }]);
  assert.equal(partAt(ps, 0), 0); assert.equal(partAt(ps, 2), 1); assert.equal(partAt(ps, 9), 1);
  // moves before the first caption join the first captioned part (3 Dec 2026: "Part 1 of 2 — Follow the highlight")
  assert.deepEqual(partsOf([{}, { caption: 'a' }, { caption: 'a' }, { caption: 'b' }]), [{ caption: 'a', from: 0, to: 3 }, { caption: 'b', from: 3, to: 4 }]);
  assert.deepEqual(partsOf([{}, {}]), [{ caption: '', from: 0, to: 2 }]);
  assert.equal(introOf('Why this.\n\nMore why.\n\n1. Do this\n2. That\n\nAfter.'), 'Why this.\n\nMore why.');
});
test('your turn: one thing at a time, an event one part at a time', () => {
  const rules = { contains: ['variable Dark = false'], event: [['when ModeButton is clicked', 'Set variable Dark to true', 'Set Title colour to "white"']] };
  assert.equal(nextInstruction(rules, '').label, 'Add a variable called Dark, starting at false');
  assert.equal(nextInstruction(rules, 'variable Dark = false').label, 'Add an event: when ModeButton is clicked');
  const n = nextInstruction(rules, 'variable Dark = false\nevent: when ModeButton is clicked → Set variable Dark to true');
  assert.equal(n.label, 'The event “when ModeButton is clicked” still needs: Set Title colour to "white"');
  assert.equal(n.left, 0);
  assert.equal(nextInstruction(rules, 'variable Dark = false\nevent: when ModeButton is clicked → Set variable Dark to true → Set Title colour to "white"'), null);
});

// guide: on a step (2 Dec 2026): locked | open, anything else not set
import { guideOf } from '../src/edu/tutorial.js';
test('a step\'s guide: setting', () => {
  assert.equal(guideOf('locked'), 'locked'); assert.equal(guideOf(' open '), 'open'); assert.equal(guideOf('guided'), 'guided'); assert.equal(guideOf('off'), ''); assert.equal(guideOf(undefined), '');
  const md = readFileSync(new URL('./fixtures/practice-tracker/lesson.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const build = (text) => parseLesson(text).steps.filter((s) => s.check);
  assert.deepEqual(build(md).map((s) => s.guide), ['locked', 'locked', 'locked', 'locked']);
  const bare = md.replace(/^guide: .*\n/gm, '');
  assert.ok(build(bare).every((s) => s.guide === ''), 'not set');
  assert.ok(build(bare.replaceAll('```step\n', '```step\nguide: open\n')).every((s) => s.guide === 'open'));
});

test('whatsMissing: what a step still needs, in plain words', async () => {
  const { whatsMissing } = await import('../src/edu/tutorial.js');
  const rules = { contains: ['object ResetButton (button) text "Reset"', 'variable Sessions ='], event: [['when ResetButton is clicked', 'Set variable Minutes to 0', 'Set TotalText text to']] };
  const got = whatsMissing(rules, 'variable Minutes = 0\nobject ResetButton (button) text "Button"\nevent: when ResetButton is clicked | do: Set TotalText text to "x"');
  assert.equal(got.length, 3);
  assert.match(got[0], /ResetButton is there, but check it has text "Reset"/);
  assert.match(got[1], /^Make a variable called Sessions/);
  assert.match(got[2], /still needs: “Set variable Minutes to 0”/);
  assert.deepEqual(whatsMissing(rules, ''), ['Add a Button called ResetButton (text "Reset").', 'Make a variable called Sessions.', 'There’s no event yet for “when ResetButton is clicked”.']);
});

test('checks on the student\'s own tests say what to do, not the rule (2.8.3)', async () => {
  const { whatsMissing, nextInstruction } = await import('../src/edu/tutorial.js');
  const sketch = { contains: ['test:'], lacks: ['test: What the user does (planned)'] };
  const run = { contains: ['(passes)'], lacks: ['(fails)'] };
  assert.deepEqual(todo(sketch, '').map((i) => i.label), ['A test on the Tests tab', 'Your sketch has its own name']);
  assert.deepEqual(whatsMissing(sketch, ''), ['Add a test: press + Sketch on the Tests tab.']);
  assert.deepEqual(whatsMissing(sketch, 'test: What the user does (planned)'), ['Give your sketch a name of its own, in place of “What the user does”.']);
  assert.deepEqual(whatsMissing(sketch, 'test: Reset (passes)'), []);
  assert.deepEqual(whatsMissing(run, 'test: Reset (planned)'), ['Your test is still a sketch. Record it, or type its steps and what should happen.']);
  // one failing test is said once, not as "none pass" as well
  assert.deepEqual(whatsMissing(run, 'test: Reset (fails)'), ['Your test “Reset” fails. Check your app first, then your test.']);
  assert.equal(nextInstruction(run, 'test: Add (passes)\ntest: Reset (fails)').label, 'Your test “Reset” fails. Check your app first, then your test.');
  // a named test, as in Test your water tracker
  assert.deepEqual(whatsMissing({ contains: ['test: Reset (passes)'], lacks: ['(planned)', '(fails)'] }, 'test: Reset (planned)'), ['“Reset” is still a sketch. Record it, or type its steps and what should happen.']);
  // other rules read as before
  assert.deepEqual(whatsMissing({ contains: ['clicks 7'], lacks: ['foo'] }, 'foo'), ['Your app needs: clicks 7.', 'Take out: foo.']);
});
