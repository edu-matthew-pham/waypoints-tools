// Settings for an app's size on the page, and keeping it in view while the page scrolls
import { h } from './dom.js';
import { appSizeOf } from '../core/apps.js';
import { find } from '../core/tree.js';
import { commit, page, state } from '../state.js';

const SIZES = [['', 'Normal', 'As wide as your text'], ['wide', 'Wide', 'Past your text, to the edges'], ['whole', 'Whole page', 'The main thing on the page']];
const sketch = (id) => h('span', { class: 'as-sketch as-' + (id || 'normal'), 'aria-hidden': 'true' }, h('i', {}), h('b', {}), h('i', {}));

export function appSizeField(id, renderProps, area) {
  const list = page().children, node = find(page(), id)?.node;
  if (!node?.props.app) return '';
  if (!list.includes(node)) return h('div', { class: 'field' }, h('div', { class: 'legend' }, 'Size on the page'),
    h('p', { class: 'hint' }, 'This app is inside something else, so it’s as wide as the space it has there. Move it out to make it wider.'));
  const now = appSizeOf(node);
  const set = (name, value, message) => commit(() => { const props = find(page(), id).node.props; if (value) props[name] = value; else delete props[name]; }, { message });
  const choose = (v) => {
    set('size', v, v === 'whole' ? 'Whole page. Press Preview to see it.' : '');
    renderProps(true);
    area.querySelector('[name=app-size]:checked')?.focus();
  };
  const notes = [];
  if (now === 'whole') {
    const at = list.indexOf(node), before = list.slice(0, at).filter((n) => n.type !== 'navbar').length, navbar = Boolean(state.project.navbar);
    notes.push(h('p', { class: 'hint' }, `It fills the window${navbar ? ' under the navbar' : ''}.` + (before ? ` ${before === 1 ? 'One part is' : before + ' parts are'} above it, so visitors scroll to reach it.` : list.length - at > 1 ? ' The rest of the page is below it.' : '')));
    if (before) notes.push(h('button', { type: 'button', 'data-do': 'app-first', onclick: () => {
      commit(() => { const all = page().children, [me] = all.splice(all.findIndex((n) => n.id === id), 1); all.splice(all.findIndex((n) => n.type === 'navbar') + 1, 0, me); }, { message: 'Moved to the top. Undo puts it back.' });
      renderProps(true);
    } }, 'Move it to the top'));
  }
  // A whole-page app kept at the top would cover everything under it, so there's no tick for it
  const keep = now === 'whole' ? '' : h('div', {},
    h('label', { class: 'field tick' }, h('input', { type: 'checkbox', name: 'keep', checked: node.props.keep === 'yes', onchange: (e) => set('keep', e.target.checked ? 'yes' : '') }), 'Keep in view while scrolling'),
    h('p', { class: 'hint' }, 'The app stays at the top while the page scrolls under it. Preview can’t show this, so try it in your exported site.'));
  return h('div', {}, h('fieldset', { class: 'field looks as-sizes' }, h('legend', {}, 'Size on the page'),
    ...SIZES.map(([v, name, words]) => h('label', {}, h('input', { type: 'radio', name: 'app-size', value: v, checked: v === now, onchange: () => choose(v) }), h('span', {}, sketch(v), h('span', {}, h('strong', {}, name), h('small', {}, words))))), ...notes), keep);
}
