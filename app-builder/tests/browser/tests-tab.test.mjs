// The Tests tab (2.8.0): a student writes tests for their own app, sees which pass and why, the tests are saved in
// the app, and the Events tab shows how many pass.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject, showTop } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);

const APP = readEventText(`# App Practice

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
`).project;

const RESET = `Test: Reset clears the minutes
- Type "25" in MinutesInput
- Click SaveButton
- Click ResetButton
Expect:
- Minutes == 0
- The screen doesn't show "25"`;

// the Tests box is a CodeMirror editor: type into it as a student would, and read it back
const ED = "[data-ab='tests-editor']";
const setTests = async (p, text) => { await p.evaluate(([sel, t]) => document.querySelector(sel).testsEditor.edit(t), [ED, text]); };
const getTests = (p) => p.evaluate((sel) => document.querySelector(sel).testsEditor.value, ED);

async function open() {
  const p = await page();
  await openApp(p);
  await loadProject(p, APP);
  await p.click("[data-ab='tab:tests']");
  await p.waitForSelector(`${ED} .cm-content`);
  return p;
}

test('a new test starts from the app\'s names, runs, and passes', async () => {
  const p = await open();
  assert.match(await p.textContent("[data-ab='tests-results']"), /No tests yet/);
  await p.click("[data-ab='tests-new']");
  await p.waitForSelector(".tests-result.ok");
  assert.match(await getTests(p), /Type "25" in MinutesInput\n- Click SaveButton/);
  assert.match(await p.textContent("[data-ab='tests-summary']"), /1 of 1 test passes/);
  assert.deepEqual(p.errors, []);
});

test('a failing test says what happened, and the Events tab shows the count', async () => {
  const p = await open();
  await setTests(p, RESET);
  await p.waitForSelector('.tests-result.fail');
  const why = await p.textContent('.tests-result.fail');
  assert.match(why, /Click ResetButton: ran "when ResetButton is clicked"/);
  assert.match(why, /The screen still shows "25"/);
  await p.click("[data-ab='tab:events']");
  await p.waitForSelector("[data-ab='tests-badge']:not([hidden])");
  assert.equal((await p.textContent("[data-ab='tests-badge']")).trim(), 'Tests 0 of 1');
  await p.click("[data-ab='tests-badge']");
  await p.waitForSelector(`${ED} .cm-content`, { state: 'visible' });
  assert.equal(await getTests(p), RESET);
  assert.deepEqual(p.errors, []);
});

test('the tests are saved in the app, and a step chip adds a line', async () => {
  const p = await open();
  await setTests(p, 'Test: Save\n- Type "25" in MinutesInput');
  await p.click("[data-ab='tests-step:SaveButton']");
  await p.waitForTimeout(600);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem([...Object.keys(localStorage)].find((k) => /^appbuilder\.[^.]+\.v1$/.test(k)))).tests);
  assert.equal(saved, 'Test: Save\n- Type "25" in MinutesInput\n- Click SaveButton');
  assert.match(await p.textContent("[data-ab='tests-problems']"), /has no Expect lines/);
  assert.deepEqual(p.errors, []);
});

test('the Spec has the use cases and the data flow from the tests', async () => {
  const p = await page();
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await openApp(p);
  await loadProject(p, { ...APP, tests: RESET });
  await showTop(p, 'share'); // in ⋯ More where the font is wider
  await p.click("[data-ab='share']");
  await p.click("[data-ab='share-tab-spec']");
  await p.click("[data-ab='export-spec-copy']");
  await p.waitForTimeout(300);
  const md = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(md, /## Use Cases[\s\S]*### 1\. Reset clears the minutes[\s\S]*\| The screen doesn't show "25" \| The screen still shows "25" \| ✗ \|/);
  assert.match(md, /## Data Flow[\s\S]*P2\(\("ResetButton clicked"\)\)/);
  assert.deepEqual(p.errors, []);
});

test('recording a test: clicks and typing become steps, ticked results become Expect lines', async () => {
  const p = await open();
  await p.click("[data-ab='tests-record']");
  const rec = "[data-ab='tests-recorder']";
  await p.waitForSelector(`${rec} [data-ab='widget:SaveButton']`);
  await p.fill(`${rec} [data-ab='widget:MinutesInput'] input`, '25');
  await p.click(`${rec} [data-ab='widget:SaveButton']`);
  await p.click(`${rec} [data-ab='widget:SaveButton']`);
  await p.waitForFunction(() => document.querySelector("[data-ab='tests-rec-steps']").textContent.includes('Click SaveButton 2 times'));
  assert.equal(await p.textContent("[data-ab='tests-rec-steps']"), '- Type "25" in MinutesInput\n- Click SaveButton 2 times');
  await p.click("[data-ab='tests-rec-stop']");
  await p.waitForSelector("[data-ab='tests-rec-name']");
  // nothing is ticked for the student: a recording says what did happen, not what should
  assert.equal(await p.locator('.tests-rec-choices input:checked').count(), 0);
  await p.click("[data-ab='tests-rec-add']");
  assert.match(await p.textContent("[data-ab='tests-rec-warn']"), /Tick at least one/);
  await p.fill("[data-ab='tests-rec-name']", 'Save adds up');
  await p.check("[data-ab='tests-rec-expect:Minutes == 50']");
  await p.click("[data-ab='tests-rec-add']");
  await p.waitForSelector('.tests-result.ok');
  assert.equal(await getTests(p), 'Test: Save adds up\n- Type "25" in MinutesInput\n- Click SaveButton 2 times\nExpect:\n- Minutes == 50');
  // the app's own saved data and project aren't touched by the recording
  assert.equal(await p.evaluate(() => window.__app.S.project.variables.find((v) => v.name === 'Minutes').value), 0);
  assert.deepEqual(p.errors, []);
});

test('a sketch shows as planned, and recording it makes it runnable under the same words', async () => {
  const p = await open();
  await setTests(p, 'Test: Save adds the minutes\nI type minutes and press Save. The total shows.');
  await p.waitForSelector("[data-ab='tests-sketch:Save adds the minutes']");
  assert.match(await p.textContent("[data-ab='tests-summary']"), /1 planned/);
  await p.click("[data-ab='tests-record']");
  const rec = "[data-ab='tests-recorder']";
  await p.waitForSelector(`${rec} [data-ab='widget:SaveButton']`);
  await p.fill(`${rec} [data-ab='widget:MinutesInput'] input`, '25');
  await p.click(`${rec} [data-ab='widget:SaveButton']`);
  await p.waitForFunction(() => document.querySelector("[data-ab='tests-rec-steps']").textContent.includes('Click SaveButton'));
  await p.click("[data-ab='tests-rec-stop']");
  await p.waitForSelector("[data-ab='tests-rec-for']");
  assert.equal(await p.inputValue("[data-ab='tests-rec-for']"), '0'); // for the sketch, by default
  await p.check(`[data-ab='tests-rec-expect:TotalText shows "25 minutes"']`);
  await p.click("[data-ab='tests-rec-add']");
  await p.waitForSelector('.tests-result.ok');
  assert.equal(await getTests(p), 'Test: Save adds the minutes\nI type minutes and press Save. The total shows.\n- Type "25" in MinutesInput\n- Click SaveButton\nExpect:\n- TotalText shows "25 minutes"');
  assert.equal(await p.locator('.tests-result.planned').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('the Tests box colours sketch words like comments and runnable lines like code, and suggests steps', async () => {
  const p = await open();
  await p.click(`${ED} .cm-content`);
  await p.keyboard.type('Test: Save adds\nI type minutes and press Save.\n- Click Sav');
  await p.waitForSelector('.cm-tooltip-autocomplete');
  assert.match(await p.textContent('.cm-tooltip-autocomplete'), /Click SaveButton/);
  await p.keyboard.press('Escape');
  await p.keyboard.type('eButton\nExpect:\n- ');
  await p.waitForSelector('.cm-tooltip-autocomplete');
  assert.match(await p.textContent('.cm-tooltip-autocomplete'), /TotalText shows ""/);
  await p.keyboard.press('Escape');
  await p.keyboard.type('Minutes == 0');
  await p.keyboard.press('Escape'); // close the suggestions, so Enter makes a new line
  assert.equal(await p.locator(`${ED} .tt-note`).count(), 1);
  assert.equal(await p.locator(`${ED} .tt-step`).count(), 1);
  assert.equal(await p.locator(`${ED} .tt-expect`).count(), 1);
  assert.equal(await p.textContent(`${ED} .tt-step .tt-name`), 'SaveButton');
  await p.waitForSelector('.tests-result');
  assert.equal(await getTests(p), 'Test: Save adds\nI type minutes and press Save.\n- Click SaveButton\nExpect:\n- Minutes == 0');
  // a mistake is marked on its line
  await p.keyboard.type('\nand then it resets'); // words after the steps: not where words go
  await p.waitForSelector(`${ED} .cm-lintRange-error`);
  assert.deepEqual(p.errors, []);
});

test('the Map tab draws the data flow from the tests, and it grows as tests are added', async () => {
  const p = await open();
  await p.click("[data-ab='tab:map']");
  await p.click("[data-ab='map-mode:data']");
  await p.waitForSelector("[data-ab='map-data-tests']"); // no tests yet: says where to make them
  await p.click("[data-ab='tab:tests']");
  await setTests(p, RESET);
  await p.waitForSelector('.tests-result');
  await p.click("[data-ab='tab:map']");
  await p.waitForSelector('svg.dfd');
  assert.equal(await p.locator("[data-ab='dfd-proc:SaveButton clicked']").count(), 1);
  assert.equal(await p.locator("[data-ab='dfd-proc:ResetButton clicked']").count(), 1);
  assert.match(await p.textContent("[data-ab='dfd-in:SaveButton clicked']"), /clicks SaveButton, MinutesInput text/);
  assert.match(await p.textContent("[data-ab='dfd-out:SaveButton clicked']"), /TotalText text/);
  assert.equal(await p.locator("[data-ab='dfd-store:Minutes']").count(), 1);
  assert.equal(await p.locator('.dfd-flow.store.both').count(), 2); // Save and Reset both read and write Minutes
  await p.click("[data-ab='map-mode:screens']");
  await p.waitForSelector("[data-ab='map-card:Home']");
  assert.deepEqual(p.errors, []);
});

test('each test shows its layers: a table and a flow (concrete), and its part of the whole app\'s data flow (abstract)', async () => {
  const p = await open();
  await setTests(p, RESET);
  await p.waitForSelector('.tests-result.fail');
  await p.click("[data-ab='tests-layer-table:Reset clears the minutes']");
  const table = await p.textContent("[data-ab='tests-table:Reset clears the minutes']");
  assert.match(table, /Click ResetButton.*ResetButton clicked.*Minutes 25 → 0.*TotalText: "25 minutes"/);
  assert.match(table, /The screen doesn't show "25".*The screen still shows "25".*✗/);
  await p.click("[data-ab='tests-layer-flow:Reset clears the minutes']");
  assert.equal(await p.locator("[data-ab='tests-flow:Reset clears the minutes'] .tf-step").count(), 2);
  assert.equal(await p.locator("[data-ab='tests-table:Reset clears the minutes']").count(), 0); // one layer at a time
  await p.click("[data-ab='tests-layer-app:Reset clears the minutes']");
  await p.waitForSelector("[data-ab='dfd-focus']");
  assert.equal(await p.locator('svg.dfd .faded').count(), 0); // this test runs both events
  await p.click("[data-ab='dfd-focus-back']");
  await p.waitForSelector("[data-ab='tests-flow:Reset clears the minutes']");
  assert.deepEqual(p.errors, []);
});
