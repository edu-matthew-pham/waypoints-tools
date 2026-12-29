// Plan it first (2.65.0): plan with an AI, see it drawn, make real screens, add the logic, and check the app against the plan.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, clickTop } from './helpers.mjs';

after(close);
const tab = (p, name) => p.click(`[data-ab="tab:${name}"]`);
const ab = (n) => `[data-ab="${n}"]`;
const mockup = (f) => readFileSync(new URL('../../plans/design-first-mockup/' + f, import.meta.url), 'utf8');
const PLAN = mockup('page.html').split('const START=`')[1].split('`;')[0].replace('## Screen', '## What it does for you\n- Total minutes: adds up the songs. 4 and 3 is 7\n## Screen');
const WHOLE = PLAN.replace('goes to Set list\n', 'goes to Set list\n- Button New rehearsal: goes to New rehearsal\n').replace('## Screen Set list', '## Screen New rehearsal\n- Box Day\n- Box Place\n- Button Save rehearsal: saves to rehearsals, goes to Rehearsals\n\n## Screen Set list');

test('from an idea to a checked app, a plan at a time', async () => {
  const p = await page({ view: [1300, 860] });
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const clip = () => p.evaluate(() => navigator.clipboard.readText()), read = async (text) => { await p.fill(ab('paste-text'), text); await p.click(ab('paste-read')); };
  await openApp(p); await clickTop(p, 'ai-create');
  await p.fill(ab('ai-goal'), 'Songs for each band rehearsal'); await p.click(ab('idea:device:phone')); await p.click(ab('ai-copy-plan'));
  const asked = await clip();
  assert.match(asked, /Songs for each band rehearsal/); assert.match(asked, /Phone size/); assert.doesNotMatch(asked, /event text/i);

  await p.click(ab('ai-tab-paste')); await read('Here you go!\n\n```text\n' + PLAN + '```\nWhat would you change?');
  assert.equal(await p.locator('.plan-screen').count(), 3); assert.match(await p.innerText(ab('plan-gaps')), /no way to add to rehearsals/);
  await p.click(ab('paste-copy-errors')); assert.match(await clip(), /no way to add to rehearsals/);
  await read(WHOLE);
  assert.equal(await p.locator('.plan-screen').count(), 4); assert.equal(await p.locator(ab('plan-gaps')).count(), 0); assert.equal(await p.isVisible(ab('paste-copy-errors')), false);
  assert.match(await p.innerText(ab('plan-does')), /Total minutes: adds up the songs/);
  await p.click(`${ab('plan-screen:Rehearsals')} button`); assert.match(await p.getAttribute(ab('plan-screen:Set list'), 'class'), /lit/);
  await p.click(ab('plan-show:saved')); assert.match(await p.innerText('.plan-saved'), /Save song, on Add a song/);

  // real screens, on the Map, with what's next
  assert.equal(await p.innerText(ab('paste-make')), 'Make these screens'); await p.click(ab('paste-make'));
  await p.waitForSelector(ab('map-plan')); assert.equal(await p.locator('.map-card').count(), 4);
  await p.click(ab('map-plan-left')); assert.match(await p.innerText(ab('map-plan')), /Save song, on Add a song: saves to songs/);
  await tab(p, 'run'); await p.locator('.run-area .stage').getByText('Tue 9 Feb').click();
  await p.locator('.run-area .stage').getByText('River Road').waitFor(); assert.equal(await p.locator('.run-area .stage').getByText('Remove', { exact: true }).count(), 2);

  // the logic: the plan and the app go together, and a reply that forgets part of the plan says so
  await tab(p, 'map'); await p.click(ab('map-plan-logic')); await p.click(ab('ai-copy-prompt'));
  const logic = await clip(); assert.match(logic, /Add the logic\./); assert.match(logic, /# Plan Set lists/); assert.match(logic, /# App Set lists/);
  await p.click(ab('ai-tab-paste')); await read(mockup('first-reply.md'));
  assert.match(await p.innerText(ab('plan-check')), /^2 of the/); assert.equal(await p.innerText(ab('paste-make')), 'Make it anyway');
  await p.click(ab('paste-copy-errors')); assert.match(await clip(), /The key of songs/);
  await read(mockup('second-reply.md'));
  assert.match(await p.innerText(ab('plan-check')), /Everything in your plan is there/); await p.click(ab('paste-make'));
  await tab(p, 'map'); assert.equal(await p.locator('.map-card').count(), 4); assert.equal(await p.locator(ab('map-plan')).count(), 0);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('the plan can be forgotten, just build it is still there, and a sketch fits a phone', async () => {
  const p = await page({ view: [390, 800] });
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await openApp(p); await clickTop(p, 'ai-create');
  await p.fill(ab('ai-goal'), 'A counter'); await p.click(ab('ai-copy-prompt'));
  const said = await p.evaluate(() => navigator.clipboard.readText()); assert.match(said, /A counter/); assert.match(said, /event text/i);
  await p.click(ab('ai-tab-paste')); await p.fill(ab('paste-text'), WHOLE); await p.click(ab('paste-read'));
  assert.ok(await p.evaluate(() => { const d = document.querySelector('.es-dlg'); return d.getBoundingClientRect().right <= innerWidth && d.querySelector('.dlg-body').scrollWidth <= d.querySelector('.dlg-body').clientWidth; }));
  await p.click(ab('paste-make')); await p.waitForSelector(ab('map-plan')); await p.click(ab('map-plan-done'));
  assert.equal(await p.locator(ab('map-plan')).count(), 0);
  await clickTop(p, 'ai-create'); assert.equal(await p.isVisible(ab('ai-mode-logic')), false); assert.equal(await p.isVisible(ab('ai-copy-plan')), true);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('the plan says how people will use it: seen in the sketch, played on the starter screens, and tried in the finished app', async () => {
  const p = await page({ view: [1300, 860] });
  const read = async (text) => { await p.fill(ab('paste-text'), text); await p.click(ab('paste-read')); };
  const uses = (last) => `\n## How people use it\n- Add a song\n  - Tap Tue 9 Feb\n  - Press Add a song\n  - Type Night Owl in Song\n  - ${last}\n`;
  await openApp(p); await clickTop(p, 'ai-create'); await p.click(ab('ai-tab-paste'));
  await read(WHOLE + uses('Press Print')); assert.match(await p.innerText(ab('plan-gaps')), /“Add a song” gets stuck at “Press Print”/);
  await read(WHOLE + uses('Press Save song')); assert.equal(await p.locator(ab('plan-gaps')).count(), 0);
  await p.click(ab('plan-show:uses')); assert.equal(await p.locator('.plan-uses li').count(), 4); assert.equal(await p.isVisible('.plan-scroll'), false);
  await p.click(ab('paste-make')); await p.click(ab('map-plan-watch'));
  assert.match(await p.innerText(ab('howto-check')), /Works in your app/); await p.click(ab('howto-play'));
  await p.locator(ab('howto-caption')).getByText('Type Night Owl in Song.').waitFor({ timeout: 25000 });
  await p.waitForFunction(() => [...document.querySelectorAll('.howto-frame input')].some((i) => i.value === 'Night Owl'), null, { timeout: 15000 });
  await p.click(ab('howto-play')); // Stop

  await tab(p, 'map'); await p.click(ab('map-plan-logic')); await p.click(ab('ai-tab-paste'));
  await read(mockup('second-reply.md').replace('button "Add a song"', 'button "New"')); assert.match(await p.innerText(ab('plan-check')), /“Add a song” stops at “Press Add a song”: there’s no Add a song on Set list/);
  await read(mockup('second-reply.md')); assert.match(await p.innerText(ab('plan-check')), /Everything in your plan is there/);
  await p.click(ab('paste-make')); await tab(p, 'howto');
  assert.match(await p.inputValue(ab('howto-script')), /- Type "Night Owl" in TitleInput/); assert.match(await p.innerText(ab('howto-check')), /Works in your app/);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('the logic, one job at a time: ask for a part, see that it is in, then the next', async () => {
  const p = await page({ view: [1300, 860] });
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const clip = () => p.evaluate(() => navigator.clipboard.readText()), read = async (text) => { await p.fill(ab('paste-text'), text); await p.click(ab('paste-read')); };
  await openApp(p); await clickTop(p, 'ai-create'); await p.click(ab('ai-tab-paste'));
  await read(WHOLE + '\n## How people use it\n- Add a song\n  - Tap Tue 9 Feb\n  - Press Add a song\n  - Type Night Owl in Song\n  - Press Save song\n- Take a song out\n  - Tap Tue 9 Feb\n  - Press Remove on River Road\n');
  await p.click(ab('paste-make')); assert.equal(await p.innerText(ab('map-plan-logic')), 'Next: Add a song'); await p.click(ab('map-plan-logic'));
  await p.click(ab('ai-copy-prompt')); const said = await clip(); assert.match(said, /one part of the plan: Add a song/); assert.match(said, /next: Take a song out/);
  const text = said.slice(said.indexOf('# App Set lists')).split('```')[0], added = text.replace('## SaveSongButton clicked\n', '## SaveSongButton clicked\n- Add row to songs: title = SongInput.text\n');
  await p.click(ab('ai-tab-paste')); await read(text); assert.match(await p.innerText(ab('plan-check')), /“Add a song” isn’t right yet/); assert.equal(await p.innerText(ab('paste-make')), 'Make it anyway');
  await read(added); assert.match(await p.innerText(ab('plan-check')), /can be done from start to finish/); assert.match(await p.innerText(ab('plan-later')), /Take a song out/);
  await p.click(ab('paste-make')); assert.equal(await p.innerText(ab('map-plan-logic')), 'Next: Take a song out');
  await p.click(ab('map-plan-logic')); assert.equal(await p.locator(ab('ai-piece:Add a song')).count(), 0); assert.equal(await p.getAttribute(ab('ai-piece:Take a song out'), 'aria-pressed'), 'true');
  await p.click(ab('ai-piece:all')); await p.click(ab('ai-copy-prompt')); assert.match(await clip(), /Make everything in the plan work/);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
