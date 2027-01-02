// The pictures and recordings in a backup (core/export.js makeBackup). What an app remembers holds only a reference to each one, and the
// file is in this browser's media store, so a backup carries the files too: "files": { "media:7f3a09c2": "data:image/jpeg;base64,…" }.
// A backup without them, from before 2.107.0, still opens; and an app from before then opens one that has them, and leaves them out.
import { bytesToDataUrl, collectRefs, dataUrlToBytes, isRef } from './core/media.js';
import { getFile, keepAs } from './media-store.js';

const KINDS = /^(?:image|audio|video)\/|^application\/pdf$/; // never a web page

// -> { parts: what goes in the file, missing: how many weren't on this device }. In parts, as the whole file can be big
export async function withFiles(content, read = getFile) {
  const refs = [...collectRefs(JSON.parse(content).data)], parts = [];
  let missing = 0;
  for (const ref of refs) {
    const f = await read(ref);
    if (!f) { missing++; continue; }
    parts.push(`${parts.length ? ',' : ''}\n    ${JSON.stringify(ref)}: ${JSON.stringify(bytesToDataUrl(new Uint8Array(await f.blob.arrayBuffer()), f.type))}`);
  }
  return { parts: parts.length ? [content.replace(/\s*\}\s*$/, ',\n  "files": {'), ...parts, '\n  }\n}'] : [content], missing };
}

// Puts a backup's files in this browser -> { text: the backup with references that work here, missing }. Anything it can't read is left for
// parseBackup to say
export async function takeFiles(text, { read = getFile, keep = keepAs } = {}) {
  let raw;
  try { raw = JSON.parse(text); } catch { return { text, missing: 0 }; }
  if (!raw?.data || typeof raw.data !== 'object') return { text, missing: 0 };
  const { files, ...rest } = raw;
  let data = JSON.stringify(raw.data), missing = 0;
  for (const ref of collectRefs(raw.data)) {
    const src = files && Object.hasOwn(files, ref) && isRef(ref) ? files[ref] : null;
    let made = null;
    if (typeof src === 'string' && src.startsWith('data:')) try { const { type, bytes } = dataUrlToBytes(src); if (KINDS.test(type)) made = new Blob([bytes], { type }); } catch { /* not a file */ }
    if (!made) { if (!await read(ref)) missing++; continue; }
    const now = (await keep(ref, made)) || src; // no media store: the file itself, as older projects had it
    if (now !== ref) data = data.replaceAll(`"${ref}`, `"${now}`);
  }
  return { text: JSON.stringify({ ...rest, data: JSON.parse(data) }), missing };
}
