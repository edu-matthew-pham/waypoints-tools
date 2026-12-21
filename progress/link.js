// My progress: the link contract. A link carries everything My progress needs about a lesson or task after the `#`,
// so it is never sent to a server and My progress fetches nothing (the independence rule).
//
//   https://tools.learningwaypoints.com/progress/#c=<data>   open a check-in with this context
//   https://tools.learningwaypoints.com/progress/#s=<data>   a shared snapshot, read-only
//
// <data> is JSON, compressed with the browser's own deflate and made link-safe ("z…"), or plain ("j…") where a
// browser has no CompressionStream. Feeders (tutorials, App Builder, other tools) copy this file; it has no
// dependencies and works in browsers and in Node 18+. See README.md for the fields.

export const VERSION = 1;
export const SOFT_MAX = 2000; // survives pasting into OneNote, Teams and email
export const HARD_MAX = 8000; // refused above this

function b64url(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out;
}
async function pipe(bytes, stream) {
  const r = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await r.arrayBuffer());
}

export async function encode(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') {
    try { return 'z' + b64url(await pipe(bytes, new CompressionStream('deflate-raw'))); } catch (e) { /* fall through */ }
  }
  return 'j' + b64url(bytes);
}

export async function decode(s) {
  s = String(s || '').trim();
  const kind = s[0]; const bytes = unb64url(s.slice(1));
  const json = kind === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : kind === 'j' ? bytes : null;
  if (!json) throw new Error('Not a My progress link');
  return JSON.parse(new TextDecoder().decode(json));
}

// ---- cleaning what arrives (link content is someone else's text: plain strings only, http(s) links only)

const str = (v, n = 300) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const key = (v) => str(v, 160).replace(/[\s|]+/g, '-');
const url = (v) => { const s = str(v, 1000); return /^https?:\/\/\S+$/i.test(s) ? s : ''; };

export function cleanContext(c) {
  c = c && typeof c === 'object' ? c : {};
  const out = { v: VERSION };
  if (c.from) out.from = { name: str(c.from.name, 80), url: url(c.from.url) };
  out.unit = { key: key(c.unit && c.unit.key), title: str(c.unit && c.unit.title, 120) };
  if (c.lesson) out.lesson = { key: key(c.lesson.key), title: str(c.lesson.title, 120), url: url(c.lesson.url) };
  out.aims = (Array.isArray(c.aims) ? c.aims : []).slice(0, 8).map((a) => ({
    key: key(a && a.key), text: str(a && a.text, 300),
    ican: (Array.isArray(a && a.ican) ? a.ican : []).slice(0, 6).map((x) => str(x, 200)).filter(Boolean),
    check: url(a && a.check), buildup: url(a && a.buildup),
  })).filter((a) => a.key && a.text);
  out.finished = (Array.isArray(c.finished) ? c.finished : []).slice(0, 12).map((x) => str(x, 120)).filter(Boolean);
  if (!out.unit.key) out.unit.key = out.lesson ? out.lesson.key : '';
  if (!out.unit.title) out.unit.title = out.lesson ? out.lesson.title : '';
  return out;
}

// ---- building a link, dropping detail if it is too long

// Dropped first to last: finished steps beyond 5, then all of them; "I can" lines beyond 3 per aim, then beyond 1;
// aim text shortened to 120 characters. Keys, titles and the return link are never dropped.
const STEPS = [
  (c) => { c.finished = c.finished.slice(0, 5); return 'finished steps beyond 5'; },
  (c) => { c.finished = []; return 'finished steps'; },
  (c) => { c.aims.forEach((a) => { a.ican = a.ican.slice(0, 3); }); return '"I can" lines beyond 3'; },
  (c) => { c.aims.forEach((a) => { a.ican = a.ican.slice(0, 1); }); return '"I can" lines beyond 1'; },
  (c) => { c.aims.forEach((a) => { if (a.text.length > 120) a.text = a.text.slice(0, 117) + '…'; }); return 'long aim text'; },
];

export async function fitContext(ctx, max = SOFT_MAX) {
  const c = cleanContext(JSON.parse(JSON.stringify(ctx)));
  const dropped = []; let data = await encode(c);
  for (const step of STEPS) { if (data.length <= max) break; dropped.push(step(c)); data = await encode(c); }
  if (data.length > HARD_MAX) throw new Error(`Link too long (${data.length} characters)`);
  return { data, context: c, dropped };
}

export async function checkInLink(ctx, base = 'https://tools.learningwaypoints.com/progress/') {
  const { data, dropped } = await fitContext(ctx);
  return { href: `${base}#c=${data}`, dropped };
}

export async function snapshotLink(snap, base = 'https://tools.learningwaypoints.com/progress/') {
  const data = await encode(snap);
  if (data.length > HARD_MAX) throw new Error('Too much to share in one link');
  return `${base}#s=${data}`;
}

// A snapshot: what the student chose to share, nothing more. Built from a unit's state (record.js).
export function cleanSnapshot(s) {
  s = s && typeof s === 'object' ? s : {};
  const light = (v) => (['ready', 'practice', 'stuck'].includes(v) ? v : '');
  return {
    v: VERSION, at: str(s.at, 20), title: str(s.title, 120), stuckOnly: !!s.stuckOnly,
    aims: (Array.isArray(s.aims) ? s.aims : []).slice(0, 20).map((a) => ({ text: str(a.text, 300), mine: !!a.mine, light: light(a.light), part: str(a.part, 200) })),
    help: (Array.isArray(s.help) ? s.help : []).slice(0, 10).map((x) => str(x, 300)),
    next: (Array.isArray(s.next) ? s.next : []).slice(0, 10).map((x) => str(x, 300)),
    checkins: (Array.isArray(s.checkins) ? s.checkins : []).slice(-3).map((c) => ({ date: str(c.date, 20), where: str(c.where, 600), next: str(c.next, 600), stuck: str(c.stuck, 600) })),
  };
}
