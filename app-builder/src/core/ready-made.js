// Ready-made components (Add an object › Ready-made), such as a Number line, a Spreadsheet or a 3D viewer, from
// https://github.com/edu-matthew-pham/waypoints-components. Each is an ordinary Embed whose page is App Builder's own:
//   project.pages: { name: 'line', component: 'number-line', version: '0.10.0', settings: { min: -6, … } }
// There's no HTML in the app, so it can be shared by link. The version stays as it was made: every version App Builder
// has offered is kept (components/). A big one's page is fetched when it's used, and an exported app carries it. What the settings can be is in the component's `face` (component-contract.js).
import { READY_MADE_FILES } from './ready-made-files.js';
import { checkSettings, startingSettings, componentPage, filesIn, withFiles } from './component-contract.js';
import { addObject, sizeOf } from './project.js';
import { isDataUrl, dataUrlToBytes, bytesToDataUrl } from './media.js';

export const READY = 'ready:'; // before a component's id, where the object picker's other tiles give a kind
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : null);
const newest = (id) => Object.keys(READY_MADE_FILES[id]).at(-1);

// the newest version of each, for the picker
export const READY_MADE = Object.entries(READY_MADE_FILES).map(([id, versions]) => ({ id, ...versions[newest(id)] }));
export const isReadyMade = (page) => typeof page?.component === 'string';
// { title, description, face, html } for a page's component and version, or null if this App Builder hasn't got it
export function partOf(page) {
  const versions = own(READY_MADE_FILES, page.component);
  return versions && own(versions, page.version);
}
// Where the big ones are fetched from: beside App Builder, or its own site for a player on another page (app-player.js)
export const partFiles = { base: '' };
const fetched = new Map();
function pageOf(part) {
  if (part.html) return part.html;
  if (!fetched.has(part.file)) {
    const asked = fetch(partFiles.base + part.file).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
    asked.catch(() => fetched.delete(part.file)); // so running the app again tries again
    fetched.set(part.file, asked);
  }
  return fetched.get(part.file);
}
// Before filesUsed: fetch the big pages this app uses, so an exported copy works offline
export async function loadFilesUsed(project) {
  for (const page of (project?.pages || []).filter(isReadyMade)) { const part = partOf(page); if (part?.file && !part.html) part.html = await pageOf(part); }
}
// the files an app needs, for an exported app to carry with it; null if it uses none
export function filesUsed(project) {
  const out = {};
  for (const page of (project?.pages || []).filter(isReadyMade)) { const part = partOf(page); if (part) (out[page.component] ||= {})[page.version] = part; }
  return Object.keys(out).length ? out : null;
}
export const titleOf = (page) => partOf(page)?.title ?? page.component;

// The names of an app's 3D files, and which ready-made components use a picture or 3D file (so it isn't deleted under them)
export const modelNames = (project) => (project.pages || []).filter((p) => p.kind === 'model').map((p) => p.name);
export const settingsUsing = (project, type, name) => (project.pages || []).filter((p) => isReadyMade(p) && partOf(p) && filesIn(partOf(p).face, p.settings ?? {}).some((f) => f.type === type && f.file === name)).map((p) => p.name);

// A component's page can't reach App Builder's files, so its pictures go in as base64 text
async function asData(url, type) {
  let bytes, kind;
  if (isDataUrl(url)) ({ bytes, type: kind } = dataUrlToBytes(url));
  else { const blob = await (await fetch(url)).blob(); bytes = new Uint8Array(await blob.arrayBuffer()); kind = blob.type; }
  return bytesToDataUrl(bytes, type === 'model' ? 'model/gltf-binary' : kind);
}

// What an Embed shows for it (core/assets.js embedSource). The address is kept, so drawing again doesn't load it again.
// find(type, name): the address of one of the app's pictures or 3D files, or ''.
// `src` is its address, or for one with something to fetch first, `later` is a promise of it (`key` tells two apart).
const made = new Map();
export function readyMadeSource(page, find = () => '') {
  const part = partOf(page);
  if (!part) return { kind: 'none', why: `This app uses ${page.component} ${page.version}, which this App Builder doesn’t have. Open it in the newest one` };
  const { settings, problems } = checkSettings(part.face, page.settings ?? {});
  if (problems.length) return { kind: 'none', why: `${part.title}: ${problems[0].message}` };
  const files = filesIn(part.face, settings).map((f) => ({ ...f, url: find(f.type, f.file) })), lost = files.find((f) => !f.url);
  if (lost) return { kind: 'none', why: `${part.title}: there’s no ${lost.type === 'model' ? '3D file' : 'picture'} called “${lost.file}”. Upload it, or choose another` };
  const key = JSON.stringify([page.component, page.version, settings, files.map(({ url }) => (url.length > 200 ? `${url.length} ${url.slice(-60)}` : url))]);
  const about = { kind: 'page', name: page.name, title: part.title };
  const address = (html, data) => URL.createObjectURL(new Blob([componentPage(part.face, html, withFiles(part.face, settings, data))], { type: 'text/html;charset=utf-8' }));
  if (!part.file && !files.length) {
    if (!made.has(key)) made.set(key, address(part.html, {}));
    return { ...about, src: made.get(key) };
  }
  if (!made.has(key)) {
    const later = (async () => address(await pageOf(part), Object.fromEntries(await Promise.all(files.map(async (f) => [f.name, await asData(f.url, f.type)])))))();
    later.catch(() => made.delete(key));
    made.set(key, later);
  }
  return { ...about, key, later: made.get(key) };
}

function pageName(project, base) {
  const taken = new Set((project.pages || []).map((p) => p.name));
  let name = base, n = 2;
  while (taken.has(name)) name = `${base}_${n++}`;
  return name;
}

// Put one on a screen: an Embed that already lists what the component sends and listens for
export function addReadyMade(project, screen, id) {
  const { face } = READY_MADE.find((c) => c.id === id), size = sizeOf(project, screen);
  const made = addObject(screen, 'embed', size, face.objectName), { inst } = made;
  const page = { name: pageName(project, made.obj.name.toLowerCase()), component: id, version: face.version, settings: startingSettings(face) };
  (project.pages ||= []).push(page);
  const w = Math.min(face.size.width, size.w - 16), h = Math.min(face.size.height, size.h - 16);
  Object.assign(inst, { w, h, x: Math.round((size.w - w) / 2), y: Math.max(8, Math.min(inst.y, size.h - h - 8)),
    page: page.name, sends: face.sends.map((m) => m.name).join(', '), listens: face.actions.map((m) => m.name).join(', ') });
  return { ...made, page };
}

// What the object picker gave: a kind of object, or 'ready:' and a component
export const addPicked = (project, screen, pick) => (pick.startsWith(READY) ? addReadyMade(project, screen, pick.slice(READY.length)) : addObject(screen, pick, sizeOf(project)));

// A copy of its settings, for an object that shared them (Duplicate gives both copies the same page)
export function separateSettings(project, inst) {
  const from = project.pages.find((p) => p.name === inst.page);
  const page = { ...structuredClone(from), name: pageName(project, from.name.replace(/_\d+$/, '')) };
  project.pages.push(page);
  inst.page = page.name;
  return page;
}

// An app's text has a component's settings on its object (ready-made-text.js). Text from before 2.41.0, and an Embed that
// mixes components, only names the page: take its settings from the app the text came from
export function keepReadyMade(project, from, uploads) {
  for (const { kind, name } of uploads) {
    if (kind !== 'page' || project.pages?.some((p) => p.name === name)) continue;
    const page = from?.pages?.find((p) => p.name === name && isReadyMade(p));
    if (page) (project.pages ||= []).push(structuredClone(page));
  }
}
