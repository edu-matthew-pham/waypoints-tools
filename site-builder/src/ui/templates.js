// The Templates window: finished sites to explore, or change. Each picture is the real home page, drawn small.
import { h } from './dom.js';
import { STARTERS, fromStarter } from '../core/starters.js';
import { linesToText, pageHtml, siteCss } from '../core/generate.js';
import { PICTURES } from '../core/pictures.js';
import { openTemplate, setView, state } from '../state.js';

function picture(id) {
  const site = fromStarter(id), page = site.pages[0];
  const srcdoc = linesToText(pageHtml(page, site).lines).replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${linesToText(siteCss(site))}</style>`)
    .replace(/src="images\/([\w-]+)\.svg"/g, (_, name) => `src="data:image/svg+xml,${encodeURIComponent(PICTURES[name].svg)}"`);
  return h('div', { class: 'thumb-page', 'aria-hidden': 'true' }, h('iframe', { srcdoc, sandbox: '', tabindex: '-1', title: '' }));
}
export function templatesButton() {
  const win = h('dialog', { class: 'window', 'aria-labelledby': 'templates-title', onclick: (e) => { if (e.target === win) win.close(); } });
  const use = (s) => { win.close(); if (state.view !== 'edit') setView('edit'); openTemplate(fromStarter(s.id), s.label); };
  const show = () => {
    win.replaceChildren(h('div', { class: 'window-in' }, h('header', {}, h('h2', { id: 'templates-title' }, 'Templates'), h('button', { type: 'button', 'data-do': 'close-templates', onclick: () => win.close() }, 'Close')),
      h('p', { class: 'hint' }, 'Finished sites to explore. See how they’re made, or change one to make it yours.' + (state.project.pages.some((p) => p.children.length || p.html?.trim()) ? ' The site you have now goes into Recent.' : '')),
      h('div', { class: 'templates' }, STARTERS.map((s) => h('div', { class: 'template' }, picture(s.id), h('button', { type: 'button', 'data-template': s.id, onclick: () => use(s) }, s.label), h('span', {}, s.about), h('span', {}, s.pages === 1 ? '1 page' : `${s.pages} pages`))))));
    win.showModal();
    for (const box of win.querySelectorAll('.thumb-page')) box.firstChild.style.transform = `scale(${box.clientWidth / 768})`;
  };
  document.body.append(win);
  return h('button', { 'data-do': 'templates', title: 'Finished sites to explore or change', onclick: show }, 'Templates');
}
