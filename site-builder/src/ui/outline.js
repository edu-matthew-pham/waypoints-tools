// The page outline: the nesting tree, which is the HTML. Add, pick, drag, and move with the keyboard or the buttons.
import { h } from './dom.js';
import { TYPES, holds, whyNot } from '../core/types.js';
import { add, drop, dropPlace, duplicate, find, move, movePlace, placeFor, remove, walk } from '../core/tree.js';
import { commit, page, pick, pickedNode, say, state } from '../state.js';

const collapsed = new Set();
let tree, tools, addMenu, drag = null; // drag: { id } or { type }

const name = (n) => (n ? TYPES[n.type].label : 'Page');
const tagOf = (n) => (n.type === 'heading' ? 'h' + n.props.level : n.type === 'list' ? (n.props.kind === 'numbers' ? 'ol' : 'ul')
  : { paragraph: 'p', image: 'img', item: 'li', link: 'a', button: 'a.button', hero: 'section.hero', cards: 'div.card-row', card: 'article.card', footer: 'footer.site-footer' }[n.type]);
const snippet = (n) => n.props.text ?? (n.type === 'image' ? n.props.alt : '');

export function addNode(type) {
  const place = placeFor(page(), state.picked, type);
  if (place.why) return say(place.why);
  commit(() => { state.picked = add(page(), state.picked, type).id; }, { message: `Added: ${TYPES[type].label}, ${place.parent ? 'in the ' + name(place.parent).toLowerCase() : 'on the page'}.` });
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
  const tile = (type) => h('button', { class: 'tile', draggable: 'true', 'data-add': type, title: TYPES[type].about, onclick: () => addNode(type),
    ondragstart: (e) => startDrag(e, { type }), ondragend: endDrag }, TYPES[type].label);
  const group = (g) => Object.keys(TYPES).filter((t) => TYPES[t].group === g).map(tile);
  addMenu = h('div', { class: 'add' }, h('h2', {}, 'Add'),
    h('h3', {}, 'Components'), h('div', { class: 'tiles' }, group('component')),
    h('h3', {}, 'Elements'), h('div', { class: 'tiles' }, group('element')));
  const tool = (id, text, label, fn) => h('button', { 'data-tool': id, 'aria-label': label, title: label, onclick: fn }, text);
  tools = h('div', { class: 'tools', role: 'group', 'aria-label': 'Move what’s picked' },
    tool('up', '↑', 'Move up (Shift + ↑)', () => moveNode('up')), tool('down', '↓', 'Move down (Shift + ↓)', () => moveNode('down')),
    tool('in', '→', 'Move in (Shift + →)', () => moveNode('in')), tool('out', '←', 'Move out (Shift + ←)', () => moveNode('out')),
    tool('copy', 'Copy', 'Copy it, just below', duplicateNode), tool('delete', 'Delete', 'Delete (Delete key)', removeNode));
  tree = h('ul', { class: 'tree', role: 'tree', 'aria-label': 'Page outline', onkeydown: keys, ondragover: over, ondrop: dropped, ondragleave: (e) => { if (!tree.contains(e.relatedTarget)) mark(); } });
  area.append(addMenu, h('div', { class: 'outline' }, h('h2', {}, 'Page outline'), tools, tree,
    h('p', { class: 'hint' }, 'Drag to move, or hold Shift and press an arrow key.')));
}

const rows = () => [...tree.querySelectorAll('[role=treeitem]')];
export function renderOutline() {
  const hadFocus = tree.contains(document.activeElement);
  for (let f = state.picked && find(page(), state.picked); f?.parent; f = find(page(), f.parent.id)) collapsed.delete(f.parent.id); // what's picked is always showing
  const row = (n, depth) => {
    const id = n?.id ?? null, on = state.picked === id, kids = (n || page()).children, open = !n || !collapsed.has(id);
    const out = [h('li', { role: 'treeitem', 'data-id': id ?? '', 'aria-level': depth + 1, 'aria-selected': String(on), 'aria-expanded': kids?.length ? String(open) : null,
      tabindex: on ? '0' : '-1', class: n && TYPES[n.type].component ? 'comp' : null, style: `--depth:${depth}`, draggable: n ? 'true' : null,
      onclick: () => { pick(id); focusPicked(); }, ondragstart: n && ((e) => startDrag(e, { id })), ondragend: endDrag },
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
const focusPicked = () => tree.querySelector('[aria-selected=true]')?.focus();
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

// Dragging: the top of a row = before it, the bottom = after, the middle of something that holds things = inside
function startDrag(e, what) { drag = what; e.stopPropagation(); e.dataTransfer.effectAllowed = 'copyMove'; e.dataTransfer.setData('text/plain', ''); document.body.classList.add('dragging'); }
function endDrag() { drag = null; mark(); document.body.classList.remove('dragging'); }
function mark(row = null, where = '') {
  tree.querySelectorAll('[data-drop]').forEach((r) => r.removeAttribute('data-drop'));
  if (row) row.dataset.drop = where;
}
function target(e) {
  const row = e.target.closest?.('[role=treeitem]'), id = row?.dataset.id;
  if (!id) return { row, id: null, where: 'inside' };
  const box = row.getBoundingClientRect(), y = (e.clientY - box.top) / box.height, node = find(page(), id)?.node;
  const type = drag.type || find(page(), drag.id)?.node.type;
  const inside = node && holds(node.type) && !whyNot(node.type, type);
  return { row, id, where: inside && y > 0.25 && y < 0.75 ? 'inside' : y < 0.5 ? 'before' : 'after' };
}
function over(e) {
  if (!drag) return;
  const t = target(e), place = dropPlace(page(), drag, t.id, t.where);
  e.preventDefault(); // always, so letting go in a wrong place can say why
  e.dataTransfer.dropEffect = drag.type ? 'copy' : 'move';
  mark(t.row, place.why ? 'no' : t.where);
}
function dropped(e) {
  if (!drag) return;
  e.preventDefault();
  const what = drag, t = target(e), place = dropPlace(page(), what, t.id, t.where);
  endDrag();
  if (place.why) return say(place.why);
  if (place.parent) collapsed.delete(place.parent.id);
  commit(() => { state.picked = drop(page(), what, t.id, t.where).id; }, { message: what.type ? `Added: ${TYPES[what.type].label}.` : 'Moved.' });
}
