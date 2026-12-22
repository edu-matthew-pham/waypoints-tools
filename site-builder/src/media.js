// Site Builder's IndexedDB media store and picture URL resolver.
import { createMediaStore } from '../../shared/media-store.js';
import { dataUrlToBytes, isRef, mediaSrc } from '../../shared/media.js';
import { readyMade, soundNamed } from './core/sounds.js';
import { PICTURES, isUpload, uploadFile } from './core/pictures.js';

export const store = createMediaStore({
  dbName: 'site-builder-media',
  storagePrefix: 'site-builder.',
  appName: 'Site Builder',
});

export const { setNotify, available, keep, load: loadMedia, getFile, keepAs, tidy } = store;

const builtinUrl = Object.fromEntries(
  Object.entries(PICTURES).map(([id, p]) => [id, 'data:image/svg+xml,' + encodeURIComponent(p.svg)]),
);

// A URL the browser can show in an <img> for either a built-in drawing or an uploaded picture
export function pictureSrc(project, id) {
  if (!id) return '';
  if (Object.hasOwn(builtinUrl, id)) return builtinUrl[id];
  if (isUpload(id)) {
    const file = uploadFile(id);
    const up = (project?.uploads || []).find((u) => u.file === file);
    return up ? mediaSrc(up.data) : '';
  }
  return '';
}

// Where to play a sound from (its file name): the student's own, or one of App Builder's, which sit beside this tool
export const readySound = (file) => new URL(`../app-builder/sounds/${file}`, location.href).href;
export function soundSrc(project, file) {
  if (!soundNamed(`sounds/${file}`, project?.sounds)) return '';
  return readyMade(file) ? readySound(file) : mediaSrc(project.sounds.find((s) => s.file === file).data);
}

// Raw bytes for an upload entry (from IndexedDB or its data: URL fallback), or null if missing
export async function uploadBytes(upload) {
  if (!upload?.data) return null;
  if (isRef(upload.data)) {
    const f = await getFile(upload.data);
    if (!f) return null;
    return { bytes: new Uint8Array(await f.blob.arrayBuffer()), type: f.type };
  }
  try {
    return dataUrlToBytes(upload.data);
  } catch {
    return null;
  }
}
