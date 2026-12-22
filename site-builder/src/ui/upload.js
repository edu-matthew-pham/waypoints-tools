// Pick a picture file from the device, resize photos to at most 800 px (and re-encode PNG/JPEG/WebP through a canvas
// so camera EXIF/GPS metadata is always stripped; GIFs stay untouched so animations play).
import { h } from './dom.js';
import { available } from '../media.js';

const MAX_SIDE = 800;
const PICTURE_CAP = [5_000_000, 1_000_000]; // [with IndexedDB, without]
const mbText = (n) => `${Math.round(n / 1e6)} MB`;
const dataBytes = (url) => Math.round((url.length - url.indexOf(',') - 1) * 0.75);

export function pickPicture(onReady, notify) {
  const input = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp' });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const data = await toDataUrl(file);
      const max = (await available()) ? PICTURE_CAP[0] : PICTURE_CAP[1];
      if (dataBytes(data) > max) {
        notify(`That picture is too big. Try a smaller one (under about ${mbText(max)}).`);
        return;
      }
      onReady({ fileName: file.name, data });
    } catch {
      notify('Could not read that picture.');
    }
  });
  input.click();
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
