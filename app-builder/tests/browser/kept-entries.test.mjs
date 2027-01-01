// What people put in an app stays: pictures they import are there after a reload, and a browser with no room left says so.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, close, BASE } from './helpers.mjs';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readEventText } from '../../src/core/event-text-read.js';
import { encodePlay } from '../../src/core/share-link.js';
import { buildStandaloneHtml } from '../../src/standalone-export.js';
after(close);

const ab = (n) => `[data-ab="${n}"]`, at = (p, n) => p.locator(ab('widget:' + n));
const APP = `# App Kept

- event text: 3
- table pages: code, scan (picture) (remembered)
- table notes: words (remembered)

# Screen Home

- PageCards: cards; x: 16; y: 90; width: 358; height: 220; shows: pages; titleField: "code"; imageField: "scan"
- NoteCards: cards; x: 16; y: 320; width: 358; height: 200; shows: notes; titleField: "words"
- ImportButton: button "Import"; x: 16; y: 540; width: 110; height: 44
- NoteButton: button "Note"; x: 136; y: 540; width: 110; height: 44
- ClearButton: button "Clear"; x: 256; y: 540; width: 110; height: 44

## ImportButton clicked
- Import pictures to pages: code = "S{index + 1}"

## NoteButton clicked
- Add row to notes: words = "A note"

## ClearButton clicked
- Clear pages
`;
const made = readEventText(APP);
assert.deepEqual(made.errors, []);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
// All the room this site has, except `left` characters
const fill = (p, left) => p.evaluate((n) => {
  let size = 1 << 20, t = '';
  while (size) { try { localStorage.setItem('filler', t + 'x'.repeat(size)); t += 'x'.repeat(size); } catch { size >>= 1; } }
  localStorage.setItem('filler', t.slice(n));
}, left);
const addPicture = async (p) => {
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), at(p, 'ImportButton').click()]);
  await chooser.setFiles({ name: 'scan1.png', mimeType: 'image/png', buffer: PNG });
  await at(p, 'PageCards').getByText('S1', { exact: true }).waitFor();
};
const shows = async (p) => {
  await at(p, 'PageCards').getByText('S1', { exact: true }).waitFor();
  const img = at(p, 'PageCards').locator('img').first();
  await img.waitFor();
  await p.waitForFunction((el) => el.complete && el.naturalWidth > 0, await img.elementHandle());
};
const notes = (p) => at(p, 'NoteCards').getByText('A note', { exact: true });
const bar = (p) => p.locator(ab('not-saved'));

test('pictures imported in a shared link, or an exported file, are still there after a reload', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ab-kept-')), file = join(dir, 'kept.html');
  try {
    writeFileSync(file, buildStandaloneHtml(made.project, readFileSync(new URL('../../player-shell.html', import.meta.url), 'utf8')));
    for (const url of [BASE + 'index.html#play=' + await encodePlay(made.project), pathToFileURL(file).href]) {
      const p = await page({ view: [390, 780] });
      await p.goto(url);
      await addPicture(p); await shows(p);
      await p.waitForTimeout(300); // written to the media store in the background
      await p.reload();
      await shows(p);
      assert.deepEqual(p.errors, []);
      await p.context().close();
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a browser with no room left says so, keeps what was saved, and saves the rest once there is room', async () => {
  const p = await page({ view: [390, 780] });
  await p.goto(BASE + 'index.html#play=' + await encodePlay(made.project));
  await at(p, 'NoteButton').click(); await notes(p).first().waitFor();
  assert.ok(await bar(p).isHidden(), 'nothing said while it saves');
  await fill(p, 0);
  await at(p, 'NoteButton').click();
  await bar(p).getByText('Your latest changes aren’t saved.').waitFor();
  await notes(p).nth(1).waitFor(); // the app still has it (it's drawn a moment after the bar)
  assert.equal(await notes(p).count(), 2);
  const kept = () => p.evaluate(() => Object.entries(localStorage).filter(([k]) => k.endsWith('.remember.notes')).map(([, v]) => JSON.parse(v).length)[0]);
  assert.equal(await kept(), 1, 'what was saved before is untouched');
  await bar(p).getByRole('button', { name: 'OK' }).click();
  assert.ok(await bar(p).isHidden());
  await at(p, 'NoteButton').click(); // it comes back with the next change
  await bar(p).waitFor();
  await p.evaluate(() => localStorage.removeItem('filler'));
  await at(p, 'ClearButton').click(); // another list is saved, so the notes are tried again
  await p.getByText('There’s room again').waitFor();
  assert.ok(await bar(p).isHidden());
  assert.equal(await kept(), 3);
  assert.deepEqual(p.errors, []);
});

test('closing the bar doesn’t stop the rest being saved later', async () => {
  const p = await page({ view: [390, 780] });
  await p.goto(BASE + 'index.html#play=' + await encodePlay(made.project));
  await at(p, 'NoteButton').waitFor();
  await fill(p, 0);
  await at(p, 'NoteButton').click();
  await bar(p).getByRole('button', { name: 'OK' }).click();
  await p.evaluate(() => localStorage.removeItem('filler'));
  await at(p, 'ClearButton').click();
  await p.getByText('There’s room again').waitFor();
  await p.reload();
  await notes(p).waitFor();
});
