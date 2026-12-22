// The page outline: the nesting tree, which is the HTML. Add, pick, drag, and move with the keyboard or the buttons.
import { h } from './dom.js';
import { LAYOUTS, TYPES, whyNot } from '../core/types.js';
import { add, dropAim, duplicate, find, move, movePlace, placeFor, remove, walk } from '../core/tree.js';
import { addZone, dragFrom } from './drag.js';
import { commit, page, pick, pickedNode, say, state } from '../state.js';

const collapsed = new Set();
let tree, tools, addMenu;

const name = (n) => (n ? TYPES[n.type].label : 'Page');
const tagOf = (n) => (n.type === 'heading' ? 'h' + n.props.level : n.type === 'list' ? (n.props.kind === 'numbers' ? 'ol' : 'ul')
  : { paragraph: 'p', image: 'img', item: 'li', link: 'a', button: 'a.button', hero: 'section.hero', row: 'div.row', column: 'div.column', cards: 'div.card-row', card: 'article.card', footer: 'footer.site-footer' }[n.type]);
const snippet = (n) => n.props.text ?? (n.type === 'image' ? n.props.alt : '');

export function addNode(type, layout) {
  const place = placeFor(page(), state.picked, type);
  if (place.why) return say(place.why);
  commit(() => { state.picked = add(page(), state.picked, type, layout).id; }, { message: `Added: ${(LAYOUTS[layout] || TYPES[type]).label}, ${place.parent ? 'in the ' + name(place.parent).toLowerCase() : 'on the page'}.` });
}
export function moveNode(dir) {
  const id = state.picked, place = movePlace(page(), id, dir);
  if (place.why) return say(place.why);
  const was = find(page(), id).parent;
  if (place.parent) collapsed.delete(place.parent.id);
  commit(() => move(page(), id, dir), { message: place.parent === was ? `Moved ${dir}.` : `Moved ${place.parent ? 'into the ' + name(place.parent).toLowerCase() : 'out to the page'}.` });
}
export function removeNode() {
  const n = pickedNode();
  if (n) commit(() => { state.picked = remove(page(), n.id)?.id ?? null; }, { message: `Deleted: ${name(n)}. Undo brings it back.` });
}
const duplicateNode = () => pickedNode() && commit(() => { state.picked = duplicate(page(), state.picked).id; }, { message: 'Copied.' });

export function mountOutline(area) {
  const tile = (type) => h('button', { class: 'tile', 'data-add': type, title: TYPES[type].about, onclick: () => addNode(type) }, TYPES[type].label);
  const group = (g) => Object.keys(TYPES).filter((t) => TYPES[t].group === g).map(tile);
  const layouts = Object.entries(LAYOUTS).map(([k, l]) => h('button', { class: 'tile', 'data-add': 'row', 'data-layout': k, title: l.about, onclick: () => addNode('row', k) }, l.label));
  addMenu = h('div', { class: 'add' }, h('h2', {}, 'Add'),
    // in the order they're learnt: elements, components made of them, then arranging them
    h('h3', {}, 'Elements'), h('div', { class: 'tiles' }, group('element')),
    h('h3', {}, 'Components'), h('div', { class: 'tiles' }, group('component')),
    h('h3', {}, 'Side by side'), h('div', { class: 'tiles' }, layouts));
  const tool = (id, text, label, fn) => h('button', { 'data-tool': id, 'aria-label': label, title: label, onclick: fn }, text);
  tools = h('div', { class: 'tools', role: 'group', 'aria-label': 'Move what’s picked' },
    tool('up', '↑', 'Move up (Shift + ↑)', () => moveNode('up')), tool('down', '↓', 'Move down (Shift + ↓)', () => moveNode('down')),
    tool('in', '→', 'Move in (Shift + →)', () => moveNode('in')), tool('out', '←', 'Move out (Shift + ←)', () => moveNode('out')),
    tool('copy', 'Copy', 'Copy it, just below', duplicateNode), tool('delete', 'Delete', 'Delete (Delete key)', removeNode));
  tree = h('ul', { class: 'tree', role: 'tree', 'aria-label': 'Page outline', onkeydown: keys });
  dragFrom(addMenu, (e) => { const t = e.target.closest('.tile')?.dataset; return t && { type: t.add, layout: t.layout }; });
  dragFrom(tree, (e) => { const id = !e.target.closest('.twist:not(:empty)') && e.target.closest('[role=treeitem]')?.dataset.id; return id && { id }; });
  addZone(outlineZone);
  area.append(addMenu, h('div', { class: 'outline' }, h('h2', {}, 'Page outline'), tools, tree,
    h('p', { class: 'hint' }, 'Drag to move. Shift + drag puts it inside. Or hold Shift and press an arrow key.')));
}

const rows = () => [...tree.querySelectorAll('[role=treeitem]')];
export function renderOutline() {
  const hadFocus = tree.contains(document.activeElement);
  for (let f = state.picked && find(page(), state.picked); f?.parent; f = find(page(), f.parent.id)) collapsed.delete(f.parent.id); // what's picked is always showing
  const row = (n, depth) => {
    const id = n?.id ?? null, on = state.picked === id, kids = (n || page()).children, open = !n || !collapsed.has(id);
    const out = [h('li', { role: 'treeitem', 'data-id': id ?? '', 'aria-level': depth + 1, 'aria-selected': String(on), 'aria-expanded': kids?.length ? String(open) : null,
      tabindex: on ? '0' : '-1', class: n && TYPES[n.type].component ? 'comp' : null, style: `--depth:${depth}`,
      onclick: () => { pick(id); focusPicked(); } },
    n && kids?.length ? h('span', { class: 'twist', 'aria-hidden': 'true', onclick: (e) => { e.stopPropagation(); toggle(id); } }, open ? '▾' : '▸') : h('span', { class: 'twist' }),
    h('span', { class: 'what' }, name(n)), h('span', { class: 'snip' }, n ? snippet(n) : ''), h('code', {}, n ? tagOf(n) : 'body'))];
    if (open) for (const k of kids || []) out.push(...row(k, depth + 1));
    return out;
  };
  tree.replaceChildren(...row(null, 0));
  const n = pickedNode();
  for (const dir of ['up', 'down', 'in', 'out']) {
    // not `disabled`: the button still says why when it's pressed, and keeps the keyboard's place
    tools.querySelector(`[data-tool=${dir}]`).setAttribute('aria-disabled', String(!n || !!movePlace(page(), n.id, dir).why));
  }
  for (const t of ['copy', 'delete']) tools.querySelector(`[data-tool=${t}]`).disabled = !n;
  if (hadFocus) focusPicked(); else tree.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
}
export const focusPicked = () => tree.querySelector('[aria-selected=true]')?.focus();
function toggle(id) {
  if (!collapsed.delete(id)) {
    collapsed.add(id);
    const n = find(page(), id)?.node;
    if (state.picked !== id && n && [...walk(page(), n)].some((f) => f.node.id === state.picked)) return pick(id); // don't hide what's picked
  }
  renderOutline();
}

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'in', ArrowLeft: 'out' };
function keys(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const dir = ARROWS[e.key], all = rows(), at = all.findIndex((r) => r.dataset.id === (state.picked ?? '')), n = pickedNode();
  const go = (r) => r && pick(r.dataset.id || null);
  if (dir && e.shiftKey) { if (n) moveNode(dir); else say('Pick something on the page first.'); }
  else if (dir === 'up') go(all[at - 1]);
  else if (dir === 'down') go(all[at + 1]);
  else if (dir === 'in') { if (n && collapsed.has(n.id)) toggle(n.id); else if ((n || page()).children?.length) go(all[at + 1]); }
  else if (dir === 'out') { if (n?.children?.length && !collapsed.has(n.id)) toggle(n.id); else if (n) pick(find(page(), n.id).parent?.id ?? null); }
  else if (e.key === 'Home') go(all[0]);
  else if (e.key === 'End') go(all.at(-1));
  else if (e.key === 'Delete' || e.key === 'Backspace') removeNode();
  else if (e.key === 'Enter') document.querySelector('.props input, .props textarea, .props select')?.focus();
  else return;
  e.preventDefault();
}

// The outline as somewhere to drop (ui/drag.js): the line shows where it lands, at that level's depth
function mark(aim) {
  tree.querySelectorAll('[data-drop]').forEach((r) => { r.removeAttribute('data-drop'); r.style.removeProperty('--drop-depth'); });
  if (!aim) return;
  const all = rows(), at = all.findIndex((r) => r.dataset.id === (aim.id ?? ''));
  if (at < 0) return;
  const level = Number(all[at].getAttribute('aria-level'));
  let row = all[at];
  if (aim.where === 'after') for (let i = at + 1; i < all.length && Number(all[i].getAttribute('aria-level')) > level; i++) row = all[i]; // below everything in it
  row.dataset.drop = aim.where;
  row.style.setProperty('--drop-depth', level - 1);
}
const outlineZone = {
  get el() { return tree; },
  aim(x, y, what, inside) {
    const row = document.elementFromPoint(x, y)?.closest?.('.tree [role=treeitem]'), type = what.type || find(page(), what.id).node.type;
    if (!row?.dataset.id) { const why = whyNot('page', type); return why ? { why } : { id: null, where: 'inside' }; } // the Page row, or below them all
    const aim = dropAim(page(), what, row.dataset.id, inside);
    if (aim.near) { const kids = find(page(), aim.near).node.children; return { id: kids[0].id, where: 'before' }; } // on the card row itself: first in it
    if (aim.where !== 'beside') return aim;
    // the side comes from the row pointed at, or, when that's deep inside, from above or below the middle of the whole thing
    const all = rows(), at = all.findIndex((r) => r.dataset.id === aim.id), level = Number(all[at].getAttribute('aria-level'));
    let end = at;
    while (aim.id !== row.dataset.id && end + 1 < all.length && Number(all[end + 1].getAttribute('aria-level')) > level) end++;
    return { id: aim.id, where: y < (all[at].getBoundingClientRect().top + all[end].getBoundingClientRect().bottom) / 2 ? 'before' : 'after' };
  },
  show: mark,
  clear: () => mark(null),
};
