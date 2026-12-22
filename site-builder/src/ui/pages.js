// The site's pages, as tabs above the preview. A tab's details (its name, file and so on) are in the panel on the right.
import { h } from './dom.js';
import { addPage } from '../core/pages.js';
import { commit, goToPage, page, pick, setView, state } from '../state.js';

let bar;
export function pageTabs() {
  bar = h('nav', { class: 'pages', 'aria-label': 'Pages', onkeydown: (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const all = [...bar.children], at = all.indexOf(document.activeElement);
    all[(at + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length].focus(); e.preventDefault();
  } });
  return bar;
}
export function renderTabs() {
  const had = bar.contains(document.activeElement) && document.activeElement.dataset.page, now = page();
  bar.replaceChildren(...state.project.pages.map((p) => h('button', { 'data-page': p.id, title: p.file, 'aria-current': p === now ? 'page' : 'false', onclick: () => (p.id === page().id ? pick(null) : goToPage(p.id)) }, p.name.trim() || 'No name')),
    h('button', { 'data-do': 'add-page', title: 'Add a page', onclick: add }, '+ Page'));
  if (had) bar.querySelector(`[data-page="${now.id}"]`)?.focus();
  const tab = bar.querySelector('[aria-current=page]'); // keep the open one in sight
  if (tab.offsetLeft < bar.scrollLeft || tab.offsetLeft + tab.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = tab.offsetLeft - 20;
}
function add() {
  if (state.view !== 'edit') setView('edit'); // its name is asked for there
  commit(() => { state.pageId = addPage(state.project).id; state.picked = null; }, { message: 'New page. Give it a name on the right.' });
  const name = document.querySelector('.props [name=page-name]'); name?.focus(); name?.select();
}
