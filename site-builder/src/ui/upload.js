// Pick a picture file from the device, resize photos to at most 800 px (and re-encode PNG/JPEG/WebP through a canvas
// so camera EXIF/GPS metadata is always stripped; GIFs stay untouched so animations play).
import { pickFile } from './dom.js';
import { available } from '../media.js';

const MAX_SIDE = 800;
const PICTURE_CAP = [5_000_000, 1_000_000]; // [with IndexedDB, without]
const mbText = (n) => `${Math.round(n / 1e6)} MB`;
const dataBytes = (url) => Math.round((url.length - url.indexOf(',') - 1) * 0.75);

export function pickPicture(onReady, notify) {
  pickFile('image/png,image/jpeg,image/gif,image/webp', (file) => readPicture(file, onReady, notify));
}
// One or several: onReady gets a list of the ones that could be read
export function pickPictures(multiple, onReady, notify) {
  pickFile('image/png,image/jpeg,image/gif,image/webp', async (got) => {
    const files = [got].flat();
    const read = []; for (const file of files) await readPicture(file, (one) => read.push(one), notify);
    if (read.length) await onReady(read);
  }, { multiple });
}
const HEIC = /\.hei[cf]$/i; // what iPhones take. Most browsers can't open one (Safari can, and then it's saved as a PNG like any other)
export const looksLikePicture = (file) => file.type.startsWith('image/') || HEIC.test(file.name);
export async function readPicture(file, onReady, notify) {
  try {
    const data = await toDataUrl(file);
    const max = (await available()) ? PICTURE_CAP[0] : PICTURE_CAP[1];
    if (dataBytes(data) > max) return notify(`That picture is too big. Try a smaller one (under about ${mbText(max)}).`);
    await onReady({ fileName: file.name, data });
  } catch {
    notify(HEIC.test(file.name) || /hei[cf]/.test(file.type) ? `${file.name} is an iPhone photo (HEIC), which this browser can’t open. Save a copy as a JPG, then use that.` : 'Could not read that picture.');
  }
}

function readAsDataUrl(file) {
  return new Promise((ok, fail) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = fail;
    r.readAsDataURL(file);
  });
}

async function toDataUrl(file) {
  const raw = await readAsDataUrl(file);
  if (file.type === 'image/gif') return raw;
  const img = new Image();
  await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = raw; });
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale));
  c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  if (file.type === 'image/jpeg') return c.toDataURL('image/jpeg', 0.85);
  if (file.type === 'image/webp') {
    const webp = c.toDataURL('image/webp', 0.85);
    if (webp.startsWith('data:image/webp')) return webp;
  }
  return c.toDataURL('image/png');
}
