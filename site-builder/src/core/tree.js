// The project (the true record of a site) and moves on its page outline. No DOM. Moves change the page they're given
// and return the moved or added node, or null with nothing changed.
//
//   { tool: 'site-builder', version: 2, name, look, pages: [{ id, name, file, title, children: [node] }] }
//   A page the student writes by hand has its HTML too: { …, html: '<h1>…' }, and no children.
//   node: { id, type, props, children? }     (children only on types that hold something)
import { LAYOUTS, TYPES, holds, whyNot } from './types.js';
import { PICTURES } from './pictures.js';
import { newLook, readLook } from './looks.js';

export const VERSION = 2; // 2: written pages. Older files still open.
export const uid = () => 'n' + Math.random().toString(36).slice(2, 10);
export const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const withIds = (n) => ({ id: uid(), type: n.type, props: { ...TYPES[n.type].start().props, ...n.props }, ...(holds(n.type) ? { children: (n.children || []).map(withIds) } : {}) });
export const copyNodes = (list) => list.map(withIds); // the same things with ids of their own
// A page's file name, from its name: "About us" is about-us.html. `others`: the pages it mustn't clash with
export function fileFor(others, name) {
  const base = slug(name) || 'page', used = new Set(['index.html', ...others.map((p) => p.file)]);
  let file = base + '.html';
  for (let n = 2; used.has(file); n++) file = `${base}-${n}.html`;
  return file;
}
// `layout`: one of LAYOUTS, a ready-made row
export const newNode = (type, layout) => withIds({ type, ...(LAYOUTS[layout] || TYPES[type]).start() });

export const newProject = () => ({ tool: 'site-builder', version: VERSION, name: 'My site', look: newLook(), pages: [{ id: uid(), name: 'Home', file: 'index.html', title: 'My site', children: [] }] });

export function exampleProject() {
  const p = newProject(), page = p.pages[0];
  p.name = page.title = 'Bush Club';
  const hero = newNode('hero'), cards = newNode('cards'), footer = newNode('footer');
  hero.children[0].props.text = 'Come outside with Bush Club';
  hero.children[1].props.text = 'We walk, draw and look after the bush behind the school, every Thursday at lunch.';
  Object.assign(hero.children[2].props, { text: 'See what we do', href: '#what-we-do' });
  cards.props.anchor = 'what-we-do';
  [['plant', 'Grow', 'Raise seedlings and plant them out in winter.'], ['book', 'Record', 'Keep a field journal of what you find.'], ['hills', 'Explore', 'Take a longer walk once a term.']]
    .forEach(([pic, title, text], i) => {
      const [img, h, para] = cards.children[i].children;
      Object.assign(img.props, { picture: pic, alt: PICTURES[pic].alt }); h.props.text = title; para.props.text = text;
    });
  footer.children[0].props.text = 'Bush Club meets at the back gate. New members are always welcome.';
  page.children = [hero, cards, footer];
  return p;
}

// Every node with its parent (null = the page itself), in page order.
export function* walk(page, parent = null) {
  for (const n of (parent || page).children || []) { yield { node: n, parent }; yield* walk(page, n); }
}
export function find(page, id) {
  for (const f of walk(page)) if (f.node.id === id) {
    const siblings = (f.parent || page).children;
    return { ...f, siblings, index: siblings.indexOf(f.node) };
  }
  return null;
}
const typeOf = (parent) => (parent ? parent.type : 'page');
const contains = (node, id) => node.id === id || (node.children || []).some((c) => contains(c, id));

// Where a new `type` goes when `selectedId` is picked: inside it, or after it, or after whatever it's in.
// Returns { parent, index } or { why }.
export function placeFor(page, selectedId, type) {
  const at = selectedId && find(page, selectedId);
  if (at) {
    if (!whyNot(at.node.type, type)) return { parent: at.node, index: at.node.children.length };
    for (let f = at; f; f = f.parent && find(page, f.parent.id)) {
      if (!whyNot(typeOf(f.parent), type)) return { parent: f.parent, index: f.index + 1 };
    }
    return { why: whyNot(at.node.type, type) };
  }
  const why = whyNot('page', type);
  if (why) return { why };
  const last = page.children.at(-1);
  return { parent: null, index: page.children.length - (last?.type === 'footer' ? 1 : 0) }; // a footer stays last
}
export function add(page, selectedId, type, layout) {
  const place = placeFor(page, selectedId, type);
  if (place.why) return null;
  const n = newNode(type, layout);
  (place.parent || page).children.splice(place.index, 0, n);
  return n;
}

// The drag rule. Dragging lands beside what's pointed at; with Shift (inside = true) it lands inside it. Where on the thing
// you point never changes which: it only picks the side. The one exception is an empty container, which has nothing in it
// to be beside, so a plain drag goes in. If it can't go at that level, the nearest level out where it can is used.
// Returns { id, where: 'inside' | 'beside' }, { near: id } (beside whichever of that container's children is nearest: a
// card over the gap in a card row), { stay: true } (over itself), or { why }.
export function dropAim(page, what, targetId, inside = false) {
  const moving = what.id && find(page, what.id)?.node, type = moving ? moving.type : what.type;
  const target = find(page, targetId);
  if (!target) return { why: 'That’s no longer on the page.' };
  if (moving && contains(moving, targetId)) return { stay: true };
  const chain = [];
  for (let f = target; f; f = f.parent && find(page, f.parent.id)) chain.push(f);
  if (inside) {
    const into = chain.find((f) => !whyNot(f.node.type, type));
    return into ? { id: into.node.id, where: 'inside' } : { why: whyNot(target.node.type, type) };
  }
  if (target.node.children?.length === 0 && !whyNot(target.node.type, type)) return { id: targetId, where: 'inside' };
  const beside = chain.find((f) => !whyNot(typeOf(f.parent), type));
  if (beside) return { id: beside.node.id, where: 'beside' };
  const near = chain.find((f) => f.node.children?.length && !whyNot(f.node.type, type));
  return near ? { near: near.node.id } : { why: whyNot('page', type) };
}

// Dropping beside or inside a node (targetId null = the page). where: before | after | inside. what: { id } or { type, layout? }
export function dropPlace(page, what, targetId, where) {
  const moving = what.id && find(page, what.id);
  const type = moving ? moving.node.type : what.type;
  if (!targetId) { const why = whyNot('page', type); return why ? { why } : { parent: null, index: page.children.length }; }
  if (moving && contains(moving.node, targetId)) return { why: 'Something can’t go inside itself.' };
  const t = find(page, targetId);
  if (!t) return { why: 'That’s no longer on the page.' };
  const parent = where === 'inside' ? t.node : t.parent;
  const why = whyNot(typeOf(parent), type);
  if (why) return { why };
  return { parent, index: where === 'inside' ? t.node.children.length : t.index + (where === 'after' ? 1 : 0) };
}
export function drop(page, what, targetId, where) {
  const place = dropPlace(page, what, targetId, where);
  if (place.why) return null;
  return what.id ? relocate(page, what.id, place) : insert(page, newNode(what.type, what.layout), place);
}
// A new `type` at an exact place (a + slot). parentId null = the page.
export function addAt(page, type, parentId, index, layout) {
  const parent = parentId ? find(page, parentId)?.node : null;
  if ((parentId && !parent) || whyNot(typeOf(parent), type)) return null;
  return insert(page, newNode(type, layout), { parent, index });
}
const insert = (page, node, { parent, index }) => { (parent || page).children.splice(index, 0, node); return node; };
function relocate(page, id, { parent, index }) {
  const f = find(page, id), to = (parent || page).children;
  f.siblings.splice(f.index, 1);
  to.splice(to === f.siblings && f.index < index ? index - 1 : index, 0, f.node);
  return f.node;
}

// The four keyboard moves. movePlace says where a move would go ({ parent, index }) or why it can't ({ why }).
//   up, down  past the next thing; at the edge, into the neighbour of the same kind (one card to the next)
//   in        into the thing just above it (or, for a card row, into its last card)
//   out       to just after the thing it's in (or the nearest place outside where it's allowed)
export function movePlace(page, id, dir) {
  const f = find(page, id);
  if (!f) return { why: 'Pick something in the outline first.' };
  const { node, parent, index, siblings } = f;
  if (dir === 'up' || dir === 'down') {
    const step = dir === 'up' ? -1 : 1;
    if (siblings[index + step]) return { parent, index: dir === 'up' ? index - 1 : index + 2 };
    const up = parent && find(page, parent.id), next = up?.siblings[up.index + step];
    if (next?.type === parent?.type && next) return { parent: next, index: dir === 'up' ? next.children.length : 0 };
    return { why: dir === 'up' ? 'It’s already at the top.' : 'It’s already at the bottom.' };
  }
  if (dir === 'in') {
    let into = siblings[index - 1];
    if (!into) return { why: 'There’s nothing above it to go inside.' };
    const why = whyNot(into.type, node.type);
    while (into && whyNot(into.type, node.type)) into = into.children?.at(-1);
    return into ? { parent: into, index: into.children.length } : { why };
  }
  if (!parent) return { why: 'It’s already straight on the page.' };
  for (let p = find(page, parent.id); p; p = p.parent && find(page, p.parent.id)) {
    if (!whyNot(typeOf(p.parent), node.type)) return { parent: p.parent, index: p.index + 1 };
  }
  return { why: whyNot('page', node.type) };
}
export function move(page, id, dir) {
  const place = movePlace(page, id, dir);
  return place.why ? null : relocate(page, id, place);
}

export function remove(page, id) {
  const f = find(page, id);
  if (!f) return null;
  f.siblings.splice(f.index, 1);
  return f.siblings[f.index] || f.siblings[f.index - 1] || f.parent; // what to pick next
}
export function duplicate(page, id) {
  const f = find(page, id);
  if (!f) return null;
  const copy = withIds(f.node);
  if (copy.props.anchor) copy.props.anchor = ''; // an id can only be used once on a page
  f.siblings.splice(f.index + 1, 0, copy);
  return copy;
}

// Putting things that are already there side by side: the neighbours this could share a new row with
export function rowPartners(page, id) {
  const f = find(page, id);
  if (!f || whyNot(typeOf(f.parent), 'row') || whyNot('row', f.node.type)) return [];
  return [['above', f.siblings[f.index - 1]], ['below', f.siblings[f.index + 1]]].filter(([, n]) => n && !whyNot('row', n.type)).map(([where, node]) => ({ where, node }));
}
export function putInRow(page, id, partnerId) {
  if (!rowPartners(page, id).some((p) => p.node.id === partnerId)) return null;
  const { siblings, index } = find(page, id), first = Math.min(index, siblings.findIndex((n) => n.id === partnerId));
  const row = newNode('row');
  row.children = siblings.splice(first, 2, row);
  return row;
}
// Take a row away and leave what was in it, stacked, where the row was
export function removeRow(page, id) {
  const f = find(page, id);
  if (f?.node.type !== 'row') return null;
  const kept = f.node.children.flatMap((n) => (n.type === 'column' ? n.children : [n]));
  f.siblings.splice(f.index, 1, ...kept);
  return kept[0] || f.siblings[f.index] || f.siblings[f.index - 1] || f.parent;
}

// Words split over several of the same thing, one after another (Enter in a paragraph, or lines pasted in). Returns the last,
// or null where another wouldn't stack below it
export function splitText(page, id, texts) {
  const f = find(page, id);
  if (!f || !['paragraph', 'item'].includes(f.node.type) || f.parent?.type === 'row') return null;
  f.node.props.text = texts[0];
  const more = texts.slice(1).map((text) => withIds({ type: f.node.type, props: { text } }));
  f.siblings.splice(f.index + 1, 0, ...more);
  return more.at(-1) || f.node;
}

// Set one property, tidied so the page's HTML stays valid. Returns a message if the value had to be refused.
export function setProp(page, id, name, value) {
  const node = find(page, id)?.node;
  if (!node) return '';
  if (name === 'anchor') {
    value = slug(value);
    if (/^\d/.test(value)) value = 'section-' + value;
    if (value && [...walk(page)].some(({ node: n }) => n !== node && n.props.anchor === value)) return `“${value}” is already used on this page. Each id can only be used once.`;
  }
  node.props[name] = value;
  return '';
}

// A saved project, checked and tidied: unknown or misplaced parts are left out rather than breaking the page.
export function readProject(data) {
  if (data?.tool !== 'site-builder' || !Array.isArray(data.pages) || !data.pages.length) throw new Error('This isn’t a Site Builder project.');
  if (data.version > VERSION) throw new Error('This project was made with a newer Site Builder.');
  const ids = new Set();
  const freshId = (id) => { const k = typeof id === 'string' && id && !ids.has(id) ? id : uid(); ids.add(k); return k; };
  const nodes = (list, parent, anchors) => (Array.isArray(list) ? list : []).filter((n) => TYPES[n?.type] && !whyNot(parent, n.type)).map((n) => {
    const props = { ...TYPES[n.type].start().props };
    for (const f of TYPES[n.type].fields) {
      const v = n.props?.[f.name];
      if (typeof v !== 'string') continue;
      if (f.kind === 'choice' && !f.options.some(([o]) => o === v)) continue;
      if (f.kind === 'tick' && v !== 'yes' && v !== '') continue;
      if (f.kind === 'picture' && !Object.hasOwn(PICTURES, v)) continue;
      if (f.kind === 'anchor' && (v !== slug(v) || /^\d/.test(v) || anchors.has(v))) continue;
      if (f.kind === 'anchor' && v) anchors.add(v);
      props[f.name] = v;
    }
    return { id: freshId(n.id), type: n.type, props, ...(holds(n.type) ? { children: nodes(n.children, n.type, anchors) } : {}) };
  });
  const files = []; // a file name that's fine is kept, as links may use it
  const file = (p, i) => { const f = !i ? 'index.html' : /^[a-z0-9]+(-[a-z0-9]+)*\.html$/.test(p?.file) && p.file !== 'index.html' && !files.some((x) => x.file === p.file) ? p.file : fileFor(files, text(p?.name, '')); files.push({ file: f }); return f; };
  const text = (v, or) => (typeof v === 'string' ? v : or);
  return { tool: 'site-builder', version: VERSION, name: text(data.name, 'My site'), look: readLook(data.look),
    pages: data.pages.map((p, i) => ({ id: freshId(p?.id), name: text(p?.name, 'Page'), file: file(p, i), title: text(p?.title, 'My site'),
      ...(typeof p?.html === 'string' ? { html: p.html.replace(/\r\n?/g, '\n').slice(0, 200000), children: [] } : { children: nodes(p?.children, 'page', new Set()) }) })) };
}
