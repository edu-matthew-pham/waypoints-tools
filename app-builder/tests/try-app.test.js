// Trying an app before the AI window says "Ready" (src/core/try-app.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { tryApp } from '../src/core/try-app.js';
import { readEventText } from '../src/core/event-text-read.js';
import { formatProblemsForAi } from '../src/core/ai-prompt.js';
import { saysTried } from '../src/ui/paste-text.js';
import { TEMPLATES, buildTemplate } from '../src/templates.js';
import * as samples from '../src/samples.js';

const app = (...lines) => { const read = readEventText(['# App T', ...lines].join('\n')); assert.deepEqual(read.errors, []); return read; };
const tried = (...lines) => tryApp(app(...lines).project);
const said = (r) => r.problems.map((p) => `${p.did}: ${p.message}`);

test('no false alarms: every template and sample passes, with its buttons pressed', () => {
  let pressed = 0, all = 0;
  const apps = [...TEMPLATES.map((t) => [t.id, buildTemplate(t.id)]), ...['musicTracker', 'dailyChores', 'practiceTracker', 'choresChecklist', 'waterTracker'].map((k) => [k, samples[k]()])];
  assert.ok(apps.length > 40);
  for (const [id, project] of apps) {
    const before = JSON.stringify(project), r = tryApp(project);
    assert.deepEqual(said(r), [], id); assert.equal(r.early, false, id); assert.deepEqual(r.screens.missed, [], id);
    assert.equal(JSON.stringify(project), before, `${id} isn't changed by being tried`);
    pressed += r.buttons.pressed; all += r.buttons.all;
  }
  assert.ok(pressed >= all - 2, `${pressed} of ${all} buttons`);
});

test('typed text used as a number, in two events: both are found once, with where and how', () => {
  const read = app('- variable total = 0', '# Screen Home', '- Laps: text input', '- Add: button "Add"', '- Out: text ""', '## Laps.text changes', '- total = round(Laps.text)', '## Add clicked', '- total = round(Laps.text) * 2', '- Out.text = "Total: " + total');
  const r = tryApp(read.project), at = r.problems.map((p) => [read.lines[p.eventId].line, p.did]);
  assert.deepEqual(at.map(([line]) => line).sort((a, b) => a - b), [7, 9, 9]);
  assert.ok(at.some(([, did]) => did === 'I typed 3 in Laps')); assert.ok(at.some(([, did]) => did === 'I pressed Add'));
  const text = formatProblemsForAi(r.problems.map((p) => ({ ...p, ...read.lines[p.eventId] })));
  assert.match(text, /- Line 9: `## Add clicked` — when I pressed Add: Maths needs numbers/); assert.match(text, /use \{ \} inside the quotes/);
});

test('a whole row in a list of names is found; one column of it is fine, and so is a table shown as a table', () => {
  const lines = (what) => ['- table Tools: name, job', '', '  | name | job |', '  |---|---|', '  | Hammer | Repairs |', '', '- list Mine = []', '# Screen Home', '- Cards: cards; shows: Tools', '- MyList: list; shows: Mine', '## Cards item clicked', `- Add ${what} to Mine`];
  const r = tried(...lines('Cards.clickedItem')); assert.equal(r.problems.length, 1); assert.match(said(r)[0], /^I chose the first item in Cards: MyList shows a whole row, "Hammer, Repairs"\. .*\.name on the end/);
  assert.deepEqual(tried(...lines('Cards.clickedItem.name')).problems, []);
});

test('it gets to a screen by pressing what goes there, even past a name box, and never opens one with nothing ready', () => {
  const r = tried('- variable tries = 0', '- variable score = 0', '# Screen Start', '- NameBox: text input', '- Go: button "Go"', '- Note: text ""', '## Go clicked', '### NameBox.text == ""', '- Note.text = "Type your name"', '### Else', '- tries = 4', '- Go to Results', '# Screen Results', '- Mean: text ""', '- Back: button "Back"', '## Screen starts', '- Mean.text = "{score / tries}"', '## Back clicked', '- Go to Start', '# Screen Lost', '- Never: button "Never"');
  assert.deepEqual(r.problems, []); assert.deepEqual(r.screens, { all: 3, missed: ['Lost'] }); assert.deepEqual(r.buttons, { all: 3, pressed: 2, missed: [] });
});

test('every tab is opened, dialogs are answered, keys are pressed and timers run', () => {
  const bad = (name) => `- ${name}.text = "a" + 1`;
  const r = tried('# Screen Home', '- Nav: tabs; tabs: "One, Two"; value: "One"', '- Hid: button "Hidden"; in: Nav; tab: "Two"', '- Ask: button "Ask"; in: Nav; tab: "One"', '- A: text ""', '- B: text ""', '- C: text ""', '- D: text ""', '## Hid clicked', bad('A'), '## Ask clicked', '- Confirm "sure": "Sure?"', '## Confirmed "sure"', bad('B'), '## Key Space pressed', bad('C'), '## After 2 seconds', bad('D'));
  assert.deepEqual(r.problems.map((p) => p.did).sort(), ['I pressed Ask', 'I pressed Hid', 'I pressed the Space key', 'I waited three seconds']);
});

test('a missing camera isn’t the app’s mistake, and it says what it couldn’t try', () => {
  const r = tried('# Screen Home', '- Cam: photo', '- Snap: button "Snap"', '## Snap clicked', '- Take photo with Cam'); assert.deepEqual(r.problems, []); assert.deepEqual(r.untried, ['the camera']);
});

test('a big app stops early, and the words never say the app is right', () => {
  let t = 0; const project = app('# Screen Home', '- Go: button "Go"', '- Two: button "Two"').project;
  assert.equal(tryApp(project, { now: () => (t += 1000) }).early, true);
  const all = { buttons: { pressed: 3, all: 3, missed: [] }, screens: { all: 1, missed: [] }, others: 2, untried: [], early: false };
  assert.equal(saysTried(all), 'I pressed all 3 buttons and used the boxes, lists and other controls, and nothing broke. That doesn’t prove it does what you wanted, so try it yourself.');
  assert.match(saysTried({ ...all, buttons: { pressed: 1, all: 2, missed: ['RemoveBtn'] }, others: 0, screens: { all: 2, missed: ['Lost'] }, untried: ['the camera'] }), /^I pressed 1 of the 2 buttons, and nothing broke\. I didn’t find a way to press RemoveBtn, didn’t find a way to get to Lost and couldn’t try the camera\. That/);
});
