// Choosing what an event is about: a button that shows what's chosen, and a window of tiles, as in App Builder and Construct.
// Each has the icon for its kind (icons.js), with the kind in words under the name.
//   groups  [[heading, [{ value, type, name, kind?, says? }]]]   type is a part's type, class, siteValue or app
import { h } from './dom.js';
import { icon, kindWords } from './icons.js';

const SEARCH_FROM = 13; // tiles
const kindOf = (t) => t.kind ?? kindWords(t.type);
const flat = (groups) => groups.flatMap(([, tiles]) => tiles);
let made = 0;

// change(value) redraws the form, so the keyboard goes back to the new copy of this button
export function targetField(label, value, groups, change, { empty = 'Choose…', onPage, saved } = {}) {
  const now = flat(groups).find((t) => t.value === value) || (value ? saved : null), id = 'target-' + ++made;
  const field = h('div', { class: 'behaviour-field' }, h('span', { id }, label),
    h('button', { type: 'button', class: 'target-now', id: id + '-now', 'aria-labelledby': `${id} ${id}-now`, 'aria-haspopup': 'dialog', 'data-target': label, 'data-value': value || '',
      onclick: () => openTargets(label, value, groups, (v) => { change(v); document.querySelector(`.behaviour-dialog [data-target="${CSS.escape(label)}"]`)?.focus(); }, onPage) },
    ...(now ? [now.type ? icon(now.type) : null, h('span', { class: 'target-name' }, now.name), ' ', h('small', {}, kindOf(now)), now.says ? h('span', { class: 'target-says' }, ' ' + now.says) : null] : [h('span', {}, empty)]).filter(Boolean),
    ' ', now ? h('span', { class: 'target-change' }, 'Change') : null));
  return field;
}

function openTargets(title, value, groups, pick, onPage) {
  const close = () => { dlg.close(); dlg.remove(); };
  const list = h('div', {}), none = h('p', { class: 'hint', hidden: true }, 'Nothing matches.');
  const sections = groups.filter(([, tiles]) => tiles.length).map(([heading, tiles]) => {
    const all = tiles.map((t) => [t, h('button', { type: 'button', class: 'target-tile', 'data-value': t.value, 'aria-current': t.value === value ? 'true' : null, title: t.name, onclick: () => { close(); pick(t.value); } },
      t.type ? icon(t.type) : null, h('strong', {}, t.name), ' ', h('small', {}, [kindOf(t), t.says].filter(Boolean).join(' ')))]);
    return [h('section', {}, h('h3', {}, heading), h('div', { class: 'target-tiles' }, ...all.map(([, el]) => el))), all];
  });
  list.append(...sections.map(([el]) => el));
  const search = flat(groups).length >= SEARCH_FROM ? h('input', { type: 'search', class: 'target-search', placeholder: 'Search…', 'aria-label': 'Search', oninput: () => {
    const q = search.value.trim().toLowerCase();
    for (const [el, all] of sections) {
      for (const [t, tile] of all) tile.hidden = !(t.name + ' ' + kindOf(t)).toLowerCase().includes(q);
      el.hidden = all.every(([, tile]) => tile.hidden);
    }
    none.hidden = sections.some(([el]) => !el.hidden);
  } }) : null;
  const dlg = h('dialog', { class: 'window target-window', 'aria-label': title }, h('div', { class: 'window-in' },
    h('header', {}, h('h2', {}, title), h('button', { type: 'button', onclick: close }, 'Close')),
    onPage || search ? h('div', { class: 'target-bar' }, search, onPage ? h('button', { type: 'button', onclick: () => { close(); onPage(); } }, '◎ Pick on page') : null) : null,
    list, none));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
  (dlg.querySelector('[aria-current]') || search || dlg.querySelector('.target-tile'))?.focus();
}
