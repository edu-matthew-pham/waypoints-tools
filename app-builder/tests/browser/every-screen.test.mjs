// A Menu, something on every screen, and Go back, in Design and in a running app (2.42.0)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { readEventText } from '../../src/core/event-text-read.js';

after(close);
export const APP = (look = 'bar', theme = 'light') => `# App Club
- size: phone
- theme: ${theme}

# All screens

## BackButton clicked
- Go back

# Screen Home

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; look: ${look}; every screen: yes; not on: "Welcome"
- Title: text "Home page"; x: 24; y: 70

# Screen Songs

- BackButton: button "Back"; x: 24; y: 640; every screen: yes; not on: "Home"
- SongText: text "Our songs"; x: 24; y: 70

# Screen Welcome

- HiText: text "Come in"; x: 24; y: 70
`;
async function open(tab, ...how) {
  const r = readEventText(APP(...how)), p = await page();
  assert.deepEqual(r.errors, []);
  await openApp(p); await loadProject(p, r.project);
  await p.evaluate((t) => window.__app.setTab(t), tab);
  return p;
}
const shot = async (p, el, name) => { for (const theme of process.env.SHOT ? ['light', 'dark', 'warm', 'contrast'] : []) { await el.evaluate((e, t) => { e.dataset.theme = t; }, theme); await el.screenshot({ path: `${process.env.SHOT}-${name}-${theme}.png` }); } };

test('a menu goes to each screen and marks where you are, and Back comes back', async () => {
  const p = await open('run'), stage = p.locator('.stage:not(.design)').last();
  const link = (n) => stage.getByRole('button', { name: n, exact: true });
  assert.equal(await link('Home').getAttribute('aria-current'), 'page');
  await shot(p, stage, 'bar');
  await link('Songs').click();
  await stage.getByText('Our songs').waitFor();
  assert.equal(await link('Songs').getAttribute('aria-current'), 'page');
  await link('Back').click();
  await stage.getByText('Home page').waitFor();
  assert.equal(await link('Back').count(), 0);
  await link('Welcome').click();
  await stage.getByText('Come in').waitFor();
  assert.equal(await stage.locator('.mn').count(), 0);
  assert.deepEqual(p.errors, []);
});
test('as one button, it opens, closes with Escape, and works from the keyboard', async () => {
  const p = await open('run', 'button'), stage = p.locator('.stage:not(.design)').last();
  const menu = stage.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  assert.equal(await menu.getAttribute('aria-expanded'), 'true');
  await shot(p, stage, 'button');
  await p.keyboard.press('Escape');
  assert.equal(await stage.locator('.mn-list').isVisible(), false);
  await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
  await stage.getByText('Our songs').waitFor();
  assert.match(await p.evaluate(() => document.activeElement.className), /mn-open/);
  await menu.click(); await stage.click({ position: { x: 340, y: 500 } });
  assert.equal(await stage.locator('.mn-list').isVisible(), false);
});
test('in Design it shows on the other screens, can’t be moved there, and Properties says where it goes', async () => {
  const p = await open('design');
  await p.click('[data-ab="screen:Songs"]');
  const guest = p.locator('.stage.design .w.guest[data-ab="widget:MainMenu"]');
  await guest.click();
  await p.getByText('MainMenu is on every screen. To change it, open Home').waitFor();
  await p.click('[data-ab="screen:Home"]');
  await p.click('[data-ab="object:MainMenu"]');
  await p.uncheck('[data-ab="prop:screens:Welcome"]');
  assert.deepEqual(await p.locator('.stage.design .mn-link').allTextContents(), ['Home', 'Songs']);
  await p.uncheck('[data-ab="prop:on:Songs"]');
  await p.click('[data-ab="screen:Songs"]');
  assert.equal(await p.locator('.stage.design .w.guest .mn').count(), 0);
  assert.deepEqual(p.errors, []);
});
