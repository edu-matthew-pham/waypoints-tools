// Formatted text on the screen: core/formatted.js reads the marks, and this makes the elements, so nothing in the words
// can be HTML. A link goes to the web in a new tab, or to one of the app's screens.
import { h } from './dom.js';
import { blocksOf, placeFor } from '../core/formatted.js';

const TAG = { bold: 'strong', italic: 'em', gone: 's' };
export const formattedUi = ({ report, pictures, media }) => ({
  make: (design) => { const el = h('div', { class: 'fmt', tabindex: design ? null : '0', role: 'group', 'aria-label': 'Text' }); el._design = design; return el; },
  write: (el, p) => {
    const screens = media.screens(), key = JSON.stringify([p.text, screens]);
    if (el._key === key) return;
    el._key = key;
    const inline = (list) => list.map((w) => {
      if (typeof w === 'string') return w;
      if (w.t === 'br') return h('br');
      if (w.t === 'code') return h('code', {}, w.text);
      if (w.t === 'picture') { const src = pictures.lookup(w.to.replace(/^Pictures\./, '')); return src ? h('img', { src, alt: w.text, loading: 'lazy' }) : w.text; }
      if (w.t !== 'link') return h(TAG[w.t], {}, inline(w.kids));
      const to = placeFor(w.to, screens);
      if (!to) return h('span', {}, inline(w.kids));
      if (el._design) return h('span', { class: 'fmt-link' }, inline(w.kids));
      if (to.screen) return h('button', { type: 'button', class: 'fmt-link', onclick: () => { if (!el.closest('.picking')) report(el, { go: to.screen }); } }, inline(w.kids));
      return h('a', { class: 'fmt-link', href: to.href, ...(to.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }, inline(w.kids));
    });
    const block = (b) => {
      if (b.t === 'h') return h('h' + (b.level + 1), {}, inline(b.words)); // the app's own name is the page's h1
      if (b.t === 'p') return h('p', {}, inline(b.words));
      if (b.t === 'line') return h('hr');
      if (b.t === 'code') return h('pre', {}, h('code', {}, b.text));
      if (b.t === 'quote') return h('blockquote', {}, b.blocks.map(block));
      if (b.t === 'table') return h('div', { class: 'fmt-table' }, h('table', {}, h('thead', {}, h('tr', {}, b.head.map((c) => h('th', { scope: 'col' }, inline(c))))), h('tbody', {}, b.rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, inline(c))))))));
      return h(b.numbered ? 'ol' : 'ul', b.start > 1 ? { start: b.start } : {}, b.items.map((i) => h('li', { class: i.done === undefined ? null : 'fmt-tick' }, i.done === undefined ? null : h('span', { class: 'fmt-box', role: 'img', 'aria-label': i.done ? 'Done' : 'Not done' }, i.done ? '☑' : '☐'), inline(i.words), i.blocks.map(block))));
    };
    el.replaceChildren(...blocksOf(p.text).map(block));
    el.scrollTop = 0;
  },
  read: (el) => el._value,
});
