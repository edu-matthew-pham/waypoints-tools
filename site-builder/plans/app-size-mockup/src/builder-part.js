// What the mock-up adds to Site Builder's Settings and Preview.
import { h } from '../../../src/ui/dom.js';
import { appBySlug } from '../../../src/core/apps.js';
import { find } from '../../../src/core/tree.js';
import { commit, page, state } from '../../../src/state.js';
import { bindFullScreen } from './full-screen.js';
import { opensFull, sizeOfApp } from './markup.js';

const SIZES = [['', 'Normal', 'As wide as your text'], ['wide', 'Wide', 'Past your text, to the edges'], ['whole', 'Whole page', 'The main thing on the page']];
const sketch = (id) => h('span', { class: 'as-sketch as-' + (id || 'normal'), 'aria-hidden': 'true' }, h('i', {}), h('b', {}), h('i', {}));

export function appSizeField(id, renderProps, area) {
  const { node, list } = { ...find(page(), id), list: page().children }, app = appBySlug(state.project, node.props.app);
  if (!app) return '';
  const top = list.some((n) => n.id === id), now = sizeOfApp(node), notes = [];
  if (!top) return h('div', { class: 'field' }, h('div', { class: 'legend' }, 'Size on the page'), h('p', { class: 'hint' }, 'This app is inside something else, so it’s as wide as the space it has there. Move it out to make it wider.'));
  const choose = (v) => { commit(() => { find(page(), id).node.props.size = v; }, { message: v === 'whole' ? 'Whole page. Press Preview to see it.' : '' }); renderProps(true); area.querySelector('[name=app-size]:checked')?.focus(); area.querySelector('.as-sizes')?.scrollIntoView({ block: 'start' }); };
  if (app.spare) notes.push(h('p', { class: 'hint as-spare' }, `There’s empty space under what’s in this app (${app.spare} of its pixels). To take it out: Edit in App Builder, tick “Fit to what’s in it”, then Replace.`));
  if (now === 'whole') {
    const at = list.findIndex((n) => n.id === id), before = list.slice(0, at).filter((n) => n.type !== 'navbar'), after = list.length - at - 1;
    notes.push(h('p', { class: 'hint' }, `It fills the window${state.project.navbar ? ' under the navbar' : ''}. ` + (before.length ? `${before.length === 1 ? 'One part is' : before.length + ' parts are'} above it, so visitors scroll to reach it.` : after ? 'The rest of the page is below it.' : '')));
    if (before.length) notes.push(h('button', { type: 'button', 'data-do': 'app-first', onclick: () => {
      commit(() => { const all = page().children, [me] = all.splice(all.findIndex((n) => n.id === id), 1); all.splice(all.findIndex((n) => n.type === 'navbar') + 1, 0, me); }, { message: 'Moved to the top. Undo puts it back.' }); renderProps(true);
    } }, 'Move it to the top'));
  }
  return h('fieldset', { class: 'field looks as-sizes' }, h('legend', {}, 'Size on the page'),
    ...SIZES.map(([v, name, words]) => h('label', {}, h('input', { type: 'radio', name: 'app-size', value: v, checked: v === now, onchange: () => choose(v) }), h('span', {}, sketch(v), h('span', {}, h('strong', {}, name), h('small', {}, words))))), ...notes);
}

// ---- Preview ----
let run = null, room = null;
export const previewFull = { isOpen: () => !!run?.isOpen(), close: () => !!run?.close() };
export const previewCss = '.app-part-whole .app-frame { height: calc(var(--window) - 7rem); } .app-part-wide .app-frame { max-height: calc(var(--window) - 6rem); }'; // the preview's frame is as tall as the page, so svh would mean something else
export const canOpen = (nodes) => nodes.some((n) => opensFull(n) || (n.children && canOpen(n.children)));
export function stopFull() { run?.dispose(); run = null; }
export function bindPreview(doc, scroller, redraw, tell) {
  stopFull();
  // The frame is as tall as the page and the builder scrolls it, so “fill the window” means the part of it that shows
  room = () => { const now = run?.now(); if (now) { now.part.style.top = scroller.scrollTop + 'px'; now.part.style.bottom = 'auto'; now.part.style.height = scroller.clientHeight + 'px'; } };
  let was = 0;
  run = bindFullScreen(doc, {
    opened: () => { was = scroller.scrollTop; scroller.style.overflow = 'hidden'; queueMicrotask(() => { room(); redraw(); tell('app-player:full'); run?.refit(); }); room(); },
    closed: ({ part }) => { for (const k of ['top', 'bottom', 'height']) part.style.removeProperty(k); if (!part.getAttribute('style')) part.removeAttribute('style'); scroller.style.overflow = ''; tell('app-player:page'); redraw(); scroller.scrollTop = was; },
  });
}
export const refitPreview = () => { if (run?.isOpen()) { room(); run.refit(); } };
// Escape closes a full screen part first; the next one leaves Preview. Before app.js's own listener, so it hears it first
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing && previewFull.close()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
