// The Draggable behaviour in a real browser: adding it in Design, then a mouse, a finger, taps and the keyboard in Run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, loadProject, close, touchHere } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

test.after(close);
const SORT = readFileSync(new URL('../fixtures/sort-the-animals.md', import.meta.url), 'utf8');
const made = (text) => { const r = readEventText(text); assert.deepEqual(r.errors, []); return r.project; };
const small = (objects, events = '') => made(`# App A\n- size: phone\n# Screen Home\n${objects}\n\n${events}\n`);

// the running app: open it, and find things in it by their words
async function running(project, opts) {
  const p = await page(opts);
  await openApp(p);
  await loadProject(p, project);
  await p.click("[data-ab='tab:run']");
  await p.waitForSelector('.view-run .stage .w');
  await p.evaluate(() => { document.activeElement?.blur(); });
  const stage = p.locator('.view-run .stage');
  const thing = (name, n = 0) => stage.locator(`[data-ab='widget:${name}']`).nth(n);
  const card = (words) => stage.locator("[data-ab='widget:Card']", { hasText: words });
  const mid = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const drag = async (from, to, { steps = 8 } = {}) => { const a = await mid(from), b = Array.isArray(to) ? to : await mid(to); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...b, { steps }); await p.mouse.up(); await p.waitForTimeout(260); };
  const inside = (words, n) => p.evaluate(([w, i]) => { const c = [...document.querySelectorAll(".view-run [data-ab='widget:Card']")].find((x) => x.textContent.includes(w)); return !!document.querySelectorAll(".view-run [data-ab='widget:Bin']")[i].contains(c); }, [words, n]);
  const says = () => thing('Message').textContent();
  return { p, stage, thing, card, mid, drag, inside, says, done: async () => { assert.deepEqual(p.errors, []); await p.context().close(); } };
}

test('mouse: right, wrong, and a miss that goes back', async () => {
  const r = await running(made(SORT));
  await r.drag(r.card('Frog'), r.thing('Bin', 1));
  assert.equal(await r.says(), 'Not that box. Try the other one.');
  assert.equal(await r.inside('Frog', 1), true);
  await r.drag(r.card('Frog'), r.thing('Bin', 0)); // out of one container, into another
  assert.equal(await r.says(), 'Yes! 1 of 6 sorted.');
  assert.equal(await r.inside('Frog', 0), true);
  const before = await r.card('Spider').boundingBox();
  await r.drag(r.card('Spider'), r.thing('Title'));
  assert.deepEqual(await r.card('Spider').boundingBox(), before);
  assert.equal(await r.says(), 'Yes! 1 of 6 sorted.');
  await r.drag(r.card('Frog'), r.thing('Bin', 1)); // locked
  assert.equal(await r.inside('Frog', 0), true);
  await r.done();
});

test('mouse: it follows the pointer, shows where it would land, and Escape puts it back', async () => {
  const r = await running(made(SORT)), before = await r.card('Snake').boundingBox(), [x, y] = await r.mid(r.card('Snake')), to = await r.mid(r.thing('Bin', 1));
  await r.p.mouse.move(x, y); await r.p.mouse.down(); await r.p.mouse.move(...to, { steps: 5 });
  await r.p.waitForTimeout(60);
  const now = await r.mid(r.card('Snake'));
  assert.ok(Math.abs(now[0] - to[0]) < 2 && Math.abs(now[1] - to[1]) < 2, `${now} ${to}`);
  assert.equal(await r.stage.locator('.drop-over').count(), 1);
  await r.p.keyboard.press('Escape'); await r.p.mouse.up(); await r.p.waitForTimeout(260);
  assert.deepEqual(await r.card('Snake').boundingBox(), before);
  assert.equal(await r.stage.locator('.drop-over, .dragging, .held').count(), 0);
  await r.done();
});

test('a tap then a tap, and tapping the same one puts it down', async () => {
  const r = await running(made(SORT));
  await r.card('Eagle').click();
  assert.equal(await r.stage.locator('.held').count(), 1);
  assert.equal(await r.stage.locator('.drop-ok').count(), 2);
  await r.card('Eagle').click();
  assert.equal(await r.stage.locator('.held, .drop-ok').count(), 0);
  await r.card('Eagle').click();
  await r.card('Beetle').click(); // changed their mind
  await r.thing('Bin', 1).click(); await r.p.waitForTimeout(260);
  assert.equal(await r.inside('Beetle', 1), true);
  assert.equal(await r.says(), 'Yes! 1 of 6 sorted.');
  await r.card('Eagle').click();
  await r.card('Beetle').click(); await r.p.waitForTimeout(260); // a locked card, in the bin: the bin is under it
  assert.equal(await r.inside('Eagle', 1), true);
  await r.done();
});

test('keyboard: pick up, choose a place, drop; the focus stays with the cards', async () => {
  const r = await running(made(SORT));
  await r.card('Frog').locator('button').focus();
  await r.p.keyboard.press('Enter');
  assert.match(await r.p.locator(".view-run [data-ab='drag-says']").textContent(), /^Frog picked up\./);
  const on = () => r.p.evaluate(() => document.activeElement.closest('.w')?.dataset.ab + ' ' + document.activeElement.textContent);
  assert.match(await on(), /widget:Bin/);
  await r.p.keyboard.press('Enter'); await r.p.waitForTimeout(260);
  assert.equal(await r.says(), 'Yes! 1 of 6 sorted.');
  assert.match(await on(), /widget:Card Spider/);
  await r.p.keyboard.press('Space');
  await r.p.keyboard.press('Escape');
  assert.equal(await r.stage.locator('.held').count(), 0);
  assert.match(await on(), /widget:Card Spider/);
  await r.p.keyboard.press('Space'); await r.p.keyboard.press('Tab');
  assert.match(await on(), /widget:Bin/);
  await r.p.keyboard.press('Space'); await r.p.waitForTimeout(260);
  assert.equal(await r.says(), 'Yes! 2 of 6 sorted.');
  await r.done();
});

test('keyboard: arrow keys move something that can go anywhere', async () => {
  const r = await running(small('- Card: box; x: 40; y: 40; width: 60; height: 60\n  - behaviour Draggable', '## Key ArrowRight pressed\n- Card.colour = "red"'));
  const at = () => r.thing('Card').evaluate((e) => [e.style.left, e.style.top]);
  await r.thing('Card').focus();
  await r.p.keyboard.press('Enter');
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowDown']) await r.p.keyboard.press(k);
  await r.p.keyboard.press('Enter'); await r.p.waitForTimeout(260);
  assert.deepEqual(await at(), ['60px', '50px']);
  await r.p.keyboard.press('Enter'); await r.p.keyboard.press('ArrowRight'); await r.p.keyboard.press('Escape'); await r.p.waitForTimeout(60);
  assert.deepEqual(await at(), ['60px', '50px']);
  assert.notEqual(await r.thing('Card').locator('.box').evaluate((e) => e.style.background), 'red'); // the app's own keys didn't hear them
  await r.done();
});

test('a finger drags a card and the page stays still', touchHere, async () => {
  const r = await running(made(SORT), { view: [390, 780], touch: true });
  await r.card('Frog').scrollIntoViewIfNeeded();
  const cdp = await r.p.context().newCDPSession(r.p), scroll = () => r.p.evaluate(() => scrollY), was = await scroll();
  const [ax, ay] = await r.mid(r.card('Frog')), [bx, by] = await r.mid(r.thing('Bin', 0));
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  await touch('touchStart', ax, ay);
  for (let i = 1; i <= 10; i++) await touch('touchMove', ax + (bx - ax) * i / 10, ay + (by - ay) * i / 10);
  await touch('touchEnd'); await r.p.waitForTimeout(260);
  assert.equal(await scroll(), was);
  assert.equal(await r.says(), 'Yes! 1 of 6 sorted.');
  await r.done();
});

test('without the behaviour: nothing moves, unless events move it with Pointer', async () => {
  const plain = await running(small('- Card: box; x: 40; y: 40; width: 60; height: 60'));
  await plain.drag(plain.thing('Card'), [700, 500]);
  assert.equal(await plain.thing('Card').evaluate((e) => e.style.left), '40px');
  await plain.done();
  const r = await running(small('- Card: box; x: 40; y: 40; width: 60; height: 60\n- Bin: box; x: 100; y: 300; width: 200; height: 200\n- Message: text "?"', '## Card dragged\n- Card.x = Pointer.x - 30\n- Card.y = Pointer.y - 30\n\n## Card dropped on Bin\n- Message.text = "in"'));
  await r.drag(r.thing('Card'), r.thing('Bin'));
  assert.equal(await r.says(), 'in');
  const [a, b] = [await r.mid(r.thing('Card')), await r.mid(r.thing('Bin'))];
  assert.ok(Math.abs(a[0] - b[0]) < 3 && Math.abs(a[1] - b[1]) < 3, `${a} ${b}`);
  await r.done();
});

test('a drag isn’t a click, a tap is, and a text box inside something draggable still works', async () => {
  const r = await running(small('- Panel: container; x: 20; y: 20; width: 200; height: 120; layout: "free"\n  - behaviour Draggable\n- Name: text input; x: 20; y: 50; width: 120; height: 40; in: Panel\n- Count: text "no"; x: 20; y: 600', '## Panel clicked\n- Count.text = "clicked"'));
  await r.thing('Name').locator('input').click();
  await r.p.keyboard.type('Sam');
  assert.equal(await r.thing('Name').locator('input').inputValue(), 'Sam');
  assert.equal(await r.stage.locator('.held').count(), 0);
  const b = await r.thing('Panel').boundingBox();
  await r.p.mouse.move(b.x + 10, b.y + 10); await r.p.mouse.down(); await r.p.mouse.move(b.x + 60, b.y + 60, { steps: 4 }); await r.p.mouse.up(); await r.p.waitForTimeout(260);
  assert.equal(await r.thing('Count').textContent(), 'no');
  const now = await r.thing('Panel').boundingBox();
  assert.ok(Math.abs(now.x - b.x - 50) < 2 && Math.abs(now.y - b.y - 50) < 2);
  await r.p.mouse.click(now.x + 10, now.y + 10); await r.p.waitForTimeout(60);
  assert.equal(await r.thing('Count').textContent(), 'clicked');
  await r.done();
});

test('Design: add Draggable, choose where it drops, find its events, take it off', async () => {
  const p = await page();
  await openApp(p);
  await loadProject(p, small('- Card: button "Frog"; x: 40; y: 40\n- Bin: container; x: 40; y: 300'));
  await p.click("[data-ab='tab:design']");
  await p.click(".view-design [data-ab='widget:Card']");
  await p.click("[data-ab='add-behaviour']");
  await p.click("[data-ab='behaviour:draggable']");
  const got = () => p.evaluate(() => window.__app.S.project.screens[0].objects[0].behaviours);
  assert.deepEqual(await got(), [{ id: 'draggable', dropOn: '', missed: 'back', lineUp: true }]);
  assert.equal(await p.locator("[data-ab='behaviour-draggable:missed']").count(), 0); // nothing can miss anywhere
  await p.selectOption("[data-ab='behaviour-draggable:dropOn']", 'Bin');
  await p.selectOption("[data-ab='behaviour-draggable:missed']", 'stay');
  assert.deepEqual(await got(), [{ id: 'draggable', dropOn: 'Bin', missed: 'stay', lineUp: true }]);
  await p.click("[data-ab='remove-behaviour:draggable']");
  assert.equal(await got(), undefined);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
