// The Templates window: finished sites to explore, or change. Each picture is the real home page, drawn small.
import { cssInHtml } from '../core/custom-css.js';
import { h } from './dom.js';
import { STARTERS, fromStarter } from '../core/starters.js';
import { linesToText, pageHtml, siteCss } from '../core/generate.js';
import { PICTURES } from '../core/pictures.js';
import { openTemplate, setView, state, theirs } from '../state.js';

// One page of a site, drawn small. Call sizePictures once it's on the screen
export function pagePicture(site, page) {
  const srcdoc = linesToText(pageHtml(page, site, { preview: true }).lines).replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${cssInHtml(linesToText(siteCss(site, { preview: true })))}</style>`)
    .replace(/<iframe[^>]* class="(app-frame[^"]*)"[^>]*title="([^"]*)"[^>]*>\s*<\/iframe>/g, (_, cls, title) => `<div class="${cls}" style="display:grid;place-items:center;font-size:1.5rem">App: ${title}</div>`) // no app runs in a picture
    .replace(/src="images\/([\w-]+)\.svg"/g, (_, name) => `src="data:image/svg+xml,${encodeURIComponent(PICTURES[name].svg)}"`);
  return h('div', { class: 'thumb-page', 'aria-hidden': 'true' }, h('iframe', { srcdoc, sandbox: '', tabindex: '-1', title: '' }));
}
export function sizePictures(area) { for (const box of area.querySelectorAll('.thumb-page')) box.firstChild.style.transform = `scale(${box.clientWidth / 768})`; }
let open;
export const openTemplates = () => (open ||= templatesWindow())();
export const templatesButton = () => h('button', { 'data-do': 'templates', title: 'Finished sites to explore or change', onclick: openTemplates }, 'Templates');
function templatesWindow() {
  const win = h('dialog', { class: 'window', 'aria-labelledby': 'templates-title', onclick: (e) => { if (e.target === win) win.close(); } });
  const use = (s) => { win.close(); if (state.view !== 'edit') setView('edit'); openTemplate(fromStarter(s.id), s.label); };
  const show = () => {
    win.replaceChildren(h('div', { class: 'window-in' }, h('header', {}, h('h2', { id: 'templates-title' }, 'Templates'), h('button', { type: 'button', 'data-do': 'close-templates', onclick: () => win.close() }, 'Close')),
      h('p', { class: 'hint' }, 'Finished sites to explore. See how they’re made, or change one to make it yours.' + (theirs(state.project) ? ' The site you have now goes into Recent.' : '')),
      h('div', { class: 'templates' }, STARTERS.map((s) => [s, fromStarter(s.id)]).map(([s, site]) => h('div', { class: 'template' }, pagePicture(site, site.pages[0]), h('button', { type: 'button', 'data-template': s.id, onclick: () => use(s) }, s.label), h('span', {}, s.about), h('span', {}, s.pages === 1 ? '1 page' : `${s.pages} pages`))))));
    win.showModal();
    sizePictures(win);
  };
  document.body.append(win);
  return show;
}
