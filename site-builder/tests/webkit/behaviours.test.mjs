// Only one open in WebKit, the engine Safari uses: an exported page, with JavaScript off.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { webkit } from 'playwright';
import { newProject, addAt } from '../../src/core/tree.js';
import { addBehaviour } from '../../src/core/behaviours.js';
import { siteFiles } from '../../src/core/generate.js';

const browser = await webkit.launch();
after(() => browser.close());

test('opening one Show more closes the others, by mouse and keyboard', async () => {
  const project = newProject(), page = project.pages[0];
  ['One', 'Two', 'Three'].forEach((label, i) => { addAt(page, 'details', null, i).props.label = label; });
  addBehaviour(page, page.children[0], 'onlyOneOpen'); page.children[1].props.open = page.children[2].props.open = 'yes';
  const p = await browser.newPage({ javaScriptEnabled: false });
  const opened = () => p.locator('details').evaluateAll((all) => all.map((d) => d.open));
  try {
    await p.setContent(siteFiles(project)[0].text);
    assert.deepEqual(await opened(), [false, true, false]);
    await p.locator('summary').nth(2).click(); assert.deepEqual(await opened(), [false, false, true]);
    await p.locator('summary').first().focus(); await p.keyboard.press('Enter'); assert.deepEqual(await opened(), [true, false, false]);
  } finally { await p.close(); }
});
