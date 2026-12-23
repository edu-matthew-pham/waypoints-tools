// Web pictures: curated safe sites for students, URL validation, teacher mode (off / approved / any),
// CSP img-src helper, and credit formatting. No DOM: runs in Node.

export const WEB_PICTURE_MODES = ['off', 'approved', 'any'];
export const DEFAULT_FREE_WEB_MODE = 'any';
export const DEFAULT_LESSON_WEB_MODE = 'off';

export const WEB_PICTURE_SITES = [
  { name: 'Pics4Learning', url: 'https://www.pics4learning.com/', about: 'Curated for schools, ready-made citations' },
  { name: 'Openverse', url: 'https://openverse.org/', about: 'Big Creative Commons library, copy the credit' },
];

const APPROVED_HOSTS = new Set([
  'pics4learning.com',
  'www.pics4learning.com',
  'upload.wikimedia.org',
  'live.staticflickr.com',
]);
const APPROVED_SUFFIXES = ['.staticflickr.com'];

export const APPROVED_CSP_ORIGINS = [
  'https://pics4learning.com',
  'https://www.pics4learning.com',
  'https://upload.wikimedia.org',
  'https://*.staticflickr.com',
].join(' ');

export function readWebMode(value) {
  const s = String(value ?? '').trim().toLowerCase();
  return WEB_PICTURE_MODES.includes(s) ? s : null;
}

export function webModeFromAddress(search) {
  const p = new URLSearchParams(search);
  return readWebMode(p.get('web-pictures'));
}

export function webImgCsp(mode) {
  if (mode === 'any') return 'data: blob: https:';
  if (mode === 'approved') return `data: blob: ${APPROVED_CSP_ORIGINS}`;
  return 'data: blob:';
}

export function isApprovedImageHost(hostname) {
  const h = String(hostname ?? '').trim().toLowerCase();
  if (!h) return false;
  if (APPROVED_HOSTS.has(h)) return true;
  return APPROVED_SUFFIXES.some((s) => h.endsWith(s) && h.length > s.length);
}

const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|svg|avif)$/i;
const PAGE_EXT_RE = /\.(html?|php|aspx?|jsp)$/i;
const PAGE_PATH_RE = /(\/(image|images|photo|photos|details|search|wiki|file)\b|\/details\.php)/i;

export function looksLikeWebPage(url) {
  let u;
  try { u = url instanceof URL ? url : new URL(String(url)); } catch { return false; }
  const path = u.pathname || '/';
  if (IMAGE_EXT_RE.test(path)) return false;
  if (PAGE_EXT_RE.test(path)) return true;
  if (PAGE_PATH_RE.test(path)) return true;
  const last = path.split('/').filter(Boolean).pop() || '';
  return !last || !last.includes('.');
}

export function parseWebImageUrl(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return { ok: false, problem: 'Paste a picture address starting with https://.' };
  if (/^(javascript|data|file):/i.test(s)) return { ok: false, problem: 'Use a web address starting with https://.' };
  if (/^http:\/\//i.test(s)) return { ok: false, problem: 'Web picture addresses must start with https:// (not http://).' };
  if (!/^https:\/\//i.test(s)) return { ok: false, problem: 'Web picture addresses must start with https://.' };
  let u;
  try { u = new URL(s); } catch { return { ok: false, problem: 'That doesn’t look like a valid web address.' }; }
  if (u.protocol !== 'https:' || !u.hostname || !u.hostname.includes('.')) {
    return { ok: false, problem: 'That doesn’t look like a valid web address.' };
  }
  return { ok: true, url: u.href, host: u.hostname.toLowerCase(), looksLikePage: looksLikeWebPage(u) };
}

export function webImageAllowed(raw, mode = DEFAULT_FREE_WEB_MODE) {
  const parsed = parseWebImageUrl(raw);
  if (!parsed.ok) return { ...parsed, reason: 'invalid' };
  if (mode === 'off') {
    return { ok: false, reason: 'off', problem: 'Web pictures are turned off here. Upload the picture instead, or ask your teacher.' };
  }
  if (mode === 'approved' && !isApprovedImageHost(parsed.host)) {
    return { ok: false, reason: 'not-approved', problem: 'Pictures from that site aren’t allowed here. Download and upload it instead, or use Pics4Learning or Openverse.' };
  }
  return parsed;
}

export function formatCredit(by, from) {
  const b = String(by ?? '').replace(/\s+/g, ' ').trim();
  const f = String(from ?? '').replace(/\s+/g, ' ').trim();
  if (b && f) return `Photo by ${b}, ${f}`;
  if (b) return `Photo by ${b}`;
  if (f) return `From ${f}`;
  return '';
}
