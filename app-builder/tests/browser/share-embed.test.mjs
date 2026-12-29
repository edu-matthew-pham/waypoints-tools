import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, loadProject, close, BASE } from './helpers.mjs';
import { encodeApp, embedCode } from '../../src/core/share-link.js';
import { practiceTracker } from '../../src/samples.js';

after(close);
const ab = (name) => `[data-ab="${name}"]`;
const host = process.env.BROWSER === 'webkit' ? 'http://host.test/' : 'https://host.test/' /* WebKit won't show the test's plain http app in a secure page */;
const project = () => ({ ...practiceTracker(), device: 'wide' });

test('Share offers editable dimensions and both kinds of embed copy at Level 4 and on locked student links', async () => {
  const p = await page();
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const query of ['', '?level=2&lock=1']) {
    await openApp(p, query);
    await loadProject(p, project());
    await p.click(ab('share'));
    await p.click(ab('share-embed') + ' summary');
    assert.equal(await p.inputValue(ab('embed-width')), '1200');
    assert.equal(await p.inputValue(ab('embed-height')), '720');
    await p.fill(ab('embed-width'), '640');
    await p.fill(ab('embed-height'), '480');
    const code = await p.inputValue(ab('embed-code'));
    assert.match(code, /width="640" height="480"/);
    assert.match(code, /\?embed=1#play=/);
    await p.click(ab('embed-copy-code'));
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), code);
    await p.click(ab('embed-copy-url'));
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), await p.inputValue(ab('embed-url')));
    await p.fill(ab('embed-height'), '0');
    assert.equal(await p.locator(ab('embed-copy-code')).isDisabled(), true);
    await p.keyboard.press('Escape');
  }
  assert.deepEqual(p.errors, []);
});

async function mount(p, mode) {
  const app = project();
  const code = await encodeApp(app);
  const play = BASE + 'index.html#play=' + code;
  const iframe = mode === 'allowed' ? embedCode(play, app.name, 640, 480) :
    `<iframe width="640" height="480" sandbox="allow-scripts allow-same-origin allow-popups" src="${play}"></iframe>`;
  await p.route(host, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8">' + iframe }));
  await p.goto(host);
  const f = p.frameLocator('iframe');
  await f.locator(ab('widget:MinutesInput')).waitFor();
  return { f, play };
}
async function add(f, minutes) {
  await f.locator(ab('widget:MinutesInput') + ' input').fill(String(minutes));
  await f.locator(ab('widget:SaveButton')).click();
}
test('cross-origin iframe plays, resizes proportionally, enters/exits fullscreen and preserves state', async () => {
  const p = await page();
  const { f, play } = await mount(p, 'allowed');
  assert.equal(await f.locator('.play-embedded').count(), 1);
  assert.equal(await f.locator(ab('open-copy')).getAttribute('href'), play.replace('#play=', '#open='));
  assert.equal(await f.locator(ab('play-open-app')).getAttribute('href'), play);
  await add(f, 17);
  await f.getByText("You've practised 17 minutes", { exact: true }).waitFor();
  const stage = f.locator('.stage');
  const ratio = async () => stage.evaluate(el => { const r = el.getBoundingClientRect(); return r.width / r.height; });
  assert.ok(Math.abs(await ratio() - 1200 / 720) < 0.01);
  const old = await stage.evaluate(el => el.getBoundingClientRect().width);
  await p.locator('iframe').evaluate(e => { e.width = 360; e.height = 420; });
  await p.waitForTimeout(200);
  assert.ok(await stage.evaluate(el => el.getBoundingClientRect().width) < old);
  assert.ok(Math.abs(await ratio() - 1200 / 720) < 0.01);
  await f.getByText("You've practised 17 minutes", { exact: true }).waitFor();
  await f.locator(ab('play-fullscreen')).click();
  await f.locator(ab('play-fullscreen') + '[aria-pressed=true]').waitFor();
  assert.equal(await stage.evaluate(el => el.ownerDocument.fullscreenElement?.id), 'app');
  await f.getByText("You've practised 17 minutes", { exact: true }).waitFor();
  await f.locator(ab('play-fullscreen')).click();
  await f.locator(ab('play-fullscreen') + '[aria-pressed=false]').waitFor();
  await p.waitForFunction(() => {
    const frame = document.querySelector('iframe');
    return !document.fullscreenElement && frame.getBoundingClientRect().width < 380;
  });
  // ResizeObserver updates the proportional stage on the next layout after leaving fullscreen.
  await p.waitForTimeout(150);
  await add(f, 3);
  await f.getByText("You've practised 20 minutes", { exact: true }).waitFor();
  await f.locator(ab('play-restart')).click();
  await f.getByText("You've practised 0 minutes", { exact: true }).waitFor();
  assert.deepEqual(p.errors, []);
});
test('ordinary play URL in a restricted iframe still works with Open app and editable copy fallback', async () => {
  const p = await page();
  const { f, play } = await mount(p, 'restricted');
  assert.equal(await f.locator('.play-embedded').count(), 1);
  assert.equal(await f.locator(ab('play-fullscreen')).isVisible(), false);
  await add(f, 12);
  await f.getByText("You've practised 12 minutes", { exact: true }).waitFor();
  assert.equal(await f.locator(ab('play-open-app')).getAttribute('href'), play);
  assert.equal(await f.locator(ab('open-copy')).getAttribute('href'), play.replace('#play=', '#open='));
  const [opened] = await Promise.all([p.waitForEvent('popup'), f.locator(ab('play-open-app')).click()]);
  await opened.locator(ab('widget:MinutesInput')).waitFor();
  assert.equal(await opened.locator('.play-embedded').count(), 0);
  const [copy] = await Promise.all([p.waitForEvent('popup'), f.locator(ab('open-copy')).click()]);
  await copy.locator(ab('tab:design')).waitFor();
  assert.equal(await copy.inputValue(ab('project-name')), 'Practice tracker');
  // WebKit reports the app trying to look at the page around it, though the app expects a no
  assert.deepEqual(p.errors.filter((e) => !(process.env.BROWSER === 'webkit' && /^\/127\.0\.0\.1:\d+'\.$/.test(e))), []);
});
