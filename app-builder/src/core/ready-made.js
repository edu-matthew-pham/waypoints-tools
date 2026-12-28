// Ready-made components (Add an object › Ready-made): a Number line, a Timeline and Probability trials, from
// https://github.com/edu-matthew-pham/waypoints-components. Each is an ordinary Embed whose page is App Builder's own:
//   project.pages: { name: 'line', component: 'number-line', version: '0.10.0', settings: { min: -6, … } }
// There's no HTML in the app, so it can be shared by link. The version stays as it was made: every version App Builder
// has offered is kept (components/). What the settings can be is in the component's `face` (component-contract.js).
import { READY_MADE_FILES } from './ready-made-files.js';
import { checkSettings, startingSettings, componentPage } from './component-contract.js';
import { addObject, sizeOf } from './project.js';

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
// the files an app needs, for an exported app to carry with it; null if it uses none
export function filesUsed(project) {
  const out = {};
  for (const page of (project?.pages || []).filter(isReadyMade)) { const part = partOf(page); if (part) (out[page.component] ||= {})[page.version] = part; }
  return Object.keys(out).length ? out : null;
}
export const titleOf = (page) => partOf(page)?.title ?? page.component;

// What an Embed shows for it (core/assets.js embedSource). The address is kept, so drawing again doesn't load it again.
const made = new Map();
export function readyMadeSource(page) {
  const part = partOf(page);
  if (!part) return { kind: 'none', why: `This app uses ${page.component} ${page.version}, which this App Builder doesn’t have. Open it in the newest one` };
  const key = JSON.stringify([page.component, page.version, page.settings]);
  if (!made.has(key)) {
    const { settings, problems } = checkSettings(part.face, page.settings ?? {});
    if (problems.length) return { kind: 'none', why: `${part.title}: ${problems[0].message}` };
    made.set(key, URL.createObjectURL(new Blob([componentPage(part.face, part.html, settings)], { type: 'text/html;charset=utf-8' })));
  }
  return { kind: 'page', src: made.get(key), name: page.name, title: part.title };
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
