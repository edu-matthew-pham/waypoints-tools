// One chosen in WebKit, the engine Safari uses: the exported page's own script and CSS.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { webkit } from 'playwright';
import { newProject, addAt } from '../../src/core/tree.js';
import { addBehaviour } from '../../src/core/behaviours.js';
import { siteFiles } from '../../src/core/generate.js';

const browser = await webkit.launch();
after(() => browser.close());

test('the button pressed stays marked, by mouse and keyboard', async () => {
  const project = newProject(), page = project.pages[0];
  ['One', 'Two', 'Three'].forEach((text, i) => { addAt(page, 'actionButton', null, i).props.text = text; });
  addBehaviour(page, page.children[0], 'oneChosen');
  const files = siteFiles(project), text = (name) => files.find((f) => f.name === name).text, p = await browser.newPage();
  const pressed = () => p.locator('button').evaluateAll((all) => all.map((b) => b.getAttribute('aria-pressed')));
  try {
    await p.setContent(text('index.html').replace(/<script.*<\/script>/, '').replace(/<link.*>/, `<style>${text('css/style.css')}</style>`));
    await p.addScriptTag({ content: text('js/one-chosen.js') });
    assert.deepEqual(await pressed(), ['false', 'false', 'false']);
    await p.locator('button').nth(2).click(); assert.deepEqual(await pressed(), ['false', 'false', 'true']);
    await p.locator('button').first().focus(); await p.keyboard.press('Enter'); assert.deepEqual(await pressed(), ['true', 'false', 'false']);
  } finally { await p.close(); }
});
