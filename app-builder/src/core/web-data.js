// Data from websites: the services Import data can ask. Each is free, needs no key, and answers a web page. This file knows
// their addresses and answers; ../web-data-loader.js does the asking. No DOM.
//
// To add one: an entry here, its line in the guide, and a test with an answer it really gave.
//   columns  what each row can fill in. A table takes the ones it has a column for, by name
//   near     needs a place: place = "Ballarat", or lat = … and lon = …
//   ask      (options) -> its address. Places are sent to two decimals (about a kilometre), not to the doorstep
//   read     (answer, options) -> rows
import { typedFields } from '../../../event-core/computed.js';
import { placeOf } from './geo.js';

const two = (n) => String(n).padStart(2, '0'), near2 = (n) => Number(n).toFixed(2);
const query = (o) => new URLSearchParams(o).toString();
const SKY = [[0, 'Clear'], [1, 'Mostly clear'], [2, 'Partly cloudy'], [3, 'Cloudy'], [48, 'Fog'], [57, 'Drizzle'], [67, 'Rain'], [77, 'Snow'], [82, 'Showers'], [86, 'Snow showers'], [99, 'Thunderstorm']];
export const skyWords = (code) => (typeof code === 'number' ? SKY.find(([last]) => code <= last)?.[1] || '' : '');
const whole = (v, low, high, usual) => { const n = Math.round(Number(v)); return v === '' || v == null || !Number.isFinite(n) ? usual : Math.max(low, Math.min(high, n)); };

export const SERVICES = {
  weather: {
    what: 'the forecast for a place', by: 'Weather data by Open-Meteo.com (CC BY 4.0)', near: true, options: ['place', 'lat', 'lon', 'days'],
    columns: ['date', 'low', 'high', 'rain', 'chance', 'wind', 'sky', 'place'],
    ask: (o) => 'https://api.open-meteo.com/v1/forecast?' + query({ latitude: near2(o.lat), longitude: near2(o.lon), timezone: 'auto', forecast_days: whole(o.days, 1, 16, 7), daily: 'temperature_2m_min,temperature_2m_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,weather_code' }),
    read: ({ daily: d }, o) => d.time.map((date, i) => ({ date, low: d.temperature_2m_min?.[i], high: d.temperature_2m_max?.[i], rain: d.precipitation_sum?.[i], chance: d.precipitation_probability_max?.[i], wind: d.wind_speed_10m_max?.[i], sky: skyWords(d.weather_code?.[i]), place: o.placeName || '' })),
  },
  places: {
    what: 'places with a name, and where they are', by: 'Places by Open-Meteo.com and GeoNames (CC BY 4.0)', needs: ['place'], options: ['place'],
    columns: ['name', 'region', 'country', 'lat', 'lon', 'people'],
    ask: (o) => 'https://geocoding-api.open-meteo.com/v1/search?' + query({ name: o.place, count: 10, language: 'en', format: 'json' }),
    read: ({ results }) => (results || []).map((r) => ({ name: r.name, region: r.admin1, country: r.country, lat: r.latitude, lon: r.longitude, people: r.population })),
  },
  earthquakes: {
    what: 'recent earthquakes around the world', by: 'Earthquakes by the U.S. Geological Survey', options: ['size', 'days'],
    columns: ['place', 'size', 'depth', 'date', 'time', 'lat', 'lon'],
    ask: (o) => `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${Number(o.size) && Number(o.size) < 4.5 ? '2.5' : '4.5'}_${whole(o.days, 1, 30, 7) === 1 ? 'day' : whole(o.days, 1, 30, 7) <= 7 ? 'week' : 'month'}.geojson`,
    read: ({ features }, o) => features.map((f) => {
      const [lon, lat, depth] = f.geometry.coordinates, t = new Date(f.properties.time);
      return { place: f.properties.place, size: f.properties.mag, depth, date: `${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())}`, time: `${two(t.getHours())}:${two(t.getMinutes())}`, lat, lon };
    }).filter((r) => r.size >= (Number(o.size) || 0)),
  },
  holidays: {
    what: 'a country’s public holidays', by: 'Public holidays by Nager.Date', options: ['country', 'year'],
    columns: ['date', 'name', 'where'],
    ask: (o) => `https://nagerholidays.com/api/v4/Holidays/${encodeURIComponent(String(o.country || 'AU').toUpperCase())}/${whole(o.year, 1975, 2075, new Date().getFullYear())}`,
    read: (list) => list.map((d) => ({ date: d.date, name: d.name, where: (d.subdivisionCodes || []).map((c) => c.replace(/^[A-Z]{2}-/, '')).join(', ') || 'Everywhere' })),
  },
  money: {
    what: 'what one unit of a currency is worth in others', by: 'Exchange rates by Frankfurter, from central banks', options: ['currency'],
    columns: ['currency', 'rate', 'date'],
    ask: (o) => 'https://api.frankfurter.dev/v1/latest?' + query({ base: String(o.currency || 'AUD').toUpperCase() }),
    read: ({ rates, date }) => Object.entries(rates).map(([currency, rate]) => ({ currency, rate, date })),
  },
  wildlife: {
    what: 'plants and animals people have seen near a place', by: 'Sightings by people on iNaturalist', near: true, options: ['place', 'lat', 'lon', 'km', 'name'],
    columns: ['name', 'latin', 'kind', 'date', 'lat', 'lon', 'link'],
    ask: (o) => 'https://api.inaturalist.org/v1/observations?' + query({ lat: near2(o.lat), lng: near2(o.lon), radius: whole(o.km, 1, 50, 10), quality_grade: 'research', order_by: 'observed_on', per_page: 50, ...(o.name ? { taxon_name: o.name } : {}) }),
    read: ({ results }) => results.map((r) => {
      const [lat, lon] = String(r.location || '').split(',').map(Number), kinds = { Aves: 'Bird', Mammalia: 'Mammal', Reptilia: 'Reptile', Amphibia: 'Amphibian', Actinopterygii: 'Fish', Insecta: 'Insect', Arachnida: 'Spider', Plantae: 'Plant', Fungi: 'Fungus', Mollusca: 'Mollusc' };
      return { name: r.taxon?.preferred_common_name || r.taxon?.name || r.species_guess, latin: r.taxon?.name, kind: kinds[r.taxon?.iconic_taxon_name] || 'Other', date: r.observed_on, lat, lon, link: r.uri };
    }),
  },
};
export const SERVICE_NAMES = Object.keys(SERVICES);
export const WEB_OPTIONS = {
  from: `Which website’s data: ${SERVICE_NAMES.map((n) => `"${n}"`).join(', ')}.`,
  place: 'A town or city, like "Ballarat" or "Paris, France", for the weather, places and wildlife.',
  lat: 'Or where it is, with lon: a number, or Location.lat.', lon: 'With lat: a number, or Location.lon.',
  days: 'How many days of weather (up to 16), or of earthquakes (1, 7 or 30).',
  country: 'A country’s two letters, for holidays, like "AU" or "NZ".', year: 'Which year’s holidays. Empty: this year.',
  size: 'The smallest earthquake to show, from 2.5. Empty: 4.5.', currency: 'Three letters, for money, like "AUD" or "USD".',
  km: 'How far from the place to look for wildlife, up to 50. Empty: 10.', name: 'One kind of wildlife, like "kookaburra".',
};

const said = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
// What's wrong with what the maker asked for, in words, or ''. fields: the table's columns
export function webProblem({ from, ...o }, fields) {
  const s = Object.hasOwn(SERVICES, from) ? SERVICES[from] : null;
  if (!s) return from ? `There’s no website data called "${from}". There’s ${said(SERVICE_NAMES)}.` : `Say which data: from = "weather". There’s ${said(SERVICE_NAMES)}.`;
  const extra = Object.keys(o).filter((k) => !s.options.includes(k));
  if (extra.length) return `"${from}" doesn’t use ${said(extra)}. It uses ${said(s.options)}.`;
  if (!typedFields(fields).some((f) => s.columns.includes(f.name))) return `This table has no column for "${from}" to fill in. It gives ${said(s.columns)}.`;
  if (s.near && !o.place && !placeOf(o.lat, o.lon)) return `Say where: place = "Ballarat", or lat and lon.`;
  if (s.needs?.some((k) => !o[k])) return `Say which ${said(s.needs)}.`;
  return '';
}
