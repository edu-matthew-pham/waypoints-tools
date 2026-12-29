// Update my site: an app opened from a site goes to App Builder and straight back, with no file. Both real, built tools.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (f) => readFileSync(fileURLToPath(new URL('../../../' + f, import.meta.url)), 'utf8');
const HTML = read('site-builder/index.html'), AB_HTML = read('app-builder/index.html'), PLAYER_JS = read('app-builder/app-player.js');
const BASE = 'http://127.0.0.1:8129/';
const browser = process.env.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }); // webkit: tests/webkit/app-return.test.mjs
after(() => browser.close());

const watch = (p) => { p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); return p; };
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 700 } });
  await ctx.route(BASE + 'site-builder/**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  await ctx.route(BASE + 'app-builder/**', (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path === '/app-builder/') return r.fulfill({ contentType: 'text/html', body: AB_HTML });
    if (path.endsWith('app-player.js')) return r.fulfill({ contentType: 'application/javascript', body: PLAYER_JS });
    return r.fulfill({ status: 404, body: '' });
  });
  const p = watch(await ctx.newPage());
  await p.goto(BASE + 'site-builder/');
  return p;
}
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8b8AAAAASUVORK5CYII=';
const app = (more = {}) => ({
  version: 2, name: 'Tap Counter', device: 'web', appId: 'abcdef0123456789abcd',
  variables: [{ name: 'Count', value: 0 }],
  screens: [{ id: 's1', name: 'Home', events: [], objects: [
    { name: 'Label', kind: 'text', instanceVars: [], instances: [{ id: 'o1', x: 40, y: 40, w: 240, h: 48, text: 'Count: 0', visible: true, vars: {} }] }] }],
  ...more,
});
const withPicture = () => {
  const a = app({ assets: [{ name: 'badge', data: PNG }] });
  a.screens[0].objects.push({ name: 'Pic', kind: 'image', instanceVars: [], instances: [{ id: 'o2', x: 10, y: 110, w: 60, h: 60, image: 'badge', visible: true, vars: {} }] });
  return a;
};
async function addApp(p, project) {
  await p.locator('.add .tile[data-add=app]').click();
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.locator('[data-do=upload-app]').click()]);
  await chooser.setFiles({ name: 'app.app.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)) });
  await p.locator('[data-do=edit-app]').waitFor();
}
async function edit(p, name = 'Tap Counter') {
  const [ab] = await Promise.all([p.context().waitForEvent('page'), p.locator('[data-do=edit-app]').click()]);
  watch(ab);
  await ab.waitForFunction((n) => document.querySelector('[data-ab=project-name]')?.value === n, name);
  await ab.locator('[data-ab=update-site]').waitFor();
  return ab;
}
async function rename(ab, name) {
  await ab.fill('[data-ab=project-name]', name);
  await ab.locator('[data-ab=project-name]').dispatchEvent('change');
}
const toast = (ab, re) => ab.waitForFunction((s) => new RegExp(s).test(document.querySelector('.toast')?.textContent || ''), re.source);
const tile = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector('.app-tile strong')?.textContent || ''), re.source);
const pickApp = (p) => p.locator('[role=treeitem][data-tag="iframe.app-frame"]').click();
// the app as the site has it
const inSite = (p) => p.evaluate(async () => {
  const a = JSON.parse(localStorage.getItem('site-builder.project')).apps[0];
  if (!a.data.startsWith('media:')) return { ...a, app: await (await fetch(a.data)).json() };
  const d = await new Promise((ok) => { const r = indexedDB.open('site-builder-media'); r.onsuccess = () => ok(r.result); });
  const f = await new Promise((ok) => { const r = d.transaction('media').objectStore('media').get(a.data); r.onsuccess = () => ok(r.result); });
  return { ...a, app: JSON.parse(await f.blob.text()) };
});

test('a changed app goes straight back, again and again, and one Undo brings the old one back', async () => {
  const p = await open();
  try {
    await addApp(p, app());
    const ab = await edit(p);
    assert.equal(new URL(ab.url()).search + new URL(ab.url()).hash, '', 'the address is tidy again');
    await rename(ab, 'Tap Counter v2');
    await ab.click('[data-ab=update-site]');
    await toast(ab, /Your site is updated/);
    await tile(p, /^Tap Counter v2$/);
    assert.match(await p.locator('.message').textContent(), /Tap Counter v2 is updated on this page, with your changes from App Builder\. Undo brings the old one back\./);
    assert.equal(await p.inputValue('.props input[name=title]'), 'Tap Counter v2');
    assert.equal(await p.locator('.app-tile').count(), 1);
    const now = await inSite(p);
    assert.equal(now.slug, 'tap-counter');
    assert.equal(now.app.appId, 'abcdef0123456789abcd', 'the app keeps its own id, so visitors keep what it kept for them');

    await rename(ab, 'Tap Counter v3');
    await ab.click('[data-ab=update-site]');
    await tile(p, /^Tap Counter v3$/);
    await p.locator('[data-do=undo]').click();
    await pickApp(p);
    await tile(p, /^Tap Counter v2$/);
    await p.locator('[data-do=undo]').click();
    await pickApp(p);
    await tile(p, /^Tap Counter$/);
    assert.deepEqual([...p.errors, ...ab.errors], []);
  } finally { await p.context().close(); }
});

test('an app with its own picture opens with no download, and comes back with it', async () => {
  const p = await open();
  try {
    await addApp(p, withPicture());
    assert.equal(await p.locator('[data-do=download-app]').count(), 0);
    const ab = await edit(p);
    await rename(ab, 'With a badge');
    await ab.click('[data-ab=update-site]');
    await tile(p, /^With a badge$/);
    const { app: back } = await inSite(p);
    assert.equal(back.assets.length, 1);
    assert.equal(back.assets[0].data, PNG);
    assert.equal(back.mediaFiles, undefined);
    assert.deepEqual([...p.errors, ...ab.errors], []);
  } finally { await p.context().close(); }
});

test('what was typed while running the app stays out of the site', async () => {
  const p = await open();
  try {
    await addApp(p, app({ variables: [{ name: 'Names', value: '', remember: true }] }));
    const ab = await edit(p);
    await ab.evaluate(() => localStorage.setItem(`appbuilder.prototype.v1.app.${window.__app.S.project.appId}.remember.Names`, '"Zoe"'));
    await rename(ab, 'Sign in');
    await ab.click('[data-ab=update-site]');
    await toast(ab, /What you typed while running the app stays here/);
    await tile(p, /^Sign in$/);
    assert.doesNotMatch(JSON.stringify((await inSite(p)).app), /Zoe|remembered/);
  } finally { await p.context().close(); }
});

test('with the site closed, the app waits, and goes in when the site is opened again', async () => {
  const p = await open(), ctx = p.context();
  try {
    await addApp(p, app());
    const ab = await edit(p);
    await p.close();
    await rename(ab, 'While you were out');
    await ab.click('[data-ab=update-site]');
    await toast(ab, /your site isn’t open/);
    const again = watch(await ctx.newPage());
    await again.goto(BASE + 'site-builder/');
    await again.waitForFunction(() => /While you were out is updated/.test(document.querySelector('.message')?.textContent || ''));
    await toast(ab, /Your site is updated/);
    // and after a refresh of both, it still knows where to go
    await again.reload(); await ab.reload();
    await rename(ab, 'Third time');
    await ab.click('[data-ab=update-site]');
    await toast(ab, /Your site is updated/);
    assert.equal((await inSite(again)).name, 'Third time');
    assert.deepEqual([...again.errors, ...ab.errors], []);
  } finally { await ctx.close(); }
});

test('it never goes into another site, and another app never goes into this one', async () => {
  const p = await open();
  try {
    await addApp(p, app());
    const ab = await edit(p);
    // New in App Builder: not the site's app, so no button. Undo brings both back
    await ab.click('[data-ab=file]'); await ab.click('[data-ab=new]');
    await ab.waitForFunction(() => !document.querySelector('[data-ab=update-site]'));
    await ab.click('[data-ab=undo]');
    await ab.locator('[data-ab=update-site]').waitFor();
    // New in Site Builder, with an app in the same folder
    await p.locator('[data-do=file]').click(); await p.locator('[data-do=new]').click();
    await addApp(p, app());
    await rename(ab, 'For the first site');
    await ab.click('[data-ab=update-site]');
    await toast(ab, /your site isn’t open/);
    assert.equal((await inSite(p)).name, 'Tap Counter');
    // The first site, from Recent, takes it
    await p.locator('[data-do=file]').click(); await p.locator('[data-recent]').first().click();
    await toast(ab, /Your site is updated/);
    assert.equal((await inSite(p)).name, 'For the first site');
  } finally { await p.context().close(); }
});

test('an app that has been taken out of the site is not put back, and App Builder says so', async () => {
  const p = await open();
  try {
    await addApp(p, app());
    const ab = await edit(p);
    for (let i = 0; i < 2; i++) await p.locator('[data-do=undo]').click({ timeout: 1000 }).catch(() => {});
    assert.equal(await p.evaluate(() => (JSON.parse(localStorage.getItem('site-builder.project')).apps || []).length), 0);
    await ab.click('[data-ab=update-site]');
    await toast(ab, /isn’t in your site any more/);
    assert.equal(await p.evaluate(() => (JSON.parse(localStorage.getItem('site-builder.project')).apps || []).length), 0);
  } finally { await p.context().close(); }
});
