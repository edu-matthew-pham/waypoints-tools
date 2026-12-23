// Trying an app before the AI window says "Ready" (src/core/try-app.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { tryApp } from '../src/core/try-app.js';
import { lookOver } from '../src/core/look-over.js';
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

test('an empty Else with the next step beside it is pointed at; one that ends the choice, or has its step inside it, is fine', () => {
  const lines = (...after) => ['- variable n = 0', '# Screen Home', '- Go: button "Go"', '- Out: text ""', '## Go clicked', '### n == 0', '- Out.text = "none"', '### Else', ...after];
  const read = app(...lines('### n > 5', '- Out.text = "lots"', '### Else', '- Out.text = "some"')), r = tryApp(read.project);
  assert.equal(r.problems.length, 1); assert.equal(read.lines[r.problems[0].eventId].line, 9); assert.equal(r.problems[0].did, null); assert.match(r.problems[0].message, /^This Else is empty.*#### instead of ###/);
  assert.match(formatProblemsForAi([{ ...r.problems[0], ...read.lines[r.problems[0].eventId] }]), /- Line 9: `### Else` — This Else is empty/);
  assert.deepEqual(tried(...lines('#### n > 5', '- Out.text = "lots"', '#### Else', '- Out.text = "some"')).problems, []);
  assert.deepEqual(tried(...lines()).problems, []); assert.deepEqual(tried(...lines('- n = 1', '### Always', '- n += 1')).problems, []);
});

test('something past the end of a box that doesn’t scroll is found, by its own line; scrolling, hidden things and words aren’t', () => {
  const lines = (nav = '', button = '', kind = 'button "Remove"') => ['# Screen Home', '- Main: container; width: 400; height: 300; layout: "column"; gap: 10; padding: 10', '- Head: text "Hi"; height: 40; in: Main', `- Nav: tabs; tabs: "One, Two"; value: "One"; width: 380; height: 400; layout: "column"; gap: 10; padding: 10; in: Main${nav}`, '- Tall: list; height: 170; in: Nav; tab: "Two"', `- Bye: ${kind}; height: 40; in: Nav; tab: "Two"${button}`, '- Small: button "Ok"; height: 40; in: Nav; tab: "One"'];
  const read = app(...lines()), [p, ...rest] = lookOver(read.project);
  assert.equal(rest.length, 0); assert.equal(read.lines[p.objectId].line, 7); assert.match(p.message, /^Bye can't be reached: it's past the bottom of Nav's Two tab, which doesn't scroll\. Add scroll: yes to Nav/);
  for (const ok of [lines('; scroll: yes'), lines('', '; hidden: yes'), lines('', '', 'text "Bye"')]) assert.deepEqual(lookOver(app(...ok).project), []);
  const row = app('# Screen Home', '- Bar: container; width: 300; height: 60; layout: "row"; gap: 10; padding: 10', '- A: button "A"; width: 200; in: Bar', '- B: button "B"; width: 200; in: Bar').project;
  assert.match(lookOver(row)[0].message, /^B can't be reached: it's past the side of Bar/);
});

test('index in a clicked event says how to find the clicked row', () => {
  const r = tried('- variable pick = 0', '- list Names = ["Ana"]', '# Screen Home', '- NameList: list; shows: Names', '## NameList item clicked', '### Always', '- pick = index');
  assert.match(said(r)[0], /For the row that was clicked, use indexOf\(Names, NameList\.clickedItem\)\./);
});

test('clickedIndex on a filtered list is pointed at, since it picks the wrong row; on a list that isn’t filtered it’s fine', () => {
  const lines = (pick, filter = '- Filter Cards: "kind" == "B"') => ['- table Books: title, kind', '', '  | title | kind |', '  |---|---|', '  | One | A |', '  | Two | B |', '', '- variable chosen = -1', '# Screen Home', '- Only: button "Only B"', '- Cards: cards; shows: Books', '- Out: text ""', '## Only clicked', filter, '## Cards item clicked', `- chosen = ${pick}`, '- Out.text = "{Books[chosen].title}"'];
  const read = app(...lines('Cards.clickedIndex')), [p, ...rest] = tryApp(read.project).problems;
  assert.equal(rest.length, 0); assert.equal(read.lines[p.eventId].line, 16); assert.match(p.message, /use indexOf\(Books, Cards\.clickedItem\)/);
  assert.deepEqual(tried(...lines('indexOf(Books, Cards.clickedItem)')).problems, []); assert.deepEqual(tried(...lines('Cards.clickedIndex', '- Out.text = "x"')).problems, []);
});

test('searches and filters are used: All and an empty search bring everything back, and part of a word finds something', () => {
  const lines = (find, all, extra = []) => ['- table Books: title, kind', '', '  | title | kind |', '  |---|---|', '  | Wonder | New |', '  | Matilda | Worn |', '', '# Screen Home', '- Find: text input', '- Kind: dropdown; options: "All, New, Worn"; value: "All"', '- Cards: cards; shows: Books', '## Find.text changes', ...find, '## Kind changed', '### Kind.value == "All"', all, '### Else', '- Filter Cards: "kind" == Kind.value', ...extra];
  const good = ['- Filter Cards: "title" contains Find.text'], clear = '- Filter Cards: "kind" == ""';
  assert.deepEqual(tried(...lines(good, clear)).problems, []);
  const stuck = app(...lines(good, '- Filter Cards: "title" contains Find.text')), [p, ...rest] = tryApp(stuck.project).problems;
  assert.equal(rest.length, 0); assert.equal(p.did, 'I chose All in Kind after another choice'); assert.match(p.message, /Cards still shows only 1 of 2/); assert.equal(stuck.lines[p.eventId].line, 16);
  assert.match(said(tried(...lines(['### Find.text == ""', clear, '### Else', ...good], clear)))[0], /^I emptied Find after typing in it: Cards doesn't show everything again/);
  assert.match(said(tried(...lines(['- Filter Cards: "title" == Find.text'], clear)))[0], /^I typed part of a word in Find: Nothing is found until it's typed in full/);
  assert.deepEqual(tried(...lines(good, clear)).quiet, ['Cards']); assert.deepEqual(tried(...lines(good, clear, ['## Cards item clicked', '- Toast "Hi"'])).quiet, []);
  assert.match(saysTried(tried(...lines(good, clear))), /Nothing happens when you choose something in Cards, in case it should\./);
});
