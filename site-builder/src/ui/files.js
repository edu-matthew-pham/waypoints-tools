// Save, Open and Recent. Where the browser allows it (Chrome, Edge), Save asks where once and then updates that same file;
// elsewhere it downloads a file each time. Each open site has a key, so Undo after opening another can't save over its file.
import { h } from './dom.js';
import { MOST, saveName, saveText, savesAsZip, sizeNote } from '../core/file.js';
import { walk } from '../core/tree.js';
import { brief } from '../core/types.js';
import { loadMedia } from '../media.js';
import { buildSave, readSiteFile } from '../site-file.js';
import { didSave, openedLesson, lessonPart } from './lesson-card.js';
import { inLesson, openRecent, openSite, recentSites, say, state, tellSaved } from '../state.js';

const files = new Map(); // state.key -> { handle?, name, text, zip }: where this site was last saved, and what was in it
const JSON_TYPE = [{ description: 'Site Builder site', accept: { 'application/json': ['.json'] } }];
const ZIP_TYPE = [{ description: 'Site Builder site (with pictures)', accept: { 'application/zip': ['.zip'] } }];
const OPEN_TYPES = [{ description: 'Site Builder site', accept: { 'application/json': ['.json'], 'application/zip': ['.zip'] } }];

export function savedNote() {
  const f = files.get(state.key);
  return !f ? '' : f.text === saveText(state.project) ? `Saved: ${f.name}` : 'Changed since you saved';
}
export const hasFile = () => !!files.get(state.key)?.handle;

export async function save({ as = false } = {}) {
  const { key } = state, text = saveText(state.project), known = files.get(key), zip = savesAsZip(state.project);
  let handle = !as && known?.handle;
  if (handle && known.zip !== zip) {
    known.handle = null;
    handle = null;
    say(zip ? 'This site now has uploaded pictures, so it saves as a .site.zip: choose where.' : 'This site no longer has uploaded pictures, so it saves as a .site.json: choose where.');
  }
  const built = await buildSave(state.project, { lesson: lessonPart() });
  const miss = built.missing ? ` (${built.missing === 1 ? '1 file was' : built.missing + ' files were'} missing from this browser.)` : '', size = sizeNote(typeof built.data === 'string' ? new Blob([built.data]).size : built.data.length);
  if (!handle && window.showSaveFilePicker) {
    try { handle = await window.showSaveFilePicker({ suggestedName: as && known && known.zip === zip ? known.name : built.filename, types: zip ? ZIP_TYPE : JSON_TYPE }); } catch (e) {
      if (e?.name === 'AbortError') return; // closed the box
    }
  }
  if (!handle) return download(key, built, text, size + miss);
  try {
    if ((await handle.queryPermission?.({ mode: 'readwrite' })) === 'prompt') await handle.requestPermission({ mode: 'readwrite' });
    const w = await handle.createWritable();
    await w.write(built.data); await w.close();
  } catch {
    if (known) known.handle = null; // moved, deleted or not allowed: the next Save asks where
    return say('That file couldn’t be saved to. Press Save to choose where.');
  }
  files.set(key, { handle, name: handle.name, text, zip });
  tellSaved(`Saved to ${handle.name}.${size}${miss}`); didSave();
}
function download(key, built, text, miss = '') {
  const url = URL.createObjectURL(new Blob([built.data], { type: built.type }));
  const a = h('a', { href: url, download: built.filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  files.set(key, { name: built.filename, text, zip: built.zip });
  tellSaved(`Downloaded ${built.filename}. Open it here to keep editing.${miss}`); didSave();
}

export async function open() {
  if (window.showOpenFilePicker) {
    let handle;
    try { [handle] = await window.showOpenFilePicker({ types: OPEN_TYPES }); } catch (e) { if (e?.name === 'AbortError') return; }
    if (handle) return read(await handle.getFile(), handle);
  }
  const input = h('input', { type: 'file', accept: '.json,.zip,.html', onchange: () => input.files[0] && read(input.files[0]) });
  input.click();
}
async function read(file, handle) {
  let result;
  try {
    if (file.size > MOST) throw new Error('That file is too big to be a Site Builder site.');
    result = await readSiteFile(new Uint8Array(await file.arrayBuffer()));
  } catch (e) { return say(e.message); } // the site that's open is left alone
  await loadMedia(result.project);
  openSite(result.project);
  files.set(state.key, { handle, name: file.name, text: saveText(result.project), zip: result.zip });
  const miss = result.missing ? ` (${result.missing === 1 ? '1 file was' : result.missing + ' files were'} missing from the file.)` : '';
  tellSaved(state.message + miss + openedLesson(result.lesson));
}

// To tell one "My site" from another
function firstHeading(project) {
  const [p] = project.pages, text = typeof p?.html === 'string' ? /<h1[^>]*>([^<]*)/i.exec(p.html)?.[1] : [...walk({ children: p?.children || [] })].find((f) => f.node.type === 'heading')?.node.props.text;
  return brief(text || '', 24);
}
// Recent: the last few sites this browser had open
export function recentButton() {
  const menu = h('div', { class: 'menu', role: 'menu', 'aria-label': 'Recent sites', hidden: true, tabindex: '-1', onkeydown: keys });
  const button = h('button', { 'data-do': 'recent', 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: 'Sites you had open before, in this browser', onclick: () => (menu.hidden ? show() : hide()) }, 'Recent');
  const hide = (back) => { menu.hidden = true; button.setAttribute('aria-expanded', 'false'); if (back) button.focus(); };
  const when = (t) => new Date(t).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  function show() {
    const list = recentSites();
    menu.replaceChildren(...(list.length ? list.map((r, i) => h('button', { role: 'menuitem', type: 'button', onclick: async () => { hide(true); await loadMedia(r.project); openRecent(i); } }, h('strong', {}, r.name), h('small', {}, [firstHeading(r.project), when(r.at)].filter(Boolean).join(' · '))))
      : [h('p', { class: 'hint' }, 'Nothing yet. When you start or open another site, the one you had goes here.')]), inLesson ? h('p', { class: 'hint' }, 'Only this lesson’s sites are here. Your own are in Recent when you leave the lesson.') : '');
    menu.hidden = false; button.setAttribute('aria-expanded', 'true'); (menu.querySelector('button') || menu).focus();
  }
  function keys(e) {
    const all = [...menu.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    if (e.key === 'Escape') hide(true); else if (e.key === 'ArrowDown') all[(at + 1) % all.length]?.focus(); else if (e.key === 'ArrowUp') all.at(at - 1)?.focus(); else return;
    e.preventDefault(); e.stopPropagation();
  }
  addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && e.target !== button) hide(); });
  return h('span', { class: 'menu-at' }, button, menu);
}
