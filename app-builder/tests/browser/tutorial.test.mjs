// Guided tutorials in the browser: a student following only the ring through real lessons (copies in tests/fixtures),
// and the card staying put (27 Nov 2026: it flipped sides four times a second while the ring pointed at its own
// checklist). Each step starts from the lesson's own starter for that step.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, lessonFiles, region, loadProject, watchFlips, followRing, stepBuilt, ring, ROOT } from './helpers.mjs';
import { parseLesson } from '../../src/edu/tutorial.js';

after(close);

const LESSONS = { 'code/apps/practice-tracker': 'practice-tracker', 'code/apps/water-sound': 'water-sound', 'code/apps/creature-scores': 'creature-scores', 'code/data-apps/journal-drawings': 'journal-drawings', 'code/apps/practice-record': 'practice-record', 'code/data-apps/one-table': 'one-table', 'code/apps/draw-journal': 'draw-journal' };
const slugOf = (fixture) => Object.keys(LESSONS).find((k) => LESSONS[k] === fixture);

// Open a fixture lesson guided, go to the step whose title matches, starting from that step's own starter.
async function atStep(fixture, title, view, files = lessonFiles(fixture)) {
  const steps = parseLesson(files['lesson.md']).steps;
  const i = steps.findIndex((s) => title.test(s.title));
  assert.ok(i >= 0, `no step ${title} in ${fixture}`);
  const p = await page({ lessons: { ...LESSONS, [slugOf(fixture)]: files }, view });
  await openApp(p, '?lesson=' + slugOf(fixture));
  await loadProject(p, region(files, steps[i].start.split('#')[1]));
  await p.click(`[data-ab='tutorial-step:${i + 1}']`);
  await p.waitForTimeout(300);
  return p;
}

// What a student gets from the ring alone, step by step. 'built': the ring leads all the way. 'checklist': the clip
// shows part and the step's text asks for more; the ring hands over to the card's checklist (fine), never loops.
const EXPECT = [
  ['practice-tracker', /^Build 1/, 'built'],
  ['practice-tracker', /^Build 2/, 'built'],
  ['practice-tracker', /^Build 3/, 'built'],
  ['practice-tracker', /^Build 4/, 'built'],
  ['water-sound', /^Build 1/, 'built'],        // a box already holding the clip's text; a dropdown set with arrow keys
  ['creature-scores', /^Build 1/, 'checklist'], // renaming a function, not an object
  ['journal-drawings', /^Build 3/, 'checklist'], // a table rule with settings: no endless add-and-rename
  ['practice-record', /^Build 2/, 'built'],     // a tick box named with Playwright's :has-text() (was stuck, 28 Nov 2026)
  ['one-table', /^Build 1/, 'built'],           // Enter then change in a field-name box is one move (was stuck: skipped "artist")
];
for (const [fixture, title, want] of EXPECT) {
  test(`${fixture} ${title.source.slice(1)}: following the ring → ${want}, the card steady`, async () => {
    const p = await atStep(fixture, title);
    const flips = await watchFlips(p);
    const r = await followRing(p);
    const during = await flips.count();
    await p.waitForTimeout(2000);
    const idle = (await flips.count()) - during;
    assert.equal(r.built ? 'built' : r.stop, want, `stopped: ${r.stop} after ${r.moves} moves`);
    assert.ok(during <= 2, `the card changed sides ${during} times while following`);
    assert.equal(idle, 0, 'the card keeps changing sides while nothing happens');
    assert.deepEqual(p.errors, []);
  });
}

test('practice tracker Build 1: the title is made first and keeps its text, never renamed into TotalText', async () => {
  // 3 Dec 2026, Matthew: the blank title was renamed TotalText, and a new title added last, at the bottom
  const p = await atStep('practice-tracker', /^Build 1/);
  const r = await followRing(p);
  assert.ok(r.built, `stopped: ${r.stop}`);
  const list = (await p.evaluate(() => [...document.querySelectorAll(".side [data-ab^='object:']")].map((e) => e.getAttribute('data-ab').slice(7))));
  assert.equal(list[0], 'Text1', `objects in order: ${list.join(', ')}`);
  assert.equal(list[list.length - 1], 'TotalText', `objects in order: ${list.join(', ')}`);
  await p.click(".side [data-ab='object:Text1']");
  assert.equal(await p.inputValue("[data-ab='prop:text']"), 'Practice tracker');
  assert.deepEqual(p.errors, []);
});

test('Build 3 opens as one part with words, not "Follow the highlight"', async () => {
  const p = await atStep('practice-tracker', /^Build 3/);
  const now = await p.textContent("[data-ab='tutorial-now']");
  assert.doesNotMatch(now, /Part 1 of 2|Follow the highlight|explore freely/, now);
});

test('the hand-over to "Your turn": one thing to do, no ring, no lock, and the card stays put on common screen sizes', async () => {
  for (const view of [[1280, 720], [1366, 768], [1536, 864], [1920, 1080]]) {
    const files = lessonFiles('practice-tracker');
    // A deliberately partial guided Build 3, to keep testing the release behaviour independently of this lesson.
    files['lesson.md'] = files['lesson.md'].replace(/(## Build 3:[\s\S]*?)guide: locked/, '$1guide: guided').replace(/(## Build 3:[\s\S]*?)"to variable Minutes"/, '$1"Add int(MinutesInput.text) to variable Minutes"');
    const p = await atStep('practice-tracker', /^Build 3/, view, files);
    await followRing(p); // to the hand-over
    assert.match(await p.locator("[data-ab='tutorial-now'].own").innerText(), /^Your turn\s+\S/);
    assert.ok(!(await p.evaluate(() => document.body.classList.contains('tut-locked'))), 'not locked on your own');
    assert.equal(await ring(p), null);
    const flips = await watchFlips(p);
    await p.waitForTimeout(2500);
    assert.equal(await flips.count(), 0, `the card flips at ${view.join('×')}`);
  }
});

test('Build 3: targets the Save event directly; Build 4 then guides the input edit', async () => {
  const p = await atStep('practice-tracker', /^Build 3/);
  const pr = region(lessonFiles('practice-tracker'), 'sol-step-3');
  pr.screens[0].events.unshift({ id: 'unrelated', else: false, conds: [{ type: 'onStart' }], actions: [], children: [] });
  await loadProject(p, pr);
  const r = await followRing(p);
  assert.equal(r.stop, 'built');
  assert.equal(await p.locator('dialog[open]').count(), 0);
  assert.equal(await stepBuilt(p), true, 'display is complete independently of the input edit');
  const save = p.locator(".view-events .ev:has(> .ev-main > .ev-conds > [data-ab='item:onClicked'][data-ab-target='SaveButton'])");
  await p.waitForTimeout(500);
  await p.click(".view-events .preview-col [data-ab='widget:SaveButton']");
  await p.waitForTimeout(400);
  assert.match(await p.locator(".view-events .preview-col [data-ab='widget:TotalText']").innerText(), /15/);
  await p.click("[data-ab='tutorial-step:5']");
  await p.waitForTimeout(400);
  assert.equal(await stepBuilt(p), false);
  assert.equal(await p.locator('body.tut-locked').count(), 1);
  assert.equal((await followRing(p)).built, true);
  await p.waitForTimeout(500);
  await p.fill(".view-events .preview-col [data-ab='widget:MinutesInput'] input", '25');
  await p.click(".view-events .preview-col [data-ab='widget:SaveButton']");
  await p.waitForTimeout(500);
  assert.match(await p.locator(".view-events .preview-col [data-ab='widget:TotalText']").innerText(), /25/);
  assert.equal(await save.locator("[data-ab='item:setText']").count(), 1);
  assert.equal(await p.locator('.view-events .ev[data-id="unrelated"] .item.act').count(), 0);
  await p.click("[data-ab='tutorial-step:6']");
  await p.click("[data-ab='tutorial-finish']");
  assert.match(await p.locator('.tut-body').innerText(), /whole tutorial done/, 'no extension is required to finish');
  assert.deepEqual(p.errors, []);
});

test('practice tracker extensions are free practice, with no check or lock', async () => {
  const p = await atStep('practice-tracker', /^Make it yours/);
  assert.equal(await p.locator('.tut-check:not(.none)').count(), 0);
  assert.equal(await p.locator('body.tut-locked').count(), 0);
  assert.equal(await ring(p), null);
  assert.match(await p.locator('.tut-body').innerText(), /optional ideas/);
  await p.click("[data-ab='tutorial-finish']");
  assert.match(await p.locator('.tut-body').innerText(), /Keep building/);
  assert.deepEqual(p.errors, []);
});

test('editable event controls stay visible on other rows, including sub-events; readonly has none', async () => {
  const p = await page();
  await openApp(p);
  await p.evaluate(() => {
    const sheet = document.createElement('event-sheet');
    sheet.id = 'test-sheet';
    document.body.append(sheet);
    const events = [
      { id: 'parent', conds: [], actions: [], children: [{ id: 'child', conds: [], actions: [], children: [] }] },
      { id: 'other', conds: [], actions: [], children: [] },
    ];
    window.testSheetData = { events, scope: { objects: [], screens: [], variables: [] }, exprScope: { vars: new Set(), objects: new Map() } };
    sheet.setData({ ...window.testSheetData, mode: 'guided' });
  });
  const sheet = p.locator('#test-sheet');
  for (const id of ['parent', 'child', 'other']) {
    const row = sheet.locator(`.ev[data-id="${id}"] > .ev-main`);
    assert.equal(await row.locator("[data-ab='add-condition']").count(), 1);
    assert.equal(await row.locator("[data-ab='add-action']").count(), 1);
  }
  // A nested event can be selected independently of its parent.
  await p.evaluate(() => document.querySelector('#test-sheet .ev[data-id="child"]').click());
  assert.equal(await sheet.locator('.ev.sel').getAttribute('data-id'), 'child');
  // Menu is addressable without opening an item's edit dialog.
  await p.evaluate(() => document.querySelector('#test-sheet .ev[data-id="other"] [data-ab="event-menu"]').click());
  assert.equal(await sheet.locator('.ev.sel').getAttribute('data-id'), 'other');
  assert.equal(await p.locator('dialog[open]').count(), 0);
  await p.evaluate(() => document.querySelector('#test-sheet').setData({ ...window.testSheetData, mode: 'readonly' }));
  assert.equal(await sheet.locator("[data-ab='add-condition'], [data-ab='add-action'], [data-ab='event-menu']").count(), 0);
});

test('Try the finished app: it opens over the editor, and Start building moves on to Build 1', async () => {
  const p = await page({ lessons: LESSONS });
  await openApp(p, '?lesson=code/apps/practice-tracker');
  assert.match(await p.locator('.tut-title').innerText(), /finished app/i);
  await p.click("[data-ab='tutorial-play']");
  await p.waitForSelector(".tut-play-dlg [data-ab='widget:SaveButton']");
  await p.click("[data-ab='tutorial-play-next']");
  await p.waitForTimeout(300);
  assert.match(await p.locator('.tut-title').innerText(), /^Build 1/);
  assert.equal(await p.locator('.tut-play-dlg').count(), 0);
  assert.deepEqual(p.errors, []);
});

test('a finished step says so: the Step done banner, and Next goes on', async () => {
  const p = await atStep('practice-tracker', /^Build 1/);
  await loadProject(p, region(lessonFiles('practice-tracker'), 'sol-step-2'));
  await p.waitForSelector('.tut-cheer');
  assert.match(await p.locator('.tut-cheer').innerText(), /Step done/);
  assert.ok(await stepBuilt(p));
  await p.click("[data-ab='tutorial-cheer-next']");
  assert.match(await p.locator('.tut-title').innerText(), /^Build 2/);
});

test('progress is kept: reload, and the tutorial is on the same step with the same work', async () => {
  const p = await atStep('practice-tracker', /^Build 2/);
  await p.waitForTimeout(500);
  await p.reload(); await p.waitForSelector("[data-ab='tutorial']");
  assert.match(await p.locator('.tut-title').innerText(), /^Build 2/);
  assert.ok(await p.evaluate(() => window.__app.S.project.screens[0].objects.some((o) => o.name === 'SaveButton')));
});

test('the fixtures are real lessons (refresh them from waypoints-tutorials when lessons change)', () => {
  for (const f of new Set(Object.values(LESSONS))) assert.ok(readFileSync(ROOT + `tests/fixtures/${f}/lesson.md`, 'utf8').startsWith('---'));
});

test('work saved before a lesson renamed its input: the ring leads the rename, then the step ticks', async () => {
  const files = lessonFiles('practice-tracker');
  const steps = parseLesson(files['lesson.md']).steps;
  const i = steps.findIndex((s) => /^Build 4/.test(s.title));
  const p = await page({ lessons: LESSONS });
  await openApp(p, '?lesson=code/apps/practice-tracker');
  // the lesson's finished app, but with the input still called TextInput
  await loadProject(p, JSON.parse(JSON.stringify(region(files, 'done')).replace(/MinutesInput/g, 'TextInput')));
  await p.click(`[data-ab='tutorial-step:${i + 1}']`);
  await p.waitForTimeout(400);
  assert.ok(!(await stepBuilt(p)), 'not ticked yet');
  assert.match((await ring(p)).caption, /MinutesInput/, 'the ring leads the rename');
  const r = await followRing(p);
  assert.equal(r.built, true, `stopped: ${r.stop}`);
  assert.ok(await p.evaluate(() => window.__app.S.project.screens[0].objects.some((o) => o.name === 'MinutesInput')));
});

test('a check that asks for an object’s text: the ring selects it and says what to type', async () => {
  const files = lessonFiles('practice-tracker');
  // Build 1's check, as lessons can write it: the button says Save, and the title says Practice tracker
  files['lesson.md'] = files['lesson.md'].replace('"object SaveButton (button)"', '"object SaveButton (button) text \\"Save\\"", "(text) text \\"Practice tracker\\""');
  const steps = parseLesson(files['lesson.md']).steps;
  const i = steps.findIndex((s) => /^Build 1/.test(s.title));
  const p = await page({ lessons: { 'code/apps/practice-tracker': files } });
  await openApp(p, '?lesson=code/apps/practice-tracker');
  await loadProject(p, region(files, steps[i].start.split('#')[1]));
  await p.click(`[data-ab='tutorial-step:${i + 1}']`);
  await p.waitForTimeout(300);
  const r = await followRing(p, { maxMoves: 60 });
  assert.equal(r.built, true, `stopped: ${r.stop}`);
  const texts = await p.evaluate(() => Object.fromEntries(window.__app.S.project.screens[0].objects.map((o) => [o.name, o.instances[0].text])));
  assert.equal(texts.SaveButton, 'Save');
  assert.ok(Object.values(texts).includes('Practice tracker'));
  assert.deepEqual(p.errors, []);
});

// A slip in a typed value (28 Nov 2026; locked since 2 Dec 2026): the box only lets the student go on once it says
// exactly what the lesson types, and the bubble offers to copy it. A student following the ring until the value box,
// then typing Minuts for Minutes.
test('a typo in a value box: locked until it matches exactly, with a Copy button, and nothing else can be clicked', async () => {
  const p = await atStep('practice-tracker', /^Build 3/);
  const want = '"You\'ve practised " & Minutes & " minutes"';
  let r;
  for (let n = 0; n < 30; n++) { // follow the ring until it points at the dialog's value box
    await p.waitForTimeout(350);
    r = await ring(p);
    assert.ok(r, 'the ring is there');
    if (r.inDialog && r.ab === 'param:value') break;
    if (r.tag === 'SELECT') await p.selectOption('[data-ringed]', { label: r.caption.match(/Choose: (.*)$/)[1] });
    else await p.click('[data-ringed]');
  }
  assert.equal(r.ab, 'param:value');
  assert.ok(await p.evaluate(() => document.body.classList.contains('tut-locked')), 'locked while the ring points at a control');
  await p.fill('[data-ringed]', want.replace('" minutes"', '" minute"')); // still a valid value, so Done is on
  await p.press('[data-ringed]', 'Tab');
  await p.waitForTimeout(400);
  r = await ring(p);
  assert.equal(r.ab, 'param:value', 'the ring stays on the box with the slip');
  assert.match(r.caption, /^Not quite: it should be exactly this\. Type: "You've practised " & Minutes & " minutes"$/);
  assert.equal(await p.locator("[data-ab='tutorial-copy']").count(), 1, 'a Put this in button');
  // Done can't be used to add the slip anyway
  await p.locator("dialog[open] [data-ab='done']").click({ force: true });
  await p.waitForTimeout(300);
  assert.equal(await p.locator('dialog[open]').count(), 1, 'the dialog is still open');
  // Put this in: the box now says exactly what the lesson types (nothing to delete or paste)
  await p.click("[data-ab='tutorial-copy']");
  assert.equal(await p.inputValue("dialog[open] [data-ab='param:value']"), want);
  // fixed: the ring moves on (to Done), and Done works
  await p.press("dialog[open] [data-ab='param:value']", 'Tab');
  await p.waitForTimeout(400);
  r = await ring(p);
  assert.notEqual(r.ab, 'param:value', 'fixed: the ring moves on');
  assert.deepEqual(p.errors, []);
});

test('hiding the tutorial lifts the lock', async () => {
  const p = await atStep('practice-tracker', /^Build 3/);
  await p.waitForTimeout(400);
  assert.ok(await p.evaluate(() => document.body.classList.contains('tut-locked')));
  await p.click("[data-ab='tutorial-close']");
  await p.waitForTimeout(400);
  assert.ok(!(await p.evaluate(() => document.body.classList.contains('tut-locked'))));
  await p.click("[data-ab='tab:design']"); // anything works again
  assert.deepEqual(p.errors, []);
});

// Undo in the middle of a step (29 Nov 2026, found by the lesson audit's --slips): the ring goes back to the moves that
// made the undone change (add the action, type its value), not on to a check of a value that is no longer there.
test('Undo halfway through a step: the ring leads the undone moves again, and the step still finishes', async () => {
  const p = await atStep('practice-tracker', /^Build 3/);
  const r = await followRing(p, { slip: { kind: 'undo', at: 4 } });
  assert.ok(r.slipped, 'an Undo was pressed');
  assert.equal(r.built ? 'built' : r.stop, 'built', `stopped: ${r.stop} after ${r.moves} moves`);
  assert.deepEqual(p.errors, []);
});

// Undo of a sub-event just added (29 Dec 2026, found by the lesson audit in A reaction timer, Build 3): the event it was in
// is chosen again. Before, none was, so the guide had nothing to point at and stopped.
test('Undo of a new sub-event chooses the event it was in, and Undo of that event chooses none', async () => {
  const p = await page();
  await openApp(p);
  await p.click("[data-ab='tab:events']");
  const chosen = () => p.evaluate(() => document.querySelector('.view-events .ev.sel')?.dataset.id ?? null);
  await p.click(".view-events [data-ab='add-event']");
  const parent = await chosen();
  assert.ok(parent);
  await p.click(".view-events .ev.sel [data-ab='event-menu']");
  await p.click("[data-ab='menu:add-a-sub-event']");
  assert.notEqual(await chosen(), parent, 'the new sub-event is chosen');
  await p.click("[data-ab='undo']");
  assert.equal(await chosen(), parent);
  await p.click("[data-ab='undo']");
  assert.equal(await chosen(), null);
  assert.deepEqual(p.errors, []);
});

// More slips the lesson audit found (29 Nov 2026): a typo in a field's name (ttle for title: later moves type into
// that field's cells, and there was nothing to point at, so the ring clicked + Row again and again), and a click on
// another tab in the middle of a rename (the box closed; the ring handed over to the checklist).
for (const kind of ['typo', 'wander']) {
  test(`one-table Build 1 with a slip (${kind}): the ring leads it back and the step is built`, async () => {
    const p = await atStep('one-table', /^Build 1/);
    const r = await followRing(p, { slip: { kind, at: 4 } });
    assert.ok(r.slipped, 'the slip happened');
    assert.equal(r.built ? 'built' : r.stop, 'built', `after "${r.slipped}" stopped: ${r.stop} after ${r.moves} moves`);
    assert.deepEqual(p.errors, []);
  });
}

// A press on the ringed control moves the ring on at once; a real hand lets go a moment later. The release and the
// click must still go through (2 Dec 2026: the lock blocked them, so dragged objects stuck to the mouse).
test('locked: a slow click on the ringed control still works, and a click elsewhere does nothing', async () => {
  const p = await atStep('practice-tracker', /^Build 3/);
  await p.waitForTimeout(400);
  let r = await ring(p);
  const before = r.ab;
  // elsewhere: + Screen (a change, not looking around) does nothing
  const screens = await p.evaluate(() => window.__app.S.project.screens.length);
  await p.locator("[data-ab='add-screen']").click({ force: true });
  await p.waitForTimeout(300);
  assert.equal((await ring(p)).ab, before, 'the ring is where it was');
  assert.equal(await p.evaluate(() => window.__app.S.project.screens.length), screens, 'no screen added');
  // the ringed control, pressed for a moment like a person would
  const box = await p.locator('[data-ringed]').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down(); await p.waitForTimeout(250); await p.mouse.up();
  await p.waitForTimeout(400);
  r = await ring(p);
  assert.equal(before, 'tab:events', 'Build 3 starts on the Events tab');
  assert.equal(await p.evaluate(() => window.__app.S.tab), 'events', 'the click went through: the tab changed');
  assert.notEqual(r?.ab, before, 'and the ring moved on');
  assert.deepEqual(p.errors, []);
});

// guide: open (2 Dec 2026): no ring and no lock; Your turn from the start; Show me brings the ring, still unlocked
// guide: open (8 Dec 2026): a checklist that ticks in any order; Hint steps up the lesson's hints then says the next
// thing to add; Show me leads just that one part (locked for it), then lets go again.
test('guide: open — a checklist, a hint ladder, and Show me for one part', async () => {
  const files = lessonFiles('practice-tracker');
  files['lesson.md'] = files['lesson.md'].replace(/^guide: .*\n/gm, '').replaceAll('```step\n', '```step\nguide: open\nhint: ["A nudge.", "Where it was taught."]\n');
  const steps = parseLesson(files['lesson.md']).steps;
  const p = await page({ lessons: { 'code/apps/practice-tracker': files } });
  await openApp(p, '?lesson=code/apps/practice-tracker');
  // Build 1: objects, so Show me is offered beside them
  const i = steps.findIndex((s) => /^Build 1/.test(s.title));
  await loadProject(p, region(files, steps[i].start.split('#')[1]));
  await p.click(`[data-ab='tutorial-step:${i + 1}']`);
  await p.waitForTimeout(500);
  assert.equal(await ring(p), null, 'no ring');
  assert.ok(!(await p.evaluate(() => document.body.classList.contains('tut-locked'))), 'not locked');
  const list = await p.locator("[data-ab='tutorial-list'] li").allInnerTexts();
  assert.ok(list.length >= 3, `the checklist: ${list.join(' | ')}`);
  await p.click("[data-ab='tab:events']"); await p.click("[data-ab='tab:design']"); // anything works
  // the Hint panel: the lesson's two hints, how the video does it, then the next thing to add
  await p.click("[data-ab='tutorial-hint-open']");
  assert.equal(await p.locator("[data-ab='tutorial-hints'] .tut-hint").count(), 1, 'the first hint at once');
  for (let k = 0; k < 3; k++) await p.click("[data-ab='tutorial-hint']");
  const hints = await p.locator("[data-ab='tutorial-hints'] .tut-hint").allInnerTexts();
  assert.equal(hints.length, 4);
  assert.match(hints[0], /A nudge/); assert.match(hints[2], /How the lesson video does it/); assert.match(hints[3], /Next to add: /);
  assert.equal(await p.locator("[data-ab='tutorial-hint']").count(), 0, 'no more hints');
  // Show me: the ring for that one part, locked while it leads
  await p.locator("[data-ab='tutorial-show']").first().click();
  await p.waitForTimeout(500);
  assert.ok(await ring(p), 'Show me: the ring');
  assert.ok(await p.evaluate(() => document.body.classList.contains('tut-locked')), 'locked for that part');
  await p.locator("[data-ab='tutorial-show']", { hasText: 'Hide the highlight' }).click();
  await p.waitForTimeout(400);
  assert.equal(await ring(p), null);
  assert.ok(!(await p.evaluate(() => document.body.classList.contains('tut-locked'))), 'open again');
  assert.deepEqual(p.errors, []);
});

// 3 Dec 2026 (Matthew): the Reset task said to rename SaveButton to ResetButton instead of adding a new button. A
// rename is only offered for an object the student has just added (still Button1); an object they named is left alone.
test('a new button is added, never made by renaming one the student already named', async () => {
  const files = lessonFiles('practice-tracker');
  files['lesson.md'] = files['lesson.md'].replace('guide: open\n', 'guide: open\ncheck: { type: code, text: "Add ResetButton", rules: { contains: ["object ResetButton (button)"] } }\n');
  const p = await atStep('practice-tracker', /^Make it yours/, undefined, files);
  await p.waitForTimeout(500);
  await p.click("[data-ab='tutorial-show']"); // the lesson's Reset task is guide: open; Show me brings the ring
  await p.waitForTimeout(500);
  let r = await ring(p);
  assert.ok(r, 'the ring leads adding the button');
  assert.doesNotMatch(r.caption, /SaveButton/);
  assert.equal(r.ab, 'add-object');
  // after adding one, it's Button1 that gets renamed
  await p.click('[data-ringed]'); await p.waitForTimeout(700);
  r = await ring(p);
  assert.ok(r.inDialog, 'the picker'); await p.click('[data-ringed]'); await p.waitForTimeout(700); // the Button tile
  r = await ring(p);
  assert.match(r.caption, /Button1|Type ResetButton/);
  assert.doesNotMatch(r.caption, /SaveButton/);
  assert.deepEqual(p.errors, []);
});

// 3 Dec 2026 (Matthew: "what if it's already done?"): a part of the clip whose result is there already is skipped, not
// made again: App Builder refuses a second Minutes (and the lock would hold the student there), and a second
// "when SaveButton is clicked" would be left empty. An event that's there is selected so the next part adds to it.
async function build2With(change) {
  const files = lessonFiles('practice-tracker');
  const steps = parseLesson(files['lesson.md']).steps;
  const i = steps.findIndex((s) => /^Build 2/.test(s.title));
  const pr = region(files, steps[i].start.split('#')[1]);
  change(pr);
  const p = await page({ lessons: LESSONS });
  await openApp(p, '?lesson=code/apps/practice-tracker');
  await loadProject(p, pr);
  await p.click(`[data-ab='tutorial-step:${i + 1}']`);
  await p.waitForTimeout(700);
  return p;
}
test('already done: a variable that is there is not made again', async () => {
  const p = await build2With((pr) => pr.variables.push({ name: 'Minutes', value: 0 }));
  const r = await ring(p);
  assert.doesNotMatch(r.caption, /variable/i);
  const res = await followRing(p, { maxMoves: 40 });
  assert.equal(res.built, true, `stopped: ${res.stop}`);
  assert.deepEqual(await p.evaluate(() => window.__app.S.project.variables.map((v) => v.name)), ['Minutes']);
  assert.deepEqual(p.errors, []);
});
test('already done: an event that is there is selected and added to, not made again', async () => {
  const p = await build2With((pr) => {
    pr.variables.push({ name: 'Minutes', value: 0 });
    pr.screens[0].events = [{ id: 'eX', else: false, conds: [{ type: 'onClicked', target: 'SaveButton' }], actions: [], children: [] }];
  });
  const res = await followRing(p, { maxMoves: 40 });
  assert.equal(res.built, true, `stopped: ${res.stop}`);
  assert.deepEqual(await p.evaluate(() => window.__app.S.project.screens[0].events.map((e) => `${e.conds.length}/${e.actions.length}`)), ['1/1']);
  assert.deepEqual(p.errors, []);
});

// Looking around while locked (7 Dec 2026, Matthew: "should be ok to navigate"): tabs and screens work; while away,
// changes don't, and the card's ↩ Back to the step puts the student back where the ring was.
test('locked: looking around works, changes still don\'t, and Back to the step returns', async () => {
  const p = await atStep('practice-tracker', /^Build 3/);
  await p.waitForTimeout(400);
  const before = (await ring(p)).ab;
  const tab = await p.evaluate(() => window.__app.S.tab);
  await p.click("[data-ab='tab:map']");
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => window.__app.S.tab), 'map', 'the Map tab opened');
  assert.equal(await p.isVisible("[data-ab='tutorial-away']"), true, 'the card says come back');
  assert.equal((await ring(p)).ab, 'tutorial-come-back');
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(300); // more looking: fine
  assert.equal(await p.evaluate(() => window.__app.S.tab), 'run');
  const screens = await p.evaluate(() => window.__app.S.project.screens.length);
  await p.locator("[data-ab='add-screen']").click({ force: true });
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => window.__app.S.project.screens.length), screens, 'away: no changes');
  await p.click("[data-ab='tutorial-come-back']");
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => window.__app.S.tab), tab, 'back where it was');
  assert.equal(await p.isVisible("[data-ab='tutorial-away']"), false);
  assert.equal((await ring(p)).ab, before, 'the ring is back');
  const r = await followRing(p);
  assert.ok(r.built, `the step still finishes: ${r.stop}`);
  assert.deepEqual(p.errors, []);
});

// Finish (8 Dec 2026, Matthew: it did nothing): the lesson's goals, a quick check from its own questions (feedback
// only), then what next.
test('Finish shows Now you can, a quick check from the lesson, and what next', async () => {
  const files = lessonFiles('practice-tracker');
  const steps = parseLesson(files['lesson.md']).steps;
  const p = await atStep('practice-tracker', new RegExp('^' + steps[steps.length - 1].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  await p.click("[data-ab='tutorial-finish']");
  await p.waitForTimeout(300);
  const goals = await p.locator('.tut-goals li').allInnerTexts();
  assert.equal(goals.length, 3, 'the three goals from teacher.yml');
  assert.match(goals[0], /^I can /);
  assert.equal(await p.locator("[data-ab='tutorial-quiz:1']").count(), 1, 'a quick check');
  await p.click("[data-ab='tutorial-quiz:1:2']"); // a wrong answer: the lesson's feedback, try again
  assert.match(await p.locator("[data-ab='tutorial-quiz:1'] .tut-fb").innerText(), /quote marks.*Try another/);
  await p.click("[data-ab='tutorial-quiz:1:1']");
  assert.match(await p.locator("[data-ab='tutorial-quiz:1'] .tut-fb").innerText(), /^✓ /);
  assert.equal(await p.locator("[data-ab='tutorial-end-share']").count(), 1);
  // Check in (2.7.10): My progress opens in a new tab with this tutorial in the link
  await p.context().route('https://tools.learningwaypoints.com/progress/**', (r) => r.fulfill({ contentType: 'text/html', body: '<p>My progress</p>' }));
  const [tab] = await Promise.all([p.context().waitForEvent('page'), p.click("[data-ab='tutorial-end-checkin']")]);
  await tab.waitForURL(/progress\/#c=/);
  assert.match(tab.url(), /^https:\/\/tools\.learningwaypoints\.com\/progress\/#c=[zj]/);
  const { decode } = await import('../../../progress/link.js');
  const ctx = await decode(tab.url().split('#c=')[1]);
  assert.equal(ctx.lesson.key, 'lesson:tutorials/code/apps/practice-tracker');
  assert.equal(ctx.aims[0].ican.length, 3, 'the Now you can lines');
  await tab.close();
  await p.click("[data-ab='tutorial-end-keep']");
  assert.equal(await p.isVisible('.tut'), false, 'Keep building hides the card');
  assert.deepEqual(p.errors, []);
});

// ✕, change the app, reopen (8 Dec 2026): offer the app back as it was; and Stuck? › Start this step again.
test('reopening after changes offers the app back; Start this step again reloads the step', async () => {
  const files = lessonFiles('practice-tracker');
  const p = await atStep('practice-tracker', /^Build 2/);
  const before = await p.evaluate(() => JSON.stringify(window.__app.S.project));
  await p.click("[data-ab='tutorial-close']");
  await p.fill("[data-ab='new-variable-name']", 'Extra'); await p.press("[data-ab='new-variable-name']", 'Enter');
  await p.waitForTimeout(300);
  await p.click("[data-ab='tutorial-open']");
  await p.waitForTimeout(300);
  assert.equal(await p.isVisible("[data-ab='tutorial-changed']"), true, 'the card noticed');
  await p.click("[data-ab='tutorial-put-back']");
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => JSON.stringify(window.__app.S.project)), before, 'put back as it was');
  assert.equal(await p.isVisible("[data-ab='tutorial-changed']"), false);
  // Start this step again: two clicks, then the lesson's own app for this step
  await p.fill("[data-ab='new-variable-name']", 'Extra'); await p.press("[data-ab='new-variable-name']", 'Enter');
  await p.click("[data-ab='tutorial-hint-open']");
  await p.click("[data-ab='tutorial-restart']");
  assert.match(await p.locator("[data-ab='tutorial-restart']").innerText(), /Click again/);
  await p.click("[data-ab='tutorial-restart']");
  await p.waitForTimeout(500);
  const steps = parseLesson(files['lesson.md']).steps;
  const start = region(files, steps.find((s) => /^Build 2/.test(s.title)).start.split('#')[1]);
  const vars = await p.evaluate(() => window.__app.S.project.variables.map((v) => v.name));
  assert.deepEqual(vars, (start.variables || []).map((v) => v.name), 'the step as the lesson starts it');
  assert.deepEqual(p.errors, []);
});

// Guided on/off (8 Dec 2026): off, a locked step becomes a checklist with no highlight or lock; it stays off.
test('Guided: off turns a locked step into the checklist, and stays off', async () => {
  const p = await atStep('practice-tracker', /^Build 1/);
  await p.waitForTimeout(400);
  assert.ok(await p.evaluate(() => document.body.classList.contains('tut-locked')), 'locked while guided');
  await p.click("[data-ab='tutorial-guided']");
  await p.waitForTimeout(400);
  assert.match(await p.locator("[data-ab='tutorial-guided']").innerText(), /off/);
  assert.equal(await ring(p), null, 'no ring');
  assert.ok(!(await p.evaluate(() => document.body.classList.contains('tut-locked'))), 'not locked');
  assert.ok(await p.locator("[data-ab='tutorial-list'] li").count() >= 3, 'the checklist');
  assert.equal(await p.evaluate(() => localStorage.getItem('appbuilder.tutorial.guided')), 'off', 'kept');
  await p.click("[data-ab='tutorial-guided']");
  await p.waitForTimeout(400);
  assert.ok(await ring(p), 'on again: the ring is back');
  assert.deepEqual(p.errors, []);
});

// Check my work (8 Dec 2026): what's still missing, in plain words, and it keeps up as the student builds.
test('Check my work lists what is missing and keeps up', async () => {
  const p = await atStep('practice-tracker', /^Build 2/);
  await p.click("[data-ab='tutorial-guided']"); // off: the student is on their own
  await p.click("[data-ab='tutorial-checkwork']");
  await p.waitForTimeout(300);
  const first = await p.locator("[data-ab='tutorial-checkwork-result'] li").allInnerTexts();
  assert.ok(first.some((x) => /variable called Minutes/.test(x)), first.join(' | '));
  assert.ok(first.some((x) => /no event yet/.test(x)), first.join(' | '));
  await p.fill("[data-ab='new-variable-name']", 'Minutes'); await p.press("[data-ab='new-variable-name']", 'Enter');
  await p.waitForTimeout(500);
  const after = await p.locator("[data-ab='tutorial-checkwork-result'] li").allInnerTexts();
  assert.equal(after.length, first.length - 1, 'the variable is no longer listed');
  await p.click("[data-ab='tutorial-guided']"); // put it back for other tests in this browser
  assert.deepEqual(p.errors, []);
});

// A step split in two (9 Dec 2026): carrying on from 1a, the student is already on the Describe screen, so 1b's
// "open Describe" is skipped, not a ring on a button that isn't there.
test('draw journal: Build 1a then 1b carry on, already on the right screen', async () => {
  const p = await atStep('draw-journal', /^Build 1a/);
  let r = await followRing(p);
  assert.ok(r.built, `1a: ${r.stop}`);
  const files = lessonFiles('draw-journal');
  const i = parseLesson(files['lesson.md']).steps.findIndex((s) => /^Build 1b/.test(s.title));
  await p.click(`[data-ab='tutorial-step:${i + 1}']`);
  await p.waitForTimeout(500);
  r = await followRing(p);
  assert.ok(r.built, `1b: ${r.stop}`);
  assert.deepEqual(p.errors, []);
});

// Guide me through this step (issue log 18): an open step stays independent until the student asks; then the ring
// leads it like a guided step, with clicks worked out from the step's solution app (no video), and lets go when done.
// The fixture's own last step has no check, so the test adds an open step like the published lesson's Reset button.
function withResetStep(andText = false) {
  const files = lessonFiles('practice-tracker');
  const n = files['lesson.md'].split(/^## /m).length; // the new section's number (step-<n>)
  files['lesson.md'] += `
## A Reset button

\`\`\`step
stage: make
try: { playground: appbuilder, starter: "app.json#done", keep: build, level: 2, height: 640 }
guide: open
check: { type: code, text: "A Reset button that sets Minutes back to 0", rules: { contains: ["object ResetButton (button)"], event: [["when ResetButton is clicked", "Set variable Minutes to 0"${andText ? ', "Set TotalText text"' : ''}]] } }
\`\`\`

Add a Reset button that sets Minutes back to 0.

\`\`\`teacher
solutions:
  step-${n}: app.json#sol-reset
\`\`\`
`;
  return files;
}
test('Guide me through this step leads an open step from its solution app, and Stop guiding lets go', async () => {
  let p = await atStep('practice-tracker', /^A Reset button/, [1366, 768], withResetStep());
  assert.equal(await p.locator("[data-ab='tutorial-guide-me']").count(), 1);
  assert.equal(await ring(p), null, 'open: no ring until asked');
  await p.click("[data-ab='tutorial-guide-me']");
  assert.equal(await p.locator("[data-ab='tutorial-stop-guide']").count(), 1);
  const r = await followRing(p, { maxMoves: 60 });
  assert.equal(r.built, true, r.stop);
  await p.waitForTimeout(400);
  assert.equal(await p.locator("[data-ab='tutorial-stop-guide']").count(), 0, 'lets go when the step is done');
  assert.deepEqual(p.errors, []);

  p = await atStep('practice-tracker', /^A Reset button/, [1366, 768], withResetStep());
  await p.click("[data-ab='tutorial-guide-me']");
  await p.waitForTimeout(400);
  assert.ok(await ring(p), 'the ring leads');
  await p.click("[data-ab='tutorial-stop-guide']");
  await p.waitForTimeout(400);
  assert.equal(await ring(p), null, 'Stop guiding: back to the open step, no ring');
  assert.equal(await p.locator("[data-ab='tutorial-guide-me']").count(), 1);
  assert.deepEqual(p.errors, []);
});
// A value box that opens empty (Set text) has Add greyed out until something valid is typed. Guide me looked at Add before
// the box had switched it back on, took it for one that can't be used and handed back on the last letter (2.8.5).
test('Guide me carries on to Add after the last letter of a value is typed', async () => {
  const p = await atStep('practice-tracker', /^A Reset button/, [1366, 768], withResetStep(true));
  await p.click("[data-ab='tutorial-guide-me']");
  const r = await followRing(p, { maxMoves: 60 });
  assert.equal(await p.locator("[data-ab='tutorial-handed-back']").count(), 0, 'handed back: ' + r.stop);
  assert.equal(r.built, true, r.stop);
  assert.deepEqual(p.errors, []);
});
// A step that needs a new Text (SessionsText) had the student rename one in use, then rename it back (2.8.6). And one
// that needs the same action in several events isn't a loop.
test('Guide me adds a new object rather than renaming one in use, and repeats an action without giving up', async () => {
  const files = withResetStep();
  const sol = region(files, 'sol-reset'), sc = sol.screens[0];
  sc.objects.push({ ...structuredClone(sc.objects.find((o) => o.name === 'TotalText')), id: 'sess', name: 'SessionsText' });
  const click = (id, target) => ({ id, else: false, conds: [{ type: 'onClicked', target }], actions: [], children: [] });
  const again = { type: 'setText', target: 'SessionsText', value: '"So far: {Minutes}"' };
  for (const e of sc.events) e.actions.push({ ...again });
  for (const k of ['Enter', 'Escape']) sc.events.push({ ...click('k' + k, ''), conds: [{ type: 'onKey', key: k }], actions: [{ ...again }] });
  files['app.json'] += '\n// region: sol-keys\n' + JSON.stringify(sol) + '\n// endregion\n';
  files['lesson.md'] = files['lesson.md'].replace('app.json#sol-reset', 'app.json#sol-keys')
    .replace(/event: \[\["when ResetButton is clicked", "Set variable Minutes to 0"\]\]/, 'event: [["when Key Escape is pressed", "Set SessionsText text"]]');
  const p = await atStep('practice-tracker', /^A Reset button/, [1366, 768], files);
  const names = () => p.evaluate(() => window.__app.S.project.screens[0].objects.map((o) => o.name));
  const before = await names();
  await p.click("[data-ab='tutorial-guide-me']");
  const r = await followRing(p, { maxMoves: 120 });
  assert.equal(await p.locator("[data-ab='tutorial-handed-back']").count(), 0, 'handed back: ' + r.stop);
  const after = await names();
  assert.deepEqual(before.filter((n) => !after.includes(n)), [], 'kept every object');
  assert.ok(after.includes('SessionsText'), after.join());
  assert.equal(r.built, true, r.stop);
  assert.deepEqual(p.errors, []);
});
