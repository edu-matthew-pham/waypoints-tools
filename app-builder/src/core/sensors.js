// What a micro:bit's or a phone's sensors say, and the lines a micro:bit sends down its USB cable. No DOM.
// The same names on both, so an app made with one works with the other. low, high, step: for pretending
export const READINGS = {
  temperature: { label: 'Temperature', unit: '°C', low: -5, high: 50, start: 21 },
  light: { label: 'Light', unit: '', low: 0, high: 100, start: 40 },
  sound: { label: 'Sound', unit: '', low: 0, high: 100, start: 10 },
  tiltX: { label: 'Tilt left to right', unit: '°', low: -90, high: 90, start: 0 },
  tiltY: { label: 'Tilt front to back', unit: '°', low: -90, high: 90, start: 0 },
  heading: { label: 'Compass', unit: '°', low: 0, high: 359, start: 0 },
};
export const SENSORS = {
  microbit: { reads: ['temperature', 'light', 'sound', 'tiltX', 'tiltY'], buttons: ['A', 'B', 'A+B', 'logo'] },
  phonesensors: { reads: ['tiltX', 'tiltY', 'heading', 'sound'], buttons: [] },
};
export const ICONS = ['heart', 'yes', 'no', 'happy', 'sad', 'surprised', 'asleep', 'up', 'down', 'left', 'right'];

const asNumber = (t) => (t !== '' && Number.isFinite(Number(t)) ? Number(t) : null);
// One line from a micro:bit, as what the app is told, or null for nothing. App Builder's own program and MakeCode's
// "serial write value" both send name:value. A line with no colon is something said, such as "door open".
export function heard(line) {
  const text = String(line).trim().slice(0, 200), at = text.indexOf(':');
  if (!text) return null;
  const name = at > 0 ? text.slice(0, at).trim() : '', value = (at > 0 ? text.slice(at + 1) : text).trim(), n = asNumber(value);
  if (name === 'ready') return { hello: true };
  if (name === 'press' && SENSORS.microbit.buttons.includes(value)) return { press: value };
  if (name === 'shake') return { shake: true };
  if (SENSORS.microbit.reads.includes(name) && n !== null) return { set: { [name]: n } };
  return { sent: { name, value: n ?? value } };
}
// Bytes arrive in any sized pieces: whole lines out, and the rest kept for next time
export function lineReader() {
  let rest = '';
  return (piece) => { const all = (rest + piece).split(/\r\n|\n|\r/); rest = all.pop().slice(-400); return all; };
}
// What goes to the micro:bit for its lights: one line
export const toLights = ({ icon, text }) => (icon ? `icon:${icon}` : `text:${String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)}`);

// A phone's shake: three hard moves (more than about 1.3 times the pull of the Earth) within a second, then a rest
export function shakes() {
  let hard = [], quiet = 0;
  return ({ x, y, z }, now) => {
    if (now < quiet || Math.abs(Math.hypot(x || 0, y || 0, z || 0) - 9.8) < 13) return false;
    if (hard.length && now - hard.at(-1) < 80) return false; // the same move
    hard = [...hard.filter((t) => now - t < 1000), now];
    if (hard.length < 3) return false;
    hard = []; quiet = now + 1000;
    return true;
  };
}
// How loud some sound is, 0 to 100, from its samples (-1 to 1): a quiet room is near 0, a shout close by near 100
export function loudness(samples) {
  let sum = 0;
  for (const s of samples) sum += s * s;
  const db = 20 * Math.log10(Math.sqrt(sum / (samples.length || 1)) || 1e-6);
  return Math.round(Math.max(0, Math.min(100, ((db + 60) / 55) * 100)));
}
