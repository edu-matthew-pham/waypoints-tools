// Full screen on an app and on a Text section, from the built files: the exported folder, Preview, Settings and a shared link.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { add, newProject, readProject } from '../../src/core/tree.js';
import { siteFiles } from '../../src/core/generate.js';
import { appFrameHtml, appPath, appSize, sizeFacts } from '../../src/core/apps.js';
import { readEventText } from '../../../app-builder/src/core/event-text-read.js';
import { encodeSite } from '../../src/core/share-link.js';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const HTML = read('../../index.html'), PLAYER = read('../../../app-builder/app-player.js');
const BASE = 'http://127.0.0.1:8132/';
const browser = await (process.env.BEHAVIOUR_WEBKIT ? webkit.launch() : chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }));
after(() => browser.close());

// A wide app that counts presses, so a restart would show, and with nothing about messages in it
const counterApp = readEventText(`# App Counter
# Screen Home
- Go: button; text: "Go"
- Out: text; text: "none"
## Go is clicked
- Set Out text to "pressed"
`);
assert.deepEqual(counterApp.errors, []);
const counter = (extra = {}) => ({ ...structuredClone(counterApp.project), device: 'wide', fit: 16, ...extra });
const dataOf = (app) => 'data:application/json;base64,' + Buffer.from(JSON.stringify(app)).toString('base64');

function site({ app = counter(), appProps = {}, long = 3, css = '', nested = false } = {}) {
  const project = newProject(), page = project.pages[0];
  project.apps = [{ slug: 'counter', name: 'Counter', device: app.device, data: dataOf(app), ...appSize(sizeFacts(app)) }];
  project.customCss = css || undefined;
  add(page, null, 'heading').props.text = 'A page';
  for (let i = 0; i < 12; i++) add(page, null, 'paragraph').props.text = 'Before ' + i;
  const verse = add(page, null, 'section');
  verse.props.fill = 'yes';
  verse.children.length = 1; verse.children[0].props.text = 'The verse';
  for (let i = 0; i < long; i++) add(page, verse.id, 'paragraph').props.text = `Line ${i} of the verse`;
  Object.assign(add(page, nested ? verse.id : null, 'app').props, { app: 'counter', title: 'Counter', fill: 'yes' }, appProps);
  add(page, null, 'link').props.text = 'After';
  for (let i = 0; i < 30; i++) add(page, null, 'paragraph').props.text = 'After ' + i;
  return readProject(project);
}
function exported(project, change = (f) => f) {
  const dir = mkdtempSync(join(tmpdir(), 'full-'));
  const app = JSON.parse(Buffer.from(project.apps[0].data.split(',')[1], 'base64').toString());
  const files = [...siteFiles(project), { name: 'apps/app-player.js', text: PLAYER }, { name: appPath(project.apps[0].slug), text: appFrameHtml(project.apps[0], JSON.stringify(app)) }];
  for (const f of files.map(change)) { mkdirSync(dirname(join(dir, f.name)), { recursive: true }); writeFileSync(join(dir, f.name), f.text); }
  return pathToFileURL(join(dir, 'index.html')).href;
}
async function visit(url, viewport = { width: 1366, height: 768 }, options = {}) {
  const context = await browser.newContext({ viewport, ...options }), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  return { page, errors, app: page.frameLocator('iframe.app-frame'), full: page.locator('.fills-screen'), button: (name) => page.getByRole('button', { name, exact: true }), done: async () => { assert.deepEqual(errors, []); await context.close(); } };
}
const focused = (page) => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
const fillsWindow = async (page) => {
  const box = await page.locator('.fills-screen').boundingBox(), { width, height } = page.viewportSize();
  assert.ok(Math.abs(box.x) < 1 && Math.abs(box.y) < 1 && Math.abs(box.width - width) < 1 && Math.abs(box.height - height) < 1, JSON.stringify(box));
};

test('an app in an exported folder fills the window, carries on, and Escape inside it comes back to the same place', async () => {
  const { page, app, full, button, done } = await visit(exported(site()));
  await app.getByText('Go', { exact: true }).click();
  await app.getByText('pressed').waitFor();
  const small = (await app.locator('.stage').boundingBox()).width;
  await button('Full screen: Counter').scrollIntoViewIfNeeded();
  const was = await page.evaluate(() => scrollY);
  assert.ok(was > 0);
  await button('Full screen: Counter').click();
  await fillsWindow(page);
  assert.equal(await full.getAttribute('role'), 'dialog');
  assert.equal(await full.getAttribute('aria-modal'), 'true');
  assert.equal(await full.getAttribute('aria-label'), 'Counter');
  assert.equal(await focused(page), 'Exit full screen: Counter');
  await app.getByText('pressed').waitFor(); // it didn't start again
  assert.ok((await app.locator('.stage').boundingBox()).width > small * 1.2, 'the app grew');
  assert.equal(await page.getByRole('link', { name: 'After' }).count(), 0, 'the rest of the page isn’t read out');
  await app.getByText('Go', { exact: true }).click(); // the keyboard is in the app now
  await page.keyboard.press('Escape');
  await full.waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => scrollY), was);
  assert.equal(await focused(page), 'Full screen: Counter');
  await app.getByText('pressed').waitFor();
  await page.waitForTimeout(100);
  assert.ok(Math.abs((await app.locator('.stage').boundingBox()).width - small) < 1, 'and it’s its own size again');
  assert.equal(await page.locator('[inert], .holds-full-screen, .has-full-screen, [aria-modal]').count(), 0);
  // Escape in the app does nothing to a page that isn't full screen, and it opens again
  await app.getByText('Go', { exact: true }).click();
  await page.keyboard.press('Escape');
  await button('Full screen: Counter').click();
  await button('Exit full screen: Counter').click();
  await full.waitFor({ state: 'detached' });
  await done();
});

test('an app that isn’t fitted grows too, and one that reloads while it’s full screen still hears Escape', async () => {
  const { page, app, full, button, done } = await visit(exported(site({ app: counter({ fit: undefined, device: 'phone' }) })), { width: 1366, height: 1000 });
  const small = (await app.locator('.stage').boundingBox()).height;
  await button('Full screen: Counter').click();
  await page.waitForTimeout(150);
  assert.ok((await app.locator('.stage').boundingBox()).height > small * 1.1);
  await page.locator('iframe.app-frame').evaluate((f) => { f.src = f.src + '?again'; });
  await page.waitForTimeout(600);
  assert.ok((await app.locator('.stage').boundingBox()).height > small * 1.1);
  await app.getByText('Go', { exact: true }).click();
  await page.keyboard.press('Escape');
  await full.waitFor({ state: 'detached' });
  await done();
});

for (const [width, height] of [[1366, 768], [1180, 820], [844, 390], [390, 844]]) {
  test(`the words of a section grow to fit ${width} by ${height}, with nothing cut off`, async () => {
    const { page, full, button, done } = await visit(exported(site({ long: 5 })), { width, height });
    const heading = page.getByRole('heading', { name: 'The verse' }), size = async () => (await heading.boundingBox()).height;
    const before = await size();
    await button('Full screen: The verse').click();
    await fillsWindow(page);
    assert.ok(await full.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1), 'nothing cut off');
    if (height > 400) assert.ok(await size() > before * 1.2, `${before} to ${await size()}`);
    const b = await button('Exit full screen: The verse').boundingBox(), t = await heading.boundingBox();
    assert.ok(b.y + b.height <= t.y + 1, 'the button is clear of the words');
    await page.keyboard.press('Escape');
    assert.equal(await full.count(), 0);
    assert.ok(Math.abs(await size() - before) < 1);
    assert.equal(await page.locator('.text-section').getAttribute('style'), null);
    await done();
  });
}

test('a section too long for the window keeps its size and scrolls down, not sideways', async () => {
  const { page, full, button, done } = await visit(exported(site({ long: 80 })), { width: 900, height: 600 });
  await button('Full screen: The verse').click();
  const at = await full.evaluate((e) => ({ words: getComputedStyle(e).getPropertyValue('--words'), down: e.scrollHeight > e.clientHeight + 100, sideways: e.scrollWidth - e.clientWidth }));
  assert.deepEqual(at, { words: '1', down: true, sideways: 0 });
  await done();
});

test('Tab stays in what’s full screen', async () => {
  const { page, button, done } = await visit(exported(site()));
  await button('Full screen: The verse').click();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement.closest('.fills-screen'))));
  }
  await done();
});

test('a page’s own CSS can’t leave part of the page showing', async () => {
  const css = 'body { transform: translateX(3px); filter: grayscale(0); }\n.text-section { position: relative; max-width: 20rem; margin: 3rem; }\n.app-part { position: relative; z-index: 0; }\n.custom-html { position: relative; z-index: 999; }';
  const { page, button, done } = await visit(exported(site({ css })));
  for (const name of ['The verse', 'Counter']) {
    await button('Full screen: ' + name).click();
    await fillsWindow(page);
    await button('Exit full screen: ' + name).click();
  }
  await done();
});

test('an app inside a section: each has its button, and Escape in the app closes the section', async () => {
  const { page, app, full, button, done } = await visit(exported(site({ nested: true })));
  await button('Full screen: Counter').click();
  await fillsWindow(page);
  await button('Exit full screen: Counter').click();
  await button('Full screen: The verse').click();
  await fillsWindow(page);
  assert.equal(await page.locator('.app-part .full-screen-button').isVisible(), false);
  await app.getByText('Go', { exact: true }).click();
  await page.keyboard.press('Escape');
  await full.waitFor({ state: 'detached' });
  await done();
});

test('a phone held upright is told to turn, only for a wide app', async () => {
  for (const [app, viewport, shows] of [[counter(), { width: 390, height: 844 }, true], [counter(), { width: 844, height: 390 }, false], [counter({ device: 'phone', fit: undefined }), { width: 390, height: 844 }, false]]) {
    const { page, button, done } = await visit(exported(site({ app, appProps: { size: 'whole' } })), viewport);
    await page.frameLocator('iframe.app-frame').locator('.stage').waitFor();
    await button('Full screen: Counter').click();
    await page.waitForTimeout(200);
    assert.equal(await page.getByText('Turn your phone sideways').isVisible(), shows);
    await done();
  }
});

test('without the script there’s no dead button', async () => {
  const url = exported(site());
  const off = await visit(url, undefined, { javaScriptEnabled: false });
  assert.equal(await off.page.locator('.full-screen-button').first().isVisible(), false);
  assert.ok(await off.page.getByText('Line 0 of the verse').isVisible());
  await off.done();
  const lost = await visit(exported(site(), (f) => (f.name === 'js/full-screen.js' ? { ...f, name: 'js/lost.js' } : f)));
  assert.equal(await lost.page.locator('.full-screen-button').first().isVisible(), false);
  await lost.done();
});

// ---- In Site Builder ----
async function builder(project) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await context.route(BASE + 'site-builder/**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await context.route(BASE + 'app-builder/app-player.js', (r) => r.fulfill({ contentType: 'application/javascript', body: PLAYER }));
  await context.addInitScript((p) => { try { if (!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project', JSON.stringify(p)); } catch { /* a sandboxed frame */ } }, project);
  const p = await context.newPage(), errors = [];
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(BASE + 'site-builder/');
  return { p, view: () => p.locator('#app').getAttribute('data-view'), inPage: p.frameLocator('iframe[title="Preview of your page"]'), live: p.frameLocator('iframe.live-app-frame'), done: async () => { assert.deepEqual(errors, []); await context.close(); } };
}

test('Preview: Escape closes full screen first and leaves Preview second, from the page and from inside the app', async () => {
  const { p, view, inPage, live, done } = await builder(site());
  await p.locator('[data-do=preview]').click();
  await live.getByText('Go', { exact: true }).click();
  await live.getByText('pressed').waitFor();
  const pane = await p.locator('.scroller').boundingBox(), full = inPage.locator('.fills-screen');
  const button = (name) => inPage.getByRole('button', { name, exact: true });
  const top = () => p.locator('.scroller').evaluate((e) => e.scrollTop);
  await button('Full screen: Counter').scrollIntoViewIfNeeded();
  const was = await top();
  assert.ok(was > 0, 'scrolled down to it');
  await button('Full screen: Counter').click();
  const box = await full.boundingBox();
  assert.ok(Math.abs(box.y - pane.y) < 3 && Math.abs(box.height - pane.height) < 3 && box.width > pane.width - 25, JSON.stringify({ box, pane }));
  await live.getByText('pressed').waitFor();
  const holder = await inPage.locator('.fills-screen .app-placeholder').boundingBox(), real = await p.locator('iframe.live-app-frame').boundingBox();
  assert.ok(Math.abs(holder.y - real.y) < 2 && Math.abs(holder.height - real.height) < 2, JSON.stringify({ holder, real }));
  await live.getByText('Go', { exact: true }).click();
  await p.keyboard.press('Escape');
  await full.waitFor({ state: 'detached' });
  assert.equal(await view(), 'preview');
  assert.equal(await top(), was);
  await live.getByText('pressed').waitFor();

  await button('Full screen: The verse').click();
  assert.equal(await p.locator('iframe.live-app-frame').isVisible(), false, 'the app behind is out of the way');
  assert.ok(await full.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && Number(e.style.getPropertyValue('--words')) > 1.2));
  await p.setViewportSize({ width: 1180, height: 820 });
  await p.waitForTimeout(300);
  assert.ok(Math.abs((await full.boundingBox()).height - (await p.locator('.scroller').boundingBox()).height) < 3, 'it follows the window');
  await p.keyboard.press('Escape');
  await full.waitFor({ state: 'detached' });
  assert.equal(await view(), 'preview');
  assert.equal(await p.locator('iframe.live-app-frame').isVisible(), true);
  await p.keyboard.press('Escape');
  assert.equal(await view(), 'edit');

  // Leaving Preview another way tidies up too
  await p.locator('[data-do=preview]').click();
  await button('Full screen: The verse').click();
  await p.locator('[data-do=preview]').click();
  assert.equal(await view(), 'edit');
  assert.equal(await full.count(), 0);
  assert.equal(await p.locator('.scroller').evaluate((e) => e.style.overflow), '');
  await done();
});

test('Settings turns it on, the code shows the button and its script, and clicks still pick the right part', async () => {
  const project = site();
  for (const n of project.pages[0].children) delete n.props.fill;
  const { p, inPage, done } = await builder(project);
  await inPage.getByRole('heading', { name: 'The verse' }).waitFor();
  const tab = p.locator('[data-file=full]');
  await p.locator('[data-tab=code]').click();
  assert.equal(await tab.isVisible(), false);
  await p.locator('[data-tab=outline]').click();
  await p.locator('.tree [data-tag^="section"], .tree [data-tag^="<section"]').click();
  await p.locator('.props [name=fill]').check();
  await inPage.locator('.text-section.can-fill > .full-screen-button').waitFor();
  await p.locator('[data-tab=code]').click();
  assert.match(await p.locator('#code').innerText(), /<section class="text-section can-fill">[\s\S]*<button class="full-screen-button" type="button" hidden>/);
  await tab.click();
  assert.match(await p.locator('#code').innerText(), /function bindFullScreen/);
  // The button is first in the section, and the parts after it still match the outline
  const line = await inPage.getByText('Line 1 of the verse').evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + 20, y: r.top + 8 }; });
  await p.locator('.cover').click({ position: line });
  assert.equal(await p.locator('.props textarea[name=text]').inputValue(), 'Line 1 of the verse');
  await p.keyboard.press('Control+z');
  await tab.waitFor({ state: 'hidden' });
  await done();
});

test('a shared link has it for a section', async () => {
  const project = site();
  project.pages[0].children = project.pages[0].children.filter((n) => n.type !== 'app');
  project.apps = [];
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 } });
  await context.route(BASE + 'site-builder/**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await context.newPage();
  await p.goto(`${BASE}site-builder/#view=${await encodeSite(project)}`);
  const f = p.frameLocator('.sb-view-frame'), full = f.locator('.fills-screen');
  await f.getByRole('button', { name: 'Full screen: The verse' }).click();
  assert.equal(await full.count(), 1);
  await p.keyboard.press('Escape');
  assert.equal(await full.count(), 0);
  await f.getByRole('button', { name: 'Full screen: The verse' }).click();
  await p.locator('.sb-view-name').click();
  await p.evaluate(() => document.activeElement?.blur());
  await p.keyboard.press('Escape');
  assert.equal(await full.count(), 0, 'from the bar as well');
  await context.close();
});

test('Learn Twinkle: the verse gets bigger in two columns, and its letters still work', async () => {
  const project = readProject(JSON.parse(read('../../plans/app-size-stage-5/learn-twinkle.site.json')));
  const { page, app, full, button, done } = await visit(exported(project));
  await app.locator('.stage').waitFor();
  await button('Full screen: Sing and play').click();
  assert.ok(await full.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1 && e.style.getPropertyValue('--columns') === '2' && Number(e.style.getPropertyValue('--words')) > 1.8));
  await full.getByRole('button', { name: 'G', exact: true }).first().click();
  await full.locator('.chosen').first().waitFor();
  await page.keyboard.press('Escape');
  await button('Full screen: Piano chord finder').click();
  await app.getByText('G major', { exact: false }).waitFor(); // the page's message reached it, and its channel is still its own
  await app.getByRole('button', { name: 'F', exact: true }).click();
  await page.keyboard.press('Escape');
  await full.waitFor({ state: 'detached' });
  assert.equal(await page.locator('.chord-f-use.chosen').count() > 0, true);
  await done();
});
