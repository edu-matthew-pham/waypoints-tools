// Shuffle, not, a control turned off, and Reset variables, in a real quiz (tests/fixtures/quiz.events.md): what the
// player shows, what the mouse and keys can do, and the "not" tick in the Events tab.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { page, openApp, close, loadProject, ROOT } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);

const read = readEventText(readFileSync(join(ROOT, 'tests/fixtures/quiz.events.md'), 'utf8'));
const ANSWERS = { closest: 'Mercury', largest: 'Jupiter', 'live on': 'Earth', red: 'Mars' };
const NAMES = Object.values(ANSWERS);

async function openQuiz() {
  const p = await page();
  await openApp(p);
  await loadProject(p, read.project);
  await p.click("[data-ab='tab:run']");
  const run = p.locator('.view-run .stage');
  const button = (name) => run.getByRole('button', { name, exact: true });
  const answer = async () => {
    const all = await run.innerText();
    return ANSWERS[Object.keys(ANSWERS).find((k) => new RegExp(`Which planet[^?]*${k}`).test(all))];
  };
  const drawn = () => p.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); })); // the stage draws once a frame
  const states = async () => { await drawn(); return Promise.all(NAMES.map((n) => button(n).isDisabled())); };
  return { p, run, button, answer, states, drawn };
}

test('the quiz text reads with nothing to fix', () => assert.deepEqual([read.errors, read.notes], [[], []]));

test('one answer each, no question twice, and New game starts again', async () => {
  const { p, run, button, answer, states, drawn } = await openQuiz();
  const asked = [];
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(await states(), [false, false, false, false]);
    assert.equal(await button('Next question').isDisabled(), true);
    const right = await answer();
    asked.push(right);
    await button(right).click();
    assert.deepEqual(await states(), [true, true, true, true], 'every answer is off after one click');
    await button(right).click({ force: true }); // a second click does nothing
    assert.match(await run.innerText(), new RegExp(`Score: ${i + 1}\\b`));
    if (!i) assert.equal(await button(right).evaluate((e) => getComputedStyle(e.closest('.w')).opacity), '0.5');
    await button('Next question').click();
    await drawn();
  }
  assert.deepEqual([...asked].sort(), [...NAMES].sort());
  assert.match(await run.innerText(), /Finished! You got 4\./);
  await button('New game').click();
  await drawn();
  assert.match(await run.innerText(), /Score: 0\b/);
  assert.deepEqual(await states(), [false, false, false, false]);
  assert.deepEqual(p.errors, []);
});

test('keys: a button turned off is skipped by Tab, and typing still works after', async () => {
  const { p, run, button, answer, drawn } = await openQuiz();
  await button(await answer()).focus();
  await p.keyboard.press('Enter'); // turns off the button that has the focus
  await drawn();
  assert.match(await run.innerText(), /Yes!/);
  assert.equal(await p.evaluate(() => document.activeElement === document.body), false, 'the app keeps the focus');
  for (let i = 0; i < 6; i++) {
    await p.keyboard.press('Tab');
    assert.equal(await p.evaluate(() => !!document.activeElement.disabled), false);
  }
  const box = run.locator('input').first();
  for (const [word, says] of [['comet', false], ['comet', true], ['moon', false]]) {
    await box.fill(word);
    await button('Add').click();
    await drawn();
    assert.equal((await run.innerText()).includes('Try a new word.'), says, word);
  }
  assert.deepEqual(p.errors, []);
});

test('the Not tick: turns a check round and back, and isn\'t offered on a trigger', async () => {
  const { p } = await openQuiz();
  await p.click("[data-ab='tab:events']");
  const saved = () => p.evaluate(() => JSON.stringify(window.__app.S.project.screens[0].events).match(/"not":true/g)?.length ?? 0);
  assert.equal(await saved(), 1);
  const check = p.locator("event-sheet [data-ab='item:listHas']").first();
  await check.click();
  const tick = p.locator("dialog[open] [data-ab='param:not']");
  assert.equal(await tick.isChecked(), true);
  await tick.uncheck();
  await p.click("dialog[open] [data-ab='done']");
  assert.equal(await saved(), 0);
  await p.locator("event-sheet [data-ab='item:onClicked']").first().click();
  assert.equal(await tick.count(), 0);
  assert.deepEqual(p.errors, []);
});
