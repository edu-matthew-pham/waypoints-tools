// Auto-save (29 Nov 2026), as a student meets it: the line beside Save, the file kept up to date after a change,
// the reminder for an app that is only in this browser. A pretend Save box stands in for the computer's (it records
// what was written), and Playwright's clock moves time on.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, clickTop } from './helpers.mjs';

after(close);

async function withPicker(p) {
  await p.addInitScript(() => {
    window.__writes = []; window.__perm = 'granted';
    window.showSaveFilePicker = async (o) => ({
      name: o.suggestedName,
      queryPermission: async () => window.__perm,
      requestPermission: async () => 'granted',
      createWritable: async () => { const parts = []; return { write: async (b) => { parts.push(b); }, close: async () => { window.__writes.push(await new Blob(parts).text()); } }; },
    });
  });
}
const status = (p) => p.locator("[data-ab='save-status']").textContent();
async function saveToComputer(p) {
  await p.click("[data-ab='save']");
  if (await p.locator('.popmenu').count()) await p.click("[data-ab='menu:save-to-this-computer']");
  await p.waitForFunction(() => window.__writes.length >= 1);
}

test('saved to a file: changes go to the same file by themselves, a little later', async () => {
  const p = await page(); await withPicker(p); await p.clock.install();
  await openApp(p);
  assert.equal(await status(p), 'Only in this browser');
  await saveToComputer(p);
  assert.match(await status(p), /^Saved just now$/);
  await p.fill("[data-ab='project-name']", 'Kept by itself');
  await p.press("[data-ab='project-name']", 'Tab');
  await p.clock.fastForward(30000);
  assert.equal(await p.evaluate(() => window.__writes.length), 1, 'not straight away (within a minute of Save)');
  await p.clock.fastForward(35000);
  await p.waitForFunction(() => window.__writes.length === 2);
  assert.match(await p.evaluate(() => window.__writes[1]), /Kept by itself/);
  assert.match(await status(p), /^Saved /);
  assert.deepEqual(p.errors, []);
});

test('the file needs permission again: says so, and Save fixes it', async () => {
  const p = await page(); await withPicker(p); await p.clock.install();
  await openApp(p);
  await saveToComputer(p);
  await p.evaluate(() => { window.__perm = 'prompt'; });
  await p.fill("[data-ab='project-name']", 'Needs a press');
  await p.press("[data-ab='project-name']", 'Tab');
  await p.clock.fastForward(65000);
  await p.waitForFunction(() => /Not saved/.test(document.querySelector("[data-ab='save-status']").textContent));
  assert.equal(await p.evaluate(() => window.__writes.length), 1);
  await p.click("[data-ab='save-status']");       // Save goes back to the same file (and asks for permission)
  await p.waitForFunction(() => window.__writes.length === 2);
  assert.match(await status(p), /^Saved just now$/);
  assert.deepEqual(p.errors, []);
});

test('another app: nothing auto-saves over the old one’s file', async () => {
  const p = await page(); await withPicker(p); await p.clock.install();
  await openApp(p);
  await saveToComputer(p);
  await clickTop(p, 'new');
  assert.equal(await status(p), 'Only in this browser');
  await p.fill("[data-ab='project-name']", 'A different app');
  await p.press("[data-ab='project-name']", 'Tab');
  await p.clock.fastForward(120000);
  assert.equal(await p.evaluate(() => window.__writes.length), 1);
  assert.deepEqual(p.errors, []);
});

test('only in this browser: a reminder after ten minutes of work; a downloaded copy says so', async () => {
  const p = await page({ noSavePicker: true }); await p.clock.install();
  await openApp(p);
  await p.fill("[data-ab='project-name']", 'Ten minutes in');
  await p.press("[data-ab='project-name']", 'Tab');
  await p.clock.fastForward(9 * 60e3);
  assert.equal(await p.locator('.toast', { hasText: 'only kept in this browser' }).count(), 0);
  await p.clock.fastForward(90000);
  await p.waitForSelector('.toast:has-text("only kept in this browser")');
  const download = p.waitForEvent('download', { timeout: 5000 });
  await p.click("[data-ab='save']");
  if (await p.locator('.popmenu').count()) await p.click("[data-ab='menu:save-to-this-computer']");
  await download;
  assert.match(await status(p), /^Copy downloaded just now$/);
  assert.deepEqual(p.errors, []);
});
