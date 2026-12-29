// Properties panel (2.8.8): a part the panel leaves out must not show as the word "null" or "undefined".
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { newProject, addObject, checkProject } from '../../src/core/project.js';
import { OBJECT_KINDS } from '../../src/core/catalog.js';

after(close);

const strays = (p) => p.evaluate(() => {
  const out = [];
  for (const panel of document.querySelectorAll('.props')) {
    const walk = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (/^(null|undefined|false|\[object .*\])$/.test(n.textContent.trim())) out.push(n.textContent);
  }
  return out;
});

// Each type is alone on its screen (nothing to put it inside), then again beside a Container and Tabs.
for (const [label, others] of [['alone', []], ['beside a Container and Tabs', ['container', 'tabs']]]) {
  test(`no object type shows a stray "null" in Properties, ${label}`, async () => {
    const p = await page();
    await openApp(p);
    const bad = {};
    for (const kind of Object.keys(OBJECT_KINDS)) {
      const proj = checkProject(newProject('PropsDemo'));
      for (const other of others) addObject(proj.screens[0], other);
      const { obj } = addObject(proj.screens[0], kind);
      await loadProject(p, proj);
      await p.evaluate((n) => {
        const S = window.__app.S, o = S.project.screens[0].objects.find((x) => x.name === n);
        S.selId = o.instances[0].id;
        window.__app.setTab('events');
        window.__app.setTab('design');
      }, obj.name);
      assert.ok((await p.locator('.props h3').textContent()).startsWith(obj.name), obj.name);
      const found = await strays(p);
      if (found.length) bad[obj.name] = found;
    }
    assert.deepEqual(bad, {});
    assert.deepEqual(p.errors, []);
  });
}

// Nothing selected: the panel shows the app's own settings, and a phone app leaves out Rearrange on phones
test('no app size shows a stray "null" when nothing is selected', async () => {
  const p = await page();
  await openApp(p);
  for (const device of ['web', 'wide', 'phone']) {
    const proj = checkProject(newProject('PropsDemo'));
    proj.device = device;
    await loadProject(p, proj);
    assert.match(await p.locator('.props').first().innerText(), /App appearance/);
    assert.deepEqual(await strays(p), [], device);
  }
  await p.context().close();
});
