// An app that fills in a form's box, and Number and Choices boxes: in the settings, in Preview and in the finished files. Everything is made up.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { newProject } from '../../src/core/tree.js';
import { readSiteText } from '../../src/core/site-text-read.js';
import { appFrameHtml } from '../../src/core/apps.js';
import { siteFiles } from '../../src/core/generate.js';
import { readEventText } from '../../../app-builder/src/core/event-text-read.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8'), TOOL = read('../../index.html'), PLAYER = read('../../../app-builder/app-player.js');
const { project: app, errors } = readEventText(`# App Class finder
- size: web
- web page: on
- sends to the page: param classChosen
- sends to the page: param people
- sends to the page: param before
# Screen Home
- ThrowButton: button "First throw"; x: 24; y: 24; width: 200; height: 44
- OddButton: button "Send odd things"; x: 24; y: 84; width: 200; height: 44
## ThrowButton clicked
- Send to WebPage: param classChosen = "First throw, Saturday 9 January"
- Send to WebPage: param people = 2
- Send to WebPage: param before = "yes"
## OddButton clicked
- Send to WebPage: param people = "lots"
- Send to WebPage: param before = "Maybe"
`);
assert.deepEqual(errors, []);
const TEXT = `# Site Thimblewick Pottery
# Page Home
- title: Thimblewick Pottery
- App class-finder: Find a class
- Form: Send
  - Short text: Which class?
    @filled in by: class-finder.classChosen
  - Number: How many people?
    @filled in by: class-finder.people
  - Choices: Have you been before?
    @filled in by: class-finder.before
    - No, first time
    - Yes`;
const data = 'data:application/json;base64,' + Buffer.from(JSON.stringify(app)).toString('base64'), base = newProject();
base.apps = [{ slug: 'class-finder', name: 'Class finder', device: 'web', data, messages: { sends: ['classChosen', 'people', 'before'], listens: [], choices: {} } }];
const site = readSiteText(TEXT, { base }); assert.deepEqual(site.errors, []);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

// form: where the boxes a person uses are. frame: the app
async function fills(form, frame) {
  const text = form.locator('input[type=text]'), number = form.locator('input[type=number]'), choice = form.locator('select');
  const wait = async (box, value) => { for (let i = 0; i < 50 && await box.inputValue() !== value; i++) await new Promise((r) => setTimeout(r, 100)); assert.equal(await box.inputValue(), value); };
  await frame.getByText('First throw', { exact: true }).waitFor(); assert.equal(await choice.inputValue(), '');
  await frame.getByText('First throw', { exact: true }).click();
  await wait(text, 'First throw, Saturday 9 January'); await wait(number, '2'); await wait(choice, 'Yes');
  await number.fill('3'); await choice.selectOption('No, first time'); await text.fill('Another day'); // the visitor has the last word
  await frame.getByText('Send odd things', { exact: true }).click(); await new Promise((r) => setTimeout(r, 400));
  assert.deepEqual([await text.inputValue(), await number.inputValue(), await choice.inputValue()], ['Another day', '3', 'No, first time']);
}

test('Preview: tapping in the app fills in the boxes, and Send shows them', async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } }), p = await context.newPage(), wrong = []; p.on('pageerror', (e) => wrong.push(e.message));
  await context.route('http://127.0.0.1:8151/site-builder/**', (r) => r.fulfill({ contentType: 'text/html', body: TOOL }));
  await context.route('http://127.0.0.1:8151/app-builder/app-player.js', (r) => r.fulfill({ contentType: 'application/javascript', body: PLAYER }));
  await context.addInitScript((s) => { try { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', JSON.stringify(s)); } catch { /* the app's own frame has no storage */ } }, site.project);
  await p.goto('http://127.0.0.1:8151/site-builder/'); await p.click('[data-do=preview]');
  await fills(p.locator('.live-forms'), p.frameLocator('.live-app-frame').first());
  await p.click('.live-forms button[type=submit]'); assert.match(await p.textContent('.sent-note'), /Another day[\s\S]*3[\s\S]*No, first time/);
  await context.close(); assert.deepEqual(wrong, []);
});

test('the finished website does the same, and a form with no script still works', async () => {
  const files = Object.fromEntries(siteFiles(site.project).map((f) => [f.name, f.text]));
  Object.assign(files, { 'apps/app-player.js': PLAYER, 'apps/class-finder/index.html': appFrameHtml(site.project.apps[0], JSON.stringify(app)) });
  const context = await browser.newContext(), p = await context.newPage(), wrong = []; p.on('pageerror', (e) => wrong.push(e.message));
  await context.route('http://site.example/**', (r) => { const name = new URL(r.request().url()).pathname.slice(1) || 'index.html'; return files[name] === undefined ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ body: files[name], contentType: { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript' }[name.split('.').pop()] }); });
  await p.goto('http://site.example/'); await fills(p.locator('form'), p.frameLocator('iframe.app-frame'));
  assert.deepEqual(wrong, []); await context.close();
});

test('settings: a Choices box and who fills in a box', async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } }), p = await context.newPage(), wrong = []; p.on('pageerror', (e) => wrong.push(e.message));
  await context.route('http://127.0.0.1:8151/**', (r) => r.fulfill(r.request().url().endsWith('.js') ? { contentType: 'application/javascript', body: PLAYER } : { contentType: 'text/html', body: TOOL }));
  await context.addInitScript((s) => { try { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', JSON.stringify(s)); } catch { /* the app's own frame has no storage */ } }, site.project);
  await p.goto('http://127.0.0.1:8151/site-builder/'); await p.click('.tile[data-add=form]');
  const code = async () => { if (!await p.locator('#code').isVisible()) await p.click('#panel-code'); return (await p.locator('#code').innerText()).replace(/\n\d+(?=\n)/g, ''); };
  await p.selectOption('[aria-label="Field 1 type"]', 'choice'); assert.equal(await p.inputValue('[data-sb=box-choices]'), 'Choice 1\nChoice 2');
  await p.fill('[data-sb=box-choices]', 'Saturday\nSunday\n'); assert.match(await code(), /<option>Saturday<\/option>\s*<option>Sunday<\/option>\s*<\/select>/);
  const from = p.locator('[data-sb=box-from]').nth(1); await from.selectOption({ label: 'Find a class: classChosen' }); assert.match(await code(), /type="email" name="email" data-filled-by="class-finder\.classChosen"/);
  await p.locator('[data-sb=box-from]').nth(1).selectOption(''); await p.selectOption('[aria-label="Field 1 type"]', 'number');
  assert.equal(await p.locator('[data-sb=box-choices]').count(), 0); assert.match(await code(), /<input type="number" step="any" name="your-name">/);
  await p.click('[data-do=undo]'); assert.match(await code(), /<option>Saturday/);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  assert.deepEqual(wrong, []); await context.close();
});
