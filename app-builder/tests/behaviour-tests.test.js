// Unit tests for behaviour tests on App Builder steps (src/edu/behaviour-tests.js, issue log 26)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { parseTests, runTest, runTests, explain, lessonTests, stripTests } from '../src/edu/behaviour-tests.js';

const app = (text) => {
  const r = readEventText(text);
  assert.deepEqual(r.errors, []);
  return r.project;
};

const GLASSES = `# App Water

- variable Glasses = 0
- variable Best = 0 (remembered)

# Screen Water

- GlassText: text "Glasses: 0"; x: 10; y: 10; width: 200; height: 30
- AddButton: button "Add"; x: 10; y: 50; width: 100; height: 40
- ResetButton: button "Reset"; x: 10; y: 100; width: 100; height: 40
- Cheer: sound; x: 10; y: 150; width: 200; height: 40; sound: Sounds.win

## Every tick
- GlassText.text = "Glasses: {Glasses}"

## AddButton clicked
### Glasses < 3
- Glasses += 1
- Best = max(Best, Glasses)

## ResetButton clicked
- Glasses = 0

## Glasses == 3 and Once while true
- Play Cheer
`;

test('reads the lesson form and the prototype form', () => {
  const a = parseTests(`Test: Adding counts
- Click AddButton 2 times
- Type "hi" in NameInput
- Click Songs row 0
- Switch BedJob on
- Choose "Red" in Colours
- Wait 2 seconds
- Close and reopen the app
Expect:
- Glasses == 2
- The screen shows "Glasses: 2"
- The screen doesn't show "3"
- Cheer played 1 time
- Cheer is not playing`);
  assert.deepEqual(a.errors, []);
  assert.equal(a.tests.length, 1);
  assert.deepEqual(a.tests[0].steps.map((s) => s.op), ['click', 'type', 'row', 'switch', 'choose', 'wait', 'reopen']);
  assert.equal(a.tests[0].steps[0].times, 2);
  assert.deepEqual(a.tests[0].expect.map((e) => e.kind), ['expr', 'shows', 'hides', 'played', 'playing']);
  const b = parseTests('# Test Place an order\n## Steps\n- Click PlaceBtn\n## Expect\n- count(Orders) == 1');
  assert.deepEqual(b.errors, []);
  assert.equal(b.tests[0].name, 'Place an order');
});

test('reports lines it does not understand', () => {
  const r = parseTests('Test: x\n- Tap AddButton\nExpect:\n- Glasses == 1\nTest: no expect\n- Click AddButton');
  assert.equal(r.errors.length, 2);
  assert.match(r.errors[0].message, /Unknown step "Tap AddButton"/);
  assert.match(r.errors[1].message, /no Expect/);
});

test('passes when the app does what the test says, any route', () => {
  const t = parseTests('Test: capped\n- Click AddButton 5 times\nExpect:\n- Glasses == 3\n- The screen shows "Glasses: 3"').tests[0];
  assert.equal(runTest(app(GLASSES), t).pass, true);
  const other = app(GLASSES.replace('### Glasses < 3\n- Glasses += 1', '- Glasses = min(Glasses + 1, 3)'));
  assert.equal(runTest(other, t).pass, true);
});

test('fails with what happened and which events ran', () => {
  const t = parseTests('Test: reset\n- Click AddButton 2 times\n- Click ResetButton\nExpect:\n- Glasses == 0').tests[0];
  const broken = app(GLASSES.replace('## ResetButton clicked\n- Glasses = 0\n', ''));
  const r = runTest(broken, t);
  assert.equal(r.pass, false);
  const lines = explain(r);
  assert.ok(lines.some((l) => l === 'Click ResetButton: no event ran. Nothing changed'), lines.join('\n'));
  assert.ok(lines.includes('Glasses is 2 (should be 0)'), lines.join('\n'));
});

test('a missing or hidden object stops the test with a plain reason', () => {
  const t = parseTests('Test: x\n- Click SaveButton\nExpect:\n- Glasses == 0').tests[0];
  assert.match(explain(runTest(app(GLASSES), t))[0], /There's no SaveButton on the Water screen/);
  const hidden = app(GLASSES.replace('- AddButton: button "Add"; x: 10; y: 50; width: 100; height: 40', '- AddButton: button "Add"; x: 10; y: 50; width: 100; height: 40; visible: false'));
  const t2 = parseTests('Test: x\n- Click AddButton\nExpect:\n- Glasses == 1').tests[0];
  assert.match(explain(runTest(hidden, t2))[0], /AddButton is hidden/);
});

test('counts sounds and whether they are playing', () => {
  const t = parseTests('Test: one cheer\n- Click AddButton 3 times\n- Wait 1 second\nExpect:\n- Cheer played 1 time\n- Cheer is playing').tests[0];
  assert.equal(runTest(app(GLASSES), t).pass, true);
  const every = app(GLASSES.replace('## Glasses == 3 and Once while true', '## Glasses == 3'));
  const r = runTest(every, t);
  assert.equal(r.pass, false);
  assert.match(explain(r).at(-1), /Cheer played \d+ times \(should be 1\)/);
});

test('remembered data lasts through Close and reopen, and never leaks between tests', () => {
  const t = parseTests('Test: remembers\n- Click AddButton 2 times\n- Close and reopen the app\nExpect:\n- Best == 2\n- Glasses == 0').tests[0];
  assert.equal(runTest(app(GLASSES), t).pass, true);
  const fresh = parseTests('Test: fresh\n- Click AddButton\nExpect:\n- Best == 1').tests[0];
  assert.deepEqual(runTests(app(GLASSES), [t, fresh]).map((r) => r.pass), [true, true]);
});

test('a test that runs too long stops', () => {
  const t = parseTests('Test: slow\n- Wait 100 seconds\nExpect:\n- Glasses == 0').tests[0];
  const r = runTest(app(GLASSES), t, { budgetMs: 1 });
  assert.equal(r.pass, false);
  assert.match(r.error, /took too long/);
});

test('finds tests in a lesson by step and task key, and strips them for display', () => {
  const lesson = `---
title: x
---
Intro

## Try it

\`\`\`step
stage: info
\`\`\`

## Build 1

\`\`\`step
stage: run
\`\`\`

Do it.

\`\`\`test
Test: one
- Click AddButton
Expect:
- Glasses == 1
\`\`\`

## Make it yours

\`\`\`step
stage: modify
\`\`\`

### First task

\`\`\`test
Test: first
- Click AddButton
Expect:
- Glasses == 1
\`\`\`

### Second task

\`\`\`test
Test: second
- Click ResetButton
Expect:
- Glasses == 0
\`\`\`
`;
  const found = lessonTests(lesson);
  assert.deepEqual(found.map((b) => [b.key, b.tests.map((t) => t.name)]), [['step-2', ['one']], ['step-3#t1', ['first']], ['step-3#t2', ['second']]]);
  assert.ok(!stripTests(lesson).includes('```test'));
});

test('clicks a copy, and checks the screen and the background', () => {
  const p = app(`# App Cards

- variable Picked = ""

# Screen Home

- Card: button "A"; x: 10; y: 10; width: 80; height: 40; variable name: "Ari"
  - variable name = ""
  - copy "B"; x: 100; y: 10; width: 80; height: 40; variable name: "Bea"
- DarkButton: button "Dark"; x: 10; y: 60; width: 80; height: 40

## Card clicked
- Picked = Card.name
- Go to Details

## DarkButton clicked
- Screen.background = "#1c2333"

# Screen Details

- NameText: text; x: 10; y: 10; width: 200; height: 30

## Screen starts
- NameText.text = Picked
`);
  const t = parseTests('Test: second card\n- Click Card copy 1\nExpect:\n- The screen is Details\n- The screen shows "Bea"').tests[0];
  assert.equal(runTest(p, t).pass, true);
  const dark = parseTests('Test: dark\n- Click DarkButton\nExpect:\n- The background is dark\nTest: light at first\nExpect:\n- The background is light\n- The screen is Home').tests;
  assert.deepEqual(runTests(p, dark).map((r) => r.pass), [true, true]);
  const wrong = runTest(p, parseTests('Test: x\n- Click Card copy 3\nExpect:\n- Picked == ""').tests[0]);
  assert.match(explain(wrong)[0], /only 2 copies of Card/);
});

test('Do: changes the data first, so a typed-in answer fails', () => {
  const real = app(`# App Songs

- table Songs: title, length (number)
  | title | length |
  |---|---|
  | A | 5 |
  | B | 2 |
- variable Over = 0

# Screen Home

- CountButton: button "Count"; x: 10; y: 10; width: 100; height: 40
- CountText: text; x: 10; y: 60; width: 200; height: 30

## CountButton clicked
- Over = 0
### For each row in Songs and row.length > 4
- Over += 1
## CountButton clicked
- CountText.text = "Over: {Over}"
`);
  const t = parseTests('Test: counts a new song too\n- Do: Add row to Songs: title = "C", length = 9\n- Click CountButton\nExpect:\n- CountText.text == "Over: 2"').tests[0];
  assert.equal(runTest(real, t).pass, true);
  const faked = app(`# App Songs

- table Songs: title, length (number)
  | title | length |
  |---|---|
  | A | 5 |
  | B | 2 |

# Screen Home

- CountButton: button "Count"; x: 10; y: 10; width: 100; height: 40
- CountText: text; x: 10; y: 60; width: 200; height: 30

## CountButton clicked
- CountText.text = "Over: 1"
`);
  const r = runTest(faked, t);
  assert.equal(r.pass, false);
  assert.ok(explain(r).includes('CountText.text is "Over: 1" (should be "Over: 2")'), explain(r).join('\n'));
  const bad = runTest(real, parseTests('Test: x\n- Do: Frobnicate Songs\nExpect:\n- Over == 0').tests[0]);
  assert.match(explain(bad)[0], /I can't read "Frobnicate Songs"/);
});

test('Press Space presses a key, and != reads plainly', () => {
  const p = app(`# App K

- variable N = 0

# Screen Home

- T: text "a"; x: 1; y: 1; width: 10; height: 10

## Key Space pressed
- N += 1
`);
  assert.equal(runTest(p, parseTests('Test: k\n- Press Space\nExpect:\n- N == 1').tests[0]).pass, true);
  const r = runTest(p, parseTests('Test: k\nExpect:\n- T.text != "a"').tests[0]);
  assert.deepEqual(explain(r), ['T.text is "a" (should be anything but "a")']);
});

test('an Embed sends a value', () => {
  const p = app(`# App Lab

- table Readings: period (number)

# Screen Lab

- Sim: embed; x: 1; y: 1; width: 100; height: 100; sends: "period"
- Record: button "Record"; x: 1; y: 120; width: 80; height: 40

## Record clicked
- Add row to Readings: period = Sim.period
`);
  const t = parseTests('Test: r\n- Sim sends period 2.01\n- Click Record\nExpect:\n- Readings[0].period == 2.01').tests[0];
  assert.equal(runTest(p, t).pass, true);
  const before = runTest(p, parseTests('Test: r\n- Click Record\nExpect:\n- count(Readings) == 1').tests[0]);
  assert.match(explain(before)[0], /Sim hasn't sent period yet/);
});

test('counts the copies of an object', () => {
  const p = app(`# App Stars

# Screen Home

- SpawnBtn: button "Spawn"; x: 1; y: 1; width: 80; height: 40
- Star: image "star"; x: 100; y: 100; width: 40; height: 40

## SpawnBtn clicked
- Create Star at 50 + random(100), 120

## Star clicked
- Destroy Star
`);
  const t = parseTests('Test: s\n- Click SpawnBtn 2 times\n- Click Star copy 1\nExpect:\n- Star has 2 copies').tests[0];
  assert.equal(runTest(p, t).pass, true);
  assert.deepEqual(explain(runTest(p, parseTests('Test: s\nExpect:\n- Star has 3 copies').tests[0])), ['Star has 1 copy (should be 3)']);
});
