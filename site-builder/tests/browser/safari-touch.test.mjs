// Fixes from the Safari/WebKit report: Backspace in the outline, touch double-tap, OGG support, and attached file inputs.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromFile } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const URL_ = 'http://127.0.0.1:8132/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open({ width = 1366, height = 768, hasTouch = false, init } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch });
  await ctx.route(URL_ + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  if (init) await p.addInitScript(init);
  await p.goto(URL_);
  return p;
}

test('Backspace in the outline or read-only Code tab is prevented and never navigates away', async () => {
  const p = await open();
  await p.goto('about:blank');
  await p.goto(URL_);
  await p.click('.tile[data-add=paragraph]');
  await p.keyboard.type('Stay here');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Enter'); // exits inline edit and focuses outline row
  const preventedInOutline = await p.evaluate(() => {
    const ev = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  assert.equal(preventedInOutline, true);
  await p.keyboard.press('Backspace');
  assert.equal(p.url(), URL_);
  assert.equal(await p.frameLocator('.sheet iframe').locator('p').textContent(), 'Stay here');

  // Also in read-only Code tab
  await p.click('#panel-code');
  await p.focus('#code');
  const preventedInCode = await p.evaluate(() => {
    const ev = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true });
    document.activeElement.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  assert.equal(preventedInCode, true);
  await p.keyboard.press('Backspace');
  assert.equal(p.url(), URL_);
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('double-tapping on a touch screen edits words on the page and renames a page tab', async () => {
  const p = await open({ width: 1180, height: 820, hasTouch: true });
  await p.click('[data-do=example]');
  const h1 = await p.frameLocator('.sheet iframe').locator('h1').boundingBox();
  await p.touchscreen.tap(h1.x + h1.width / 2, h1.y + h1.height / 2);
  await p.waitForTimeout(80);
  await p.touchscreen.tap(h1.x + h1.width / 2, h1.y + h1.height / 2);
  await p.waitForSelector('textarea.editor');
  await p.locator('textarea.editor').fill('Tapped on iPad');
  await p.keyboard.press('Escape');
  assert.equal(await p.frameLocator('.sheet iframe').locator('h1').textContent(), 'Tapped on iPad');

  const tab = await p.locator('.pages [data-page]').first().boundingBox();
  await p.touchscreen.tap(tab.x + tab.width / 2, tab.y + tab.height / 2);
  await p.waitForTimeout(80);
  await p.touchscreen.tap(tab.x + tab.width / 2, tab.y + tab.height / 2);
  await p.waitForSelector('.pages input.tab-name');
  await p.locator('.pages input.tab-name').fill('Start');
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('.pages [data-page]').first().textContent(), 'Start');
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('Choose sound does not offer OGG when the browser cannot play it', async () => {
  const p = await open({
    init: () => {
      const orig = HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType = function (type) {
        return /ogg/i.test(type) ? '' : orig.call(this, type);
      };
    },
  });
  await p.click('[data-do=write]');
  await p.click('[data-do=choose-sound]');
  const [chooser1] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-sound]')]);
  const accept = await p.$eval('input[data-file-picker]', (el) => el.accept);
  assert.doesNotMatch(accept, /ogg/i);
  await chooser1.setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') });
  await p.waitForFunction(() => /Choose a sound file: MP3, M4A or WAV\./.test(document.querySelector('.choose[open] .problem').textContent));

  const [chooser2] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-sound]')]);
  await chooser2.setFiles({ name: 'clip.ogg', mimeType: 'audio/ogg', buffer: Buffer.from('OggS') });
  await p.waitForFunction(() => /can’t play OGG files/.test(document.querySelector('.choose[open] .problem').textContent));
  assert.deepEqual(p.errors, []);
  await p.context().close();
});

test('hidden file inputs are attached to document.body before opening and removed after', async () => {
  const p = await open({
    init: () => {
      delete window.showOpenFilePicker;
      window.__clicks = [];
      const orig = HTMLInputElement.prototype.click;
      HTMLInputElement.prototype.click = function () {
        if (this.type === 'file') window.__clicks.push({ connected: this.isConnected, accept: this.accept });
        return orig.call(this);
      };
    },
  });
  // 1. Open site
  const [c1] = await Promise.all([p.waitForEvent('filechooser'), fromFile(p, 'open')]);
  assert.equal(await p.locator('input[data-file-picker]').count(), 1);
  await c1.setFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('not json') });
  await p.waitForFunction(() => document.querySelectorAll('input[data-file-picker]').length === 0);

  // 2. Upload picture
  await p.click('.tile[data-add=image]');
  const [c2] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-picture]')]);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR42mP8z8BQzwAEjDAGNjYAAgQBAX9wH0MAAAAASUVORK5CYII=', 'base64');
  await c2.setFiles({ name: 'dot.png', mimeType: 'image/png', buffer: png });
  await p.waitForFunction(() => document.querySelectorAll('input[data-file-picker]').length === 0);

  // 3. Upload sound
  await p.click('[data-do=add-page]');
  await p.keyboard.press('Enter');
  await p.click('[data-do=write]');
  await p.click('[data-do=choose-sound]');
  const [c3] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-do=upload-sound]')]);
  await c3.setFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  await p.waitForFunction(() => document.querySelectorAll('input[data-file-picker]').length === 0);

  const clicks = await p.evaluate(() => window.__clicks);
  assert.equal(clicks.length, 3);
  assert.ok(clicks.every((c) => c.connected === true));
  assert.deepEqual(p.errors, []);
  await p.context().close();
});
