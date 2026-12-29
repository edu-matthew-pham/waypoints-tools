// Each app has its own records: a new app never opens with an earlier one's rows, a new version of an app keeps
// them, and a changed app's new link offers the records from the link before.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page, openApp, close, clickTop, BASE } from './helpers.mjs';

after(close);
const ab = (n) => `[data-ab="${n}"]`;
const text = (name, person, extra = '') => `# App ${name}

- event text: 3
- table jobs: name (remembered)

  | name |
  |---|
  | ${person} |

# Screen Home

- JobCards: cards; x: 16; y: 16; width: 358; height: 230; shows: jobs; titleField: "name"
- AddButton: button "Add"; x: 16; y: 300; width: 120; height: 40
${extra}
## AddButton clicked
- Add row to jobs: name = "Sam"
`;
const at = (p, n) => p.locator(`.stage:not(.design) ${ab('widget:' + n)}`);
// The app draws a moment after a click, so wait for the whole list, not just its last name
const cards = async (p, want) => {
  const now = async () => (await at(p, 'JobCards').innerText()).split('\n').filter(Boolean);
  await at(p, 'JobCards').waitFor();
  let got = await now();
  for (const end = Date.now() + 5000; got.join() !== want.join() && Date.now() < end; got = await now()) await p.waitForTimeout(50);
  assert.deepEqual(got, want);
};
const run = (p) => p.evaluate(() => window.__app.setTab('run'));
async function make(p, words, { edit = false, keep } = {}) {
  await clickTop(p, 'ai-create');
  if (edit) await p.click(ab('ai-mode-edit'));
  await p.click(ab('ai-tab-paste'));
  await p.fill(ab('paste-text'), words);
  await p.click(ab('paste-read'));
  await p.locator(ab('paste-out')).getByText(/^Ready:/).waitFor();
  const box = p.locator(ab('paste-keep-records')), ticked = await box.count() ? await box.isChecked() : null;
  if (keep !== undefined) await box.setChecked(keep);
  await p.click(ab('paste-make'));
  await p.locator('dialog[open]').waitFor({ state: 'detached' });
  await p.waitForFunction((n) => window.__app.S.project.name === n, words.match(/^# App (.*)/)[1]);
  await run(p);
  return ticked;
}
async function playLink(p) {
  await p.click(ab('share'));
  const url = await p.inputValue(ab('share-link'));
  await p.keyboard.press('Escape');
  return url;
}

test('a new app starts with its own rows, and each app keeps its own', async () => {
  const p = await page(); await openApp(p);
  await make(p, text('Garden Jobs', 'Rosa'));
  await at(p, 'AddButton').click(); await cards(p, ['Rosa', 'Sam']);
  assert.equal(await make(p, text('Paint Jobs', 'Zoe')), false, 'a different name: offered, not ticked');
  await cards(p, ['Zoe']);
  await at(p, 'AddButton').click(); await cards(p, ['Zoe', 'Sam']);
  // back to the first one, from Recent
  await p.click(ab('file'));
  await p.locator('.top .menu:not([hidden])').getByText('Garden Jobs').first().click();
  await p.waitForFunction(() => window.__app.S.project.name === 'Garden Jobs');
  await run(p); await cards(p, ['Rosa', 'Sam']);
  await p.reload(); await p.waitForSelector(ab('tab:design')); await run(p); await cards(p, ['Rosa', 'Sam']);
  assert.deepEqual(p.errors, []);
});

test('a new version of an app keeps its records, unless you say not to', async () => {
  const p = await page(); await openApp(p);
  await make(p, text('Garden Jobs', 'Rosa'));
  await at(p, 'AddButton').click(); await cards(p, ['Rosa', 'Sam']);
  assert.equal(await make(p, text('Garden Work', 'Rosa'), { edit: true }), true, 'Edit this app, with a new name');
  await cards(p, ['Rosa', 'Sam']);
  assert.equal(await make(p, text('Garden Work', 'Ida')), true, 'the same name');
  await cards(p, ['Rosa', 'Sam']);
  assert.equal(await make(p, text('Garden Work', 'Ida'), { keep: false }), true);
  await cards(p, ['Ida']);
  assert.deepEqual(p.errors, []);
});

test('an app from before 29 Dec 2026 still has what it kept', async () => {
  const p = await page(); await openApp(p);
  await make(p, text('Old Jobs', 'Rosa'));
  await p.evaluate(() => { // as an earlier version left it
    const old = structuredClone(window.__app.S.project); delete old.appId;
    localStorage.clear();
    localStorage.setItem('appbuilder.prototype.v1', JSON.stringify(old));
    localStorage.setItem('appbuilder.prototype.v1.remember.jobs', JSON.stringify([{ name: 'Lee' }]));
  });
  await p.reload(); await p.waitForSelector(ab('tab:design')); await run(p);
  await cards(p, ['Lee']);
  assert.equal(await make(p, text('Old Jobs', 'Rosa'), { edit: true }), true);
  await cards(p, ['Lee']);
  await make(p, text('Something Else', 'Zoe')); await cards(p, ['Zoe']);
  assert.deepEqual(p.errors, []);
});

test('Save and Open bring an app’s records back to that app, not to the one that’s open', async () => {
  const p = await page({ noSavePicker: true }); await openApp(p);
  await make(p, text('Garden Jobs', 'Rosa'));
  await at(p, 'AddButton').click(); await cards(p, ['Rosa', 'Sam']);
  const download = p.waitForEvent('download');
  await p.keyboard.press('Control+s');
  await p.locator(`${ab('save-confirm')}, .popmenu`).first().waitFor();
  if (await p.locator('.popmenu').count()) await p.click(ab('menu:save-to-this-computer'));
  await p.click(ab('save-confirm'));
  const path = await (await download).path();
  await make(p, text('Paint Jobs', 'Zoe'));
  const chooser = p.waitForEvent('filechooser');
  await clickTop(p, 'open');
  if (await p.locator('.popmenu').count()) await p.click(ab('menu:open-from-this-computer'));
  await (await chooser).setFiles(path);
  await p.waitForFunction(() => window.__app.S.project.name === 'Garden Jobs');
  await run(p); await cards(p, ['Rosa', 'Sam']);
  await p.click(ab('undo')); // Undo goes back to the other app
  await p.waitForFunction(() => window.__app.S.project.name === 'Paint Jobs');
  await run(p); await cards(p, ['Zoe']);
  assert.deepEqual(p.errors, []);
});

test('a changed app’s new link offers the records from the link before', async () => {
  const p = await page(); await openApp(p);
  await make(p, text('Garden Jobs', 'Rosa')); const one = await playLink(p);
  await make(p, text('Garden Jobs', 'Rosa', '- MoreText: text "New"; x: 16; y: 360\n'), { edit: true }); const two = await playLink(p);
  await make(p, text('Garden Jobs', 'Rosa', '- MoreText: text "Newer"; x: 16; y: 360\n'), { edit: true }); const three = await playLink(p);
  await make(p, text('Paint Jobs', 'Zoe')); const other = await playLink(p);
  assert.equal(new Set([one, two, three, other]).size, 4);
  const q = await p.context().newPage(), errors = []; q.on('pageerror', (e) => { if (!(process.env.BROWSER && /^ResizeObserver loop/.test(e.message))) errors.push(e.message); });
  const open = async (url) => { await q.goto('about:blank'); await q.goto(url); };
  const asked = q.locator(ab('earlier-records'));
  await open(one); await cards(q, ['Rosa']); await at(q, 'AddButton').click(); await cards(q, ['Rosa', 'Sam']);
  await open(other); await cards(q, ['Zoe']); assert.equal(await asked.count(), 0, 'another app isn’t offered them');
  await open(two); await asked.waitFor();
  await q.click(ab('earlier-yes')); await cards(q, ['Rosa', 'Sam']);
  await at(q, 'AddButton').click(); await cards(q, ['Rosa', 'Sam', 'Sam']);
  await open(two); await cards(q, ['Rosa', 'Sam', 'Sam']); assert.equal(await asked.count(), 0, 'asked once');
  await open(three); await q.click(ab('earlier-no')); await cards(q, ['Rosa']);
  await open(three); await cards(q, ['Rosa']); assert.equal(await asked.count(), 0, 'no is remembered');
  await open(one); await cards(q, ['Rosa', 'Sam']);
  // a copy opened from a link is a new app
  const ids = await p.evaluate(() => window.__app.S.project.appId);
  await open(BASE + 'index.html#open=' + other.split('#play=')[1]);
  await q.waitForFunction(() => window.__app?.S.project.name === 'Paint Jobs');
  assert.notEqual(await q.evaluate(() => window.__app.S.project.appId), ids);
  assert.deepEqual(errors, []); assert.deepEqual(p.errors, []);
});

test('a renamed export keeps the records it had', async () => {
  const p = await page(); await openApp(p);
  const exported = async () => {
    await p.click(ab('share')); await p.click(ab('share-tab-html'));
    const [d] = await Promise.all([p.waitForEvent('download'), p.click(ab('export-html-btn'))]);
    const html = readFileSync(await d.path(), 'utf8'); await p.keyboard.press('Escape'); return html;
  };
  await make(p, text('Garden Jobs', 'Rosa')); const one = await exported();
  await make(p, text('Garden Work', 'Rosa'), { edit: true }); const two = await exported();
  const q = await p.context().newPage(), errors = []; q.on('pageerror', (e) => { if (!(process.env.BROWSER && /^ResizeObserver loop/.test(e.message))) errors.push(e.message); });
  await q.route('https://files.test/**', (r) => r.fulfill({ contentType: 'text/html', body: r.request().url().endsWith('one') ? one : two }));
  await q.goto('https://files.test/one'); await at(q, 'AddButton').click(); await cards(q, ['Rosa', 'Sam']);
  await q.goto('https://files.test/two'); await cards(q, ['Rosa', 'Sam']);
  assert.deepEqual(errors, []); assert.deepEqual(p.errors, []);
});
