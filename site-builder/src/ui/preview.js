// The page as it will look. The frame shows the generated HTML and CSS unchanged and runs no scripts; clicks land on a
// cover above it, which works out what is under the pointer. The page's elements and the outline are the same tree, so
// walking both together says which is which without putting ids in the code.
import { h } from './dom.js';
import { linesToText, pageHtml, siteCss } from '../core/generate.js';
import { PICTURES } from '../core/pictures.js';
import { TYPES } from '../core/types.js';
import { page, pick, state } from '../state.js';

const dataUrl = Object.fromEntries(Object.entries(PICTURES).map(([id, p]) => [`images/${id}.svg`, 'data:image/svg+xml,' + encodeURIComponent(p.svg)]));
let frame, cover, box, scroller, empty, byElement = new Map(), byId = new Map();

export function mountPreview(area, { onExample }) {
  // allow-same-origin lets the builder read the page; with no allow-scripts, nothing in the page can run
  frame = h('iframe', { title: 'Preview of your page', sandbox: 'allow-same-origin', tabindex: '-1', srcdoc: '<!DOCTYPE html><html lang="en"><head><style></style></head><body></body></html>' });
  box = h('div', { class: 'pickbox', hidden: true }, h('span', {}));
  cover = h('div', { class: 'cover', onclick: (e) => {
    const r = cover.getBoundingClientRect();
    let el = frame.contentDocument.elementFromPoint(e.clientX - r.left, e.clientY - r.top);
    while (el && !byElement.has(el)) el = el.parentElement;
    pick(el ? byElement.get(el) : null);
  } }, box);
  empty = h('div', { class: 'empty' }, h('p', {}, h('strong', {}, 'Your page is empty.')), h('p', {}, 'Add a hero to start, or look at an example first.'),
    h('button', { class: 'main-button', 'data-do': 'example', onclick: onExample }, 'Start with an example'));
  scroller = h('div', { class: 'scroller' }, h('div', { class: 'sheet' }, frame, cover, empty));
  area.append(scroller);
  frame.addEventListener('load', () => { renderPreview(); showPicked(); });
  new ResizeObserver(() => { fit(); showPicked(false); }).observe(scroller);
}
export function renderPreview() {
  const doc = frame.contentDocument;
  if (!doc?.querySelector('style')) return;
  const html = new DOMParser().parseFromString(linesToText(pageHtml(page()).lines), 'text/html');
  for (const img of html.images) img.setAttribute('src', dataUrl[img.getAttribute('src')] || '');
  doc.querySelector('style').textContent = linesToText(siteCss(state.project));
  doc.body.replaceChildren(...[...html.body.childNodes].map((n) => doc.importNode(n, true)));
  byElement = new Map(); byId = new Map();
  const match = (els, nodes) => nodes.forEach((n, i) => { byElement.set(els[i], n.id); byId.set(n.id, els[i]); if (n.children) match(els[i].children, n.children); });
  match(doc.body.children, page().children);
  empty.hidden = page().children.length > 0;
  for (const img of doc.images) if (!img.complete) img.onload = () => { fit(); showPicked(false); };
  fit();
}
function fit() {
  const body = frame.contentDocument?.body;
  if (body) frame.style.height = Math.max(body.offsetHeight, scroller.clientHeight - 2) + 'px';
}
export function showPicked(scroll = true) {
  const el = byId.get(state.picked);
  box.hidden = !el;
  if (!el) return;
  const r = el.getBoundingClientRect(), n = page() && state.picked;
  Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  box.firstChild.textContent = label(page().children, n);
  if (scroll) {
    if (r.top < scroller.scrollTop || r.bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = Math.max(0, r.top - 40);
  }
}
const label = (list, id) => { for (const n of list) { if (n.id === id) return TYPES[n.type].label; const k = n.children && label(n.children, id); if (k) return k; } return ''; };
