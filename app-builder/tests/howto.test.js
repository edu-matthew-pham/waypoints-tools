// Unit tests for how-to scripts (src/edu/howto.js): reading one, trying it in the app, and saying it in words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../src/core/event-text-read.js';
import { checkProject } from '../src/core/project.js';
import { parseHowto, checkHowto, writtenSteps, writtenText, draftScript, worthKeeping, seenName, howtoPrompt, problemsForAi, timeOf } from '../src/edu/howto.js';
import { sayable } from '../src/ui/howto-voice.js';
import { listenForSteps, addStep } from '../src/edu/test-recorder.js';
import { parseTests, runTest } from '../src/edu/behaviour-tests.js';
import { Runtime } from '../src/core/runtime.js';

const read = readEventText(`# App Stock count

- event text: 3
- table stock: item, count (number)
  | item | count |
  | Coffee beans | 12 |
  | Oat milk | 6 |

# Screen Home

- ItemMenu: dropdown; x: 24; y: 92; width: 214; height: 44; options: "Coffee beans, Oat milk"; value: "Coffee beans"
- CountInput: text input ""; x: 250; y: 66; width: 116; height: 70; label: "How many?"
- AddButton: button "Add to stock"; x: 24; y: 150; width: 342; height: 48
- Message: text ""; x: 24; y: 206; width: 342; height: 30
- Secret: text "Hidden"; x: 24; y: 500; width: 100; height: 30; visible: no
- StockTable: table; x: 24; y: 246; width: 342; height: 230; shows: stock
- MoreButton: button "More"; x: 24; y: 540; width: 100; height: 40

## AddButton clicked
- Message.text = "{CountInput.text} added to {ItemMenu.value}"

## MoreButton clicked
- Go to More

# Screen More

- BackButton: button "←"; x: 24; y: 24; width: 60; height: 40
`);
assert.deepEqual(read.errors, []);
const APP = read.project;
const SCRIPT = `Video: Record a delivery

Say: First, choose what came in.
- Choose "Oat milk" in ItemMenu
Say: Then type how many.
- Type "24" in CountInput
Say: Click Add to stock.
- Click AddButton
Say: Check the table
- Point to StockTable
- Wait 1 second

Expect:
- The screen shows "24 added to Oat milk"`;

test('a script is captions and steps in order, and works in the app', () => {
  const { videos, problems } = checkHowto(APP, SCRIPT);
  assert.deepEqual(problems, []);
  assert.equal(videos.length, 1);
  assert.equal(videos[0].title, 'Record a delivery');
  assert.deepEqual(videos[0].items.map((x) => x.op), ['say', 'choose', 'say', 'type', 'say', 'click', 'say', 'point', 'wait']);
  assert.ok(videos[0].items.every((s) => timeOf(s) > 0));
});

test('several how-tos can sit in one script, and each is tried on its own', () => {
  const { videos, problems } = checkHowto(APP, SCRIPT + '\n\nVideo: See more\nSay: Press More.\n- Click MoreButton\n- Point to BackButton\nExpect:\n- The screen is More');
  assert.deepEqual(problems, []);
  assert.deepEqual(videos.map((v) => v.title), ['Record a delivery', 'See more']);
});

const problemsOf = (lines) => checkHowto(APP, ['Video: x', ...lines].join('\n')).problems.map((p) => `${p.line} ${p.message}`);
test('mistakes are named by line, in plain words', () => {
  assert.match(problemsOf(['- Wiggle it'])[0], /^2 I don't know the step "Wiggle it"/);
  assert.match(problemsOf(['Click AddButton'])[0], /^2 I can't read "Click AddButton"/);
  assert.match(problemsOf(['- Click SaveButton'])[0], /^2 There's nothing called SaveButton/);
  assert.match(problemsOf(['- Point to Nope'])[0], /nothing called Nope/);
  assert.match(problemsOf(['- Point to Secret'])[0], /Secret is hidden/);
  assert.match(problemsOf(['- Click BackButton'])[0], /no BackButton on the Home screen/);
  assert.match(problemsOf(['- Choose "Tea" in ItemMenu'])[0], /ItemMenu has no "Tea". It has: Coffee beans, Oat milk/);
  assert.match(problemsOf(['- Click StockTable row 2'])[0], /StockTable has no row 2. Its rows are 0 to 1/);
  assert.match(problemsOf(['- Do: stock = 1'])[0], /only shows what a person can do/);
  assert.match(problemsOf(['- Click AddButton', 'Expect:', '- The screen shows "nope"'])[0], /^4 At the end: Nothing on the screen shows "nope"/);
  assert.match(problemsOf(['Expect:', '- count(stock) == 2', 'Say: late'])[0], /Expect: goes last/);
  assert.match(problemsForAi(checkHowto(APP, 'Video: x\n- Wiggle it').problems), /- Line 2: I don't know/);
});

test('a test keeps its own rules: strict choices and Point to are only for a how-to', () => {
  const t = parseTests('Test: a\n- Choose "Tea" in ItemMenu\nExpect:\n- 1 == 1').tests[0];
  assert.equal(runTest(APP, t).pass, true);
  assert.match(parseTests('Test: a\n- Point to StockTable\nExpect:\n- 1 == 1').errors[0].message, /Unknown step/);
});

test('written steps use the words people see, and don\'t say a thing twice', () => {
  const v = parseHowto(SCRIPT).videos[0];
  assert.deepEqual(writtenSteps(APP, v), [
    'First, choose what came in. Choose “Oat milk” in the item menu.',
    'Then type how many. Type “24” in “How many?”.',
    'Click Add to stock.',
    'Check the table.',
  ]);
  assert.match(writtenText(APP, v), /^Record a delivery\n1\. First/);
  assert.equal(seenName(APP, 'BackButton'), 'the back button'); // an arrow isn't a word to look for
  assert.equal(seenName(APP, 'StockTable'), 'the stock table');
  const row = parseHowto('- Click StockTable row 0').videos[0];
  assert.deepEqual(writtenSteps(APP, row), ['Click row 1 in the stock table.']);
});

test('using the app once gives a script that works as it is', () => {
  const rt = new Runtime(structuredClone(APP), {});
  rt.start();
  const steps = [], skipped = [], id = (n) => rt.instancesOf(n)[0].id;
  listenForSteps(rt, { onStep: (l, inst) => { if (worthKeeping(APP, l, inst)) addStep(steps, l); }, onSkip: (w) => skipped.push(w) });
  rt.click(id('ItemMenu')); // the click that opens a menu isn't a step of its own
  rt.userChange(id('ItemMenu'), 'Oat milk');
  rt.click(id('CountInput'));
  rt.userChange(id('CountInput'), '2'); rt.userChange(id('CountInput'), '24');
  rt.click(id('Message')); // nothing listens to it
  rt.click(id('AddButton'));
  assert.deepEqual(steps, ['Choose "Oat milk" in ItemMenu', 'Type "24" in CountInput', 'Click AddButton']);
  const text = draftScript(APP, steps);
  assert.match(text, /^Video: My how-to\n\nSay: Choose “Oat milk” in the item menu\.\n- Choose "Oat milk" in ItemMenu\n/);
  assert.deepEqual(checkHowto(APP, text).problems, []);
});

test('the AI prompt has the app, the goal and the script, but not the tests', () => {
  const p = howtoPrompt({ ...APP, howto: 'Video: old', tests: 'Test: secret plan' }, { goal: 'how to record a delivery', script: SCRIPT });
  assert.match(p, /What it should show: how to record a delivery/);
  assert.match(p, /# Screen Home[\s\S]*AddButton: button "Add to stock"/);
  assert.match(p, /The script so far[\s\S]*Video: Record a delivery/);
  assert.doesNotMatch(p, /secret plan|Video: old/);
  // every step form it offers can be read
  for (const m of p.matchAll(/^ {2}- `- (.+?)`/gm)) assert.deepEqual(parseHowto('- ' + m[1]).errors, [], m[1]);
});

test('a pasted reply can keep its code block, and the script is kept in the saved app', () => {
  assert.deepEqual(checkHowto(APP, '```\n' + SCRIPT + '\n```').problems, []);
  assert.equal(checkProject(JSON.parse(JSON.stringify({ ...APP, howto: SCRIPT }))).howto, SCRIPT);
});

test('an empty script is nothing, not a mistake', () => assert.deepEqual(checkHowto(APP, ''), { videos: [], problems: [] }));

test('a caption is said with pauses where its dashes and colons are', () => {
  assert.equal(sayable('Stock — what came in: 24 boxes – today.'), 'Stock, what came in, 24 boxes, today.');
  assert.equal(sayable('Open at 9:30.'), 'Open at 9:30.');
  assert.equal(sayable('Next:'), 'Next');
});
