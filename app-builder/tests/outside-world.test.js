// The outside world (2.48.0): places on a map, data from websites, speech, where a device is, and opening files
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeFields, placeOf, toPixels, toPlace, viewOf } from '../src/core/geo.js';
import { SERVICES, skyWords, webProblem } from '../src/core/web-data.js';
import { forgetWebData, getWebData } from '../src/web-data-loader.js';
import { Runtime } from '../src/core/runtime.js';
import { readEventText } from '../src/core/event-text-read.js';
import { eventText } from '../src/core/event-text.js';
import { buildSyntaxReference } from '../src/core/ai-prompt.js';
import { usedExtensions } from '../src/core/extensions.js';
import { evaluate, parse } from '../../event-core/expr.js';

const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

test('a place to pixels and back, and a view that shows every pin', () => {
  for (const at of [{ lat: -37.56, lon: 143.86 }, { lat: 60, lon: -179.5 }, { lat: 0, lon: 0 }]) for (const z of [1, 9, 19]) { const b = toPlace(toPixels(at, z), z); near(b.lat, at.lat); near(b.lon, at.lon); }
  const towns = [{ lat: -37.56, lon: 143.86 }, { lat: -33.87, lon: 151.21 }], v = viewOf(towns, 400, 300), m = toPixels(v, v.zoom);
  for (const t of towns) { const p = toPixels(t, v.zoom); assert.ok(Math.abs(p.x - m.x) < 200 && Math.abs(p.y - m.y) < 150); }
  assert.equal(viewOf([towns[0]], 400, 300).zoom, 15); assert.equal(viewOf([], 400, 300).zoom, 1);
  for (const [a, b] of [['', 3], [null, 3], ['x', 3], [91, 3], [3, 181]]) assert.equal(placeOf(a, b), null);
  assert.deepEqual(placeOf('-37.5', 143), { lat: -37.5, lon: 143 });
  assert.deepEqual(placeFields(['town', 'Latitude', 'lng']), { lat: 'Latitude', lon: 'lng' });
  assert.deepEqual(placeFields(['a', 'b'], { latField: 'a', lonField: 'b' }), { lat: 'a', lon: 'b' });
});

// Answers in the shapes each service's own documents give
const ANSWERS = {
  'geocoding-api.open-meteo.com': { results: [{ name: 'Ballarat', admin1: 'Victoria', country: 'Australia', latitude: -37.56622, longitude: 143.84957, population: 111973 }] },
  'api.open-meteo.com': { daily: { time: ['2027-03-02', '2027-03-03'], temperature_2m_min: [9.1, 11], temperature_2m_max: [24.5, 31], precipitation_sum: [0, 2.4], precipitation_probability_max: [5, 60], wind_speed_10m_max: [18, 30], weather_code: [2, 80] } },
  'earthquake.usgs.gov': { features: [{ properties: { mag: 5.1, place: '30 km S of Somewhere', time: 1790000000000 }, geometry: { coordinates: [150.1, -5.2, 35] } }, { properties: { mag: 4.6, place: 'x', time: 1790000000000 }, geometry: { coordinates: [1, 2, 3] } }] },
  'nagerholidays.com': [{ date: '2027-01-26', name: 'Australia Day', subdivisionCodes: null }, { date: '2027-03-08', name: 'Labour Day', subdivisionCodes: ['AU-VIC'] }],
  'api.frankfurter.dev': { base: 'AUD', date: '2026-12-24', rates: { NZD: 1.1, USD: 0.66 } },
  'api.inaturalist.org': { results: [{ species_guess: 'Swan', observed_on: '2026-12-01', location: '-37.55,143.83', uri: 'https://www.inaturalist.org/observations/1', taxon: { name: 'Cygnus atratus', preferred_common_name: 'Black Swan', iconic_taxon_name: 'Aves' } }] },
};
const web = (more = {}) => { const asked = []; return { asked, fetch: async (address, how) => { asked.push(address); assert.equal(how.credentials, 'omit'); return { ok: true, status: 200, json: async () => ANSWERS[new URL(address).hostname], ...more }; } }; };

test('each website’s answer becomes rows', async () => {
  const get = async (asked) => { forgetWebData(); const w = web(), got = await getWebData(asked, w); for (const r of got.rows) for (const k of Object.keys(r)) assert.ok(SERVICES[asked.from].columns.includes(k), `${asked.from}: ${k}`); assert.ok(got.by); return { ...got, asked: w.asked }; };
  const w = await get({ from: 'weather', place: 'Ballarat', days: 99 });
  assert.deepEqual(w.rows[1], { date: '2027-03-03', low: 11, high: 31, rain: 2.4, chance: 60, wind: 30, sky: 'Showers', place: 'Ballarat' });
  assert.match(w.asked[1], /latitude=-37\.57&longitude=143\.85&/, 'to two decimals'); assert.match(w.asked[1], /forecast_days=16/); assert.match(w.by, /Open-Meteo/);
  assert.equal((await get({ from: 'places', place: 'Ballarat' })).rows[0].region, 'Victoria');
  const e = await get({ from: 'earthquakes', size: 5, days: 30 });
  assert.equal(e.rows.length, 1); assert.deepEqual([e.rows[0].lat, e.rows[0].lon, e.rows[0].depth], [-5.2, 150.1, 35]); assert.match(e.asked[0], /4\.5_month/);
  assert.match((await get({ from: 'earthquakes', size: 3 })).asked[0], /2\.5_week/);
  const h = await get({ from: 'holidays', year: 2027 });
  assert.deepEqual(h.rows.map((r) => r.where), ['Everywhere', 'VIC']); assert.match(h.asked[0], /\/AU\/2027$/);
  assert.deepEqual((await get({ from: 'money', currency: 'aud' })).rows[1], { currency: 'USD', rate: 0.66, date: '2026-12-24' });
  assert.deepEqual((await get({ from: 'wildlife', lat: -37.5, lon: 143.8 })).rows[0], { name: 'Black Swan', latin: 'Cygnus atratus', kind: 'Bird', date: '2026-12-01', lat: -37.55, lon: 143.83, link: 'https://www.inaturalist.org/observations/1' });
  assert.deepEqual([0, 3, 45, 61, 95, undefined].map(skyWords), ['Clear', 'Cloudy', 'Fog', 'Rain', 'Thunderstorm', '']);
});
test('the same question isn’t asked twice in ten minutes, and a problem is said in plain words', async () => {
  forgetWebData();
  let at = 0; const w = web(), ask = () => getWebData({ from: 'money' }, { ...w, now: () => at });
  await ask(); await ask(); assert.equal(w.asked.length, 1);
  at = 700000; await ask(); assert.equal(w.asked.length, 2);
  forgetWebData();
  const fails = (fetch, asked = { from: 'money' }) => getWebData(asked, { fetch }).then(() => assert.fail('it worked'), (e) => e.message);
  assert.match(await fails(async () => { throw new TypeError('x'); }), /offline/);
  assert.match(await fails(async () => ({ ok: false, status: 429 })), /too many/);
  assert.match(await fails(async () => ({ ok: true, json: async () => JSON.parse('<') })), /wasn’t the data/);
  assert.match(await fails(async () => ({ ok: true, json: async () => ({}) })), /has changed/);
  assert.match(await fails(async () => ({ ok: true, json: async () => ({}) }), { from: 'weather', place: 'Zzz' }), /no place called “Zzz”/);
});
test('what the maker left out or mixed up is said before anything is asked', () => {
  const f = [{ name: 'date' }];
  assert.match(webProblem({ from: 'news' }, f), /no website data called "news"/);
  assert.match(webProblem({}, f), /Say which data/);
  assert.match(webProblem({ from: 'weather' }, f), /Say where/);
  assert.match(webProblem({ from: 'weather', place: 'x', year: 1 }, f), /doesn’t use year/);
  assert.match(webProblem({ from: 'places', place: 'x' }, f), /It gives name, region/);
  assert.equal(webProblem({ from: 'weather', lat: 1, lon: 2 }, f), '');
});

const APP = `# App Out

- event text: 3
- extension export
- extension maps
- extension speech
- extension webdata
- table finds: what, lat (number), lon (number)

  | what | lat | lon |
  |---|---|---|
  | Swan | -37.5 | 143.8 |

- table forecast: date, high (number), mine
- variable said = ""

# Screen Home

- TownMap: map; x: 0; y: 0; width: 300; height: 200; shows: finds; titleField: "what"; lat: -37.5; lon: 143.8; zoom: 9
- NotesInput: text input; x: 0; y: 210; width: 200; height: 40
- AgeInput: text input; takes: "number"; x: 0; y: 260; width: 200; height: 40
- A: button "A"
- B: button "B"
- C: button "C"
- D: button "D"

## A clicked
- Import data to forecast: from = "weather", place = "Ballarat"
- Find location
- Say "Hi {count(finds)}": language = "fr", speed = 9

## B clicked
- Centre TownMap: lat = -30, lon = 140
- Import CSV to finds: match = "what"

## C clicked
- Centre TownMap
- Listen for NotesInput: language = "fr"
- Import text to NotesInput

## D clicked
- Listen for AgeInput

## forecast imported
- said = "forecast {forecast[0].high}"

## finds imported
- said = "finds {count(finds)}"

## Location found
- said = "{Location.lat} {round(distance(Location.lat, Location.lon, finds[0].lat, finds[0].lon))} km"

## Speech finished
- said = "done"

## TownMap clicked
- said = "{TownMap.clickedLat} {TownMap.clickedLon}"

## TownMap.item clicked
- said = TownMap.clickedItem.what

## NotesInput.text changed
- said = NotesInput.text
`;
function app() {
  const r = readEventText(APP); assert.deepEqual(r.errors, []);
  const calls = [], hook = (n) => (v) => { calls.push([n, v]); };
  const rt = new Runtime(r.project, { hooks: Object.fromEntries(['webData', 'locate', 'say', 'listen', 'pickCsv', 'pickText'].map((n) => [n, hook(n)])) });
  rt.start();
  return { rt, calls, project: r.project, at: (n) => rt.instancesOf(n)[0], tap: (n) => rt.click(rt.instancesOf(n)[0].id), said: () => rt.globals.get('said') };
}
test('the events ask, and hear back', () => {
  const { rt, calls, at, tap, said, project } = app();
  assert.deepEqual(usedExtensions(project).sort(), ['export', 'maps', 'speech', 'webdata']);
  assert.equal(eventText(readEventText(eventText(project)).project), eventText(project));
  assert.equal(rt.location.lat, null);
  tap('A');
  assert.deepEqual(calls.map((c) => c[0]), ['webData', 'locate', 'say']);
  assert.deepEqual(calls[2][1], { words: 'Hi 1', language: 'fr', speed: 2, controls: false });
  rt.putRows('forecast', [{ date: '2027-03-02', high: 24.5, low: 3 }]);
  assert.equal(said(), 'forecast 24.5'); assert.deepEqual(rt.tableOf('forecast'), [{ date: '2027-03-02', high: 24.5, mine: '' }]);
  rt.located({ lat: -37.8000001, lon: 144.9, accuracy: 12.4 }); assert.equal(said(), '-37.8 102 km'); assert.equal(rt.location.accuracy, 12);
  rt.speechFinished(); assert.equal(said(), 'done');
  tap('B'); assert.deepEqual([at('TownMap').props.lat, at('TownMap').props.zoom, at('TownMap').props.viewSeq], [-30, 9, 1]);
  const got = rt.putAnswer('What,Lat,Lon\nSwan,-37.6,143.9\nHeron,-37.7,144'); assert.deepEqual(got.problems, []);
  assert.equal(said(), 'finds 2'); assert.equal(rt.tableOf('finds')[0].lat, -37.6);
  tap('C'); assert.equal(at('TownMap').props.zoom, 0);
  rt.typeHeard(at('NotesInput').id, ' two swans '); rt.typeHeard(at('NotesInput').id, 'by the reeds'); assert.equal(said(), 'two swans by the reeds');
  rt.userChange(at('TownMap').id, { at: { lat: 1, lon: 2 } }); tap('TownMap'); assert.equal(said(), '1 2');
  rt.itemClick(at('TownMap').id, 1); assert.equal(said(), 'Heron');
  assert.deepEqual(rt.errors, []);
  tap('D'); assert.match(rt.errors[0].message, /takes a number/);
});
test('distance() in kilometres, and the AI is told about the websites', () => {
  const env = {}; const run = (s) => evaluate(parse(s), env);
  near(run('distance(-37.8136, 144.9631, -33.8688, 151.2093)'), 713.4, 1); assert.equal(run('distance(1, 1, 1, 1)'), 0);
  const ref = buildSyntaxReference({ extensions: ['webdata', 'maps'] });
  for (const [n, s] of Object.entries(SERVICES)) assert.ok(ref.includes(`\`"${n}"\`: ${s.what}. Columns: ${s.columns.join(', ')}`), n);
  assert.match(ref, /FindsMap: map/); assert.ok(!buildSyntaxReference({}).includes('kookaburra'));
});
