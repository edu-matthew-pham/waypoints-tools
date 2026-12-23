// The built-in pictures, drawn for Site Builder. Exported as real files in images/, so the page's code uses a real path.
// The four below came first. Saved sites use them, so their names and drawings stay as they are.
import { DRAWINGS } from './drawings.js';
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">\n${body}\n</svg>\n`;

export const PICTURES = {
  ...DRAWINGS,
  hills: { label: 'Hills', alt: 'Green hills under a morning sun', svg: svg(`  <rect width="640" height="400" fill="#cfe8ef"/>
  <circle cx="470" cy="120" r="52" fill="#ffc857"/>
  <path d="M0 270 Q160 130 340 260 T640 220 V400 H0Z" fill="#7fb08a"/>
  <path d="M0 330 Q200 220 400 320 T640 300 V400 H0Z" fill="#3f7d5c"/>`) },
  plant: { label: 'Plant', alt: 'A plant in a pot', svg: svg(`  <rect width="640" height="400" fill="#e3efe6"/>
  <path d="M320 270 V130" stroke="#3f7d5c" stroke-width="12" stroke-linecap="round"/>
  <path d="M320 210 Q220 200 200 110 Q310 110 320 210Z" fill="#3f7d5c"/>
  <path d="M320 170 Q420 160 440 70 Q330 70 320 170Z" fill="#5c9f77"/>
  <path d="M245 260 H395 L375 360 H265Z" fill="#d9733f"/>
  <rect x="235" y="245" width="170" height="30" rx="6" fill="#bd5d2d"/>`) },
  book: { label: 'Book', alt: 'An open book', svg: svg(`  <rect width="640" height="400" fill="#f6e4c8"/>
  <path d="M320 130 Q230 80 120 110 V300 Q230 270 320 320Z" fill="#ffffff"/>
  <path d="M320 130 Q410 80 520 110 V300 Q410 270 320 320Z" fill="#f3f3f3"/>
  <path d="M320 130 V320" stroke="#1f4e5f" stroke-width="6"/>
  <path d="M155 160 Q225 145 285 170 M155 200 Q225 185 285 210 M355 170 Q415 145 485 160 M355 210 Q415 185 485 200" fill="none" stroke="#1f4e5f" stroke-width="7" stroke-linecap="round"/>`) },
  planet: { label: 'Planet', alt: 'A planet with a ring', svg: svg(`  <rect width="640" height="400" fill="#23395b"/>
  <circle cx="110" cy="90" r="4" fill="#ffffff"/><circle cx="540" cy="80" r="5" fill="#ffffff"/>
  <circle cx="500" cy="320" r="4" fill="#ffffff"/><circle cx="170" cy="310" r="5" fill="#ffffff"/>
  <circle cx="320" cy="200" r="90" fill="#ef8a5b"/>
  <ellipse cx="320" cy="200" rx="165" ry="34" fill="none" stroke="#ffc857" stroke-width="14" transform="rotate(-14 320 200)"/>
  <path d="M232 183 A90 90 0 0 1 405 168 L402 190 Q320 218 233 214Z" fill="#ef8a5b"/>`) },
};
export const UPLOAD_PREFIX = 'upload:';
export const WEB_PREFIX = 'url:';
export const UPLOAD_FILE_RE = /^[a-z0-9]+(-[a-z0-9]+)*\.(png|jpg|gif|webp)$/;
export const isUpload = (id) => typeof id === 'string' && id.startsWith(UPLOAD_PREFIX);
export const uploadFile = (id) => (isUpload(id) ? id.slice(UPLOAD_PREFIX.length) : '');
export const uploadId = (file) => UPLOAD_PREFIX + file;
export const isWebPicture = (id) => typeof id === 'string' && id.startsWith(WEB_PREFIX);
export const webPictureUrl = (id) => (isWebPicture(id) ? id.slice(WEB_PREFIX.length) : '');
export const webPictureId = (url) => WEB_PREFIX + url;

const UPLOAD_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };
const slugPart = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// A clean, unique filename for an uploaded picture, e.g. "My Cat.JPG" -> "my-cat.jpg" (or "my-cat-2.jpg")
export function uploadFileName(rawName, mimeType, existing = []) {
  const m = /\.([a-z0-9]+)$/i.exec(String(rawName ?? ''));
  const rawExt = m ? m[1].toLowerCase().replace(/^jpeg$/, 'jpg') : '';
  const ext = UPLOAD_EXT[String(mimeType || '').split(';')[0].toLowerCase()] || (['png', 'jpg', 'gif', 'webp'].includes(rawExt) ? rawExt : 'png');
  const base = slugPart(m ? String(rawName).slice(0, -m[0].length) : rawName) || 'picture';
  const used = new Set(existing.map((x) => (typeof x === 'string' ? x : x?.file)).filter(Boolean));
  let file = `${base}.${ext}`;
  for (let n = 2; used.has(file); n++) file = `${base}-${n}.${ext}`;
  return file;
}

export const pictureFile = (id) => (isWebPicture(id) ? webPictureUrl(id) : isUpload(id) ? `images/${uploadFile(id)}` : `images/${id}.svg`);
// The picture an address in the code means, or undefined: images/hills.svg and ./images/hills.svg are the same file
export function pictureNamed(src, uploads = []) {
  const file = String(src ?? '').trim().replace(/^(\.\/)+/, '');
  const builtin = Object.keys(PICTURES).find((id) => `images/${id}.svg` === file);
  if (builtin) return builtin;
  const up = (uploads || []).find((u) => u?.file && `images/${u.file}` === file);
  return up ? uploadId(up.file) : undefined;
}

