// Every Try it app (src/core/block-try.js) opens, runs and answers its Try it button with no problems.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { tryApp, tryElse, tryNest } from '../../src/core/block-try.js';
import { EXAMPLES } from '../../src/core/block-examples.js';

after(close);

test('every Try it app runs, and Try it does something without a problem', async () => {
  const p = await page({ view: [1300, 900] }); await openApp(p);
  const seen = [];
  for (const kind of ['cond', 'act']) {
    for (const [item] of EXAMPLES[kind]) {
      const app = tryApp(kind, item);
      if (!app || ['openLink', 'openEmail', 'openCall', 'openText'].includes(item.type) || item.type === 'takePhoto') continue; // a new tab; the camera
      await loadProject(p, app);
      await p.click("[data-ab='tab:run']"); await p.waitForTimeout(250);
      const run = (sel) => p.$(`.view-run [data-ab='widget:${sel}']`);
      const before = await p.evaluate(() => document.querySelector(".view-run [data-ab='widget:Show']")?.textContent ?? '');
      const pad = await run('Pad');
      if (pad && item.type !== 'setDrawingBackground') { const b = await pad.boundingBox(); await p.mouse.move(b.x + 30, b.y + 30); await p.mouse.down(); await p.mouse.move(b.x + 120, b.y + 90, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(150); }
      const btn = await run('TryIt');
      for (let n = 0; n < 2 && btn; n++) {
        const b = await run('TryIt'); if (!b) break; await b.click(); await p.waitForTimeout(250);
        // a Confirm or Ask dialog (onConfirmed, askConfirm, askInput) covers the app until it is answered: answer OK, as a
        // student would, so the second press can reach Try it (21 Dec 2026: the test timed out on onConfirmed)
        const ok = await p.$('.view-run .ab-dlg-wrap:not([hidden]) .ab-dlg .btn.primary');
        if (ok) { await ((await ok.isEnabled()) ? ok : await p.$('.view-run .ab-dlg [data-ab="chat-cancel"]')).click(); await p.waitForTimeout(250); } // nothing pasted yet: Cancel
      } // twice: some show on the second press
      const after = await p.evaluate(() => document.querySelector(".view-run [data-ab='widget:Show']")?.textContent ?? '');
      const problems = await p.evaluate(() => [...document.querySelectorAll('.problem')].map((e) => e.textContent));
      seen.push(`${item.type.padEnd(20)} ${JSON.stringify(before).slice(0, 40).padEnd(42)} → ${JSON.stringify(after).slice(0, 60)}`);
      // the camera's picture: no camera here, so App Builder's own "no picture yet" note is expected
      const expected = item.type === 'setDrawingBackground' ? problems.filter((m) => !/no picture yet/.test(m))
        : item.type === 'onCodeFailed' ? problems.filter((m) => !/^⚠ LongSongs, line 2: .*songs\.filtr is not a function/.test(m)) : problems; // this one's code has a slip on purpose
      assert.deepEqual(expected, [], `${item.type}: ${problems.join('; ')}`);
      await p.click("[data-ab='tab:run']"); await p.waitForTimeout(100); // stop
    }
  }
  console.log(seen.join('\n'));
  assert.deepEqual(p.errors, []);
});

test('Else if: only one of the three messages, the first that fits', async () => {
  const p = await page({ view: [1300, 900] }); await openApp(p);
  await loadProject(p, tryElse('elseIf'));
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(250);
  const seen = [];
  for (let n = 0; n < 4; n++) {
    await p.click(".view-run [data-ab='widget:TryIt']"); await p.waitForTimeout(200);
    seen.push(await p.evaluate(() => document.querySelector(".view-run [data-ab='widget:Message']").textContent));
  }
  assert.deepEqual(seen, ['Keep going', 'Nearly there', 'Goal reached!', 'Goal reached!']);
  assert.deepEqual(p.errors, []);
});

test('a sub-event runs only when its event runs; Always runs every tick', async () => {
  const p = await page({ view: [1300, 900] }); await openApp(p);
  const read = (n) => p.evaluate((n) => document.querySelector(`.view-run [data-ab='widget:${n}']`).textContent, n);
  await loadProject(p, tryNest('sub'));
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(250);
  for (let n = 0; n < 4; n++) { await p.click(".view-run [data-ab='widget:TryIt']"); await p.waitForTimeout(150); }
  await p.waitForTimeout(400); // ticks go by: a sub-event doesn't run on its own
  assert.equal(await read('Message'), 'Cheered 2 time(s)'); // presses 3 and 4
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(100);
  await loadProject(p, tryNest('always'));
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(250);
  await p.click(".view-run [data-ab='widget:TryIt']"); await p.waitForTimeout(250);
  assert.equal(await read('Show'), 'Minutes: 10');
  assert.deepEqual(p.errors, []);
});

test('After under a click: offered in a sub-event of a trigger, refused under a plain check, and it runs', async () => {
  const p = await page({ view: [1300, 900] }); await openApp(p);
  const card = () => p.evaluate(() => document.querySelector(".view-run [data-ab='widget:Card']").textContent);
  const app = tryNest('after');
  await loadProject(p, app);
  await p.click("[data-ab='tab:run']"); await p.waitForTimeout(400);
  await p.click(".view-run [data-ab='widget:TryIt']");
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Card']").textContent === 'Paris');
  await p.waitForTimeout(800); assert.equal(await card(), 'Paris', 'still waiting');
  await p.waitForFunction(() => document.querySelector(".view-run [data-ab='widget:Card']").textContent === '?');
  await p.click("[data-ab='tab:run']");

  // the chooser: the same block, blocked only where it would start a wait every tick
  const plain = structuredClone(app), once = structuredClone(app);
  plain.screens[0].events[0].conds = [{ type: 'compareVar', var: 'N', op: '>', value: '1' }];
  for (const [proj, off] of [[once, false], [plain, true]]) {
    proj.variables = [{ name: 'N', value: 0 }];
    proj.screens[0].events[0].children[0].conds = [];
    await loadProject(p, proj); await p.click("[data-ab='tab:events']");
    await p.click(".ev[data-id='a2'] [data-ab='add-condition']");
    const box = p.locator('dialog[open] input, .modal input').first(); await box.fill('After');
    const b = p.locator("[data-ab='entry:onAfter']");
    assert.equal(await b.isDisabled(), off);
    if (off) assert.match(await b.textContent(), /new wait many times a second/);
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  }
  assert.deepEqual(p.errors, []);
});
