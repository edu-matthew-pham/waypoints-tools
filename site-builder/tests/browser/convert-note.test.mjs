// Summary note after turning a typed page into parts (src/ui/convert-note.js).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const STYLE = readFileSync(fileURLToPath(new URL('../../src/style.css', import.meta.url)), 'utf8');
const out = await build({
  entryPoints: [fileURLToPath(new URL('../../src/ui/convert-note.js', import.meta.url))],
  bundle: true, format: 'iife', globalName: 'CN', write: false,
});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());

async function mount(report) {
  const p = await browser.newPage({ viewport: { width: 320, height: 600 } });
  await p.setContent(`<!DOCTYPE html><html><head><style>${STYLE}</style></head><body><section class="right"><div class="props"></div></section></body></html>`);
  await p.addScriptTag({ content: out.outputFiles[0].text });
  await p.evaluate((rep) => {
    const s = document.createElement('style');
    s.textContent = CN.CONVERT_NOTE_CSS;
    document.head.append(s);
    window.events = [];
    const note = CN.convertNote(rep, {
      onPick: (id) => window.events.push(['pick', id]),
      onBack: () => window.events.push(['back']),
      onDismiss: () => { window.events.push(['dismiss']); note.remove(); },
    });
    document.querySelector('.props').append(note);
  }, report);
  return p;
}

test('shows kept Custom HTML items, mistakes, pictures needing alt text, and wires Pick / Back / Dismiss', async () => {
  const p = await mount({
    fromName: 'Home',
    parts: 4,
    kept: [
      { id: 'h1', line: 2, tag: 'h1', reason: 'has its own class (.big-title)', mistake: false },
      { id: 'h2', line: 6, tag: 'h2', reason: 'This <h2> tag was opened but never closed.', mistake: true },
    ],
    needsAlt: [
      { id: 'img1', line: 9, picture: 'forest' },
    ],
  });

  const text = await p.textContent('.convert-note');
  assert.match(text, /Turned Home into parts\./);
  assert.match(text, /Home is still here/);
  assert.match(text, /isn’t in the navbar’s menu yet/);
  assert.match(text, /2 bits stayed as Custom HTML/);
  assert.match(text, /\.big-title/);
  assert.match(text, /never closed/);
  assert.match(text, /Fix a mistake on Home/);
  assert.match(text, /1 picture needs a description/);
  assert.equal(await p.locator('.convert-mistake').count(), 1);

  await p.click('[data-pick-part=h1]');
  await p.click('[data-pick-part=img1]');
  await p.click('[data-do=convert-back]');
  await p.click('[data-do=convert-dismiss]');
  assert.deepEqual(await p.evaluate(() => window.events), [['pick', 'h1'], ['pick', 'img1'], ['back'], ['dismiss']]);
  assert.equal(await p.locator('.convert-note').count(), 0);
  await p.close();
});

test('shows a clean message when everything matched with nothing left over', async () => {
  const p = await mount({ fromName: 'Home', parts: 5, kept: [], needsAlt: [] });
  const text = await p.textContent('.convert-note');
  assert.match(text, /everything matched/);
  assert.match(text, /isn’t in the navbar’s menu yet/);
  assert.equal(await p.locator('.convert-list').count(), 0);
  assert.equal(await p.locator('[data-do=convert-back]').textContent(), 'Go back to Home');
  assert.equal(await p.locator('[data-do=convert-dismiss]').isVisible(), true);
  await p.close();
});

test('says clearly when nothing matched Site Builder parts', async () => {
  const p = await mount({
    fromName: 'Copied',
    parts: 0,
    kept: [{ id: 'h1', line: 1, tag: 'header', reason: 'no matching part', mistake: false }],
    needsAlt: [],
  });
  const text = await p.textContent('.convert-note');
  assert.match(text, /None of Copied matched Site Builder’s parts/);
  assert.match(text, /1 bit stayed as Custom HTML/);
  await p.close();
});
