// Screen readers, reading contrast and touch (2.8.7): the things a check with axe and an iPad-sized screen found.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, lessonFiles, region, loadProject, touchHere } from './helpers.mjs';

after(close);
const project = () => region(lessonFiles('practice-tracker'), 'done');

test('the views are a tab list that says which one is open, and Map pictures hold nothing to use', async () => {
  const p = await page({ view: [1366, 768] });
  await openApp(p); await loadProject(p, project());
  await p.click("[data-ab='tab:map']");
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll("[role='tablist'] > [role='tab'][data-ab^='tab:']")].map((t) => t.getAttribute('aria-selected'))),
    ['false', 'false', 'true', 'false', 'false']);
  assert.ok(await p.evaluate(() => [...document.querySelectorAll('.map-thumb .stage-host')].every((s) => s.inert)));
  await p.click('.map-thumb'); // still opens the screen
  assert.equal(await p.getAttribute("[data-ab='tab:design']", 'aria-selected'), 'true');
  assert.deepEqual(p.errors, []);
});

test('a box in a running app is named for a screen reader', async () => {
  const p = await page({ view: [1366, 768] });
  await openApp(p); await loadProject(p, project());
  await p.click("[data-ab='tab:run']");
  assert.equal(await p.getByRole('textbox', { name: 'Minutes Input' }).count() > 0, true);
});

test('the words in the top bar are at least 4.5 to 1', async () => {
  const p = await page({ view: [1366, 768] });
  await openApp(p);
  const ratios = await p.evaluate(() => {
    const rgb = (c) => c.match(/[\d.]+/g).map(Number);
    const over = ([r, g, b, a = 1], under) => [r, g, b].map((v, i) => v * a + under[i] * (1 - a));
    const lum = (c) => c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bar = rgb(getComputedStyle(document.querySelector('.top')).backgroundColor);
    return ["[data-ab='project-name']", "[data-ab='save-status']"].map((s) => {
      const cs = getComputedStyle(document.querySelector(s)), bg = over(rgb(cs.backgroundColor), bar), fg = over(rgb(cs.color), bg);
      const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
      return (hi + 0.05) / (lo + 0.05);
    });
  });
  for (const r of ratios) assert.ok(r >= 4.5, String(ratios));
});

test('on a tablet, an object is resized with a finger that lands just outside its corner', touchHere, async () => {
  const p = await page({ view: [1080, 810], touch: true });
  await openApp(p); await loadProject(p, project());
  const size = () => p.evaluate(() => { const o = window.__app.S.project.screens[0].objects.find((x) => x.name === 'SaveButton'); return [o.instances?.[0]?.w ?? o.w, o.instances?.[0]?.h ?? o.h]; });
  await p.locator(".stage.design [data-ab='widget:SaveButton']").tap();
  const h = await p.locator('.stage.design .handle').boundingBox(), was = await size();
  const x = h.x + h.width + 5, y = h.y + h.height + 5;
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, tx, ty) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: tx, y: ty }] });
  await touch('touchStart', x, y);
  for (let i = 1; i <= 6; i++) await touch('touchMove', x + i * 6, y + i * 5);
  await touch('touchEnd');
  await p.waitForTimeout(200);
  const now = await size();
  assert.ok(now[0] > was[0] && now[1] > was[1], `${was} -> ${now}`);
  assert.deepEqual(p.errors, []);
});
