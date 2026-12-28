// Code parts in the real App Builder: write one, try it, run it from events, see it fail, and take the app away as a file.
// Real Python (Pyodide) from python/, in the sealed runner; nothing here goes to the internet.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, loadProject, BASE, clickTop } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const shot = async (p, n) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${n}.png` }); };
const ab = (p, name) => p.locator(`[data-ab="${name}"]`);
const project = (p) => p.evaluate(() => window.__app.S?.project ?? window.__app.project());
const rowsOf = (l) => l.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));

test('the café stocktake: Python works out the order, and a new count changes it', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  await openApp(p); await loadProject(p, buildTemplate('cafe-stocktake'));
  await p.evaluate(() => window.__app.setTab('run'));
  const run = p.locator('.stage:not(.design)').last(), w = (n) => run.locator(`[data-ab="widget:${n}"]`);
  await w('OrderButton').click();
  await w('OrderText').getByText('3 thing(s) to order').waitFor();
  const text = async () => (await w('OrderTable').innerText()).replace(/\s+/g, ' ');
  assert.match(await text(), /Coffee 5 Flour 4 Milk 4/); await shot(p, 'cafe');
  await w('BackButton').click(); await w('StockTable').getByText('Coffee').click();
  await w('LeftInput').locator('input').fill('60'); await w('SaveButton').click(); await w('OrderButton').click();
  await w('OrderText').getByText('2 thing(s) to order').waitFor();
  assert.match(await text(), /Flour 4 Milk 4/);
  assert.deepEqual(p.errors, []);
});

test('writing one: + Code, rename, try it, a slip with its line, and the events that use it', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  await openApp(p);
  await loadProject(p, readEventText('# App A\n\n- extension code\n- variable apples = 4\n\n# Screen Home\n\n- Msg: text "Hi"\n').project);
  await ab(p, 'add-code').click();
  const name = p.getByLabel('Name of this code'); await name.fill('Twice'); await name.press('Enter');
  await ab(p, 'code-pane').waitFor();
  const given = ab(p, 'code-given'), editor = ab(p, 'code-editor').locator('.cm-content');
  await given.getByText('Your events give it number.').waitFor();
  assert.match(await editor.innerText(), /def Twice\(number\)/);
  await editor.click(); await p.keyboard.press('Control+a'); await p.keyboard.insertText('def Twice(apples, extra=1):\n    print("working")\n    return [{"n": apples * 2, "extra": extra}]\n');
  await given.getByText('apples, extra').waitFor();
  assert.equal(await ab(p, 'code-try:apples').inputValue(), 'apples', 'a variable with the same name is offered');
  await ab(p, 'code-try').click();
  await ab(p, 'code-result').waitFor();
  assert.deepEqual(await rowsOf(ab(p, 'code-result')), [['8', '1']]);
  assert.match(await ab(p, 'code-printed').innerText(), /working/); await shot(p, 'editor');

  await editor.click(); await p.keyboard.press('Control+a'); await p.keyboard.insertText('def Twice(apples):\n    return aples * 2\n');
  await ab(p, 'code-try').click(); await ab(p, 'code-problem').waitFor();
  assert.match(await ab(p, 'code-problem').innerText(), /line 2/i); assert.match(await ab(p, 'code-show-line').innerText(), /2/);
  assert.equal(await ab(p, 'code-editor').locator('.cm-badline').count(), 1); await shot(p, 'slip');

  // Undo is one step for a burst, and the text view has the code
  await p.waitForTimeout(500);
  await p.evaluate(() => { window.__app.setTab('events'); });
  await p.locator('[data-ab="sheet:screen"]').click();
  assert.equal(await ab(p, 'code-pane').isVisible(), false);
  await ab(p, 'code:Twice').click(); assert.match(await editor.innerText(), /aples/);

  // the other language: code that's been changed isn't thrown away
  await ab(p, 'code-lang').selectOption('javascript'); assert.match(await editor.innerText(), /aples/);
  await given.getByText('function Twice(').waitFor();
  await editor.click(); await p.keyboard.press('Control+a'); await p.keyboard.insertText('function Twice(apples) {\n  while (true) {}\n}\n');
  await ab(p, 'code-try').click(); await ab(p, 'code-problem').getByText(/5 seconds/).waitFor(); // and App Builder is still alive
  await editor.click(); await p.keyboard.press('Control+a'); await p.keyboard.insertText('function Twice(apples) {\n  return apples * 2;\n}\n');
  await ab(p, 'code-try').click(); await ab(p, 'code-result').waitFor(); assert.equal(await ab(p, 'code-result').innerText(), '8');
  assert.deepEqual(p.errors, []);
});

test('the action’s boxes come from the code’s first line, and rename and delete look after the events', async () => {
  const p = await page(); p.setDefaultTimeout(8000);
  await openApp(p); await loadProject(p, buildTemplate('cafe-stocktake'));
  await p.evaluate(() => window.__app.setTab('events'));
  const sheet = p.locator('event-sheet').first(); assert.match(await sheet.innerText(), /OrderList/); await shot(p, 'events');
  await ab(p, 'code:OrderList').click(); await ab(p, 'code-menu').click(); await p.getByRole('menuitem', { name: 'Delete code' }).click();
  await p.getByText(/OrderList is still used on Stock/).first().waitFor();
  await ab(p, 'code-name').click(); await ab(p, 'code-pane').getByLabel('Name').fill('Shopping'); await p.keyboard.press('Enter');
  await ab(p, 'code:Shopping').waitFor(); assert.match(await ab(p, 'code-editor').innerText(), /def Shopping\(/);
  await p.locator('[data-ab="sheet:screen"]').click(); assert.match(await sheet.innerText(), /Shopping/); assert.doesNotMatch(await sheet.innerText(), /OrderList/);
  assert.deepEqual(p.errors, []);
});

test('as a downloaded file, the app runs its Python from the tools site, and says so when it can’t', async () => {
  const shell = readFileSync(new URL('../../player-shell.html', import.meta.url), 'utf8');
  const html = shell.replace('/*__AB_PROJECT__*/null', () => JSON.stringify(buildTemplate('cafe-stocktake')).replace(/</g, '\\u003c'));
  for (const online of [true, false]) {
    const p = await page(); p.setDefaultTimeout(20000); const asked = [];
    await p.route('https://tools.learningwaypoints.com/**', async (r) => {
      const path = new URL(r.request().url()).pathname; asked.push(path);
      if (!online || !path.startsWith('/app-builder/python/')) return r.abort();
      return r.fulfill({ body: readFileSync(new URL('../..' + path.replace('/app-builder', ''), import.meta.url)), contentType: /wasm$/.test(path) ? 'application/wasm' : /json$/.test(path) ? 'application/json' : 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
    });
    await p.route(BASE + 'my-app.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
    await p.goto(BASE + 'my-app.html');
    await p.locator('[data-ab="widget:OrderButton"]').click();
    if (online) await p.getByText('3 thing(s) to order').waitFor(); else await p.getByText(/couldn’t be worked out/).first().waitFor();
    assert.ok(asked.some((a) => a.startsWith('/app-builder/python/')));
    await shot(p, online ? 'file' : 'file-offline');
  }
});
