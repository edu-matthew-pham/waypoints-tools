// Behaviour tests in the tutorial panel (issue log 26): a tested open step ticks when the app works, whatever route,
// its checklist is the tests by name, and Check my work says what happened. Fixture: the practice tracker as published
// with ```test blocks (waypoints-tutorials branch behaviour-tests).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, lessonFiles, region, loadProject } from './helpers.mjs';
import { parseLesson } from '../../src/edu/tutorial.js';
import { readEventText } from '../../src/core/event-text-read.js';
import { eventText } from '../../src/core/event-text.js';

after(close);

const SLUG = 'code/apps/practice-tracker';
const files = lessonFiles('tested-practice-tracker');
const steps = parseLesson(files['lesson.md']).steps;
const at = steps.findIndex((s) => s.key === 'step-7#t1'); // A Reset button
const edited = (name, from, to) => {
  const text = eventText(region(files, name));
  assert.ok(text.includes(from), 'edit missed');
  const r = readEventText(text.replace(from, to));
  assert.deepEqual(r.errors, []);
  return r.project;
};
const RESET = '## ResetButton clicked\n- Minutes = 0\n- TotalText.text = "You\'ve practised {Minutes} minutes"';

async function open(project) {
  const p = await page({ lessons: { [SLUG]: files } });
  await openApp(p, '?lesson=' + SLUG);
  await p.click(`[data-ab='tutorial-step:${at + 1}']`);
  await loadProject(p, project);
  await p.waitForTimeout(500);
  return p;
}

test('the step has its tests, and they replace its text rules', () => {
  assert.ok(at >= 0);
  assert.equal(steps[at].tests.length, 1);
  assert.equal(steps[at].tests[0].name, 'Reset clears the minutes and the display');
});

test('another route that works ticks the step (the text rules would not)', async () => {
  const p = await open(edited('sol-reset', RESET, '## ResetButton clicked\n- Minutes -= Minutes\n- TotalText.text = "Back to {Minutes}"'));
  await p.waitForSelector('.tut-main .tut-check.ok', { timeout: 3000 });
  const done = await p.textContent('.tut-main .tut-check.ok');
  assert.match(done, /^✓ Done/);
});

test('the checklist is the tests by name, and Check my work says what happened', async () => {
  const p = await open(edited('sol-reset', RESET, '## ResetButton clicked\n- TotalText.text = "You\'ve practised {Minutes} minutes"\n- Minutes = 0'));
  const list = await p.textContent("[data-ab='tutorial-list']");
  assert.match(list, /Reset clears the minutes and the display/);
  assert.equal(await p.locator("[data-ab='tutorial-show']").count(), 0); // no Show me on a test
  await p.click("[data-ab='tutorial-checkwork']");
  const said = await p.textContent("[data-ab='tutorial-checkwork-result']");
  assert.match(said, /Reset clears the minutes and the display/);
  assert.match(said, /Click ResetButton: ran "when ResetButton is clicked"/);
  assert.match(said, /The screen still shows "25"/);
});

test('a missing button says so plainly', async () => {
  const p = await open(region(files, 'done'));
  await p.click("[data-ab='tutorial-checkwork']");
  assert.match(await p.textContent("[data-ab='tutorial-checkwork-result']"), /There's no ResetButton on the Tracker screen/);
});

// A lesson page embeds App Builder with ?id=&code=&tests= (2.7.1): every report carries the tests' results by check, so
// the page ticks by what the app does.
test('an embedded lesson step reports its test results to the page', async () => {
  const p = await page();
  const solution = edited('sol-reset', RESET, '## ResetButton clicked\n- Minutes -= Minutes\n- TotalText.text = "Back to {Minutes}"');
  const tests = { 'step-7#t1': steps[at].tests.length ? files['lesson.md'].match(/```test\n([\s\S]*?)\n```/)[1] : '' };
  const q = new URLSearchParams({ id: 'code/apps/practice-tracker/step-7', code: JSON.stringify(solution), tests: JSON.stringify(tests) });
  await p.route('http://127.0.0.1:8123/harness.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><script>window.got=[];addEventListener('message',function(e){if(e.data&&e.data.wp==='run')got.push(e.data)})</script><iframe src="index.html?${q.toString().replace(/"/g, '&quot;')}" width="1000" height="700"></iframe>` }));
  await p.goto('http://127.0.0.1:8123/harness.html');
  await p.waitForFunction(() => window.got.length > 0, null, { timeout: 8000 });
  const m = await p.evaluate(() => window.got.at(-1));
  assert.deepEqual(Object.keys(m.tests), ['step-7#t1']);
  assert.deepEqual(m.tests['step-7#t1'].map((r) => [r.name, r.ok]), [['Reset clears the minutes and the display', true]]);
});

// Watching a variable is the whole job on some steps (Build 2: count with a variable). Once it has changed, the bubble
// by its live value has a Next, so the student isn't left wondering how to move on (21 Dec 2026, Matthew).
test('the Watch bubble offers Next once the value changes', async () => {
  const p = await page({ lessons: { [SLUG]: files } });
  await openApp(p, '?lesson=' + SLUG);
  await p.click("[data-ab='tutorial-step:3']");
  await loadProject(p, region(files, 'sol-step-3'));
  await p.click("[data-ab='tab:events']");
  // it says "Open Events" until the tab has opened, so wait for the words, not only for the bubble
  await p.waitForFunction(() => /Watch Minutes here/.test(document.querySelector('.tut-bubble:not([hidden])')?.textContent), null, { timeout: 4000 });
  assert.equal(await p.locator("[data-ab='tutorial-bubble-next']").count(), 0); // nothing to move on from yet
  await p.fill(".view-events .preview-col [data-ab='widget:MinutesInput'] input", '10');
  await p.click(".view-events .preview-col [data-ab='widget:SaveButton']");
  await p.waitForSelector("[data-ab='tutorial-bubble-next']", { timeout: 3000 });
  assert.match(await p.textContent('.tut-bubble'), /Minutes changed/);
  await p.click("[data-ab='tutorial-bubble-next']");
  await p.waitForSelector("[data-ab='tutorial-step:4'][aria-current='step'], [data-ab='tutorial-step:4'].on", { timeout: 3000 }).catch(() => {});
  assert.match(await p.textContent('.tut-main'), /Build 3/);
});

// Steps that ask you to try something have a Try it button: it runs the app and tucks the card down; clicking the bar brings it back.
test('Try it runs the app and shrinks the card; clicking the bar opens it again', async () => {
  const p = await page({ lessons: { [SLUG]: files } });
  await openApp(p, '?lesson=' + SLUG);
  await p.click("[data-ab='tutorial-step:4']");
  await loadProject(p, region(files, 'sol-step-3'));
  await p.click("[data-ab='tab:events']");
  assert.equal(await p.locator("[data-ab='tutorial-tryit']").count(), 1);
  await p.click("[data-ab='tutorial-tryit']");
  assert.equal(await p.locator("[data-ab='tab:run'].on").count(), 1);
  assert.ok(await p.locator('.tut.small').count());
  await p.click('.tut.small .tut-title');
  assert.equal(await p.locator('.tut.small').count(), 0);
});
