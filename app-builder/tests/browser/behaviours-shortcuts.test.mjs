// Counts down, One chosen, Moves with keys and Stays inside in a real browser: added in Design, used by mouse, finger and
// keyboard in Run, and opened up with Show the events.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

test.after(close);
const made = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };
const QUIZ = made(readFileSync(new URL('../fixtures/behaviours-quiz.md', import.meta.url), 'utf8'));
const small = (objects, events = '') => made(`# App A\n- size: phone\n# Screen Home\n${objects}\n\n${events}\n`);

async function running(project, opts) {
  const p = await page(opts);
  await openApp(p);
  await loadProject(p, project);
  await p.click("[data-ab='tab:run']");
  await p.waitForSelector('.view-run .stage .w');
  const stage = p.locator('.view-run .stage'), thing = (name, n = 0) => stage.locator(`[data-ab='widget:${name}']`).nth(n);
  const at = (name) => thing(name).evaluate((e) => [parseFloat(e.style.left), parseFloat(e.style.top)]);
  return { p, stage, thing, at, says: async (n) => { await p.waitForTimeout(80); return thing(n).textContent(); }, // the next frame draws it
    done: async () => { assert.deepEqual(p.errors, []); await p.context().close(); } };
}

test('the quiz: choose, change your mind, check, and the next question starts clear', async () => {
  const r = await running(QUIZ), marked = async () => { await r.p.waitForTimeout(80); return r.stage.locator('.chosen').allTextContents(); };
  await r.thing('Check').click(); assert.equal(await r.says('Says'), 'Choose an answer first.');
  await r.thing('Answer', 1).click(); assert.deepEqual(await marked(), ['Lima']);
  await r.thing('Answer', 0).click(); assert.deepEqual(await marked(), ['Tokyo']);
  assert.equal(await r.thing('Answer', 0).locator('button').getAttribute('aria-pressed'), 'true');
  assert.equal(await r.thing('Answer', 1).locator('button').getAttribute('aria-pressed'), 'false');
  await r.thing('Check').click();
  assert.equal(await r.says('Says'), 'Yes, Tokyo!'); assert.deepEqual(await marked(), []);
  const before = Number(await r.says('Timer')); await r.p.waitForTimeout(1200);
  assert.ok(Number(await r.says('Timer')) < before);
  await r.done();
});

test('keyboard: a box or picture that can be chosen is a stop for Tab, and Enter or Space chooses it once', async () => {
  const r = await running(small('- Pic: image; x: 40; y: 40; width: 80; height: 80; picture: Pictures.star\n  - behaviour OneChosen\n  - copy; x: 160; y: 40\n- Count: text "0"; x: 40; y: 200', '## Pic clicked\n- Count.text = "{Count.text}1"'));
  await r.stage.focus(); await r.p.keyboard.press('Tab');
  assert.equal(await r.p.evaluate(() => document.activeElement.getAttribute('role') + ' ' + document.activeElement.getAttribute('aria-label')), 'button Pic');
  await r.p.keyboard.press('Enter');
  await r.p.keyboard.press('Tab'); await r.p.keyboard.press('Space'); await r.p.waitForTimeout(60);
  assert.deepEqual([await r.thing('Pic', 0).getAttribute('aria-pressed'), await r.thing('Pic', 1).getAttribute('aria-pressed'), await r.says('Count')], ['false', 'true', '011']);
  await r.done();
});

test('the arrow keys move it, it stays in its box, and there are no arrows to press with a mouse', async () => {
  const r = await running(QUIZ);
  await r.thing('Play').click(); await r.thing('Player').waitFor();
  assert.equal(await r.p.locator('.view-run .touch-arrows').isVisible(), false);
  assert.equal(await r.p.locator('.view-run .kb-hint').evaluate((e) => e.hidden), false);
  await r.stage.focus();
  const [x] = await r.at('Player');
  await r.p.keyboard.down('ArrowRight'); await r.p.waitForTimeout(300); await r.p.keyboard.up('ArrowRight');
  const [now] = await r.at('Player'); assert.ok(now > x + 30 && now < x + 140, `${x} ${now}`);
  await r.p.waitForTimeout(150); assert.equal((await r.at('Player'))[0], now);
  await r.p.keyboard.down('a'); await r.p.keyboard.down('ArrowDown'); await r.p.waitForTimeout(3200); await r.p.keyboard.up('a'); await r.p.keyboard.up('ArrowDown');
  assert.deepEqual(await r.at('Player'), [24, 452]);
  await r.done();
});

test('a finger: hold an arrow to move, two at once, and it stops when the finger lifts', async () => {
  const r = await running(QUIZ, { view: [390, 780], touch: true });
  await r.thing('Play').tap();
  const pad = r.p.locator('.view-run .touch-arrows'), mid = async (w) => { const b = await pad.locator(`[data-ab='arrow:${w}']`).boundingBox(); assert.ok(b.width >= 44 && b.height >= 44); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  await pad.locator('button').first().scrollIntoViewIfNeeded();
  assert.equal(await pad.locator('button').count(), 4);
  assert.equal(await r.p.locator('.view-run .kb-hint').isVisible(), false);
  const cdp = await r.p.context().newCDPSession(r.p), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const [x, y] = await r.at('Player'), right = { ...await mid('right'), id: 1 }, up = { ...await mid('up'), id: 2 };
  await touch('touchStart', [right]); await touch('touchStart', [right, up]); await r.p.waitForTimeout(300); await touch('touchEnd', []);
  const [x2, y2] = await r.at('Player'); assert.ok(x2 > x + 20 && y2 < y - 20, `${[x, y]} ${[x2, y2]}`);
  await r.p.waitForTimeout(200); assert.deepEqual(await r.at('Player'), [x2, y2]);
  await pad.locator("[data-ab='arrow:left']").evaluate((b) => b.click()); await r.p.waitForTimeout(300); // a switch or a screen reader
  assert.ok((await r.at('Player'))[0] < x2);
  await r.done();
});

test('Design: add them, set them, and only suitable ones are offered', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, small('- Pic: image; x: 40; y: 40\n- Pen: box; x: 40; y: 300\n- T: text "Time"; x: 40; y: 500'));
  await p.click("[data-ab='tab:design']");
  const got = (n) => p.evaluate((i) => window.__app.S.project.screens[0].objects[i].behaviours, n);
  await p.click(".view-design [data-ab='widget:T']");
  await p.click("[data-ab='add-behaviour']"); await p.click("[data-ab='behaviour:countsDown']");
  const from = p.locator("[data-ab='behaviour-countsDown:from']");
  await from.fill('45'); await from.press('Tab'); assert.equal((await got(2))[0].from, 45);
  await from.fill('99999'); await from.press('Tab'); assert.equal((await got(2))[0].from, 3600);
  await from.fill(''); await from.press('Tab'); assert.equal((await got(2))[0].from, 30);
  await p.click(".view-design [data-ab='widget:Pic']");
  await p.click("[data-ab='add-behaviour']");
  assert.deepEqual(await p.locator('.es-dlg .es-entry').evaluateAll((all) => all.map((b) => b.dataset.ab.split(':')[1])), ['draggable', 'oneChosen', 'movesWithKeys', 'staysInside']);
  await p.click("[data-ab='behaviour:staysInside']");
  const within = p.locator("[data-ab='behaviour-staysInside:within']");
  assert.deepEqual(await within.locator('option').allTextContents(), ['The screen', 'Pen', 'T']);
  await within.selectOption('Pen'); assert.deepEqual(await got(0), [{ id: 'staysInside', within: 'Pen' }]);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Show the events: only for a shortcut, and the behaviour stays', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, small('- T: text "Time"; x: 40; y: 40\n  - behaviour CountsDown; from: 5\n- Pic: image; x: 40; y: 200\n  - behaviour Draggable'));
  await p.click("[data-ab='tab:design']");
  await p.click(".view-design [data-ab='widget:Pic']");
  assert.equal(await p.locator("[data-ab^='show-events']").count(), 0);
  await p.click(".view-design [data-ab='widget:T']");
  await p.click("[data-ab='show-events:countsDown']");
  assert.match(await p.locator("[data-ab='behaviour-events']").innerText(), /## Every 1 seconds\s+### T\.secondsRemaining > 0/);
  assert.equal(await p.locator("[data-ab='copy-events']").count(), 1);
  await p.click(".es-dlg [data-ab='close']");
  assert.equal(await p.evaluate(() => window.__app.S.project.screens[0].objects[0].behaviours.length), 1);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
