// The site's pages, as tabs above the preview. A tab's details (its name, file and so on) are in the panel on the right.
import { h } from './dom.js';
import { addPage } from '../core/pages.js';
import { commit, goToPage, page, pick, setView, state } from '../state.js';

let bar, preview;
export function pageTabs() {
  bar = h('nav', { class: 'pages', 'aria-label': 'Pages', onkeydown: (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const all = [...bar.children], at = all.indexOf(document.activeElement);
    all[(at + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length].focus(); e.preventDefault();
  } });
  preview = h('button', { 'data-do': 'preview', onclick: () => setView(state.view === 'preview' ? 'edit' : 'preview') });
  return h('div', { class: 'page-bar' }, bar, preview);
}
export const focusPreview = () => preview.focus();
export function renderTabs() {
  const had = bar.contains(document.activeElement) && document.activeElement.dataset.page, now = page(), alone = state.view === 'preview';
  preview.textContent = alone ? 'Back to editing' : 'Preview'; preview.title = alone ? 'Escape does this too' : 'Only the page, as a visitor would use it'; preview.setAttribute('aria-pressed', String(alone));
  bar.replaceChildren(...state.project.pages.map((p) => h('button', { 'data-page': p.id, title: p.file, 'aria-current': p === now ? 'page' : 'false', onclick: () => (p.id === page().id ? pick(null) : goToPage(p.id)) }, p.name.trim() || 'No name')),
    ...(alone ? [] : [h('button', { 'data-do': 'add-page', title: 'Add a page', onclick: add }, '+ Page')]));
  if (had) bar.querySelector(`[data-page="${now.id}"]`)?.focus();
  const tab = bar.querySelector('[aria-current=page]'); // keep the open one in sight
  if (tab.offsetLeft < bar.scrollLeft || tab.offsetLeft + tab.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = tab.offsetLeft - 20;
}
function add() {
  commit(() => { state.pageId = addPage(state.project).id; state.picked = null; }, { message: 'New page. Give it a name on the right.' });
  const name = document.querySelector('.props [name=page-name]'); name?.focus(); name?.select();
}
