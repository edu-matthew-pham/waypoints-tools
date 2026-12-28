// The outside world (2.48.0), in the Fieldwork Log: a map, where the device is, speech, a CSV file and data from websites.
// The websites, the map's pictures and the browser's ear are stood in for: nothing here leaves the computer.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { page, openApp, close, loadProject } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';

after(close);
const DAYS = ['2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05', '2027-03-06'];
const JSONS = {
  'geocoding-api.open-meteo.com': { results: [{ name: 'Ballarat', latitude: -37.56, longitude: 143.85 }] },
  'api.open-meteo.com': { daily: { time: DAYS, temperature_2m_min: [9, 11, 8, 7, 10], temperature_2m_max: [24, 31, 19, 18, 22], precipitation_sum: [0, 2.4, 6, 0, 0], weather_code: [2, 80, 61, 3, 0] } },
  'api.inaturalist.org': { results: [{ observed_on: DAYS[0], location: '-37.55,143.83', taxon: { name: 'Cygnus atratus', preferred_common_name: 'Black Swan', iconic_taxon_name: 'Aves' } }, { observed_on: DAYS[0], location: '-37.60,143.90', taxon: { name: 'Eucalyptus', iconic_taxon_name: 'Plantae' } }] },
};
const TILE = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#dfe8d8" stroke="#b9c7ae"/><path d="M0 90L256 150M100 0L140 256" stroke="#fff" stroke-width="9"/></svg>';

async function start() {
  const p = await page(); p.setDefaultTimeout(6000);
  await p.context().grantPermissions(['geolocation']); await p.context().setGeolocation({ latitude: -37.549, longitude: 143.83, accuracy: 9 });
  const asked = [], tiles = [];
  await p.route('https://tile.openstreetmap.org/**', (r) => { tiles.push(r.request()); return r.fulfill({ contentType: 'image/svg+xml', body: TILE }); });
  for (const [host, data] of Object.entries(JSONS)) await p.route(`https://${host}/**`, (r) => { asked.push(r.request()); return r.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } }); });
  await openApp(p); await loadProject(p, buildTemplate('fieldwork-log'));
  await p.evaluate(() => {
    window.__said = [];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], cancel() {}, speak(u) { window.__said.push([u.text, u.lang, u.rate]); if (window.__hold) (window.__ends ||= []).push(() => u.onend?.()); else setTimeout(() => u.onend?.(), 5); } } });
    window.SpeechRecognition = class { start() { window.__ear = this; } stop() { this.onend?.(); } abort() { this.stopped = true; } };
    window.__app.setTab('run');
  });
  const run = p.locator('.stage:not(.design)').last(), w = (n) => run.locator(`[data-ab="widget:${n}"]`);
  return { p, w, asked, tiles, go: (n) => w('MainMenu').getByText(n, { exact: true }).click(), shot: async (n) => { if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${n}.png` }); } };
}
const pinAt = (map, i) => map.locator(`.map-pin[data-index="${i}"]`).evaluate((e) => e.style.transform);

test('the map: pins, moving, zooming, and where someone is', async () => {
  const { p, w, tiles, shot } = await start();
  const map = w('FindsMap');
  await map.locator('.map-pin').nth(3).waitFor();
  await map.getByText('© OpenStreetMap contributors').waitFor();
  assert.ok(tiles.length > 1 && tiles.length < 20, `${tiles.length} pictures`); assert.match(tiles[0].headers().referer || '', /^http/, 'OpenStreetMap needs to know the page');
  await map.locator('.map-pin i').nth(0).click();
  await w('FindTitle').getByText('Black swan').waitFor(); await w('FindText').getByText('Bird, 2027-03-02').waitFor(); await shot('map');
  await w('ReadButton').click();
  const said = await p.evaluate(() => window.__said); assert.equal(said[0][0], 'Black swan.'); assert.equal(said.length, 3);

  const before = await pinAt(map, 0), box = await map.boundingBox();
  await p.mouse.move(box.x + 200, box.y + 200); await p.mouse.down(); await p.mouse.move(box.x + 150, box.y + 180, { steps: 5 }); await p.mouse.up();
  assert.notEqual(await pinAt(map, 0), before, 'it moved');
  await w('FindTitle').getByText('Black swan').waitFor(); // dragging isn't a tap
  const moved = await pinAt(map, 0);
  await map.getByRole('button', { name: 'Zoom in' }).click(); assert.notEqual(await pinAt(map, 0), moved);
  await map.locator('.map').focus(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('-');
  await w('WhereButton').click(); await map.locator('.map-here').waitFor();
  await map.locator('.map-pin i').nth(0).click(); await w('FindTitle').getByText('0.4 km away').waitFor(); await shot('where');
  assert.deepEqual(p.errors, []);
});

test('reading aloud can be paused, carried on and stopped', async () => {
  const { p, w, shot } = await start();
  await w('FindsMap').locator('.map-pin i').nth(0).click(); await p.evaluate(() => { window.__hold = true; });
  const bar = p.locator('[data-ab="reading"]'), said = () => p.evaluate(() => window.__said.map((x) => x[0])), pause = p.locator('[data-ab="read-pause"]');
  await w('ReadButton').click(); await bar.getByText('Black swan.').waitFor();
  const all = await said(); assert.equal(all.length, 3);
  await p.evaluate(() => window.__ends[0]()); await bar.getByText(all[1]).waitFor(); await shot('reading');
  await pause.click(); await bar.getByRole('button', { name: 'Carry on' }).waitFor(); await shot('paused');
  await p.evaluate(() => window.__ends[1]()); // what a browser says about the sentence it cut off changes nothing
  await pause.click(); assert.deepEqual((await said()).slice(3), all.slice(1), 'it carries on from the sentence it was in');
  await p.evaluate(() => { window.__ends[3](); window.__ends[4](); }); await bar.waitFor({ state: 'detached' });
  await w('ReadButton').click(); await bar.waitFor(); await p.locator('[data-ab="read-stop"]').click(); await bar.waitFor({ state: 'detached' });
  assert.deepEqual(p.errors, []);
});

test('adding a find: spoken notes, a tap on the map, and the new pin', async () => {
  const { p, w, go, shot } = await start();
  await go('Add');
  await w('WhatInput').locator('input').fill('Eastern froglet');
  await w('SpeakButton').click(); await p.getByText('Don’t say anything private').waitFor(); await shot('ask');
  await p.locator('[data-ab="listen-start"]').click(); await p.locator('[data-ab="ear"]').waitFor();
  const hear = (words, isFinal) => p.evaluate(([t, f]) => window.__ear.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: f })] }), [words, isFinal]);
  await hear('calling from', false); await p.locator('[data-ab="ear"]').getByText('calling from').waitFor(); await shot('ear');
  await hear('calling from the reeds', true);
  await p.locator('[data-ab="ear-stop"]').click(); await p.locator('[data-ab="ear"]').waitFor({ state: 'detached' });
  assert.equal(await w('NotesInput').locator('textarea').inputValue(), 'calling from the reeds');
  await w('AddButton').click(); await p.locator('.ab-toast').getByText('Tap the map to say').waitFor();
  const box = await w('PlaceMap').boundingBox(); await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await w('PlaceText').getByText(/At -37\.5\d+, 143\.8/).waitFor(); await shot('add');
  await w('AddButton').click(); await w('FindsMap').locator('.map-pin').nth(4).waitFor();
  await w('FindsMap').getByRole('button', { name: 'Eastern froglet' }).click(); await w('FindText').getByText('calling from the reeds').waitFor();
  assert.deepEqual(p.errors, []);
});

test('a CSV file is checked before its rows go in', async () => {
  const { p, w, shot } = await start();
  const open = async (name, body) => { const pick = p.waitForEvent('filechooser'); await w('OpenButton').click(); await (await pick).setFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(body) }); };
  await open('finds.xlsx', Buffer.from([0x50, 0x4b, 3, 4, 0, 0, 0])); await p.getByText('choose CSV').waitFor();
  await open('bad.csv', 'what,lat,lon\nHeron,north,143.8'); await p.getByText('"north" isn\'t a number').waitFor(); await shot('bad');
  assert.ok(await p.locator('[data-ab="chat-put"]').isDisabled()); assert.equal(await p.locator('[data-ab="chat-fix"]').count(), 0); await p.locator('[data-ab="chat-cancel"]').click();
  await open('more.csv', '\uFEFFWhat,Kind,Lat,Lon,Weather\r\nHeron,Bird,-37.546,143.829,Sunny\r\n"Skink, grass",Reptile,-37.55,143.836,Sunny\r\n');
  await p.getByText('Found 2 new rows').waitFor(); await p.getByText('Left out Weather').waitFor(); await shot('csv');
  await p.locator('[data-ab="chat-put"]').click(); await w('FindsMap').locator('.map-pin').nth(5).waitFor();
  assert.deepEqual(p.errors, []);
});

test('data from two websites, with their credits, and the words when one can’t be reached', async () => {
  const { p, w, go, asked, shot } = await start();
  await go('Nearby'); await w('GoButton').click();
  await w('ForecastTable').getByText('Showers').waitFor(); await w('SeenText').getByText('2 sightings').waitFor();
  await w('SeenMap').locator('.map-pin i').first().click(); await w('SeenText').getByText('Black Swan (Bird)').waitFor(); await shot('nearby');
  await p.getByText('Weather data by Open-Meteo.com').waitFor();
  assert.ok(asked.length >= 3); for (const r of asked) assert.equal(r.headers().referer, undefined, 'the page isn’t named');
  await p.unroute('https://geocoding-api.open-meteo.com/**'); await p.route('https://geocoding-api.open-meteo.com/**', (r) => r.abort());
  await w('TownInput').locator('input').fill('Bendigo'); await w('GoButton').click(); await p.getByText('Couldn’t reach that website').waitFor();
  await w('ForecastTable').getByText('Showers').waitFor(); // the old rows stay
});
