// Places on a map (the Maps & location extension): where a latitude and longitude land in a picture of the world, and back.
// The usual web map: the world is one square of 256 pixels at zoom 0, and twice as wide at each zoom after. No DOM.
export const TILE = 256, CLOSEST = 19;
const LIMIT = 85.0511; // the square map stops here, near the poles
const rad = (d) => (d * Math.PI) / 180, keep = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// A number from a cell or a box, as a place: null when it isn't one (blank, words, or off the Earth)
const number = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
export function placeOf(lat, lon) {
  const a = number(lat), b = number(lon);
  return a === null || b === null || Math.abs(a) > 90 || Math.abs(b) > 180 ? null : { lat: a, lon: b };
}
export function toPixels({ lat, lon }, zoom) {
  const size = TILE * 2 ** zoom, s = Math.sin(rad(keep(lat, -LIMIT, LIMIT)));
  return { x: ((lon + 180) / 360) * size, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size };
}
export function toPlace({ x, y }, zoom) {
  const size = TILE * 2 ** zoom, lon = (((x / size) * 360) % 360 + 360) % 360 - 180;
  return { lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI, lon };
}
// The middle and zoom that show every place, with room round the edge. One place, or none: a town's width, or the world
export function viewOf(places, w, h) {
  if (!places.length) return { lat: 20, lon: 0, zoom: 1 };
  const at = places.map((p) => toPixels(p, 0)), xs = at.map((p) => p.x), ys = at.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), room = 72;
  const fit = Math.min(Math.max(40, w - room) / Math.max(x1 - x0, 1e-9), Math.max(40, h - room) / Math.max(y1 - y0, 1e-9));
  return { ...toPlace({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, 0), zoom: keep(Math.floor(Math.log2(fit)), 1, 15) };
}
// The columns that say where a row is: the ones chosen, or ones with a usual name
export function placeFields(fields, props = {}) {
  const usual = (re) => fields.find((f) => re.test(f)) || '';
  return { lat: props.latField || usual(/^lat(itude)?$/i), lon: props.lonField || usual(/^(lon|lng|long|longitude)$/i) };
}
