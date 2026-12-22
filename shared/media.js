// Media references (`media:<8-hex>`) and data: URL <-> bytes helpers, shared across tools.
// No DOM here, so tests run in Node.
//
// While a tool is open, each file loaded from IndexedDB is reachable at an object URL (blob:...) registered here,
// so views can render synchronously.

export const REF_RE = /^media:[0-9a-f]{8}(#t=\d+(\.\d+)?,\d+(\.\d+)?)?$/;
export const isRef = (v) => typeof v === 'string' && REF_RE.test(v);
export const refFile = (ref) => ref.slice(0, 14);
export const isDataUrl = (v) => typeof v === 'string' && v.startsWith('data:');

export const IMAGE_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };
export const IMAGE_TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };

export function newRef(taken = () => false) {
  for (;;) {
    const hex = Array.from({ length: 8 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const ref = 'media:' + hex;
    if (!taken(ref)) return ref;
  }
}

// Every media reference in a value, however deep
export function collectRefs(value, into = new Set()) {
  if (isRef(value)) into.add(refFile(value));
  else if (Array.isArray(value)) for (const v of value) collectRefs(v, into);
  else if (value && typeof value === 'object') for (const v of Object.values(value)) collectRefs(v, into);
  return into;
}

// The same, in JSON text kept in localStorage, without parsing it
export function refsInText(text, into = new Set()) {
  for (const m of String(text ?? '').matchAll(/"(media:[0-9a-f]{8})(?:#t=[\d.,]+)?"/g)) into.add(m[1]);
  return into;
}

// File reference -> object URL (and MIME type) for files loaded while the tool is open
const urls = new Map();
const types = new Map();
export const mediaUrl = (ref) => urls.get(refFile(ref)) || '';
export const hasMediaUrl = (ref) => urls.has(refFile(ref));
export const mediaType = (ref) => types.get(refFile(ref)) || '';
export function setMediaUrl(ref, url, type = '') {
  urls.set(ref, url);
  if (type) types.set(ref, type);
}
export function clearMediaUrls() {
  urls.clear();
  types.clear();
}
export const mediaSrc = (v) => {
  if (!isRef(v)) return v;
  const u = mediaUrl(v);
  return u && v.length > 14 ? u + v.slice(14) : u;
};

// data: URL <-> bytes (no FileReader or fetch, so Node can test it)
export function dataUrlToBytes(dataUrl) {
  const m = /^data:([^;,]*)((?:;[^;,]*)*),(.*)$/s.exec(String(dataUrl));
  if (!m) throw new Error('Not a data: URL');
  const type = m[1] || 'application/octet-stream';
  const bytes = /;base64/i.test(m[2])
    ? Uint8Array.from(atob(m[3]), (c) => c.charCodeAt(0))
    : new TextEncoder().encode(decodeURIComponent(m[3]));
  return { type, bytes };
}

export function bytesToDataUrl(bytes, type) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type || 'application/octet-stream'};base64,${btoa(bin)}`;
}
