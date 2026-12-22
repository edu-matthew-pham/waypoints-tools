// Saving and opening a Site Builder project as .site.json (no uploads) or .site.zip (with uploaded pictures, sounds or apps).
import { makeZip, readZip, isZip } from '../../shared/zip.js';
import { IMAGE_EXT, IMAGE_TYPE, bytesToDataUrl, collectRefs, isRef } from '../../shared/media.js';
import { ENDING, ZIP_ENDING, readLessonPart, readSaved, saveName, saveText, savesAsZip } from './core/file.js';
import { packed, readProject } from './core/tree.js';
import { SOUND_TYPES, soundEnding } from './core/sounds.js';
import { available, keepAs, uploadBytes } from './media.js';

const baseType = (t) => String(t || '').split(';')[0].toLowerCase();
const SAFE_IMAGE_TYPES = new Set(Object.keys(IMAGE_EXT));

// Build a saveable file: plain .site.json when there are no uploads, or .site.zip holding site.json + media/
export async function buildSave(project, { getBytes = uploadBytes, lesson = null } = {}) {
  if (!savesAsZip(project)) {
    return { filename: saveName(project, false), data: saveText(project, lesson), type: 'application/json', zip: false, missing: 0 };
  }
  const out = packed(project);
  const files = [];
  const media = {};
  let missing = 0;
  for (const u of out.uploads || []) {
    const f = await getBytes(u);
    if (!f) { missing++; continue; }
    const type = SAFE_IMAGE_TYPES.has(baseType(f.type)) ? baseType(f.type) : (u.type || 'image/png');
    const ext = IMAGE_EXT[type] || 'png';
    const key = isRef(u.data) ? u.data : `upload:${u.file}`;
    const path = isRef(u.data) ? `media/${u.data.slice(6)}.${ext}` : `media/${u.file}`;
    if (!media[key]) {
      media[key] = { file: path, type };
      files.push({ name: path, bytes: f.bytes });
    }
  }
  for (const s of out.sounds || []) {
    const f = await getBytes(s);
    if (!f) { missing++; continue; }
    const key = isRef(s.data) ? s.data : `sound:${s.file}`, path = isRef(s.data) ? `media/${s.data.slice(6)}.${soundEnding(s.file)}` : `media/${s.file}`;
    if (!media[key]) { media[key] = { file: path, type: s.type }; files.push({ name: path, bytes: f.bytes }); }
  }
  for (const a of out.apps || []) {
    const f = await getBytes(a);
    if (!f) { missing++; continue; }
    const key = isRef(a.data) ? a.data : `app:${a.slug}`;
    const path = isRef(a.data) ? `media/${a.data.slice(6)}.json` : `media/${a.slug}.json`;
    if (!media[key]) {
      media[key] = { file: path, type: 'application/json' };
      files.push({ name: path, bytes: f.bytes });
    }
  }
  out.mediaFiles = media; if (lesson) out.lesson = lesson;
  files.unshift({ name: 'site.json', bytes: new TextEncoder().encode(JSON.stringify(out, null, 2) + '\n') });
  return { filename: saveName(project, true), data: makeZip(files), type: 'application/zip', zip: true, missing };
}

// Read either a .site.json or a .site.zip back into a Site Builder project, with how far they'd got if it's from a lesson
export async function readSiteFile(bytes, { hasStore = available, putMedia = keepAs } = {}) {
  if (!isZip(bytes)) return { project: readSaved(bytes), lesson: readLessonPart(JSON.parse(new TextDecoder().decode(bytes).trim())), zip: false, missing: 0 };
  const look = `Look for the file you saved, ending in ${ENDING} or ${ZIP_ENDING}.`;
  let entries;
  try { entries = await readZip(bytes); } catch {
    throw new Error(`That zip couldn’t be opened — if it’s an exported website, exports can’t be opened here. ${look}`);
  }
  const main = entries.get('site.json') || [...entries].find(([n]) => n.endsWith('/site.json'))?.[1];
  if (!main) {
    if (entries.has('project.json') || [...entries.keys()].some((n) => n.endsWith('/project.json'))) {
      throw new Error('That’s an App Builder app. Open it in App Builder.');
    }
    throw new Error(`That’s a zip, so it’s probably an exported website. Exports can’t be opened here. ${look}`);
  }
  let raw;
  try { raw = JSON.parse(new TextDecoder().decode(main).trim()); } catch { throw new Error(`That file can’t be read as a site. ${look}`); }
  const manifest = raw?.mediaFiles && typeof raw.mediaFiles === 'object' ? raw.mediaFiles : {};
  const project = readProject(raw);
  const store = await hasStore();
  const swap = new Map();
  let missing = 0;
  for (const ref of collectRefs(project.uploads)) {
    const entryPath = manifest[ref]?.file || [...entries.keys()].find((n) => n.startsWith(`media/${ref.slice(6)}.`));
    if (!entryPath || entryPath.includes('..')) { missing++; continue; }
    const data = entries.get(entryPath);
    if (!data) { missing++; continue; }
    const ext = entryPath.split('.').pop().toLowerCase();
    const candidateType = baseType(manifest[ref]?.type) || IMAGE_TYPE[ext] || '';
    if (!SAFE_IMAGE_TYPES.has(candidateType)) { missing++; continue; }
    const kept = store ? await putMedia(ref, new Blob([data], { type: candidateType })) : null;
    const now = kept || bytesToDataUrl(data, candidateType);
    if (now !== ref) swap.set(ref, now);
  }
  if (swap.size) {
    for (const u of project.uploads) {
      if (swap.has(u.data)) u.data = swap.get(u.data);
    }
  }
  for (const s of project.sounds) {
    if (!isRef(s.data)) continue;
    const path = `media/${s.data.slice(6)}.${soundEnding(s.file)}`, data = entries.get(path);
    if (!data) { missing++; continue; }
    const type = SOUND_TYPES[soundEnding(s.file)], kept = store ? await putMedia(s.data, new Blob([data], { type })) : null;
    s.data = kept || bytesToDataUrl(data, type);
  }
  const appSwap = new Map();
  for (const ref of collectRefs(project.apps)) {
    const entryPath = manifest[ref]?.file || [...entries.keys()].find((n) => n === `media/${ref.slice(6)}.json`);
    if (!entryPath || entryPath.includes('..')) { missing++; continue; }
    const data = entries.get(entryPath);
    if (!data) { missing++; continue; }
    const kept = store ? await putMedia(ref, new Blob([data], { type: 'application/json' })) : null;
    const now = kept || bytesToDataUrl(data, 'application/json');
    if (now !== ref) appSwap.set(ref, now);
  }
  if (appSwap.size) {
    for (const a of project.apps) {
      if (appSwap.has(a.data)) a.data = appSwap.get(a.data);
    }
  }
  return { project, lesson: readLessonPart(raw), zip: true, missing };
}
