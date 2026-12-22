// Save, Open and Recent. Where the browser allows it (Chrome, Edge), Save asks where once and then updates that same file;
// elsewhere it downloads a file each time. Each open site has a key, so Undo after opening another can't save over its file.
import { h } from './dom.js';
import { readSaved, saveName, saveText } from '../core/file.js';
import { walk } from '../core/tree.js';
import { brief } from '../core/types.js';
import { openRecent, openSite, recentSites, say, state, tellSaved } from '../state.js';

const files = new Map(); // state.key -> { handle?, name, text }: where this site was last saved, and what was in it
const TYPE = [{ description: 'Site Builder site', accept: { 'application/json': ['.json'] } }];

export function savedNote() {
  const f = files.get(state.key);
  return !f ? '' : f.text === saveText(state.project) ? `Saved: ${f.name}` : 'Changed since you saved';
}
export const hasFile = () => !!files.get(state.key)?.handle;

export async function save({ as = false } = {}) {
  const { key } = state, text = saveText(state.project), known = files.get(key);
  let handle = !as && known?.handle;
  if (!handle && window.showSaveFilePicker) {
    try { handle = await window.showSaveFilePicker({ suggestedName: as && known ? known.name : saveName(state.project), types: TYPE }); } catch (e) {
      if (e?.name === 'AbortError') return; // closed the box
    }
  }
  if (!handle) return download(key, text);
  try {
    if ((await handle.queryPermission?.({ mode: 'readwrite' })) === 'prompt') await handle.requestPermission({ mode: 'readwrite' });
    const w = await handle.createWritable();
    await w.write(text); await w.close();
  } catch {
    if (known) known.handle = null; // moved, deleted or not allowed: the next Save asks where
    return say('That file couldn’t be saved to. Press Save to choose where.');
  }
  files.set(key, { handle, name: handle.name, text });
  tellSaved(`Saved to ${handle.name}.`);
}
function download(key, text) {
  const name = saveName(state.project), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  files.set(key, { name, text });
  tellSaved(`Downloaded ${name}. Open it here to keep editing.`);
}

export async function open() {
  if (window.showOpenFilePicker) {
    let handle;
    try { [handle] = await window.showOpenFilePicker({ types: TYPE }); } catch (e) { if (e?.name === 'AbortError') return; }
    if (handle) return read(await handle.getFile(), handle);
  }
  const input = h('input', { type: 'file', accept: '.json,.zip,.html', onchange: () => input.files[0] && read(input.files[0]) });
  input.click();
}
async function read(file, handle) {
  let project;
  try {
    if (file.size > 5e6) throw new Error('That file is too big to be a Site Builder site.');
    project = readSaved(new Uint8Array(await file.arrayBuffer()));
  } catch (e) { return say(e.message); } // the site that's open is left alone
  openSite(project);
  files.set(state.key, { handle, name: file.name, text: saveText(project) });
  tellSaved(state.message);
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
    menu.replaceChildren(...(list.length ? list.map((r, i) => h('button', { role: 'menuitem', type: 'button', onclick: () => { hide(true); openRecent(i); } }, h('strong', {}, r.name), h('small', {}, [firstHeading(r.project), when(r.at)].filter(Boolean).join(' · '))))
      : [h('p', { class: 'hint' }, 'Nothing yet. When you start or open another site, the one you had goes here.')]));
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
