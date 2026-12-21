// Narrow windows (7 Dec 2026, Matthew: "on half screen mode, can't access the full navbar"): the top bar stays on one
// line with nothing cut off, what doesn't fit is in ⋯ More and still works there, and the design stage fits its panel.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close } from './helpers.mjs';

after(close);

const bar = (p) => p.evaluate(() => {
  const t = document.querySelector('.top');
  const outside = [...t.querySelectorAll('button, select, input')].filter((el) => {
    if (el.closest('.top-more') || !el.getClientRects().length) return false;
    const r = el.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1;
  }).map((el) => el.dataset.ab);
  return { over: t.scrollWidth - t.clientWidth, outside, more: [...document.querySelectorAll('.top-more [data-ab]')].map((e) => e.dataset.ab) };
});

for (const w of [1920, 1300, 960, 760, 600, 400]) {
  test(`top bar at ${w}px: one line, nothing cut off, the rest in ⋯ More`, async () => {
    const p = await page({ view: [w, 800] });
    await openApp(p);
    const b = await bar(p);
    assert.equal(b.over, 0, 'nothing off the edge');
    assert.deepEqual(b.outside, []);
    assert.equal(await p.isVisible("[data-ab='save']"), true, 'Save always shows');
    assert.equal(await p.isVisible("[data-ab='more']"), b.more.length > 0, '⋯ only when something is in it');
    if (w === 1920) assert.deepEqual(b.more, [], 'a wide window: everything on the bar');
    if (w <= 760) assert.ok(b.more.includes('share'));
    // the design stage fits the window
    const fits = await p.evaluate(() => document.querySelector('.view-design .stage-host').getBoundingClientRect().right <= document.querySelector('.main').getBoundingClientRect().right + 1);
    assert.ok(fits, 'the stage fits');
    assert.deepEqual(p.errors, []);
  });
}

// Every width, not just the six above: a bar 1px too wide only shows at some widths and with some fonts (13 Dec 2026:
// it failed on GitHub's runner at 760px only; here at 635, 733, 810 …), so sweep them all.
test('top bar: never even 1px too wide, at any width from 500 to 1400', async () => {
  const p = await page({ view: [760, 800] });
  await openApp(p);
  const wide = [];
  for (let w = 500; w <= 1400; w++) {
    await p.setViewportSize({ width: w, height: 800 });
    await p.waitForTimeout(40); // the bar refits on the next frame after a resize
    const over = await p.evaluate(() => { const t = document.querySelector('.top'); return t.scrollWidth - t.clientWidth; });
    if (over) wide.push(`${w}px: ${over}px over`);
  }
  assert.deepEqual(wide, []);
  assert.deepEqual(p.errors, []);
});

// ⋯ itself takes room, so counting it too early moved an item out of a bar that would have fitted (22 Dec 2026: GitHub's
// wider font showed it at 1920px).
test('top bar: nothing goes into ⋯ More if the whole bar would fit without it', async () => {
  const p = await page({ view: [1300, 800] });
  await openApp(p);
  const early = [];
  for (let w = 1300; w <= 2300; w += 5) {
    await p.setViewportSize({ width: w, height: 800 });
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const needless = await p.evaluate(() => {
      const top = document.querySelector('.top'), more = top.querySelector("[data-ab='more']"), { moved } = top._ov;
      if (!moved.length) return false;
      for (const [el, mark] of moved) mark.replaceWith(el);
      more.hidden = true;
      const fits = top.scrollWidth <= top.clientWidth;
      more.hidden = false;
      for (const [el, mark] of moved) el.replaceWith(mark);
      top._ov.panel.append(...moved.map(([el]) => el));
      return fits;
    });
    if (needless) early.push(w);
  }
  assert.deepEqual(early, []);
  assert.deepEqual(p.errors, []);
});

test('⋯ More: its buttons and selects work, and it closes after', async () => {
  const p = await page({ view: [700, 800] });
  await openApp(p);
  await p.click("[data-ab='more']");
  assert.equal(await p.isVisible("[data-ab='more-menu']"), true);
  await p.selectOption("[data-ab='screen-size']", { index: 1 });
  await p.waitForTimeout(100);
  assert.equal(await p.isVisible("[data-ab='more-menu']"), false, 'closed after choosing');
  assert.notEqual(await p.evaluate(() => window.__app.S.project.device), 'web', 'the change happened');
  await p.click("[data-ab='more']");
  await p.keyboard.press('Escape');
  assert.equal(await p.isVisible("[data-ab='more-menu']"), false, 'Esc closes it');
  // a wider window gives the items back to the bar
  await p.setViewportSize({ width: 1920, height: 800 });
  await p.waitForTimeout(300);
  assert.equal(await p.isVisible("[data-ab='share']"), true);
  assert.equal(await p.isVisible("[data-ab='more']"), false);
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
