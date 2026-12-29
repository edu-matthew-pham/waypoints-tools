// End-to-end test for embedding an App Builder app inside Site Builder (from built index.html + real app-player.js).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fromShare } from './top-bar.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeZip, readZip } from '../../../shared/zip.js';

const HTML = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const AB_HTML = readFileSync(fileURLToPath(new URL('../../../app-builder/index.html', import.meta.url)), 'utf8');
const PLAYER_JS = readFileSync(fileURLToPath(new URL('../../../app-builder/app-player.js', import.meta.url)), 'utf8');
const BASE = 'http://127.0.0.1:8128/';
const URL_ = BASE + 'site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function open(view = [1366, 650], { passes = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: view[0], height: view[1] }, acceptDownloads: true });
  await ctx.addInitScript(() => { window.showSaveFilePicker = undefined; window.showOpenFilePicker = undefined; });
  await ctx.route(BASE + 'site-builder/**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await ctx.route(BASE + 'app-builder/{,?*}', (r) => r.fulfill({ contentType: 'text/html', body: AB_HTML }));
  await ctx.route(BASE + 'app-builder/app-player.js', (r) => r.fulfill({ contentType: 'application/javascript', body: PLAYER_JS }));
  // A browser that can't pass an app between the two tools: then it's a file each way
  if (!passes) await ctx.addInitScript(() => { delete window.BroadcastChannel; });
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/focus-without-user-activation/.test(m.text()) && p.errors.push(m.text()));
  await p.goto(URL_);
  return p;
}

const TINY_APP = {
  version: 2,
  name: 'Tap Counter',
  device: 'web',
  variables: [{ name: 'Count', value: 0 }],
  screens: [{
    id: 's1', name: 'Home',
    objects: [
      { name: 'Label', kind: 'text', instanceVars: [], instances: [{ id: 'o1', x: 40, y: 40, w: 240, h: 48, text: 'Count: 0', visible: true, vars: {} }] },
      { name: 'TapBtn', kind: 'button', instanceVars: [], instances: [{ id: 'o2', x: 40, y: 110, w: 160, h: 48, text: 'Tap me', visible: true, vars: {} }] },
    ],
    events: [{
      id: 'e1',
      conds: [{ type: 'onClicked', target: 'TapBtn' }],
      actions: [
        { type: 'setText', target: 'Label', value: '"Count: 1"' },
      ],
      children: [],
    }],
  }],
};

test('embed an App Builder .app.json, see placeholder in Edit, run live in Preview, and export with app-player.js', async () => {
  const p = await open([1366, 650]);
  try {
    // Add an App component and choose the .app.json file
    await p.locator('.add .tile[data-add=app]').click();
    const [chooser] = await Promise.all([
      p.waitForEvent('filechooser'),
      p.locator('[data-do=upload-app]').click(),
    ]);
    await chooser.setFiles({
      name: 'tap-counter.app.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(TINY_APP)),
    });

    // Edit mode shows the clean placeholder (no live scripts in Edit)
    const previewFrame = p.frameLocator('iframe[title="Preview of your page"]');
    await previewFrame.locator('.app-placeholder[data-app-slug="tap-counter"]').waitFor({ state: 'visible' });
    assert.equal(await p.locator('.live-app-frame').count(), 0);

    // Code tab shows the clean <iframe> and style.css has .app-frame
    await p.locator('#panel-code').click();
    assert.match(await p.locator('#code').textContent(), /src="apps\/tap-counter\/index\.html"/);
    await p.getByRole('tab', { name: 'css/style.css' }).click();
    assert.match(await p.locator('#code').textContent(), /\.app-frame \{/);

    // Switch to Preview mode -> live App Builder iframe mounts and responds to clicks!
    await p.locator('[data-do=preview]').click();
    const liveFrame = p.frameLocator('iframe.live-app-frame[title="Tap Counter"]');
    const btn = liveFrame.locator('[data-ab="widget:TapBtn"]');
    await btn.waitFor({ state: 'visible' });
    await btn.click();
    await liveFrame.locator('[data-ab="widget:Label"]').getByText('Count: 1', { exact: true }).waitFor();

    const originalFrame = await p.locator('iframe.live-app-frame').elementHandle();
    let previousWidth = (await originalFrame.boundingBox()).width;
    for (const width of ['tablet', 'phone', 'full']) {
      await p.click('[data-width=' + width + ']');
      await p.waitForFunction(([iframe, previousWidth]) =>
        !iframe.isConnected || iframe.getBoundingClientRect().width !== previousWidth,
      [originalFrame, previousWidth]);
      assert.equal(await originalFrame.evaluate((iframe) => iframe.isConnected), true, width);
      assert.equal(await liveFrame.locator('[data-ab="widget:Label"]').textContent(), 'Count: 1', width);
      previousWidth = (await originalFrame.boundingBox()).width;
    }

    // Export website -> zip includes apps/app-player.js and apps/tap-counter/index.html
    const [dl] = await Promise.all([
      p.waitForEvent('download'),
      fromShare(p, 'export'),
    ]);
    const zipBytes = readFileSync(await dl.path());
    const entries = await readZip(new Uint8Array(zipBytes));
    assert.ok(entries.has('apps/app-player.js'), 'export should include apps/app-player.js');
    assert.ok(entries.has('apps/tap-counter/index.html'), 'export should include apps/tap-counter/index.html');
    const appHtml = new TextDecoder().decode(entries.get('apps/tap-counter/index.html'));
    assert.match(appHtml, /data-app-player/);
    assert.match(appHtml, /Tap Counter/);

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('an app saved with what was typed in it: the message says it was left out, and it isn’t in the saved site or the website', async () => {
  const p = await open();
  try {
    await p.locator('.add .tile[data-add=app]').click();
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=upload-app]').click()]);
    await chooser.setFiles({ name: 'tap-counter.app.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...TINY_APP, remembered: { Names: ['Zoe'] } })) });
    await p.getByText('What was typed while running it was left out. It’s still in your app’s file.').waitFor();
    const [dl] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
    const entries = await readZip(new Uint8Array(readFileSync(await dl.path()))), page = new TextDecoder().decode(entries.get('apps/tap-counter/index.html'));
    assert.match(page, /Tap Counter/); for (const [name, data] of entries) assert.doesNotMatch(new TextDecoder().decode(data), /Zoe/, name);
    await p.evaluate(() => { window.showSaveFilePicker = undefined; }); // Save downloads, as in Firefox and Safari
    const [site] = await Promise.all([p.waitForEvent('download'), p.click('[data-do=save]')]);
    const kept = await readZip(new Uint8Array(readFileSync(await site.path()))); assert.ok(kept.size > 1); for (const [name, data] of kept) assert.doesNotMatch(new TextDecoder().decode(data), /Zoe/, name);
    assert.deepEqual(p.errors, []);
  } finally { await p.context().close(); }
});

test('Replace updates an app across two pages and My components, refreshes Preview immediately, supports one Undo, and ignores bad files', async () => {
  const p = await open([1366, 650]);
  try {
    // Add a Text section containing our App so we can save it as a My component too
    await p.locator('.add .tile[data-add=section]').click();
    await p.locator('.add .tile[data-add=app]').click();
    let [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=upload-app]').click()]);
    await chooser.setFiles({ name: 'tap-counter.app.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(TINY_APP)) });
    await p.locator('[data-do=replace-app]').waitFor({ state: 'visible' });

    // Save the parent Text section as a My component
    await p.locator('[role=treeitem][data-tag="section.text-section"]').click();
    await p.locator('[data-do=save-component]').click();
    await p.fill('input[name=comp-name]', 'Counter Box');
    await p.locator('[data-do=save-component-confirm]').click();

    // Add a second page using the same app, with a custom title
    await p.locator('[data-do=add-page]').click();
    await p.keyboard.type('Play');
    await p.keyboard.press('Enter');
    await p.locator('.add .tile[data-add=app]').click();
    await p.locator('input[name=app][value="tap-counter"]').click({ force: true });
    await p.fill('.props input[name=title]', 'My custom counter');

    // Go back to Home and preview the old app first
    await p.locator('.pages [data-page]').first().click();
    await p.locator('[data-do=preview]').click();
    const oldFrame = p.frameLocator('iframe.live-app-frame[title="Tap Counter"]');
    await oldFrame.locator('[data-ab="widget:TapBtn"]').waitFor({ state: 'visible' });
    assert.equal(await oldFrame.locator('[data-ab="widget:Label"]').textContent(), 'Count: 0');
    await p.keyboard.press('Escape');

    // Pick the App part on Home
    await p.locator('[role=treeitem][data-tag="iframe.app-frame"]').click();
    await p.locator('[data-do=replace-app]').waitFor({ state: 'visible' });

    // Bad file changes nothing and says why
    [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=replace-app]').click()]);
    await chooser.setFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('not json') });
    await p.waitForFunction(() => /valid App Builder app/i.test(document.querySelector('[role=status]')?.textContent || ''));
    assert.equal(await p.inputValue('.props input[name=title]'), 'Tap Counter');

    // Replace with a renamed, updated app (with remembered data that must be stripped)
    const UPDATED_APP = {
      ...TINY_APP,
      name: 'Score Keeper',
      device: 'wide',
      remembered: { Player: 'Zoe' },
      screens: [{
        ...TINY_APP.screens[0],
        objects: [
          { name: 'Label', kind: 'text', instances: [{ id: 'o1', x: 40, y: 40, w: 240, h: 48, text: 'Score: 99', visible: true }] },
          { name: 'TapBtn', kind: 'button', instances: [{ id: 'o2', x: 40, y: 110, w: 160, h: 48, text: 'Add point', visible: true }] },
        ],
      }],
    };
    [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=replace-app]').click()]);
    await chooser.setFiles({ name: 'score-keeper.app.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(UPDATED_APP)) });

    // Status message mentions 2 pages, My components, left-out typed data, and Undo
    await p.waitForFunction(() => /Replaced Tap Counter with Score Keeper on 2 pages and in My components\./.test(document.querySelector('[role=status]')?.textContent || ''));
    assert.match(await p.textContent('[role=status]'), /What was typed while running it was left out/);
    assert.match(await p.textContent('[role=status]'), /Undo brings the old one back/);

    // Only one app in Your apps, same folder slug, updated default title
    assert.equal(await p.locator('.app-tile').count(), 1);
    assert.match(await p.locator('.app-tile').textContent(), /Score Keeper/);
    assert.match(await p.locator('.app-tile').textContent(), /apps\/tap-counter/);
    assert.equal(await p.inputValue('.props input[name=title]'), 'Score Keeper');

    // Preview immediately shows the replaced app without a refresh
    await p.locator('[data-do=preview]').click();
    const newFrame = p.frameLocator('iframe.live-app-frame[title="Score Keeper"]');
    await newFrame.locator('[data-ab="widget:Label"]').waitFor({ state: 'visible' });
    assert.equal(await newFrame.locator('[data-ab="widget:Label"]').textContent(), 'Score: 99');
    await p.keyboard.press('Escape');

    // Page 2 kept its custom title while using the same slug
    await p.locator('.pages [data-page]').nth(1).click();
    await p.locator('[role=treeitem][data-tag="iframe.app-frame"]').click();
    assert.equal(await p.inputValue('.props input[name=title]'), 'My custom counter');

    // Export runs the replaced app and has no Zoe
    const [dl] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
    const entries = await readZip(new Uint8Array(readFileSync(await dl.path())));
    const appHtml = new TextDecoder().decode(entries.get('apps/tap-counter/index.html'));
    assert.match(appHtml, /Score: 99/);
    assert.doesNotMatch(appHtml, /Zoe/);

    // One Undo restores the old app everywhere (including Preview)
    await p.locator('.pages [data-page]').first().click();
    await p.locator('[data-do=undo]').click();
    await p.locator('[role=treeitem][data-tag="iframe.app-frame"]').click();
    assert.equal(await p.inputValue('.props input[name=title]'), 'Tap Counter');
    await p.locator('[data-do=preview]').click();
    const backFrame = p.frameLocator('iframe.live-app-frame[title="Tap Counter"]');
    await backFrame.locator('[data-ab="widget:Label"]').waitFor({ state: 'visible' });
    assert.equal(await backFrame.locator('[data-ab="widget:Label"]').textContent(), 'Count: 0');

    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

async function saveFromAppBuilder(ab) {
  const dlPromise = ab.waitForEvent('download');
  await ab.click('[data-ab=save]');
  const toComputer = ab.getByRole('menuitem', { name: /Save to this computer/ });
  if (await toComputer.isVisible().catch(() => false)) await toComputer.click();
  return dlPromise;
}

test('Edit in App Builder round-trip via #open= link: edit, save, Replace, Preview, export', async () => {
  const p = await open([1366, 650]);
  try {
    await p.locator('.add .tile[data-add=app]').click();
    let [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=upload-app]').click()]);
    await chooser.setFiles({ name: 'tap-counter.app.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(TINY_APP)) });

    // Edit in App Builder link is ready before it's pressed
    const editLink = p.locator('[data-do=edit-app]');
    await editLink.waitFor({ state: 'visible' });
    const href = await editLink.getAttribute('href');
    assert.match(href, /\/app-builder\/\?site=[a-z0-9]+#open=z\./, 'builds #open= link to App Builder');
    assert.equal(await editLink.getAttribute('target'), '_blank');
    assert.match(await p.locator('.app-edit-hint').textContent(), /press Update my site there/);

    // Open that exact link in real App Builder
    const [ab] = await Promise.all([p.context().waitForEvent('page'), editLink.click()]);
    ab.errors = [];
    ab.on('pageerror', (e) => ab.errors.push(e.message));
    await ab.waitForSelector('[data-ab=project-name]');
    await ab.waitForFunction(() => document.querySelector('[data-ab=project-name]')?.value === 'Tap Counter');

    // Rename in App Builder and Save (.app.json)
    await ab.fill('[data-ab=project-name]', 'Tap Counter v2');
    await ab.locator('[data-ab=project-name]').dispatchEvent('change');
    const saved = await saveFromAppBuilder(ab);
    const savedBytes = readFileSync(await saved.path());
    assert.deepEqual(ab.errors, []);
    await ab.close();

    // Replace in Site Builder with the file App Builder saved, then verify Preview and Export
    [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=replace-app]').click()]);
    await chooser.setFiles({ name: saved.suggestedFilename(), mimeType: 'application/json', buffer: savedBytes });
    await p.waitForFunction(() => /Tap Counter v2/.test(document.querySelector('.app-tile')?.textContent || ''));

    await p.locator('[data-do=preview]').click();
    await p.frameLocator('iframe.live-app-frame[title="Tap Counter v2"]').locator('[data-ab="widget:TapBtn"]').waitFor({ state: 'visible' });
    await p.keyboard.press('Escape');

    const [dl] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
    const entries = await readZip(new Uint8Array(readFileSync(await dl.path())));
    assert.match(new TextDecoder().decode(entries.get('apps/tap-counter/index.html')), /Tap Counter v2/);
    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});

test('Download to edit round-trip for an app with a picture, sound and web page: download, open in App Builder, save, Replace, export', { skip: process.env.BROWSER === 'webkit' ? 'the WebKit that tests use can’t keep files between visits, so the app saves as one file' : false }, async () => {
  const p = await open([1366, 650], { passes: false });
  try {
    const pngBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8b8AAAAASUVORK5CYII=', 'base64');
    const soundBytes = Buffer.from('ID3-TINY-MP3');
    const pageHtmlBytes = Buffer.from('<!doctype html><html><body><h1>Mini Sim</h1></body></html>');
    const mediaApp = {
      version: 2,
      name: 'Media Kit',
      device: 'web',
      variables: [],
      assets: [{ name: 'badge', data: 'media:11223344', size: pngBytes.length }],
      sounds: [{ name: 'beep', data: 'media:55667788', title: 'Beep', size: soundBytes.length }],
      pages: [{ name: 'sim', data: 'media:99aabbcc', size: pageHtmlBytes.length }],
      screens: [{
        id: 's1', name: 'Home',
        objects: [
          { name: 'Pic', kind: 'image', instanceVars: [], instances: [{ id: 'o1', x: 10, y: 10, w: 60, h: 60, image: 'badge', visible: true, vars: {} }] },
          { name: 'Frame', kind: 'embed', instanceVars: [], instances: [{ id: 'o2', x: 10, y: 80, w: 200, h: 120, page: 'sim', visible: true, vars: {} }] },
        ],
        events: [],
      }],
    };
    const appZip = makeZip([
      { name: 'project.json', bytes: new TextEncoder().encode(JSON.stringify(mediaApp)) },
      { name: 'media/11223344.png', bytes: new Uint8Array(pngBytes) },
      { name: 'media/55667788.mp3', bytes: new Uint8Array(soundBytes) },
      { name: 'media/99aabbcc.html', bytes: new Uint8Array(pageHtmlBytes) },
    ]);

    await p.locator('.add .tile[data-add=app]').click();
    let [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=upload-app]').click()]);
    await chooser.setFiles({ name: 'media-kit.app.zip', mimeType: 'application/zip', buffer: Buffer.from(appZip) });

    // It has a picture, sound and web page, and this browser can't pass it over, so it offers Download to edit
    const dlBtn = p.locator('[data-do=download-app]');
    await dlBtn.waitFor({ state: 'visible' });
    assert.equal(await p.locator('[data-do=edit-app]').count(), 0);
    const [dlEdit] = await Promise.all([p.waitForEvent('download'), dlBtn.click()]);
    const downloadedBytes = readFileSync(await dlEdit.path());

    // Open the downloaded .app.json in real App Builder via File -> Open…
    const ab = await p.context().newPage();
    ab.errors = [];
    ab.on('pageerror', (e) => ab.errors.push(e.message));
    await ab.goto(BASE + 'app-builder/');
    await ab.waitForSelector('[data-ab=file]');
    await ab.click('[data-ab=file]');
    const fcPromise = ab.waitForEvent('filechooser');
    await ab.getByRole('menuitem', { name: /Open/ }).click();
    const fromComputer = ab.getByRole('menuitem', { name: /Open from this computer/ });
    if (await fromComputer.isVisible().catch(() => false)) await fromComputer.click();
    const abOpenChooser = await fcPromise;
    await abOpenChooser.setFiles({ name: dlEdit.suggestedFilename(), mimeType: 'application/json', buffer: downloadedBytes });
    await ab.waitForFunction(() => document.querySelector('[data-ab=project-name]')?.value === 'Media Kit');

    // Rename in App Builder and Save (App Builder saves media apps as .app.zip)
    await ab.fill('[data-ab=project-name]', 'Media Kit v2');
    await ab.locator('[data-ab=project-name]').dispatchEvent('change');
    const abSaved = await saveFromAppBuilder(ab);
    const abSavedBytes = readFileSync(await abSaved.path());
    assert.ok(abSaved.suggestedFilename().endsWith('.app.zip'), 'App Builder preserved media and saved as .app.zip');
    const abZipEntries = await readZip(new Uint8Array(abSavedBytes));
    const abProj = JSON.parse(new TextDecoder().decode(abZipEntries.get('project.json')));
    assert.equal(abProj.assets?.length, 1, 'picture preserved in App Builder');
    assert.equal(abProj.sounds?.length, 1, 'sound preserved in App Builder');
    assert.equal(abProj.pages?.length, 1, 'web page preserved in App Builder');
    assert.deepEqual(ab.errors, []);
    await ab.close();

    // Replace in Site Builder with App Builder's saved file and verify export still has all three
    [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=replace-app]').click()]);
    await chooser.setFiles({ name: abSaved.suggestedFilename(), mimeType: 'application/zip', buffer: abSavedBytes });
    await p.waitForFunction(() => /Media Kit v2/.test(document.querySelector('.app-tile')?.textContent || ''));

    const [exported] = await Promise.all([p.waitForEvent('download'), fromShare(p, 'export')]);
    const expEntries = await readZip(new Uint8Array(readFileSync(await exported.path())));
    const expAppHtml = new TextDecoder().decode(expEntries.get('apps/media-kit/index.html'));
    assert.match(expAppHtml, /Media Kit v2/);
    assert.match(expAppHtml, /data:image\/png;base64,/);
    assert.match(expAppHtml, /data:audio\/mpeg;base64,/);
    assert.match(expAppHtml, /data:text\/html(?:;charset=utf-8)?;base64,/);
    assert.deepEqual(p.errors, []);
  } finally {
    await p.context().close();
  }
});
