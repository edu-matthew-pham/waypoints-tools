// The Code box in the real App Builder: write code in it, run it, see its checks, and use it from events; the keyboard; themes;
// and an app taken away as a file. Real Python (Pyodide) from python/, in the sealed runner; nothing here goes to the internet.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const shot = async (p, n) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${n}.png` }); };
const run = async (p) => { await p.evaluate(() => window.__app.setTab('run')); const s = p.locator('.stage:not(.design)').last(); return (n) => s.locator(`[data-ab="widget:${n}"]`); };
const app = (lang, code, more = '') => { const r = readEventText(`# App A\n\n- event text: 3\n- extension code\n- variable typed = 0\n\n# Screen Home\n\n- Box: code box; x: 10; y: 10; width: 400; height: 340\n\n  ~~~${lang}\n${code.split('\n').map((l) => '  ' + l).join('\n')}\n  ~~~\n\n- Msg: text ""; x: 10; y: 400; width: 400; height: 60\n${more}`); assert.deepEqual(r.errors, []); return r.project; };

test('Code Practice: a wrong answer, a slip, then a right one, and on to the next task', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  await openApp(p); await loadProject(p, buildTemplate('code-practice'));
  const w = await run(p), box = w('AnswerBox'), code = box.getByRole('textbox'), out = box.getByRole('status');
  assert.match(await code.inputValue(), /def double\(n\):\n {4}return n\n/);
  await box.getByRole('button', { name: 'Run' }).click();
  await w('SaidText').getByText('double(4) gave 4. It should be 8.').waitFor();
  await out.getByText('1 of 3 checks passed').waitFor(); assert.match(await out.innerText(), /^4\n/); await shot(p, 'wrong');
  assert.equal(await w('NextButton').locator('button').isDisabled(), true);

  await code.fill('def double(n):\n    return m * 2\n'); await box.getByRole('button', { name: 'Run' }).click();
  await out.getByText(/double\(4\) stopped on line 2: .*\bm\b/).waitFor(); await shot(p, 'slip');
  assert.equal(await box.locator('.cbx-line.bad .cbx-n').innerText(), '2');

  await code.fill('def double(n):\n    return n * 2\n'); await code.press('Control+Enter');
  await w('SaidText').getByText('That’s right.').waitFor(); await out.getByText('All 3 checks passed').waitFor(); await shot(p, 'right');
  await w('NextButton').click(); await w('PlaceText').getByText('Task 2 of 4').waitFor();
  assert.match(await code.inputValue(), /def greet/); assert.equal((await out.innerText()).trim(), '', 'the last task’s results have gone');
  await code.fill('x'); await box.getByRole('button', { name: 'Start again' }).click();
  await p.waitForFunction((el) => el.value.startsWith('def greet'), await code.elementHandle()); // this task's code, not the first one's
  assert.deepEqual(p.errors, []);
});

test('typing: the coloured copy lies exactly under what is typed, Tab and Enter indent, Escape then Tab leaves', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  await openApp(p); await loadProject(p, app('javascript', 'let a = 1;', '\n## Box.text changed\n- typed = typed + 1\n- Msg.text = "typed {typed}"\n'));
  const w = await run(p), box = w('Box'), code = box.getByRole('textbox');
  await code.click(); await p.keyboard.press('Control+a'); await p.keyboard.type('if (true) {'); await p.keyboard.press('Enter'); await p.keyboard.type('b();');
  assert.equal(await code.inputValue(), 'if (true) {\n  b();');
  await p.keyboard.press('Tab'); assert.equal(await code.inputValue(), 'if (true) {\n  b();  ');
  await p.keyboard.press('Shift+Tab'); assert.equal(await code.inputValue(), 'if (true) {\nb();  ');
  await w('Msg').getByText(/typed \d+/).waitFor();
  await code.fill('const s = "' + 'long words that go over the line '.repeat(8) + '";\n'.repeat(1) + 'x\n'.repeat(30)); await p.waitForTimeout(100);
  const at = await box.evaluate((el) => { const t = el.querySelector('.cbx-text'), c = el.querySelector('.cbx-colours'), a = getComputedStyle(t), b = getComputedStyle(c); return { need: t.scrollHeight, tall: c.offsetHeight, w: [t.clientWidth, c.clientWidth], font: [a.font, b.font], pad: [a.padding, b.padding], inner: el.querySelector('.cbx-in').offsetHeight, scrolls: el.querySelector('.cbx-code').scrollHeight > el.querySelector('.cbx-code').clientHeight }; });
  assert.ok(Math.abs(at.need - at.tall) <= 2, JSON.stringify(at)); assert.equal(at.w[0], at.w[1]); assert.equal(at.font[0], at.font[1]); assert.equal(at.pad[0], at.pad[1]); assert.ok(at.scrolls);
  await shot(p, 'typing');
  await code.press('Escape'); await code.press('Tab');
  assert.equal(await box.getByRole('button', { name: 'Run' }).evaluate((b) => b === document.activeElement), true);
  assert.deepEqual(p.errors, []);
});

test('its own loop that never ends is stopped, the app carries on, and events can run and turn off a plain box', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  const project = app('javascript', 'while (true) {}', '- Go: button "Go"; x: 10; y: 480; width: 100; height: 44\n\n## Go clicked\n- Run Box\n\n## Box failed\n- Msg.text = "{Box.problem}"\n\n## Box finished\n- Msg.text = "printed {Box.printed}"\n- Box.enabled = false\n');
  await openApp(p); await loadProject(p, project);
  const w = await run(p), code = w('Box').getByRole('textbox');
  await w('Go').click(); await w('Box').getByRole('button', { name: 'Running…' }).waitFor();
  await w('Msg').getByText(/5 seconds/).waitFor();
  await code.fill('console.log(6 * 7)'); await w('Go').click(); await w('Msg').getByText('printed 42').waitFor();
  assert.equal(await code.isDisabled(), true); assert.equal(await w('Box').getByRole('button', { name: 'Run' }).isDisabled(), true);
  assert.deepEqual(p.errors, []);
});

test('Design: its settings change it, and every look can be read', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  await openApp(p); const project = buildTemplate('code-practice'); await loadProject(p, project);
  await p.evaluate(() => window.__app.setTab('design'));
  const box = p.locator('.stage.design [data-ab="widget:AnswerBox"]'); await box.click({ position: { x: 200, y: 200 } });
  await p.locator('textarea[data-ab="prop:text"]').fill('def f():\n    return "hi"\n');
  assert.equal(await box.locator('textarea').inputValue(), 'def f():\n    return "hi"\n');
  await p.locator('[data-ab="prop:look"]').selectOption('plain'); await box.locator('.cbx.plain').waitFor(); assert.equal(await box.locator('.cbx-bar').isVisible(), false);
  await p.locator('[data-ab="prop:look"]').selectOption('full'); await p.locator('[data-ab="prop:language"]').selectOption('javascript');
  await box.getByText('JavaScript').waitFor(); assert.equal(await p.locator('[data-ab="prop:source"]').inputValue(), 'tests'); await shot(p, 'design');
  // 4.5 to 1 for every colour of word, on every theme
  const low = await box.evaluate((el) => { // eslint-disable-line
    const rgb = (c) => { const x = document.createElement('i'); x.style.color = c; document.body.append(x); const v = getComputedStyle(x).color.match(/[\d.]+/g).slice(0, 3).map(Number); x.remove(); return v; };
    const lum = (c) => rgb(c).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const stage = el.closest('.stage'), was = stage.dataset.theme, out = [];
    for (const t of ['light', 'dark', 'warm', 'contrast']) {
      stage.dataset.theme = t; const s = getComputedStyle(el.querySelector('.cbx')), v = (n) => s.getPropertyValue(n).trim();
      for (const [f, b] of [['--cink', '--cbg'], ['--cn', '--cbg'], ['--cn', '--cbar'], ['--ckey', '--cbg'], ['--cstr', '--cbg'], ['--cnum', '--cbg'], ['--cnote', '--cbg'], ['--cno', '--cbg'], ['--ckey', '--cbad'], ['--cstr', '--cbad'], ['--cnum', '--cbad'], ['--cnote', '--cbad']]) { const [x, y] = [lum(v(f)), lum(v(b))].sort((p, q) => q - p), r = (x + 0.05) / (y + 0.05); if (r < 4.5) out.push(`${t} ${f} on ${b}: ${r.toFixed(2)}`); }
    }
    stage.dataset.theme = was; return out;
  });
  assert.deepEqual(low, []); assert.deepEqual(p.errors, []);
});

test('a web page: drawn beside its code, drawn again when it is run, and a loop that never ends doesn’t freeze the app', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  await openApp(p); await loadProject(p, app('html', '<h1>Hello</h1>\n<button onclick="out.textContent = \'Pressed\'">Go</button>\n<p id="out"></p>\n<a href="https://example.com/">away</a>', '\n## Box finished\n- Msg.text = "ran {Box.printed}"\n\n## Box failed\n- Msg.text = Box.problem\n'));
  const w = await run(p), box = w('Box'), code = box.getByRole('textbox'), drawn = box.frameLocator('.cbx-page'), press = () => box.getByRole('button', { name: 'Run', exact: true }).click();
  await drawn.getByRole('heading', { name: 'Hello' }).waitFor(); await drawn.getByRole('button').click(); await drawn.getByText('Pressed').waitFor();
  await drawn.getByText('away').click(); await drawn.getByRole('heading', { name: 'Hello' }).waitFor();
  await code.fill('<h1>Bye</h1>\n<script>console.log(1 + 1)</script>'); assert.equal(await drawn.getByRole('heading').innerText(), 'Hello', 'only when it is run');
  await press(); await drawn.getByRole('heading', { name: 'Bye' }).waitFor(); await w('Msg').getByText('ran 2').waitFor(); await shot(p, 'page');
  await code.fill('<p>x</p>\n<script>\nlet n = 0;\nwhile (true) n++;\n</script>'); await press();
  await w('Msg').getByText(/Line 4: This loop was stopped/).waitFor(); assert.equal(await box.locator('.cbx-line.bad .cbx-n').innerText(), '4');
  await code.fill('<h1>Back</h1>'); await press(); await drawn.getByRole('heading', { name: 'Back' }).waitFor();
  assert.deepEqual(p.errors.filter((e) => !/loop was stopped/.test(e)), []); // that one is the page's own
});

test('Web Page Practice: every task starts wrong, and its right answer passes', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  await openApp(p); await loadProject(p, buildTemplate('web-page-practice'));
  const w = await run(p), box = w('AnswerBox'), code = box.getByRole('textbox'), press = () => box.getByRole('button', { name: 'Run', exact: true }).click();
  const fix = [(c) => '<h1>Reef Club</h1>' + c, (c) => c.replace('Clownfish', '<li>Clownfish</li>').replace('Octopus', '<li>Octopus</li>'), (c) => c.replace('black', 'navy'), (c) => c.replace('turtles = 1', 'turtles += 1')];
  for (const [i, right] of fix.entries()) {
    await w('PlaceText').getByText(`Task ${i + 1} of 4`).waitFor();
    await press(); await box.locator('.cbx-sum').waitFor(); assert.match(await box.locator('.cbx-sum').innerText(), /^\d of/); assert.equal(await w('NextButton').locator('button').isDisabled(), true);
    await code.fill(right(await code.inputValue())); await press(); await box.getByText(/^All \d checks passed/).waitFor(); await w('SaidText').getByText('That’s right.').waitFor();
    if (i === 2) await shot(p, 'pages');
    await w('NextButton').click();
  }
  await w('SaidText').getByText('You’ve finished every task.').waitFor(); assert.deepEqual(p.errors, []);
});

test('Code Practice: every task starts wrong, and its right answer passes', async () => {
  const p = await page(); p.setDefaultTimeout(20000);
  await openApp(p); await loadProject(p, buildTemplate('code-practice'));
  const w = await run(p), box = w('AnswerBox'), code = box.getByRole('textbox'), press = () => box.getByRole('button', { name: 'Run', exact: true }).click();
  for (const [i, right] of [(c) => c.replace('return n', 'return n * 2'), (c) => c.replace('"Hello"', '"Hello " + name'), (c) => c.replace('>', '>='), (c) => c.replace('answer = price', 'answer += price')].entries()) {
    await w('PlaceText').getByText(`Task ${i + 1} of 4`).waitFor();
    await press(); await box.locator('.cbx-sum').waitFor(); assert.match(await box.locator('.cbx-sum').innerText(), /^\d of/);
    await code.fill(right(await code.inputValue())); await press(); await box.getByText(/^All \d checks passed/).waitFor(); await w('NextButton').click();
  }
  await w('SaidText').getByText('You’ve finished every task.').waitFor(); assert.deepEqual(p.errors, []);
});
