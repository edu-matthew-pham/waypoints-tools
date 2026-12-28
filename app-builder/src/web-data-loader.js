// Asks a website for data (core/web-data.js says which, and how to read it). -> { rows, by }, or throws an Error whose
// message is for the person using the app. The same question within ten minutes gets the same answer, without asking again.
import { SERVICES } from './core/web-data.js';

const WAIT = 12000, FRESH = 600000, kept = new Map();
async function ask(address, { fetch, now }) {
  const old = kept.get(address);
  if (old && now() - old.at < FRESH) return old.data;
  const limit = new AbortController(), timer = setTimeout(() => limit.abort(), WAIT);
  try {
    const r = await fetch(address, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: limit.signal });
    if (!r.ok) throw new Error(r.status === 429 ? 'It’s had too many questions for now. Try again in a few minutes.' : r.status === 404 || r.status === 400 || r.status === 422 ? 'It has nothing for that. Check the spelling.' : 'It isn’t working just now. Try again later.');
    const data = await r.json();
    kept.set(address, { at: now(), data });
    return data;
  } catch (e) {
    if (e instanceof SyntaxError) throw new Error('Something answered, but it wasn’t the data. This network may block that website.');
    if (e.name === 'AbortError' || e instanceof TypeError) throw new Error('Couldn’t reach that website. You may be offline, or this network may block it.');
    throw e;
  } finally { clearTimeout(timer); }
}

export async function getWebData({ from, ...options }, { fetch = (...a) => globalThis.fetch(...a), now = () => Date.now() } = {}) {
  const s = SERVICES[from], o = { ...options }, net = { fetch, now };
  let by = s.by;
  if (s.near && o.place) { // a name: look it up first
    const [spot] = SERVICES.places.read(await ask(SERVICES.places.ask(o), net));
    if (!spot) throw new Error(`There’s no place called “${o.place}”.`);
    Object.assign(o, { lat: spot.lat, lon: spot.lon, placeName: spot.name });
    by += '. ' + SERVICES.places.by;
  }
  const data = await ask(s.ask(o), net);
  try { return { rows: s.read(data, o), by }; } catch { throw new Error('That website’s answer has changed, so it can’t be read.'); }
}
export const forgetWebData = () => kept.clear(); // for tests
