// Choosing an App Builder file (.app.json, .app.zip, or standalone exported .html) to embed in a Site Builder page.
import { pickFile } from './dom.js';
import { readZip, isZip } from '../../../shared/zip.js';
import { bytesToDataUrl, IMAGE_TYPE } from '../../../shared/media.js';
import { extractAppProjectFromHtml, parseAppJson, messageFacts, sizeFacts } from '../core/apps.js';

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB cap for an app zip/json
const EXT_MIME = { ...IMAGE_TYPE, mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', webm: 'audio/webm', html: 'text/html', json: 'application/json' };

// Turns a .app.zip into a self-contained JSON string by inlining its media/ and embeds/ files as data: URLs
async function readAppZip(bytes) {
  const entries = await readZip(bytes);
  const main = entries.get('project.json') || [...entries].find(([n]) => n.endsWith('/project.json'))?.[1];
  if (!main) throw new Error('That zip doesn’t look like an App Builder app (no project.json inside).');
  let text = new TextDecoder().decode(main).trim();
  const swap = new Map();
  for (const [name, data] of entries) {
    if (name === 'project.json' || name.endsWith('/project.json')) continue;
    const ext = name.split('.').pop().toLowerCase();
    const mime = EXT_MIME[ext] || 'application/octet-stream';
    const dataUrl = bytesToDataUrl(data, mime);
    swap.set(name, dataUrl);
    // Also map media:<8-hex> if the file is media/<hex>.<ext>
    const m = /^media\/([0-9a-f]{8})\./i.exec(name);
    if (m) swap.set(`media:${m[1]}`, dataUrl);
  }
  // App Builder's .app.zip also maps media:<8-hex> -> { file, type } in mediaFiles (used for pictures, sounds and web pages)
  try {
    const parsed = JSON.parse(text);
    for (const [ref, info] of Object.entries(parsed?.mediaFiles || {})) {
      const file = info?.file;
      if (typeof file === 'string' && entries.has(file)) {
        const ext = file.split('.').pop().toLowerCase();
        const mime = info.type || EXT_MIME[ext] || 'application/octet-stream';
        swap.set(ref, bytesToDataUrl(entries.get(file), mime));
      }
    }
  } catch { /* parseAppJson reports invalid JSON below */ }
  if (swap.size) {
    for (const [from, to] of swap) text = text.split(`"${from}"`).join(`"${to}"`);
  }
  return text;
}

export async function readAppUploadBytes(bytes, fileName = 'my-app') {
  if (bytes.byteLength > MAX_BYTES) throw new Error('That app file is over 15 MB, which is too big to embed here.');
  const fallbackName = String(fileName || 'My app').replace(/\.(app\.json|app\.zip|json|zip|html)$/i, '').replace(/[-_]+/g, ' ').trim() || 'My app';
  let jsonText;
  if (isZip(bytes)) {
    jsonText = await readAppZip(bytes);
  } else {
    const text = new TextDecoder().decode(bytes).trim();
    if (text.startsWith('<')) {
      jsonText = extractAppProjectFromHtml(text);
      if (!jsonText) throw new Error('That HTML file doesn’t contain an App Builder app.');
    } else {
      jsonText = text;
    }
  }
  const { name, device, project, left } = parseAppJson(jsonText, fallbackName);
  const cleanJson = JSON.stringify(project);
  const bytesOut = new TextEncoder().encode(cleanJson);
  return { name, device, left, ...messageFacts(project), ...sizeFacts(project), jsonText: cleanJson, dataUrl: bytesToDataUrl(bytesOut, 'application/json'), size: bytesOut.byteLength };
}

export function pickAppFile(onDone, onError) {
  pickFile('.json,.zip,.html', async (file) => {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const res = await readAppUploadBytes(bytes, file.name);
      await onDone(res);
    } catch (e) {
      onError(e?.message || 'That file couldn’t be read as an App Builder app.');
    }
  });
}
