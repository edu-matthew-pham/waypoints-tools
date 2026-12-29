// Browser tests for §17: Create with text / AI, Spec export, Standalone .html export, and unified Share & export dialog.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { page, openApp, close, clickTop, ROOT } from './helpers.mjs';

after(close);

const VALID_AI_REPLY = [
  '**Logic overview**',
  '- Pressing Plus adds five to the score and updates the display.',
  '```markdown',
  '# App Score Counter',
  '',
  '- size: phone',
  '- variable score = 0',
  '',
  '---',
  '',
  '# Screen Home',
  '',
  '- Box: container; x: 20; y: 20; width: 350; height: 220; layout: "column"; gap: 12; padding: 14',
  '- Out: text "Score: 0"; width: 320; height: 36; in: Box',
  '- PlusBtn: button "+5"; width: 320; height: 48; in: Box',
  '',
  '// Keep the total and the displayed score in sync.',
  '## PlusBtn clicked',
  '- score += 5',
  '- Out.text = "Score: {score}"',
  '```',
].join('\n');

test('Create with AI button is shown at unlocked Level 4 and hidden on locked links or lower levels', async () => {
  const p = await page({ view: [1400, 860] });
  await openApp(p);
  assert.equal(await p.locator("[data-ab='ai-create']").count(), 1);

  await openApp(p, '?level=2');
  assert.equal(await p.locator("[data-ab='ai-create']").count(), 0);

  await openApp(p, '?level=4&lock=1');
  assert.equal(await p.locator("[data-ab='ai-create']").count(), 0);
  assert.deepEqual(p.errors, []);
});

test('Extensions can be turned on in a locked Level 4 lesson, without Online data', async () => {
  const p = await page({ view: [1400, 860] });
  await openApp(p, '?level=4&lock=1');
  await clickTop(p, 'extensions');
  assert.equal(await p.locator("[data-ab='ext:charts']").count(), 1);
  assert.equal(await p.locator("[data-ab='ext:online']").count(), 0);
  await p.click("[data-ab='ext:charts'] input");
  await p.click("[data-ab='ext-done']");
  assert.deepEqual(await p.evaluate(() => window.__app.S.project.extensions), ['charts']);

  await openApp(p);
  await clickTop(p, 'extensions');
  assert.equal(await p.locator("[data-ab='ext:online']").count(), 1);

  await openApp(p, '?level=2&lock=1');
  await p.click("[data-ab='options']");
  assert.equal(await p.locator("[data-ab='extensions']").count(), 0);
  assert.deepEqual(p.errors, []);
});

test('Create with AI dialog: prompt preview, error copy loop, and building a Container app from pasted text', async () => {
  const p = await page({ view: [1400, 860] });
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await openApp(p);

  await clickTop(p, 'ai-create');
  assert.match(await p.textContent('.ai-note'), /guide you step by step/i);

  await p.fill("[data-ab='ai-goal']", 'A simple score counter');
  await p.click("[data-ab='ai-copy-prompt']");
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(copied, /A simple score counter/);
  assert.match(copied, /Do NOT use `embed`/);
  assert.match(copied, /container:/i);
  // someone only types their idea: every extension and the testing instructions are in, and the choices are folded away
  for (const id of ['charts', 'music', 'model', 'export']) assert.match(copied, new RegExp('`' + id + '`'));
  assert.match(copied, /agent=1/);
  assert.equal(await p.isVisible('[data-ab="ai-ext:charts"]'), false); assert.equal(await p.isVisible('[data-ab=ai-device]'), false);
  await p.click('[data-ab=ai-more] > summary');
  assert.match(copied, /https:\/\/tools\.learningwaypoints\.com\/app-builder\/checker\.mjs/);
  await p.uncheck('[data-ab=ai-agent-testing]'); await p.uncheck('[data-ab="ai-ext:charts"]');
  await p.click('[data-ab=ai-copy-prompt]');
  assert.doesNotMatch(await p.evaluate(() => navigator.clipboard.readText()), /checker\.mjs|extension: charts|`charts`/);


  // Switch to Paste & build tab, test invalid text -> Copy errors for AI
  await p.click("[data-ab='ai-tab-paste']");
  await p.fill("[data-ab='paste-text']", '# App Broken\n\n# Screen Home\n\n## Home clicked\n- NotARealAction\n');
  await p.click("[data-ab='paste-read']");
  assert.equal(await p.isVisible("[data-ab='paste-copy-errors']"), true);
  await p.click("[data-ab='paste-copy-errors']");
  const errClip = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(errClip, /NotARealAction/);

  // Paste valid AI reply and build the app
  await p.fill("[data-ab='paste-text']", VALID_AI_REPLY);
  await p.click("[data-ab='paste-read']");
  assert.match(await p.textContent("[data-ab='paste-out']"), /Ready: “Score Counter”/);
  await p.click("[data-ab='paste-make']");

  assert.equal(await p.inputValue("[data-ab='project-name']"), 'Score Counter');
  assert.deepEqual(p.errors, []);
});

test('Unified Share & export: Link-only when locked, 3 tabs at Level 4, Spec download, and runnable standalone .html', async () => {
  const p = await page({ view: [1400, 860] });
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);

  // Locked mode -> Link-only dialog (no Web app / Spec tabs)
  await openApp(p, '?level=4&lock=1');
  await p.click("[data-ab='share']");
  assert.equal(await p.locator("[data-ab='share-tab-html']").count(), 0);
  assert.equal(await p.locator("[data-ab='share-tab-spec']").count(), 0);
  await p.keyboard.press('Escape');

  // Unlocked Level 4 -> Build Score Counter, then test Share & export
  await openApp(p);
  await clickTop(p, 'ai-create');
  await p.click("[data-ab='ai-tab-paste']");
  await p.fill("[data-ab='paste-text']", VALID_AI_REPLY);
  await p.click("[data-ab='paste-read']");
  await p.click("[data-ab='paste-make']");

  await p.click("[data-ab='share']");
  await p.waitForSelector("[data-ab='share-tab-link']");
  assert.equal(await p.isVisible("[data-ab='share-tab-link']"), true);
  assert.equal(await p.isVisible("[data-ab='share-tab-html']"), true);
  assert.equal(await p.isVisible("[data-ab='share-tab-spec']"), true);

  // Spec tab: copy handoff prompt & download spec .md
  await p.click("[data-ab='share-tab-spec']");
  await p.click("[data-ab='export-handoff-copy']");
  const handoff = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(handoff, /# Score Counter — App Spec/);
  assert.match(handoff, /Vanilla HTML \/ CSS \/ JS/);
  assert.match(handoff, /^#### Keep the total and the displayed score in sync\.$/m);

  // Web app (.html) tab: download standalone HTML and run it in a fresh Chromium page!
  await p.click("[data-ab='share-tab-html']");
  const [dl] = await Promise.all([
    p.waitForEvent('download'),
    p.click("[data-ab='export-html-btn']"),
  ]);
  assert.equal(dl.suggestedFilename(), 'Score-Counter.html');
  const exportedHtml = readFileSync(await dl.path(), 'utf8');
  assert.match(exportedHtml, /<title>Score Counter<\/title>/);

  // Open the exported standalone HTML directly and verify it runs interactively!
  const runner = await page({ view: [900, 760] });
  await runner.setContent(exportedHtml, { waitUntil: 'load' });
  assert.match(await runner.textContent('.play-made-link'), /Made with App Builder/);
  assert.equal(await runner.textContent("[data-ab='widget:Out']"), 'Score: 0');
  await runner.click("[data-ab='widget:PlusBtn']");
  await runner.waitForFunction(() => document.querySelector("[data-ab='widget:Out']")?.textContent === 'Score: 5', null, { timeout: 3000 });
  assert.equal(await runner.textContent("[data-ab='widget:Out']"), 'Score: 5');
  assert.deepEqual(runner.errors, []);
  assert.deepEqual(p.errors, []);
});

test('an app that reads is tried before it says Ready: what broke is listed and copied, and it can still be made', async () => {
  const p = await page({ view: [1400, 860] }), errors = []; p.on('pageerror', (e) => errors.push(String(e)));
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await openApp(p);
  await clickTop(p, 'ai-create'); await p.click("[data-ab='ai-tab-paste']");
  const app = (sum) => `# App Laps\n- variable total = 0\n# Screen Home\n- Laps: text input\n- Add: button "Add"\n## Add clicked\n- total = ${sum}\n`, out = () => p.textContent("[data-ab='paste-out']");
  await p.fill("[data-ab='paste-text']", app('Laps.text * 2')); await p.click("[data-ab='paste-read']");
  assert.match(await out(), /It reads, but something isn’t right yet/); assert.doesNotMatch(await out(), /Ready/);
  assert.match(await out(), /Line 6[\s\S]*When I pressed Add: Maths needs numbers/);
  assert.equal(await p.textContent("[data-ab='paste-make']"), 'Make it anyway'); assert.equal(await p.isEnabled("[data-ab='paste-make']"), true);
  await p.click("[data-ab='paste-copy-errors']"); await p.waitForFunction(() => document.querySelector("[data-ab='paste-copy-errors']").textContent === 'Copied errors');
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Line 6: `## Add clicked` — when I pressed Add/);
  await p.fill("[data-ab='paste-text']", app('Laps.text * 2') + '- UpdateStats()\n'); await p.click("[data-ab='paste-read']"); assert.match(await p.textContent("[data-ab='paste-cut']"), /copied before it finished/);
  await p.fill("[data-ab='paste-text']", app('float(Laps.text) * 2')); assert.equal(await p.textContent("[data-ab='paste-make']"), 'Make the app');
  await p.click("[data-ab='paste-read']"); assert.match(await out(), /Ready: “Laps”/); assert.match(await p.textContent("[data-ab='paste-tried']"), /I pressed the button.*That doesn’t prove it does what you wanted/);
  assert.equal(await p.isVisible("[data-ab='paste-copy-errors']"), false);
  await p.fill("[data-ab='paste-text']", app('Laps.text * 2')); await p.click("[data-ab='paste-read']"); await p.click("[data-ab='paste-make']");
  await p.waitForFunction(() => document.querySelector("[data-ab='project-name']")?.value === 'Laps'); assert.deepEqual(errors, []);
});

test('Tabs written with no height show what is in them, and a box too short is listed with the size it needs', async () => {
  const p = await page(); await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); await openApp(p);
  const app = (height) => ['# App Cut', '# Screen Home', '- Main: container; x: 20; y: 20; width: 700; height: 500; layout: "column"; gap: 10; padding: 10', '- Head: text "Hi"; height: 40; in: Main',
    `- Nav: tabs;${height} tabs: "One"; layout: "column"; gap: 10; padding: 10; in: Main`, '- A: button "A"; height: 100; in: Nav', '- Last: button "Last"; height: 100; in: Nav'].join('\n');
  await clickTop(p, 'ai-create'); await p.click("[data-ab='ai-tab-paste']");
  await p.fill("[data-ab='paste-text']", app(' height: 44;')); await p.click("[data-ab='paste-read']"); await p.click("[data-ab='paste-copy-errors']");
  await p.waitForFunction(() => document.querySelector("[data-ab='paste-copy-errors']").textContent === 'Copied errors');
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /Line 5[\s\S]*Nav is too short for what's in it, on its One tab: A and Last are cut off\. It's 44 and needs 272, so give it height: 272\./);
  await p.fill("[data-ab='paste-text']", app('')); await p.click("[data-ab='paste-read']"); await p.click("[data-ab='paste-make']");
  await p.waitForFunction(() => document.querySelector("[data-ab='project-name']")?.value === 'Cut'); await p.click("[data-ab='tab:run']");
  await p.waitForFunction(() => [...document.querySelectorAll("[data-ab='widget:Last']")].some((e) => e.offsetParent));
  const seen = await p.evaluate(() => { const box = (s) => [...document.querySelectorAll(s)].find((e) => e.offsetParent).getBoundingClientRect(); return [box("[data-ab='widget:Last']").bottom, box('.tabs-body').bottom]; });
  assert.ok(seen[0] <= seen[1], `Last ends at ${seen[0]}, its box at ${seen[1]}`);
  assert.deepEqual(p.errors, []); await p.context().close();
});

test('App Builder turns on the extensions an AI reply uses, says which, and leaves the rest off', async () => {
  const p = await page(); await openApp(p); await clickTop(p, 'ai-create'); await p.click("[data-ab='ai-tab-paste']");
  const app = ['# App Rain', '- extension midi', '- table Rain: day, mm (number)', '# Screen Home', '- Graph: chart; x: 20; y: 20; width: 400; height: 300; shows: Rain; chartType: "bar"; xField: "day"; yField: "mm"', '- Go: button "Go"; x: 20; y: 340; width: 100; height: 40', '## Go clicked', '- Add row to Rain: day = "Mon", mm = 4'].join('\n');
  await p.fill("[data-ab='paste-text']", app); await p.click("[data-ab='paste-read']");
  assert.equal(await p.textContent("[data-ab='paste-extensions']"), 'It uses Charts, so that extension is turned on.');
  await p.click("[data-ab='paste-make']"); await p.waitForFunction(() => document.querySelector("[data-ab='project-name']")?.value === 'Rain');
  await clickTop(p, 'extensions').catch(() => {}); assert.match(await p.textContent("[data-ab='extensions']"), /\(1\)/); assert.deepEqual(p.errors, []); await p.context().close();
});

test('Create with AI: the questions say what won\u2019t work and go into the prompt, and a reply with no app says so', async () => {
  const p = await page(); await openApp(p); await clickTop(p, 'ai-create');
  const ab = (id) => `[data-ab='${id}']`;
  await p.click(ab('idea:who:people')); assert.match(await p.textContent(ab('idea-note:who')), /won\u2019t see what each other types/);
  await p.click(ab('idea:who:one')); assert.equal(await p.isVisible(ab('idea-note:who')), false);
  await p.click(ab('idea:private:yes')); await p.click(ab('idea:private:yes')); assert.equal(await p.getAttribute(ab('idea:private:yes'), 'aria-pressed'), 'false', 'pressed again, it\u2019s taken back');
  await p.click(ab('idea:device:phone')); await p.click(ab('idea:closed:yes'));
  await p.click(`${ab('ai-more')} > summary`); assert.equal(await p.inputValue(ab('ai-device')), 'phone');
  await p.locator('.ai-preview-wrap', { has: p.locator(ab('ai-preview')) }).last().locator('summary').click();
  await p.waitForFunction(() => document.querySelector("[data-ab='ai-preview']").value);
  const prompt = await p.inputValue(ab('ai-preview'));
  assert.match(prompt, /## How it will be used\n- One person uses it, on one device\.\n- It's mostly used on a phone\.\n- They want things to happen while it's closed/); assert.match(prompt, /Screen size: `phone`/); assert.doesNotMatch(prompt, /private things/);
  await p.selectOption(ab('ai-device'), 'web'); assert.equal(await p.getAttribute(ab('idea:device:computer'), 'aria-pressed'), 'true');
  await p.click(ab('ai-tab-paste'));
  await p.fill(ab('paste-text'), 'Before I build it:\n\n1. Who will use it?\n2. Phone or computer?\n'); await p.click(ab('paste-read'));
  assert.match(await p.textContent(ab('paste-out')), /^There\u2019s no app in this yet\./);
  assert.equal(await p.isVisible(ab('paste-copy-errors')), false); assert.equal(await p.isEnabled(ab('paste-make')), false);
  await p.fill(ab('paste-text'), VALID_AI_REPLY); await p.click(ab('paste-read')); assert.match(await p.textContent(ab('paste-out')), /Ready: /);
  await p.close();
});

test('Create with AI links to the guide, and the guide names what is really in the window', async () => {
  const p = await page(); await openApp(p); await clickTop(p, 'ai-create');
  const href = await p.getAttribute("[data-ab='ai-guide']", 'href'); assert.match(href, /make-with-ai\.html$/);
  const html = readFileSync(join(ROOT, 'make-with-ai.html'), 'utf8'), app = readFileSync(join(ROOT, 'index.html'), 'utf8').replace(/\\u2019/g, '\u2019');
  assert.ok(html.includes('L4: Everything')); assert.match(await p.textContent('body'), /L4: Everything/);
  assert.ok(existsSync(join(ROOT, html.match(/<img src="([^"]+)"/)[1])));
  for (const said of ['Create with text / AI', 'Copy prompt', '2. Paste & build', 'Read it', 'Make the app', 'Copy errors for AI', 'Plan it first', 'Make these screens', 'Watch it being used', 'Everything left', 'Record a video', 'Copy what’s missing for AI', 'Just build it', 'Forget saved data', 'Edit this app', 'Keep the records you\u2019ve added', 'Use my records', 'Spec (.md)']) {
    assert.ok(html.includes(said.replace('&', '&amp;')), `guide: ${said}`); assert.ok(app.includes(said), `App Builder: ${said}`);
  }
  await p.close();
});
