// Counts down, One chosen, Moves with keys and Stays inside in a real browser: added in Design, used by mouse, finger and
// keyboard in Run, and opened up with Show the events.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, loadProject, close, touchHere } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

test.after(close);
const made = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };
const QUIZ = made(readFileSync(new URL('../fixtures/behaviours-quiz.md', import.meta.url), 'utf8'));
const ROOM = made(readFileSync(new URL('../fixtures/behaviours-room.md', import.meta.url), 'utf8'));
const PLANNER = made(readFileSync(new URL('../fixtures/behaviours-planner.md', import.meta.url), 'utf8'));
const CARDS = made(readFileSync(new URL('../fixtures/behaviours-flashcards.md', import.meta.url), 'utf8'));
const SIDED = made(readFileSync(new URL('../fixtures/behaviours-cards.md', import.meta.url), 'utf8'));
const small = (objects, events = '') => made(`# App A\n- size: phone\n# Screen Home\n${objects}\n\n${events}\n`);

async function running(project, opts) {
  const p = await page(opts);
  await openApp(p);
  await loadProject(p, project);
  await p.click("[data-ab='tab:run']");
  await p.waitForSelector('.view-run .stage .w');
  const stage = p.locator('.view-run .stage'), thing = (name, n = 0) => stage.locator(`[data-ab='widget:${name}']`).nth(n);
  const at = (name, n = 0) => thing(name, n).evaluate((e) => [parseFloat(e.style.left), parseFloat(e.style.top)]);
  return { p, stage, thing, at, says: async (n) => { await p.waitForTimeout(80); return thing(n).textContent(); }, // the next frame draws it
    done: async () => { assert.deepEqual(p.errors, []); await p.context().close(); } };
}

test('the quiz: choose, change your mind, check, and the next question starts clear', async () => {
  const r = await running(QUIZ), marked = async () => { await r.p.waitForTimeout(80); return r.stage.locator('.chosen').allTextContents(); };
  await r.thing('Check').click(); assert.equal(await r.says('Says'), 'Choose an answer first.');
  const names = ['Tokyo', 'Lima', 'Nairobi'], ask = await r.says('Ask'); // the questions come in a random order
  const right = ['Japan', 'Peru', 'Kenya'].findIndex((c) => ask.includes(c)), wrong = (right + 1) % 3;
  await r.thing('Answer', wrong).click(); assert.deepEqual(await marked(), [names[wrong]]);
  await r.thing('Answer', right).click(); assert.deepEqual(await marked(), [names[right]]);
  assert.equal(await r.thing('Answer', right).locator('button').getAttribute('aria-pressed'), 'true');
  assert.equal(await r.thing('Answer', wrong).locator('button').getAttribute('aria-pressed'), 'false');
  await r.thing('Check').click();
  assert.equal(await r.says('Says'), `Yes, ${names[right]}!`); assert.deepEqual(await marked(), []); assert.notEqual(await r.says('Ask'), ask);
  const before = Number(await r.says('Timer')); await r.p.waitForTimeout(1200);
  assert.ok(Number(await r.says('Timer')) < before);
  await r.done();
});

test('buttons to choose from look different from a button that does something, in Design and in Run', async () => {
  const r = await running(QUIZ), colour = (view, name, n = 0) => r.p.locator(`${view} [data-ab='widget:${name}'] button`).nth(n).evaluate((b) => getComputedStyle(b).backgroundColor);
  const seen = async (view) => { const [one, two, check] = [await colour(view, 'Answer'), await colour(view, 'Answer', 1), await colour(view, 'Check')]; assert.equal(one, two); assert.notEqual(one, check); };
  await seen('.view-run');
  await r.p.click("[data-ab='tab:design']"); await seen('.view-design');
  await r.done();
});

test('buttons with a colour of their own stay readable, chosen or not, and keep the outline when chosen', async () => {
  const set = '; width: 200; height: 50\n  - behaviour OneChosen; firstChosen: yes';
  const r = await running(small(`- Dark: button "Dark"; colour: "#14532d"; x: 24; y: 40${set}\n- Pale: button "Pale"; colour: "gold"; x: 24; y: 120${set}\n- Go: button "Go"; colour: "#fde68a"; x: 24; y: 200`));
  const style = (n) => r.thing(n).locator('button').evaluate((b) => getComputedStyle(b).color);
  assert.deepEqual([await style('Dark'), await style('Pale'), await style('Go')], ['rgb(255, 255, 255)', 'rgb(28, 35, 51)', 'rgb(28, 35, 51)']);
  assert.equal(await r.thing('Dark').evaluate((w) => getComputedStyle(w).outlineStyle), 'solid');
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

test('the arrow keys move the chosen one, it and it stays in its box', async () => {
  const r = await running(ROOM);
  await r.thing('Desk').waitFor();
  assert.equal(await r.p.locator('.view-run .kb-hint').evaluate((e) => e.hidden), false);
  await r.thing('Desk', 1).click();
  const first = await r.at('Desk'), [x] = await r.at('Desk', 1);
  await r.p.keyboard.down('ArrowLeft'); await r.p.waitForTimeout(400); await r.p.keyboard.up('ArrowLeft');
  const [now] = await r.at('Desk', 1); assert.ok(now < x - (process.env.BROWSER ? 5 : 20) /* a busy machine draws fewer frames */ && now > x - 110, `${x} ${now}`);
  await r.p.waitForTimeout(150); assert.equal((await r.at('Desk', 1))[0], now);
  await r.p.keyboard.down('d'); await r.p.keyboard.down('ArrowDown'); await r.p.waitForTimeout(4600); await r.p.keyboard.up('d'); await r.p.keyboard.up('ArrowDown');
  assert.deepEqual(await r.at('Desk', 1), [256, 408]);
  assert.deepEqual(await r.at('Desk'), first);
  await r.thing('Reset').click(); await r.p.waitForTimeout(80); assert.deepEqual(await r.at('Desk', 1), [236, 130]);
  await r.done();
});

test('a computer: the arrows on the screen and the keys work together, and a key lights up its arrow', async () => {
  const r = await running(ROOM), arrow = (w) => r.p.locator(`.view-run [data-ab='arrow:${w}']`), lit = async () => { await r.p.waitForTimeout(40); return r.p.locator('.view-run .screen-arrows .on').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')).sort()); };
  const [x, y] = await r.at('Desk'), b = await arrow('right').boundingBox();
  await r.p.mouse.move(b.x + 20, b.y + 26); await r.p.mouse.down(); await r.p.keyboard.down('s'); // no need to click the app first
  assert.deepEqual(await lit(), ['Down', 'Right']); await r.p.waitForTimeout(300);
  const [x2, y2] = await r.at('Desk'); assert.ok(x2 > x + 10 && y2 > y + 10, `${[x, y]} ${[x2, y2]}`);
  await r.p.keyboard.down('d'); await r.p.mouse.up(); await r.p.keyboard.up('d'); await r.p.keyboard.up('s');
  assert.deepEqual(await lit(), []); const end = await r.at('Desk'); await r.p.waitForTimeout(150); assert.deepEqual(await r.at('Desk'), end);
  await r.done();
});

test('a finger: hold an arrow to move, slide to the next, two at once, and it stops when the finger lifts', touchHere, async () => {
  const r = await running(ROOM, { view: [390, 780], touch: true });
  await r.thing('Desk', 2).tap();
  const at = () => r.at('Desk', 2);
  const pad = r.p.locator('.view-run .screen-arrows'), box = (w) => pad.locator(`[data-ab='arrow:${w}']`).boundingBox();
  const mid = async (w) => { const b = await box(w); assert.ok(b.width >= 44 && b.height >= 44); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  await pad.locator('button').first().scrollIntoViewIfNeeded();
  assert.equal(await pad.locator('button').count(), 4);
  assert.equal(await r.p.locator('.view-run .kb-hint').isVisible(), false);
  const right = { ...await mid('right'), id: 1 }, up = { ...await mid('up'), id: 2 }, left = await mid('left'), down = await mid('down');
  assert.ok(up.x === down.x && left.y === right.y && left.x < up.x && up.x < right.x && up.y < left.y && left.y < down.y); // a cross
  const cdp = await r.p.context().newCDPSession(r.p), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const [x, y] = await at();
  await touch('touchStart', [right]); await touch('touchStart', [right, up]); await r.p.waitForTimeout(400); await touch('touchEnd', []);
  const [x2, y2] = await at(); assert.ok(x2 > x + 15 && y2 < y - 15, `${[x, y]} ${[x2, y2]}`);
  await r.p.waitForTimeout(200); assert.deepEqual(await at(), [x2, y2]);
  const lit = async () => { await r.p.waitForTimeout(60); return pad.locator('button.on').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label'))); };
  await touch('touchStart', [right]); assert.deepEqual(await lit(), ['Right']);
  await touch('touchMove', [{ x: right.x, y: up.y, id: 1 }]); assert.deepEqual((await lit()).sort(), ['Right', 'Up']);
  await touch('touchMove', [{ x: up.x, y: up.y, id: 1 }]); assert.deepEqual(await lit(), ['Up']);
  await touch('touchMove', [{ x: up.x, y: right.y, id: 1 }]); assert.deepEqual(await lit(), []);
  await touch('touchEnd', []);
  const [x3] = await at();
  await pad.locator("[data-ab='arrow:left']").evaluate((b) => b.click()); await r.p.waitForTimeout(300); // a switch or a screen reader
  assert.ok((await at())[0] < x3);
  await r.done();
});

test('the planner: keys and dragging land on the same squares, and Design draws them', async () => {
  const r = await running(PLANNER), says = () => r.says('Says');
  await r.thing('Task').click(); await r.p.keyboard.press('ArrowUp'); await r.p.keyboard.press('d'); // a tap picks it up, and the keys take over
  assert.equal(await says(), 'Maths: Friday at lunch');
  const from = await r.thing('Task', 1).boundingBox(), week = await r.thing('Week').boundingBox(), k = week.width / 294;
  await r.p.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await r.p.mouse.down();
  await r.p.mouse.move(week.x + 230 * k, week.y + 70 * k, { steps: 6 }); await r.p.mouse.up();
  assert.equal(await says(), 'English: Tuesday after school');
  await r.p.waitForTimeout(250); { const i = await r.p.evaluate(() => [...document.querySelectorAll('.view-run .w-button.chosen')].map((e) => [parseFloat(e.style.left), parseFloat(e.style.top)])); assert.deepEqual(i, [[272, 143]]); }
  await r.stage.locator("[data-ab='widget:Task']", { hasText: 'Science' }).click(); await r.p.locator(".view-run [data-ab='arrow:up']").click();
  assert.equal(await says(), 'Science: Friday after school');
  await r.p.click("[data-ab='tab:design']");
  const lines = r.p.locator('.view-design .snap-lines'); assert.equal(await lines.isVisible(), false);
  await r.p.click(".view-design [data-ab='widget:Task']"); await lines.waitFor();
  const [a, b] = [await lines.boundingBox(), await r.p.locator(".view-design [data-ab='widget:Week']").boundingBox()];
  for (const side of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(a[side] - b[side]) < 2.5, `${side} ${a[side]} ${b[side]}`);
  await r.done();
});

test('flashcards: a tap or Enter turns one over and says it, each has its own back, and the text on it fits', async () => {
  const r = await running(CARDS), card = (n) => r.thing('Card', n).locator('button'), said = () => r.p.locator(".view-run [data-ab='flip-says']").textContent();
  assert.deepEqual([await r.says('Card'), await r.thing('Card', 1).textContent()], ['le chat', 'le chien']);
  await card(1).click(); await r.p.waitForTimeout(80);
  assert.deepEqual([await card(0).textContent(), await card(1).textContent(), await r.says('Says'), await said()], ['le chat', 'the dog', 'le chien means the dog.', 'Back: the dog']);
  assert.equal(await card(1).getAttribute('aria-pressed'), null);
  await card(1).press('Enter'); await r.p.waitForTimeout(80);
  assert.deepEqual([await card(1).textContent(), await said()], ['le chien', 'Front: le chien']);
  await card(4).click(); await r.thing('TurnBack').click(); await r.p.waitForTimeout(80);
  assert.equal(await r.stage.locator('.flipped').count(), 0);
  await r.done();
});

test('flips: a Text is a button to the keyboard, less motion means no turning, and a dragged card turns too', async () => {
  const r = await running(small('- T: text "2 + 2"; Flips.back: "4"; x: 24; y: 40\n  - behaviour Flips\n- D: button "Cat"; Flips.back: "Chat"; colour: "#14532d"; x: 24; y: 200; width: 120; height: 60\n  - behaviour Flips\n  - behaviour Draggable'));
  await r.p.emulateMedia({ reducedMotion: 'reduce' });
  const t = r.thing('T'); assert.deepEqual([await t.getAttribute('role'), await t.getAttribute('tabindex')], ['button', '0']);
  await t.focus(); await t.press('Space'); assert.equal(await r.says('T'), '4');
  assert.equal(await t.evaluate((e) => e.getAnimations({ subtree: true }).map((a) => a.constructor.name).join()), '');
  await r.thing('D').click(); assert.equal(await r.says('D'), 'Chat');
  await r.done();
});

test('cards that hold anything: a tap or its button turns one, a right answer turns another, and the focus stays on the card', async () => {
  const r = await running(SIDED), seen = (n) => r.thing(n).isVisible(), said = () => r.p.locator(".view-run [data-ab='flip-says']").textContent();
  const focused = () => r.p.evaluate(() => document.activeElement.dataset.ab);
  assert.deepEqual([await seen('Photo'), await seen('French'), await r.p.locator('.view-run .turn-btn').count()], [true, false, 1]);
  await r.thing('Photo').click(); await r.p.waitForTimeout(80); assert.deepEqual([await seen('Photo'), await seen('French')], [false, true]);
  await r.p.locator('.view-run .turn-btn').press('Enter'); await r.p.waitForTimeout(80);
  assert.deepEqual([await seen('Photo'), await said()], [true, 'Front: A heart. What is this in French?']);
  await r.thing('Sentence').click(); assert.equal(await seen('Sentence'), true); // only events turn this one
  await r.thing('Word').locator('input').fill('chien'); await r.thing('CheckWord').click(); assert.equal(await r.says('Hint'), 'Not yet. It starts with ch.');
  await r.thing('Word').locator('input').fill('Chat'); await r.thing('CheckWord').locator('button').press('Enter'); await r.p.waitForTimeout(80);
  assert.deepEqual([await seen('Word'), await focused(), await said()], [false, 'widget:Missing', 'Back: Le chat dort. Yes, chat!. Try it again']);
  await r.p.keyboard.press('Tab'); assert.equal(await r.p.evaluate(() => document.activeElement.textContent), 'Try it again');
  await r.thing('Choice', 1).click(); await r.thing('CheckPick').click(); assert.equal(await r.says('Reason'), 'Yes! La maison is the house.');
  await r.done();
});

test('Design: choose which side a thing shows on, see either side, and what you add goes on the side you see', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, SIDED);
  await p.click("[data-ab='tab:design']");
  const seen = (n) => p.locator(`.view-design [data-ab='widget:${n}']`).isVisible(), side = () => p.evaluate(() => window.__app.S.project.screens[0].objects.map((o) => [o.name, o.instances[0].side]).filter(([n]) => n === 'Look' || n.startsWith('Text')));
  await p.click(".view-design [data-ab='widget:Look']");
  await p.selectOption("[data-ab='prop:side']", 'back');
  assert.deepEqual([await seen('Look'), await seen('French'), await seen('Photo'), await side()], [true, true, false, [['Look', 'back']]]);
  await p.click("[data-ab='side-slot:Picture:front']"); assert.deepEqual([await seen('Look'), await seen('Photo')], [false, true]);
  await p.click("[data-ab='see-side']"); assert.equal(await seen('Look'), true);
  await p.uncheck("[data-ab='behaviour-flips:onTap']"); assert.equal(await p.evaluate(() => window.__app.S.project.screens[0].objects[0].behaviours[0].onTap), false);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Design: Duplicate copies a card with what’s in it, and each copy turns on its own', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, small('- Card: container; x: 24; y: 24; width: 200; height: 120\n  - behaviour Flips\n- Ask: text "chat"; width: 90; height: 30; in: Card\n- Tell: text "cat"; width: 90; height: 30; in: Card; side: back'));
  await p.click("[data-ab='tab:design']");
  await p.click(".view-design [data-ab='widget:Card'] .cnt", { position: { x: 180, y: 100 } });
  await p.click("[data-ab='duplicate']");
  assert.equal(await p.locator(".view-design [data-ab='widget:Card'] [data-ab='widget:Ask']").count(), 2);
  await p.click("[data-ab='tab:run']");
  await p.locator(".view-run [data-ab='widget:Ask']").nth(1).click(); await p.waitForTimeout(80);
  const shown = (n) => p.locator(`.view-run [data-ab='widget:${n}']`).evaluateAll((all) => all.map((e) => e.offsetParent !== null));
  assert.deepEqual([await shown('Ask'), await shown('Tell')], [[true, false], [false, true]]);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Design: a flashcard’s back is typed on each copy, and stays with it', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, small('- Card: button "Cat"; x: 24; y: 40; width: 120; height: 60\n  - copy "Dog"; x: 24; y: 200'));
  await p.click("[data-ab='tab:design']");
  const cards = p.locator(".view-design [data-ab='widget:Card']"), back = p.locator("[data-ab='behaviour-flips:back']");
  await cards.nth(0).click(); await p.click("[data-ab='add-behaviour']"); await p.click("[data-ab='behaviour:flips']");
  await back.fill('Chat'); await back.press('Tab');
  await cards.nth(1).click(); assert.equal(await back.inputValue(), ''); await back.fill('Chien'); await back.press('Tab');
  await cards.nth(0).click(); assert.equal(await back.inputValue(), 'Chat');
  assert.deepEqual(await p.evaluate(() => window.__app.S.project.screens[0].objects[0].instances.map((i) => i['Flips.back'])), ['Chat', 'Chien']);
  await p.click("[data-ab='show-events:flips']");
  assert.match(await p.locator("[data-ab='behaviour-events']").innerText(), /### Card\.flipped == false\s+- Card\.text = Card\.back/);
  assert.deepEqual(p.errors, []);
  await p.context().close();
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
  assert.deepEqual(await p.locator('.es-dlg .es-entry').evaluateAll((all) => all.map((b) => b.dataset.ab.split(':')[1])), ['draggable', 'oneChosen', 'movesWithKeys', 'staysInside', 'snapsToGrid']);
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
