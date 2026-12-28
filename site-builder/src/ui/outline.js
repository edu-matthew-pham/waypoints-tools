// The page outline: the nesting tree, which is the HTML. Add, pick, drag, and move with the keyboard or the buttons.
import { openPageCss, pageCssOffered } from './css-editor.js';
import { h } from './dom.js';
import { LAYOUTS, TYPES, brief, titleOf, whyNot } from '../core/types.js';
import { blockChecks } from '../core/contain.js';
import { blockLinkProblem } from '../core/pages.js';
import { componentById } from '../core/components.js';
import { appBySlug } from '../core/apps.js';
import { add, dropAim, isShared, duplicate, find, move, movePlace, placeFor, remove, walk } from '../core/tree.js';
import { addZone, dragFrom } from './drag.js';
import { RICH, plainWords } from '../core/markdown.js';
import { pictureSrc } from '../media.js';
import { isWebPicture } from '../core/pictures.js';
import { icon, kindOf } from './icons.js';
import { offers, shows } from '../core/levels.js';
import { commit, hoverRow, justAdded, page, pick, pickedNode, say, state } from '../state.js';
import { whenBadge } from './site-values.js';

// Components and lists start folded, so a page reads as its big pieces first. `folds` holds what the student changed.
const folds = new Map(), START_FOLDED = ['hero', 'section', 'cards', 'card', 'gallery', 'footer', 'list'];
let allOpen = false;
const isOpen = (n) => folds.get(n.id) ?? (allOpen || !START_FOLDED.includes(n.type));
let pageTile, pageRow, tree, tools, addMenu, addGroups, myHeading, myTiles, foldAll;

const name = (n) => (n ? (n.props.component && componentById(state.project, n.props.component)?.name) || TYPES[n.type].label : 'Page');
const tagOf = (n) => {
  const base = n.type === 'form' && n.props.google?.page ? 'a.button' : n.type === 'heading' ? 'h' + n.props.level : n.type === 'list' ? (n.props.kind === 'numbers' ? 'ol' : 'ul')
    : { paragraph: 'p', image: 'img', item: 'li', link: 'a', button: 'a.button', actionButton: 'button.button', details: 'details', html: 'div.custom-html', navbar: 'nav.navbar', hero: 'section.hero', section: 'section.text-section', row: 'div.row', container: 'div', column: 'div.column', cards: 'div.card-row', card: 'article.card', gallery: 'div.gallery', table: 'table.data-table', form: 'form.site-form', footer: 'footer.site-footer', app: 'iframe.app-frame' }[n.type];
  const comp = n.props.component && componentById(state.project, n.props.component);
  return comp ? `${base}.${comp.className}` : base;
};
const snippet = (n) => (RICH.includes(n.type) ? plainWords(n.props.text) : n.props.text) ?? (n.type === 'details' ? n.props.label : n.type === 'image' && !n.props.decorative ? n.props.alt : '');
// The words after the name: the start of its text, a picture's alt text, a card's heading, how many in a list
function words(n) {
  if (n.type === 'image') {
    const web = isWebPicture(n.props.picture) ? h('span', { class: 'web-tag' }, 'from the web') : '';
    if (n.props.decorative) return h('span', { class: 'snip' }, 'decoration', web);
    return n.props.alt.trim() ? h('span', { class: 'snip alt' }, h('b', {}, 'alt'), brief(n.props.alt), web) : h('span', { class: 'snip warn' }, 'No description', web);
  }
  if (n.type === 'html') {
    const first = String(n.props.html || '').split('\n').map((s) => s.trim()).find(Boolean) || '';
    const bad = blockChecks(n.props.html, state.project.uploads, state.project.sounds, state.webPictures,
      (href) => blockLinkProblem(state.project, page(), href)).length;
    if (bad) return h('span', { class: 'snip warn' }, `${bad === 1 ? '1 check' : bad + ' checks'}`);
    return h('span', { class: 'snip' }, brief(first, 16) || 'empty');
  }
  if (n.type === 'app') {
    const a = n.props.app && appBySlug(state.project, n.props.app);
    return a ? h('span', { class: 'snip' }, brief(a.name, 16)) : h('span', { class: 'snip warn' }, 'No app chosen');
  }
  const count = n.children?.length;
  if (isShared(n)) return h('span', { class: 'snip' }, state.project.pages.length > 1 ? 'every page' : '');
  if (n.type === 'gallery') return h('span', { class: 'snip' }, `${count} picture${count === 1 ? '' : 's'}`);
  if (n.type === 'table') { const r = n.props.rows?.length || 0; return h('span', { class: 'snip' }, `${r} row${r === 1 ? '' : 's'}`); }
  if (n.type === 'form') { const f = n.props.fields?.length || 0; return h('span', { class: 'snip' }, `${f} field${f === 1 ? '' : 's'}`); }
  return h('span', { class: 'snip' }, n.type === 'card' ? brief(titleOf(n)) : n.type === 'list' ? `${count} item${count === 1 ? '' : 's'}` : brief(snippet(n)));
}
function tag(n) { // coloured as in the code
  const [, name, rest] = (n ? tagOf(n) : 'body').match(/^([a-z0-9]+)(.*)$/);
  return h('code', {}, h('span', { class: 'c-tag' }, name), rest && h('span', { class: 'c-value' }, rest));
}

const cantHoldHere = () => page().children[0]?.type !== 'navbar';
export function addNode(type, layout, componentId) {
  const comp = componentId ? componentById(state.project, componentId) : null;
  const place = placeFor(page(), state.picked, type);
  if (place.why) { if (type === 'navbar' && !cantHoldHere()) pick(page().children[0].id); return say(place.why); }
  const label = comp ? comp.name : (LAYOUTS[layout] || TYPES[type]).label;
  commit(() => { state.picked = add(page(), state.picked, type, layout, comp).id; }, { message: `Added: ${label}, ${place.parent ? 'in the ' + name(place.parent).toLowerCase() : 'on the page'}.` });
  justAdded(state.picked);
}
export function moveNode(dir) {
  const id = state.picked, place = movePlace(page(), id, dir);
  if (place.why) return say(place.why);
  const was = find(page(), id).parent;
  if (place.parent) folds.set(place.parent.id, true);
  commit(() => move(page(), id, dir), { message: place.parent === was ? `Moved ${dir}.` : `Moved ${place.parent ? 'into the ' + name(place.parent).toLowerCase() : 'out to the page'}.` });
}
export function removeNode() {
  const n = pickedNode();
  if(n && page().events?.some(r=>[...walk({children:[n]})].some(({node})=>node.id===r.conds[0].target || r.actions.some(a=>a.type==='send'&&a.target===node.id))) &&
    !window.confirm('Deleting this part will break an event. You can repair it or undo the deletion. Delete anyway?'))return;
  if (n) commit(() => { state.picked = remove(page(), n.id)?.id ?? null; }, { message: `Deleted: ${name(n)}${isShared(n) && state.project.pages.length > 1 ? ', from every page' : ''}. Undo brings it back.` });
}
const duplicateNode = () => pickedNode() && commit(() => { state.picked = duplicate(page(), state.picked).id; }, { message: 'Copied.' });

// What this browser remembers about the panel
function store(name, value) {
  try { return value ? localStorage.setItem('site-builder.' + name, value) : localStorage.getItem('site-builder.' + name); } catch { return null; }
}
export function mountOutline(top, area) {
  pageTile = h('button', { 'data-do': 'add-page-css', onclick: () => openPageCss() });
  pageRow = h('button', { 'data-do': 'page-css-row', onclick: () => openPageCss() }, 'CSS · This page only');
  const tile = (type) => h('button', { class: 'tile', 'data-add': type, title: TYPES[type].about, onclick: () => addNode(type) }, icon(type), TYPES[type].label);
  const group = (g) => Object.keys(TYPES).filter((t) => TYPES[t].group === g).map(tile);
  const layouts = Object.entries(LAYOUTS).map(([k, l]) => h('button', { class: 'tile', 'data-add': 'row', 'data-layout': k, title: l.about, onclick: () => addNode('row', k) }, icon('row', k), l.label));
  addGroups = [
    [h('h3', {}, 'Elements'), h('div', { class: 'tiles' }, group('element'), pageTile)],
    [h('h3', {}, 'Components'), h('div', { class: 'tiles' }, group('component'))],
    [h('h3', {}, 'Layout'), h('div', { class: 'tiles' }, layouts, group('layout'))],
  ];
  myHeading = h('h3', { hidden: true }, 'My components');
  myTiles = h('div', { class: 'tiles', hidden: true });
  addMenu = h('details', { class: 'add', open: store('add') !== 'folded' },
    h('summary', { onclick: () => store('add', addMenu.open ? 'folded' : 'open') }, 'Add'), /* the click comes just before it folds */
    // in the order they're learnt: elements, components made of them, then arranging them
    ...addGroups.flat(),
    myHeading, myTiles);
  const addWrap = h('div', { class: 'add-wrap' }, addMenu);
  const tool = (id, text, label, fn) => h('button', { 'data-tool': id, 'aria-label': label, title: label, onclick: fn }, text);
  tools = h('div', { class: 'tools', role: 'group', 'aria-label': 'Move what’s picked' },
    tool('up', '↑', 'Move up (Shift + ↑)', () => moveNode('up')), tool('down', '↓', 'Move down (Shift + ↓)', () => moveNode('down')),
    tool('in', '→', 'Move in (Shift + →)', () => moveNode('in')), tool('out', '←', 'Move out (Shift + ←)', () => moveNode('out')),
    tool('copy', 'Copy', 'Copy it, just below', duplicateNode), tool('delete', 'Delete', 'Delete (Delete key)', removeNode));
  foldAll = h('button', { class: 'quiet', 'data-do': 'fold-all', onclick: () => { allOpen = !allOpen; folds.clear(); if (!allOpen && state.picked) state.picked = topOf(state.picked); pick(state.picked); renderOutline(); } });
  tree = h('ul', { class: 'tree', role: 'tree', 'aria-label': 'Page outline', onkeydown: keys, onpointerover: (e) => hoverRow(e.target.closest('[role=treeitem]')?.dataset.id || null), onpointerleave: () => hoverRow(null) });
  dragFrom(addMenu, (e) => { const t = e.target.closest('.tile')?.dataset; return t && { type: t.add, layout: t.layout, componentId: t.component }; });
  dragFrom(tree, (e) => { const id = !e.target.closest('.twist:not(:empty)') && e.target.closest('[role=treeitem]')?.dataset.id; return id && { id }; });
  addZone(outlineZone);
  top.append(addWrap); area.append(h('div', { class: 'outline-head' }, tools, foldAll), pageRow, tree);
}

const rows = () => [...tree.querySelectorAll('[role=treeitem]')];
export function renderOutline() {
  pageRow.hidden = page().customCss === undefined;
  pageTile.textContent = pageRow.hidden ? 'CSS · This page only' : 'Open page CSS';
  for (const [heading, box] of addGroups) {
    let any = false;
    for (const el of box.children) {
      const ok = el === pageTile ? pageCssOffered() : offers(state.set, el.dataset.add, el.dataset.layout);
      el.hidden = !ok;
      if (ok) any = true;
    }
    heading.hidden = box.hidden = !any;
  }
  const comps = shows(state.set, 'my-components') ? (state.project.components || []).filter((c) => offers(state.set, c.baseType)) : [];
  myHeading.hidden = myTiles.hidden = !comps.length;
  myTiles.replaceChildren(...comps.map((c) => h('button', { class: 'tile', 'data-add': c.baseType, 'data-component': c.id, title: `My component (.${c.className})`, onclick: () => addNode(c.baseType, null, c.id) }, icon(c.baseType), c.name)));
  const hadFocus = tree.contains(document.activeElement);
  for (let f = state.picked && find(page(), state.picked); f?.parent; f = find(page(), f.parent.id)) folds.set(f.parent.id, true); // what's picked is always showing
  const row = (n, depth) => {
    const id = n?.id ?? null, on = state.picked === id, kids = (n || page()).children, open = !n || isOpen(n), full = n ? snippet(n) : '';
    const out = [h('li', { role: 'treeitem', 'data-id': id ?? '', 'data-text': full, 'data-tag': n ? tagOf(n) : 'body',
      'aria-label': [n?.type === 'card' ? `Card ${titleOf(n)}` : name(n), full, n?.type === 'image' && isWebPicture(n.props.picture) && 'from the web', n?.type === 'image' && !n.props.decorative && !n.props.alt.trim() && 'no description', n ? tagOf(n) : 'body'].filter(Boolean).join(', '), 'aria-level': depth + 1, 'aria-selected': String(on), 'aria-expanded': kids?.length ? String(open) : null,
      tabindex: on ? '0' : '-1', class: n && ['comp', 'lay'].includes(kindOf(n.type)) ? 'big' : null, style: `--depth:${depth}`,
      onclick: () => { pick(id); focusPicked(); } },
    n && kids?.length ? h('span', { class: 'twist', 'aria-hidden': 'true', onclick: (e) => { e.stopPropagation(); toggle(id); } }, h('span', { class: open ? 'open' : '' })) : h('span', { class: 'twist' }),
    n && (n.type === 'image' ? (() => { const src = pictureSrc(state.project, n.props.picture, state.webPictures); return src ? h('img', { class: 'thumb', alt: '', draggable: 'false', referrerpolicy: 'no-referrer', src }) : icon('image'); })() : icon(n.type)),
    h('span', { class: 'what' }, name(n)), n ? words(n) : h('span', { class: 'snip' }), whenBadge(n), tag(n))];
    if (open) for (const k of kids || []) out.push(...row(k, depth + 1));
    return out;
  };
  tree.replaceChildren(...row(null, 0));
  foldAll.textContent = allOpen ? 'Fold all' : 'Open all';
  const n = pickedNode();
  for (const dir of ['up', 'down', 'in', 'out']) {
    // not `disabled`: the button still says why when it's pressed, and keeps the keyboard's place
    tools.querySelector(`[data-tool=${dir}]`).setAttribute('aria-disabled', String(!n || !!movePlace(page(), n.id, dir).why));
  }
  for (const t of ['copy', 'delete']) tools.querySelector(`[data-tool=${t}]`).disabled = !n || (t === 'copy' && isShared(n));
  if (hadFocus) focusPicked(); else tree.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
}
// (the code, when that's the tab that's open: it passes on the keys that change what's picked)
export const focusPicked = () => (tree.checkVisibility() ? tree.querySelector('[aria-selected=true]') : document.getElementById('code'))?.focus({ preventScroll: !tree.checkVisibility() });
export function keysFromCode(e) { if (['Delete', 'Enter', 'Backspace'].includes(e.key) || (e.shiftKey && ARROWS[e.key])) keys(e); }
const topOf = (id) => { let f = find(page(), id); while (f?.parent) f = find(page(), f.parent.id); return f?.node.id ?? null; };
function toggle(id) {
  const n = find(page(), id).node, open = !isOpen(n);
  folds.set(id, open);
  if (!open && state.picked !== id && [...walk(page(), n)].some((f) => f.node.id === state.picked)) return pick(id); // don't hide what's picked
  renderOutline();
}

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'in', ArrowLeft: 'out' };
function keys(e) {
  if (e.metaKey && e.key === 'Backspace') { e.preventDefault(); return removeNode(); } // a Mac's laptop has no Delete key
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Backspace') return e.preventDefault(); // don't navigate back in Safari/WebKit
  const dir = ARROWS[e.key], all = rows(), at = all.findIndex((r) => r.dataset.id === (state.picked ?? '')), n = pickedNode();
  const go = (r) => r && pick(r.dataset.id || null);
  if (dir && e.shiftKey) { if (n) moveNode(dir); else say('Pick something on the page first.'); }
  else if (dir === 'up') go(all[at - 1]);
  else if (dir === 'down') go(all[at + 1]);
  else if (dir === 'in') { if (n?.children?.length && !isOpen(n)) toggle(n.id); else if ((n || page()).children?.length) go(all[at + 1]); }
  else if (dir === 'out') { if (n?.children?.length && isOpen(n)) toggle(n.id); else if (n) pick(find(page(), n.id).parent?.id ?? null); }
  else if (e.key === 'Home') go(all[0]);
  else if (e.key === 'End') go(all.at(-1));
  else if (e.key === 'Delete') removeNode();
  else if (e.key === 'Enter') { const box = document.querySelector('.props input, .props textarea, .props select'); if (box) box.focus(); else say(`${name(n)}: no settings of its own. Press → to go inside.`); }
  else return;
  e.preventDefault();
}

// The outline as somewhere to drop (ui/drag.js): the line shows where it lands, at that level's depth
function mark(aim, following = false) {
  tree.querySelectorAll('[data-drop]').forEach((r) => { r.removeAttribute('data-drop'); r.style.removeProperty('--drop-depth'); });
  if (!aim) return;
  const all = rows();
  let { id, where } = aim, at = all.findIndex((r) => r.dataset.id === (id ?? ''));
  while (at < 0 && id) { id = find(page(), id)?.parent?.id; where = 'inside'; at = all.findIndex((r) => r.dataset.id === id); } // folded away: show what it's in
  if (at < 0) return;
  const level = Number(all[at].getAttribute('aria-level'));
  let row = all[at];
  if (where === 'after') for (let i = at + 1; i < all.length && Number(all[i].getAttribute('aria-level')) > level; i++) row = all[i]; // below everything in it
  row.dataset.drop = where;
  if (following) row.scrollIntoView({ block: 'nearest' });
  row.style.setProperty('--drop-depth', level - 1);
}
const outlineZone = {
  get el() { return tree; },
  aim(x, y, what, inside) {
    const row = document.elementFromPoint(x, y)?.closest?.('.tree [role=treeitem]'), type = what.type || find(page(), what.id).node.type;
    if (!row?.dataset.id) { const why = whyNot('page', type); return why ? { why } : { id: null, where: 'inside' }; } // the Page row, or below them all
    const aim = dropAim(page(), what, row.dataset.id, inside);
    if (aim.near && ['column', 'card', 'container'].includes(find(page(), aim.near).node.type)) return { id: aim.near, where: 'inside', over: aim.near };
    if (aim.near) { const kids = find(page(), aim.near).node.children; return { id: kids[0].id, where: 'before' }; } // on the card row itself: first in it
    if (aim.where !== 'beside') return { ...aim, over: row.dataset.id };
    // the side comes from the row pointed at, or, when that's deep inside, from above or below the middle of the whole thing
    const all = rows(), at = all.findIndex((r) => r.dataset.id === aim.id), level = Number(all[at].getAttribute('aria-level'));
    let end = at;
    while (aim.id !== row.dataset.id && end + 1 < all.length && Number(all[end + 1].getAttribute('aria-level')) > level) end++;
    return { id: aim.id, over: row.dataset.id, where: y < (all[at].getBoundingClientRect().top + all[end].getBoundingClientRect().bottom) / 2 ? 'before' : 'after' };
  },
  show: mark,
  clear: () => mark(null),
};
