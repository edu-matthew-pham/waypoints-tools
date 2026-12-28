// Top bar layout, menus (mouse + keyboard), and narrow-screen wrapping (23 Dec 2026):
// - 1920, 1366, 1280 wide: one line, 0px overflow, Save/Undo/Redo/Level/Share in view.
// - 760, 683, 600 wide (half-screen / tablet / lesson embed): at most two lines, nothing off the edge, every menu stays on screen.
// - 400 wide: nothing off the edge, every menu stays on screen.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close } from './helpers.mjs';

after(close);

const bar = (p) => p.evaluate(() => {
  const t = document.querySelector('.top');
  const kids = [...t.children].filter((el) => !el.classList.contains('gap') && el.getBoundingClientRect().width > 0);
  const rows = [];
  for (const k of kids) {
    const cy = Math.round(k.getBoundingClientRect().top + k.getBoundingClientRect().height / 2);
    if (!rows.some((r) => Math.abs(r - cy) < 16)) rows.push(cy);
  }
  const outside = kids.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.right > innerWidth + 1 || r.left < -1;
  }).map((el) => el.dataset.ab || el.className);
  return { over: t.scrollWidth - t.clientWidth, outside, lines: rows.length };
});

async function checkMenusOnScreen(p) {
  for (const name of ['file', 'options', 'create']) {
    await p.click(`[data-ab='${name}']`);
    const box = await p.evaluate((n) => {
      const m = document.querySelector(`[data-ab='${n}'] + .menu`);
      const r = m.getBoundingClientRect();
      return { hidden: m.hidden, left: Math.round(r.left), right: Math.round(r.right), w: innerWidth };
    }, name);
    assert.equal(box.hidden, false, `${name} opens`);
    assert.ok(box.left >= 0 && box.right <= box.w + 1, `${name} stays on screen (${box.left}..${box.right} in ${box.w})`);
    await p.keyboard.press('Escape');
  }
}

for (const [w, maxLines] of [[1920, 1], [1366, 1], [1280, 1], [760, 2], [683, 2], [600, 2], [400, 4]]) {
  test(`top bar at ${w}px: <=${maxLines} line(s), nothing off the edge, all menus on screen`, async () => {
    const p = await page({ view: [w, 800] });
    await openApp(p);
    const b = await bar(p);
    assert.equal(b.over, 0, 'nothing off the edge');
    assert.deepEqual(b.outside, []);
    assert.ok(b.lines <= maxLines, `expected <=${maxLines} lines at ${w}px, got ${b.lines}`);
    for (const ab of ['save', 'undo', 'redo', 'level', 'share']) {
      assert.equal(await p.isVisible(`[data-ab='${ab}']`), true, `${ab} stays in view`);
    }
    await checkMenusOnScreen(p);
    // the design stage fits the window
    const fits = await p.evaluate(() => document.querySelector('.view-design .stage-host').getBoundingClientRect().right <= document.querySelector('.main').getBoundingClientRect().right + 1);
    assert.ok(fits, 'the stage fits');
    assert.deepEqual(p.errors, []);
  });
}

// Every width from 500 to 1400: never even 1px too wide
test('top bar: never even 1px too wide, at any width from 500 to 1400', async () => {
  const p = await page({ view: [760, 800] });
  await openApp(p);
  const wide = [];
  for (let w = 500; w <= 1400; w += 5) {
    await p.setViewportSize({ width: w, height: 800 });
    const over = await p.evaluate(() => { const t = document.querySelector('.top'); return t.scrollWidth - t.clientWidth; });
    if (over) wide.push(`${w}px: ${over}px over`);
  }
  assert.deepEqual(wide, []);
  assert.deepEqual(p.errors, []);
});

test('top bar menus: mouse, arrow keys, Home/End, Escape back to button, and Screen size radio', async () => {
  const p = await page({ view: [1280, 800] });
  await openApp(p);

  // Open Options with ArrowDown from the button, move to Widescreen, press Enter
  await p.focus("[data-ab='options']");
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.getAttribute("[data-ab='options']", 'aria-expanded'), 'true');
  assert.equal(await p.evaluate(() => document.activeElement?.dataset.ab), 'screen-size:web', 'focus starts on checked radio');
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.evaluate(() => document.activeElement?.dataset.ab), 'screen-size:wide');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => window.__app.S.project.device), 'wide');
  assert.equal(await p.getAttribute("[data-ab='options']", 'aria-expanded'), 'false');

  // Escape closes and returns focus to its button
  await p.click("[data-ab='create']");
  assert.equal(await p.getAttribute("[data-ab='create']", 'aria-expanded'), 'true');
  await p.keyboard.press('End');
  assert.equal(await p.evaluate(() => document.activeElement?.dataset.ab), 'howto', 'the last item');
  await p.keyboard.press('Home');
  assert.equal(await p.evaluate(() => document.activeElement?.dataset.ab), 'templates');
  await p.keyboard.press('Escape');
  assert.equal(await p.getAttribute("[data-ab='create']", 'aria-expanded'), 'false');
  assert.equal(await p.evaluate(() => document.activeElement?.dataset.ab), 'create', 'Escape returns focus to button');

  // Clicking outside closes an open menu
  await p.click("[data-ab='file']");
  assert.equal(await p.getAttribute("[data-ab='file']", 'aria-expanded'), 'true');
  await p.click('.props');
  assert.equal(await p.getAttribute("[data-ab='file']", 'aria-expanded'), 'false');

  assert.deepEqual(p.errors, []);
});

// A Toggle with the Tick box look is called Tick box in the Project list (8 Dec 2026, Matthew)
test('a tick-box toggle says Tick box in the Project list', async () => {
  const p = await page();
  await openApp(p);
  await p.evaluate(() => { const pr = structuredClone(window.__app.S.project); pr.screens[0].objects.push({ name: 'BedJob', kind: 'toggle', instanceVars: [], instances: [{ id: 'bj', x: 10, y: 300, w: 180, h: 32, text: 'Bed', visible: true, vars: {}, on: false, look: 'tick' }] }); return window.__app.loadProject(pr); });
  await p.waitForTimeout(300);
  assert.match(await p.locator(".side [data-ab='object:BedJob']").locator('xpath=..').innerText(), /Tick box/);
  assert.deepEqual(p.errors, []);
});
