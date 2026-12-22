// The site's pages, as tabs above the preview. A tab's details (its name, file and so on) are in the panel on the right.
import { h, onDoubleTap } from './dom.js';
import { addPage, renamePage } from '../core/pages.js';
import { commit, goToPage, page, pick, setView, state } from '../state.js';
import { leftBehind } from './props.js';

let bar, preview;
export function pageTabs() {
  const renameAt = (e) => { // (the first click may have redrawn the tabs, so look at what's there now)
    const id = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pages [data-page]')?.dataset.page; if (id) rename(id);
  };
  bar = h('nav', { class: 'pages', 'aria-label': 'Pages', ondblclick: renameAt, onkeydown: (e) => {
    if (e.target.matches('input')) return;
    if (e.key === 'F2' && e.target.dataset.page) { e.preventDefault(); return rename(e.target.dataset.page); }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const all = [...bar.children], at = all.indexOf(document.activeElement);
    all[(at + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length].focus(); e.preventDefault();
  } });
  onDoubleTap(bar, renameAt);
  preview = h('button', { 'data-do': 'preview', onclick: () => setView(state.view === 'preview' ? 'edit' : 'preview') });
  return h('div', { class: 'page-bar' }, bar, preview);
}
export const focusPreview = () => preview.focus();
export function renderTabs() {
  const had = bar.contains(document.activeElement) && document.activeElement.dataset.page, now = page(), alone = state.view === 'preview';
  preview.textContent = alone ? 'Back to editing' : 'Preview'; preview.title = alone ? 'Escape does this too' : 'Only the page, as a visitor would use it'; preview.setAttribute('aria-pressed', String(alone));
  bar.replaceChildren(...state.project.pages.map((p) => h('button', { 'data-page': p.id, title: alone ? p.file : `${p.file}. Double-click to rename.`, 'aria-current': p === now ? 'page' : 'false', onclick: () => (p.id === page().id ? pick(null) : goToPage(p.id)) }, p.name.trim() || 'No name')),
    ...(alone ? [] : [h('button', { 'data-do': 'add-page', title: 'Add a page', onclick: add }, '+ Page')]));
  if (had) bar.querySelector(`[data-page="${now.id}"]`)?.focus();
  const tab = bar.querySelector('[aria-current=page]'); if (!tab) return; // keep the open one in sight
  if (tab.offsetLeft < bar.scrollLeft || tab.offsetLeft + tab.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = tab.offsetLeft - 20;
}
// As in App Builder: Enter or clicking away keeps the new name, Escape doesn't
function rename(id) {
  const p = state.project.pages.find((x) => x.id === id), tab = bar.querySelector(`[data-page="${id}"]`); if (!p || !tab || state.view === 'preview') return;
  let done = false;
  const end = (keep, back) => {
    if (done) return;
    done = true; const name = input.value.trim(), was = p.file;
    if (keep && name && name !== p.name) { commit(() => renamePage(state.project, id, name)); leftBehind(was, state.project.pages.find((x) => x.id === id)); } else renderTabs();
    if (back) bar.querySelector(`[data-page="${id}"]`)?.focus();
  };
  const input = h('input', { type: 'text', class: 'tab-name', 'aria-label': 'Page name', value: p.name, autocomplete: 'off', spellcheck: 'false', onblur: () => end(true),
    onkeydown: (e) => { if (e.isComposing) return; if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(e.key === 'Enter', true); } } });
  input.style.width = Math.max(tab.offsetWidth, 110) + 'px'; tab.replaceWith(input); input.focus(); input.select();
}
function add() {
  commit(() => { state.pageId = addPage(state.project).id; state.picked = null; state.settings = 'page'; }, { message: 'New page. Give it a name on the right.' });
  const name = document.querySelector('.props [name=page-name]'); name?.focus(); name?.select();
}
