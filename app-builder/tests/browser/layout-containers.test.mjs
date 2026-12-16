import test from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close } from './helpers.mjs';
import { newProject, addObject, reparentInstance, checkProject } from '../../src/core/project.js';

test.after(close);

test('Container (row + scroll) lays out children side-by-side and scrolls when overflowing', async () => {
  const proj = checkProject(newProject('ContainerDemo'));
  const s = proj.screens[0];
  const row = addObject(s, 'container'); row.obj.name = 'Bar';
  Object.assign(row.inst, { x: 20, y: 20, w: 400, h: 64, layout: 'row', gap: 12, padding: 8, align: 'center' });
  const b1 = addObject(s, 'button'); b1.obj.name = 'One'; b1.inst.text = 'One'; b1.inst.w = 100; b1.inst.h = 40;
  const b2 = addObject(s, 'button'); b2.obj.name = 'Two'; b2.inst.text = 'Two'; b2.inst.w = 100; b2.inst.h = 40;
  reparentInstance(s, b1.inst.id, row.inst.id);
  reparentInstance(s, b2.inst.id, row.inst.id);

  const scroller = addObject(s, 'container'); scroller.obj.name = 'Feed';
  Object.assign(scroller.inst, { x: 20, y: 110, w: 300, h: 120, layout: 'column', gap: 8, padding: 8, scroll: true });
  for (let i = 1; i <= 5; i++) {
    const item = addObject(s, 'button'); item.obj.name = `Item${i}`; item.inst.text = `Item ${i}`; item.inst.h = 40;
    reparentInstance(s, item.inst.id, scroller.inst.id);
  }

  const p = await page();
  await openApp(p);
  await loadProject(p, proj);

  // Verify row layout places Two to the right of One with gap, and Feed scrolls vertically
  const layout = await p.evaluate(() => {
    const r1 = document.querySelector("[data-ab='widget:One']").getBoundingClientRect();
    const r2 = document.querySelector("[data-ab='widget:Two']").getBoundingClientRect();
    const body = document.querySelector("[data-ab='widget:Feed'] .cnt-body");
    return {
      oneRight: r1.right,
      twoLeft: r2.left,
      sameRow: Math.abs(r1.top - r2.top) < 2,
      scrollHeight: body.scrollHeight,
      clientHeight: body.clientHeight,
      overflowY: getComputedStyle(body).overflowY,
    };
  });
  assert.ok(layout.twoLeft > layout.oneRight, `Expected Two (${layout.twoLeft}) to be right of One (${layout.oneRight})`);
  assert.ok(layout.sameRow, 'Expected One and Two on the same row');
  assert.equal(layout.overflowY, 'auto');
  assert.ok(layout.scrollHeight > layout.clientHeight, `Expected Feed to overflow (${layout.scrollHeight} > ${layout.clientHeight})`);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Tab panels switch attached widgets in Run mode while preserving state, and Delete prompt offers Keep vs Delete all', async () => {
  const proj = checkProject(newProject('TabPanelDemo'));
  const s = proj.screens[0];
  const tabs = addObject(s, 'tabs'); tabs.obj.name = 'Pages';
  Object.assign(tabs.inst, { x: 20, y: 20, w: 500, h: 280, tabs: 'Notes, Info', value: 'Notes', index: 0 });
  const inp = addObject(s, 'input'); inp.obj.name = 'NoteBox'; inp.inst.x = 16; inp.inst.y = 16; inp.inst.w = 240; inp.inst.h = 40;
  const info = addObject(s, 'text'); info.obj.name = 'InfoTxt'; info.inst.text = 'Second tab'; info.inst.x = 16; info.inst.y = 16;
  reparentInstance(s, inp.inst.id, tabs.inst.id, { tab: 'Notes' });
  reparentInstance(s, info.inst.id, tabs.inst.id, { tab: 'Info' });

  const p = await page();
  await openApp(p);
  await loadProject(p, proj);

  // Run the app
  await p.click("[data-ab='tab:run']");
  const runNote = p.locator(".view-run [data-ab='widget:NoteBox'] input");
  const runInfo = p.locator(".view-run [data-ab='widget:InfoTxt']");
  await runNote.waitFor({ state: 'visible' });
  assert.equal(await runInfo.isVisible(), false);

  await runNote.fill('Saved across tabs');
  await p.click(".view-run [data-ab='widget:Pages'] .tab-btn[data-tab='Info']");
  await runInfo.waitFor({ state: 'visible' });
  assert.equal(await runNote.isVisible(), false);

  await p.click(".view-run [data-ab='widget:Pages'] .tab-btn[data-tab='Notes']");
  await runNote.waitFor({ state: 'visible' });
  assert.equal(await runInfo.isVisible(), false);
  assert.equal(await runNote.inputValue(), 'Saved across tabs');

  // Back to Design: deleting a non-empty Tabs opens the Keep vs Delete all prompt
  await p.click("[data-ab='tab:design']");
  await p.click("[data-ab='object:Pages']");
  await p.click("[data-ab='delete']");
  await p.waitForSelector("[data-ab='delete-keep-children']");
  await p.click("[data-ab='delete-keep-children']");
  await p.waitForSelector("[data-ab='object:NoteBox']");
  assert.equal(await p.locator("[data-ab='object:Pages']").count(), 0);
  assert.equal(await p.locator("[data-ab='object:NoteBox']").count(), 1);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Design interactions: sidebar tree tab switch & fold, stage tab click, Properties Inside/Order, and pointer drag-to-nest/drag-out', async () => {
  const proj = checkProject(newProject('DesignUX'));
  const s = proj.screens[0];

  const bar = addObject(s, 'container'); bar.obj.name = 'Bar';
  Object.assign(bar.inst, { x: 20, y: 20, w: 360, h: 72, layout: 'row', gap: 10, padding: 8, align: 'center' });
  const aBtn = addObject(s, 'button'); aBtn.obj.name = 'FirstBtn'; aBtn.inst.text = 'First'; aBtn.inst.w = 90; aBtn.inst.h = 40;
  reparentInstance(s, aBtn.inst.id, bar.inst.id);

  const loose = addObject(s, 'button'); loose.obj.name = 'LooseBtn'; loose.inst.text = 'Loose';
  Object.assign(loose.inst, { x: 20, y: 120, w: 90, h: 40 });

  const dropBox = addObject(s, 'container'); dropBox.obj.name = 'DropBox';
  Object.assign(dropBox.inst, { x: 420, y: 20, w: 260, h: 160, layout: 'column', gap: 8, padding: 10 });

  const dragMe = addObject(s, 'button'); dragMe.obj.name = 'DragBtn'; dragMe.inst.text = 'Drag me';
  Object.assign(dragMe.inst, { x: 420, y: 240, w: 110, h: 40 });

  const tabs = addObject(s, 'tabs'); tabs.obj.name = 'Pages';
  Object.assign(tabs.inst, { x: 20, y: 200, w: 360, h: 240, tabs: 'One, Two', value: 'One', index: 0 });
  const t1 = addObject(s, 'text'); t1.obj.name = 'TabOneTxt'; t1.inst.text = 'Tab 1'; t1.inst.x = 12; t1.inst.y = 12;
  const t2 = addObject(s, 'text'); t2.obj.name = 'TabTwoTxt'; t2.inst.text = 'Tab 2'; t2.inst.x = 12; t2.inst.y = 12;
  reparentInstance(s, t1.inst.id, tabs.inst.id, { tab: 'One' });
  reparentInstance(s, t2.inst.id, tabs.inst.id, { tab: 'Two' });

  const p = await page();
  await openApp(p);
  await loadProject(p, proj);

  // 1. Sidebar tree: clicking a child on an inactive tab switches the Tabs widget on stage
  assert.equal(await p.locator(".view-design [data-ab='widget:TabOneTxt']").isVisible(), true);
  assert.equal(await p.locator(".view-design [data-ab='widget:TabTwoTxt']").isVisible(), false);
  await p.click("[data-ab='object:TabTwoTxt']");
  assert.equal(await p.locator(".view-design [data-ab='widget:TabTwoTxt']").isVisible(), true);
  assert.equal(await p.locator(".view-design [data-ab='widget:TabOneTxt']").isVisible(), false);

  // 2. Design stage: clicking a tab header directly switches the previewed tab
  await p.click(".view-design [data-ab='widget:Pages'] .tab-btn[data-tab='One']");
  assert.equal(await p.locator(".view-design [data-ab='widget:TabOneTxt']").isVisible(), true);
  assert.equal(await p.locator(".view-design [data-ab='widget:TabTwoTxt']").isVisible(), false);

  // 3. Sidebar fold caret collapses and expands children
  const pagesCaret = p.locator(".tree-row.obj:has([data-ab='object:Pages']) .caret");
  await pagesCaret.click();
  assert.equal(await p.locator("[data-ab='tab-slot:Pages:One']").count(), 0);
  await pagesCaret.click();
  assert.equal(await p.locator("[data-ab='tab-slot:Pages:One']").count(), 1);

  // 4. Properties Inside dropdown + Order button
  await p.click("[data-ab='object:LooseBtn']");
  await p.selectOption("[data-ab='prop:parent']", bar.inst.id);
  const beforeSwap = await p.evaluate(() => ({
    inBar: !!document.querySelector(".view-design [data-ab='widget:Bar'] .cnt-body [data-ab='widget:LooseBtn']"),
    firstLeft: document.querySelector(".view-design [data-ab='widget:FirstBtn']").getBoundingClientRect().left,
    looseLeft: document.querySelector(".view-design [data-ab='widget:LooseBtn']").getBoundingClientRect().left,
  }));
  assert.equal(beforeSwap.inBar, true);
  assert.ok(beforeSwap.looseLeft > beforeSwap.firstLeft);

  await p.click("[data-ab='move-earlier']");
  const afterSwap = await p.evaluate(() => ({
    firstLeft: document.querySelector(".view-design [data-ab='widget:FirstBtn']").getBoundingClientRect().left,
    looseLeft: document.querySelector(".view-design [data-ab='widget:LooseBtn']").getBoundingClientRect().left,
  }));
  assert.ok(afterSwap.looseLeft < afterSwap.firstLeft, 'Expected LooseBtn to move before FirstBtn');

  // 5. Explicit nesting: moving TabOneTxt to Tab Two via Inside dropdown switches tabs cleanly,
  //    and dragging a child past its container edge keeps it safely inside (no accidental pop-out)
  await p.click("[data-ab='object:TabOneTxt']");
  await p.selectOption("[data-ab='prop:parent']", `${tabs.inst.id}\0Two`);
  assert.equal(await p.locator(".view-design [data-ab='widget:TabOneTxt']").isVisible(), true);
  assert.equal(await p.locator(".view-design [data-ab='widget:TabTwoTxt']").isVisible(), true);

  // Drag TabOneTxt far outside the Tabs bounds -> stays safely nested inside Pages
  const tabTxtRect = await p.locator(".view-design [data-ab='widget:TabOneTxt']").boundingBox();
  await p.mouse.move(tabTxtRect.x + tabTxtRect.width / 2, tabTxtRect.y + tabTxtRect.height / 2);
  await p.mouse.down();
  await p.mouse.move(tabTxtRect.x + 500, tabTxtRect.y + 400, { steps: 6 });
  await p.mouse.up();
  const stillInTabs = await p.evaluate(() => !!document.querySelector(".view-design [data-ab='widget:Pages'] .tabs-body [data-ab='widget:TabOneTxt']"));
  assert.equal(stillInTabs, true, 'Dragging near/past tab edge must not pop child out of Tabs');

  assert.deepEqual(p.errors, []);
  await p.context().close();
});
