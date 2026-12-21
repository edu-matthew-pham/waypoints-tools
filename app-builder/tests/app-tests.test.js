// Unit tests for a student's own tests, saved in the app (src/edu/app-tests.js; the Tests tab)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { appTests, testNames, stepFor, starterTest } from '../src/edu/app-tests.js';
import { checkProject } from '../src/core/project.js';

const app = (text) => {
  const r = readEventText(text);
  assert.deepEqual(r.errors, []);
  return r.project;
};

const PRACTICE = `# App Practice

- variable Minutes = 0

# Screen Home

- MinutesInput: text input; x: 10; y: 10; width: 200; height: 40
- SaveButton: button "Save"; x: 10; y: 60; width: 100; height: 40
- ResetButton: button "Reset"; x: 10; y: 110; width: 100; height: 40
- TotalText: text "0 minutes"; x: 10; y: 160; width: 200; height: 30

## SaveButton clicked
- Minutes += int(MinutesInput.text)
- TotalText.text = "{Minutes} minutes"

## ResetButton clicked
- TotalText.text = "{Minutes} minutes"
- Minutes = 0
`;

const TESTS = `Test: Save adds the minutes
- Type "25" in MinutesInput
- Click SaveButton
Expect:
- Minutes == 25
- The screen shows "25 minutes"

Test: Reset clears the minutes
- Type "25" in MinutesInput
- Click SaveButton
- Click ResetButton
Expect:
- Minutes == 0
- The screen doesn't show "25"`;

test('an app with no tests has nothing to run', () => {
  const r = appTests(app(PRACTICE));
  assert.equal(r.results.length, 0);
  assert.equal(r.passed, 0);
});

test('runs the tests saved in the app, and says why one fails', () => {
  const p = { ...app(PRACTICE), tests: TESTS };
  const r = appTests(p);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.results.map((x) => [x.name, x.pass]), [['Save adds the minutes', true], ['Reset clears the minutes', false]]);
  assert.equal(r.passed, 1);
  assert.ok(r.results[1].lines.some((l) => /The screen still shows "25"/.test(l)), r.results[1].lines.join('\n'));
  assert.ok(r.results[1].lines.some((l) => /Click ResetButton: ran "when ResetButton is clicked"/.test(l)));
});

test('the same app gives the same run (cached), and an edit runs again', () => {
  const p = { ...app(PRACTICE), tests: TESTS };
  const a = appTests(p);
  assert.equal(appTests(p), a);
  const fixed = structuredClone(p);
  const reset = fixed.screens[0].events.find((e) => JSON.stringify(e).includes('ResetButton'));
  reset.actions.reverse(); // Minutes = 0 first, then the text
  const b = appTests(fixed);
  assert.notEqual(b, a);
  assert.equal(b.passed, 2);
});

test('mistakes in the tests are listed by line', () => {
  const r = appTests({ ...app(PRACTICE), tests: 'Test: Oops\n- Tap SaveButton\nExpect:\n- Minutes == 1' });
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].line, 2);
  assert.match(r.errors[0].message, /Unknown step "Tap SaveButton"/);
});

test('tests are kept when a saved app is opened again', () => {
  const p = checkProject(JSON.parse(JSON.stringify({ ...app(PRACTICE), tests: TESTS })));
  assert.equal(p.tests, TESTS);
});

test('names a test can use, and a starter test made from them', () => {
  const p = app(PRACTICE);
  const { objects, data } = testNames(p);
  assert.deepEqual(objects.map((o) => o.name), ['MinutesInput', 'SaveButton', 'ResetButton']);
  assert.deepEqual(data, [{ name: 'Minutes', kind: 'number' }]);
  assert.equal(stepFor(objects[0]), 'Type "25" in MinutesInput');
  const starter = starterTest(p);
  assert.equal(starter, 'Test: Clicking SaveButton does what it should\n- Type "25" in MinutesInput\n- Click SaveButton\nExpect:\n- Minutes == 25');
  const r = appTests({ ...p, tests: starter });
  assert.deepEqual(r.errors, []);
  assert.equal(r.passed, 1); // the starter passes on this app
});

// ---------- use cases and the data flow diagram (src/edu/data-flow.js) ----------
import { dataFlow, dataFlowMermaid, processName, testSpecLines } from '../src/edu/data-flow.js';
import { buildAppSpec } from '../src/core/spec-export.js';

test('process names read like the event', () => {
  assert.equal(processName('when SaveButton is clicked'), 'SaveButton clicked');
  assert.equal(processName('always'), 'every tick');
  assert.equal(processName('when Variable Glasses = Goal and when Trigger once while true > when x'), 'Glasses = Goal');
});

test('the data flow is what the tests ran: user in, stores, user out, and events no test uses', () => {
  const extra = PRACTICE.replace('## ResetButton clicked', '## ClearButton clicked\n- Minutes = 0\n\n## ResetButton clicked')
    .replace('- TotalText:', '- ClearButton: button "Clear"; x: 10; y: 210; width: 100; height: 40\n- TotalText:');
  const p = { ...app(extra), tests: TESTS };
  const m = dataFlow(p);
  assert.deepEqual(m.processes.map((x) => x.name), ['SaveButton clicked', 'ResetButton clicked']);
  assert.deepEqual(m.stores, ['Minutes']);
  const save = 'p:' + m.processes[0].id;
  const label = (from, to) => m.flows.find((f) => f.from === from && f.to === to)?.labels;
  assert.deepEqual(label('user', save), ['clicks SaveButton', 'MinutesInput text']);
  assert.deepEqual(label(save, 'user'), ['TotalText text']);
  assert.ok(label('s:Minutes', save) && label(save, 's:Minutes'));
  assert.deepEqual(m.untested, ['ClearButton clicked']);
  const code = dataFlowMermaid(m);
  assert.match(code, /^flowchart LR\n {2}U\["User"\]\n {2}P1\(\("SaveButton clicked"\)\)/);
  assert.match(code, /D1\[\("Minutes"\)\]/);
  assert.match(code, /D1 <--> P1/);
  assert.match(code, /U -->\|"clicks SaveButton, MinutesInput text"\| P1/);
});

test('the Spec has use cases (step flow, step table, expected against actual) and the data flow, only when the app has tests', () => {
  assert.deepEqual(testSpecLines(app(PRACTICE)), []);
  const withTests = { ...app(PRACTICE), tests: TESTS };
  const md = buildAppSpec(withTests, { extraLines: testSpecLines(withTests) });
  assert.match(md, /## Use Cases[\s\S]*### 2\. Reset clears the minutes/);
  assert.match(md, /\| 2 \| Click ResetButton \| ResetButton clicked \| Minutes 25 → 0 \| TotalText: "25 minutes" \|/); // set again, unchanged: still shown
  assert.match(md, /\| The screen doesn't show "25" \| The screen still shows "25" \| ✗ \|/);
  assert.match(md, /\| Minutes is 0 \| 0 \| ✓ \|/);
  assert.match(md, /I2\["User: click ResetButton"\]/);
  assert.match(md, /class X bad/);
  assert.match(md, /## Data Flow[\s\S]*```mermaid\nflowchart LR/);
  assert.ok(md.indexOf('## Data Flow') < md.indexOf('## Screens, Components'));
});

test('the test\'s own changes (Do:) aren\'t part of the app\'s flow', () => {
  const p = { ...app(PRACTICE), tests: 'Test: Starts at 5\n- Do: Minutes = 5\n- Click ResetButton\nExpect:\n- Minutes == 0' };
  const m = dataFlow(p);
  assert.deepEqual(m.processes.map((x) => x.name), ['ResetButton clicked']);
  const md = testSpecLines(p).join('\n');
  assert.match(md, /the app opens fresh, then: Minutes = 5/);
  assert.match(md, /\| 1 \| Click ResetButton \|/); // the Do: line is the starting state, not step 1
});

// ---------- test data (behaviour-tests.js parseTests) ----------
import { parseTests } from '../src/edu/behaviour-tests.js';

const BRANCHY = PRACTICE.replace(`## SaveButton clicked
- Minutes += int(MinutesInput.text)
- TotalText.text = "{Minutes} minutes"`, `## SaveButton clicked
### int(MinutesInput.text) > 0
- Minutes += int(MinutesInput.text)
- TotalText.text = "{Minutes} minutes"
### Else
- TotalText.text = "Type a number"`);
const DATA = `Test: Save adds the minutes
- Type "{minutes}" in MinutesInput
- Click SaveButton
Expect:
- Minutes == {total}
Test data:
| minutes | total | kind |
|---|---|---|
| 25 | 25 | normal |
| 0 | 0 | boundary |
| abc | 0 | invalid |`;

test('a Test data table runs the test once per row, named by its values', () => {
  const { tests, errors } = parseTests(DATA);
  assert.deepEqual(errors, []);
  assert.deepEqual(tests.map((t) => t.name), ['Save adds the minutes (minutes 25, total 25, kind normal)', 'Save adds the minutes (minutes 0, total 0, kind boundary)', 'Save adds the minutes (minutes abc, total 0, kind invalid)']);
  assert.equal(tests[2].steps[0].value, 'abc');
  assert.equal(tests[2].steps[0].given, 'Type "{minutes}" in MinutesInput');
  assert.equal(tests[1].expect[0].src, 'Minutes == 0');
  assert.deepEqual(tests[0].row, { minutes: '25', total: '25', kind: 'normal' });
  assert.equal(tests[0].group, 'Save adds the minutes');
  const r = appTests({ ...app(BRANCHY), tests: DATA });
  assert.equal(r.passed, 3);
});

test('test data mistakes are named', () => {
  assert.match(parseTests('Test: A\n- Click {button}\nExpect:\n- 1 == 1').errors[0].message, /\{button\} needs a Test data table/);
  assert.match(parseTests('Test: A\n- Click {button}\nExpect:\n- 1 == 1\nTest data:\n| btn |\n| SaveButton |').errors[0].message, /no column "button"/);
  assert.match(parseTests('Test: A\n- Click SaveButton\nExpect:\n- 1 == 1\nTest data:\n| a | b |\n| 1 |').errors[0].message, /has 1 values, but the table has 2 columns/);
});

test('rows that go another way get their own path, with the difference highlighted', () => {
  const md = testSpecLines({ ...app(BRANCHY), tests: DATA }).join('\n');
  assert.match(md, /\*\*Test data\*\*[\s\S]*\| minutes \| total \| kind \| Result \|\n\|---\|---\|---\|---\|\n\| 25 \| 25 \| normal \| ✓ \|/);
  assert.match(md, /#### Path 1: minutes 25, total 25, kind normal\n/);
  assert.match(md, /#### Path 2: minutes 0, total 0, kind boundary; minutes abc, total 0, kind invalid/);
  assert.match(md, /P1\(\("SaveButton clicked › int\(MinutesInput.text\) > 0"\)\)/);
  assert.match(md, /P1\(\("SaveButton clicked › else \(not int\(MinutesInput.text\) > 0\)"\)\)/);
  assert.match(md, /class P1,D1,O1 differs/);
  assert.match(md, /I1\["User: type '25 \(test data\)' in MinutesInput, then click SaveButton"\]/);
  assert.match(md, /\| 1 \| Type "\*\*25\*\*" in MinutesInput, then Click SaveButton \|/);
});

test('tests without test data read as before (lesson tests)', () => {
  const { tests } = parseTests(TESTS);
  assert.deepEqual(tests.map((t) => t.name), ['Save adds the minutes', 'Reset clears the minutes']);
  assert.equal(tests[0].group, undefined);
});

// ---------- recording a test (src/edu/test-recorder.js) ----------
import { stepFor as recStep, addStep, expectChoices, recordedTest, refineSketch } from '../src/edu/test-recorder.js';
import { Runtime } from '../src/core/runtime.js';

test('what the user does becomes steps, written as a person would', () => {
  const rt = new Runtime(structuredClone(app(PRACTICE)), {});
  rt.start();
  const inst = (n) => rt.instancesOf(n)[0];
  const steps = [];
  for (const v of ['2', '25']) addStep(steps, recStep(rt, 'change', inst('MinutesInput'), v));
  addStep(steps, recStep(rt, 'click', inst('SaveButton')));
  addStep(steps, recStep(rt, 'click', inst('SaveButton')));
  addStep(steps, recStep(rt, 'click', inst('SaveButton')));
  addStep(steps, recStep(rt, 'key', { object: '' }, ' '));
  assert.deepEqual(steps, ['Type "25" in MinutesInput', 'Click SaveButton 3 times', 'Press Space']);
  assert.deepEqual(recStep(rt, 'change', { ...inst('MinutesInput'), kind: 'slider', object: 'Vol' }, 3), { skip: 'slider Vol' });
});

test('at Stop, what changed is offered as Expect lines, from a fresh replay', () => {
  const { lines, error } = expectChoices(app(PRACTICE), ['Type "25" in MinutesInput', 'Click SaveButton 2 times']);
  assert.equal(error, null);
  assert.deepEqual(lines.map((l) => l.text), ['Minutes == 50', 'TotalText shows "50 minutes"']);
  const t = recordedTest('Save adds up', ['Type "25" in MinutesInput', 'Click SaveButton 2 times'], ['Minutes == 50']);
  const r = appTests({ ...app(PRACTICE), tests: t });
  assert.deepEqual(r.errors, []);
  assert.equal(r.passed, 1);
});

// ---------- sketches: a test planned in words, refined later ----------
const SKETCHES = `Test: Save adds the minutes
I type how many minutes I practised and press Save.
The total goes up and shows on the screen.

Test: Reset clears the minutes
- Type "25" in MinutesInput
- Click SaveButton
- Click ResetButton
Expect:
- Minutes == 0`;

test('a test in words only is a sketch: planned, not run, and not a mistake', () => {
  const { tests, errors, sketches } = parseTests(SKETCHES);
  assert.deepEqual(errors, []);
  assert.deepEqual(tests.map((t) => t.name), ['Reset clears the minutes']);
  assert.deepEqual(sketches.map((k) => [k.name, k.notes.length, k.line]), [['Save adds the minutes', 2, 1]]);
  const r = appTests({ ...app(PRACTICE), tests: SKETCHES });
  assert.equal(r.results.length, 1);
  assert.equal(r.sketches.length, 1);
  // words after a step aren't notes
  assert.match(parseTests('Test: A\n- Click SaveButton\nthen it saves\nExpect:\n- 1 == 1').errors[0].message, /Words go straight under the Test: line/);
});

test('X shows "…" checks that text, and says what it shows instead', () => {
  const t = 'Test: A\n- Type "25" in MinutesInput\n- Click SaveButton\n- Click ResetButton\nExpect:\n- TotalText shows "0 minutes"\n- TotalText doesn\'t show "25"';
  const r = appTests({ ...app(PRACTICE), tests: t });
  assert.equal(r.passed, 0);
  assert.ok(r.results[0].lines.some((l) => /TotalText shows "25 minutes" \(should show "0 minutes"\)/.test(l)), r.results[0].lines.join('\n'));
  assert.ok(r.results[0].lines.some((l) => /TotalText still shows "25"/.test(l)));
  const ok = appTests({ ...app(PRACTICE), tests: 'Test: B\n- Type "25" in MinutesInput\n- Click SaveButton\nExpect:\n- TotalText shows "25 minutes"' });
  assert.equal(ok.passed, 1);
});

test('a recording makes a sketch runnable: its steps and checks go under the words, which stay', () => {
  const out = refineSketch(SKETCHES, 1, ['Type "25" in MinutesInput', 'Click SaveButton'], ['Minutes == 25']);
  assert.equal(out.split('\n\n')[0], 'Test: Save adds the minutes\nI type how many minutes I practised and press Save.\nThe total goes up and shows on the screen.\n- Type "25" in MinutesInput\n- Click SaveButton\nExpect:\n- Minutes == 25');
  const r = appTests({ ...app(PRACTICE), tests: out });
  assert.deepEqual(r.errors, []);
  assert.equal(r.sketches.length, 0);
  assert.equal(r.passed, 2); // the refined sketch and the Reset test
  assert.deepEqual(r.tests[0].notes, ['I type how many minutes I practised and press Save.', 'The total goes up and shows on the screen.']);
  const md = testSpecLines({ ...app(PRACTICE), tests: out }).join('\n');
  assert.match(md, /### 1\. Save adds the minutes\n\n- \*\*Plan:\*\* I type how many minutes I practised and press Save\. The total goes up/);
});

test('the Spec lists sketches as planned use cases', () => {
  const md = testSpecLines({ ...app(PRACTICE), tests: SKETCHES }).join('\n');
  assert.match(md, /### 2\. Save adds the minutes \(planned\)\n\n- \*\*Plan:\*\* I type how many minutes/);
  assert.match(md, /Not runnable yet/);
});

import { lineKinds } from '../src/ui/tests-editor.js';
test('the Tests box tells sketch words from runnable lines, as the parser does', () => {
  const t = 'Test: Save\nI type and press Save.\n- Click SaveButton\nExpect:\n- Minutes == 1\nTest data:\n| a |\n| 1 |';
  assert.deepEqual(lineKinds(t).map((k) => k.kind), ['test', 'note', 'step', 'head', 'expect', 'head', 'data', 'data']);
});

import { layoutDataFlow } from '../src/views/data-flow-view.js';
test('the Data view puts each data store level with the events that use it, untested events last', () => {
  const extra = PRACTICE.replace('## ResetButton clicked', '## ClearButton clicked\n- Minutes = 0\n\n## ResetButton clicked')
    .replace('- TotalText:', '- ClearButton: button "Clear"; x: 10; y: 210; width: 100; height: 40\n- TotalText:');
  const L = layoutDataFlow(dataFlow({ ...app(extra), tests: TESTS }));
  assert.deepEqual(L.procs.map((p) => [p.name, p.tested]), [['SaveButton clicked', true], ['ResetButton clicked', true], ['ClearButton clicked', false]]);
  assert.equal(L.stores[0].y, (L.procs[0].y + L.procs[1].y) / 2);
  assert.ok(L.user.h > L.procs[2].y);
});

// ---------- 2.8.1: lesson checks can read the student's own tests ----------
import { checkText } from '../src/edu/behaviour-tests.js';
import { sheetText } from '../src/core/sheet-text.js';
test('checkText is the sheet text, plus a line per test: passes, fails or planned', () => {
  const p = app(PRACTICE);
  assert.equal(checkText(p), sheetText(p)); // no tests: exactly as before
  const t = checkText({ ...p, tests: TESTS + '\n\nTest: Clear\nI press Clear and it empties.' });
  assert.ok(t.startsWith(sheetText(p)));
  assert.deepEqual(t.split('\n').filter((l) => l.startsWith('test: ')), ['test: Save adds the minutes (passes)', 'test: Reset clears the minutes (fails)', 'test: Clear (planned)']);
});
