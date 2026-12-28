// Cards you design (2.44.0): started from the plain card in the Design tab, then used in a running app
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
const APP = (cards) => `# App Songs

- event text: 3
- variable chosen = ""
- table songs: title, artist, likes (number), cover (picture), done

  | title | artist | likes | cover | done |
  |---|---|---|---|---|
  | Blue | Ada | 2 | star | yes |
  | Red | Bo | 12 | heart |  |
  | Bluebell | Cy | 5 | star |  |

# Screen Home

- Find: text input; x: 24; y: 16; width: 340; height: 44
- Chosen: text; x: 400; y: 16; width: 300
- SongCards: cards; x: 24; y: 80; width: 640; height: 400; shows: songs
${cards}
## SongCards.item clicked
- Chosen.text = SongCards.clickedItem.title
`;
const PARTS = `- Cover: image; x: 12; y: 12; width: 60; height: 60; picture: row.cover; in: SongCards
- Name: text "{row.title} by {row.artist}"; x: 84; y: 12; width: 190; in: SongCards
- Likes: button "Like ({row.likes})"; x: 84; y: 48; width: 120; height: 40; in: SongCards
- Note: text input; x: 12; y: 100; width: 180; height: 40; in: SongCards
- Done: toggle "Heard"; x: 200; y: 104; width: 90; height: 32; on: row.done; in: SongCards

## Find.text changed
- Filter SongCards by "title" contains Find.text

## Likes clicked
- songs[Likes.index].likes += 1
`;
const open = async (text, tab) => {
  const r = readEventText(text), p = await page();
  assert.deepEqual(r.errors, []);
  await openApp(p); await loadProject(p, r.project);
  await p.evaluate((t) => window.__app.setTab(t), tab);
  return p;
};

test('cards run: a button changes its own row, typing stays on its card, and a tap on the words chooses it', async () => {
  const p = await open(APP(PARTS), 'run'), run = p.locator('.stage:not(.design)').last(), card = (n) => run.locator('.card-item').nth(n);
  assert.equal(await run.locator('.card-item').count(), 3);
  for (const theme of process.env.SHOT ? ['light', 'dark', 'warm', 'contrast'] : []) { await run.evaluate((e, t) => { e.dataset.theme = t; }, theme); await run.screenshot({ path: `${process.env.SHOT}-${theme}.png` }); }
  await card(2).getByRole('textbox').fill('lovely');
  await card(2).getByRole('button', { name: 'Like (5)' }).click();
  await card(2).getByRole('button', { name: 'Like (6)' }).waitFor({ timeout: 3000 });
  assert.equal(await card(2).getByRole('textbox').inputValue(), 'lovely');
  assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Like (6)'); // the keyboard is still on it
  assert.equal(await run.locator('[data-ab="widget:Chosen"]').textContent(), ''); // the button didn't choose the card
  await card(1).getByText('Red by Bo').click();
  await run.locator('[data-ab="widget:Chosen"]', { hasText: 'Red' }).waitFor({ timeout: 3000 });
  await run.locator('[data-ab="widget:Find"] input').fill('blue');
  await run.locator('.card-item').nth(2).waitFor({ state: 'detached', timeout: 3000 });
  assert.equal(await card(1).getByRole('textbox').inputValue(), 'lovely'); // it went with its row
  assert.deepEqual(p.errors, []);
});

test('Design your own card starts from the plain one, shows the first row, and more can be added', async () => {
  const p = await open(APP(''), 'design'), stage = p.locator('.stage.design');
  p.setDefaultTimeout(6000);
  await p.locator('[data-ab="object:SongCards"]').click();
  await p.click('[data-ab="design-card"]');
  const first = stage.locator('.card-item').first();
  await first.getByText('Blue', { exact: true }).waitFor({ timeout: 3000 });
  assert.equal(await stage.locator('.card-item.ghost').count(), 2);
  assert.equal(await first.locator('img').count(), 1);
  await p.locator('[data-ab="object:CardDetails1"]').click();
  await p.selectOption('[data-ab="row:text"]', 'row.likes');
  await first.getByText('Ada 2').waitFor({ timeout: 3000 });
  await p.selectOption('[data-ab="row:colour"]', 'row.title');
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-design.png` });
  // dragging one stays on the card
  const box = await first.getByText('Ada 2').boundingBox();
  await p.mouse.move(box.x + 5, box.y + 5); await p.mouse.down(); await p.mouse.move(box.x + 25, box.y + 45, { steps: 4 }); await p.mouse.up();
  const inst = await p.evaluate(() => window.__app.S.project.screens[0].objects.find((o) => o.name === 'CardDetails1').instances[0]);
  assert.ok(inst.parent && inst.y > 100 && inst.fromRow.colour === 'row.title', JSON.stringify(inst));
  assert.equal(await stage.locator('.card-item').first().locator('.w').count(), 3);
  assert.deepEqual(p.errors, []);
});
