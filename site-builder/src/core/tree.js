// The project (the true record of a site) and moves on its page outline. No DOM. Moves change the page they're given
// and return the moved or added node, or null with nothing changed.
//
//   { tool: 'site-builder', version: 4, name, look, navbar?, footer?, pages: [{ id, name, file, title, children: [node] }] }
//   navbar, footer: nodes that are the same on every built page (see shared.js). A page with menu: false isn't in the navbar.
//   A page the student writes by hand has its HTML too: { …, html: '<h1>…' }, and no children.
//   values, valuesKey: what every page shares (site-values.js).
//   node: { id, type, props, children? }     (children only on types that hold something)
import { readPageEvents, eventReferences } from './behaviour.js';
import { readBehaviours } from './behaviours.js';
import { RICH, asTyped } from './markdown.js';
import { LAYOUTS, TYPES, holds, whyNot } from './types.js';
import { PICTURES, UPLOAD_FILE_RE, isUpload, isWebPicture, uploadFile, webPictureUrl } from './pictures.js';
import { parseWebImageUrl } from './web-pictures.js';
import { SOUND_DATA_RE, SOUND_FILE_RE, SOUND_TYPES, soundEnding } from './sounds.js';
import { newLook, readLook } from './looks.js';
import { COMPONENT_TYPES, componentCss, readComponentLook } from './components.js';
import { APP_DEVICES, APP_SLUG_RE, appSize } from './apps.js';

import { NAME, cleanMessages } from "../../../shared/app-messages.js";
import { cleanEntry, cleanGoogle } from './google-form.js';
import { readKey, readShowWhen, readValues } from './site-values.js';
export const VERSION = 28; // 2: written pages; 3: navbar/footer; 4: uploads; 5: My components; 6: Custom HTML; 7: App embed; 8: Text section, Gallery, Table, Form; 9: Markdown in sentences; 10: sounds; 11: web pictures & credits; 12: whole-site CSS and extra classes; 13: Show more; 14: page and inline CSS; 15: page events; 16: messages with an app; 17: class looks; 18: an app's fitted shape; 19: an app's size on the page; 20: full screen; 21: site values and Show when; 22: behaviours on a class; 23: Container; 24: One chosen; 25: a form's Google Form; 26: Number and Choices boxes, and an app that fills one in; 27: saved AI site plan (project.plan); 28: My components’ looks live in Your CSS. Older files still open.
export const uid = () => 'n' + Math.random().toString(36).slice(2, 10);
export const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const withIds = (n) => ({ id: uid(), type: n.type, props: structuredClone({ ...TYPES[n.type].start().props, ...n.props }), ...(holds(n.type) ? { children: (n.children || []).map(withIds) } : {}) });
// ---- Parts every built page has (shared.js) ----
export const isShared = (n) => n.type === 'navbar' || (n.type === 'footer' && n.props.shared === 'yes');
// Put the one navbar and the one footer in every built page, first and last
export function linkShared(project) {
  for (const p of project.pages) p.children = typeof p.html === 'string' ? [] : [project.navbar, ...p.children.filter((n) => !isShared(n)), project.footer].filter(Boolean);
  return project;
}
// The project as it's kept: each shared part once
export const packed = (project) => {
  const { navbar, footer, uploads, sounds, components, apps, plan, ...rest } = project;
  return {
    ...rest,
    ...(typeof plan === 'string' && plan.trim() ? { plan: plan.slice(0, 25000) } : {}),
    ...(navbar ? { navbar } : {}),
    ...(footer ? { footer } : {}),
    ...(uploads?.length ? { uploads: uploads.map(({ file, data, type, size }) => ({ file, data, ...(type ? { type } : {}), ...(typeof size === 'number' ? { size } : {}) })) } : {}),
    ...(sounds?.length ? { sounds: sounds.map(({ file, data, type, size }) => ({ file, data, type, ...(typeof size === 'number' ? { size } : {}) })) } : {}),
    ...(components?.length ? { components } : {}),
    ...(apps?.length ? { apps: apps.map(({ slug: s, name, device, data, size, messages, fit, spare }) => ({ slug: s, name, device, data, ...(typeof size === 'number' ? { size } : {}), ...(messages ? { messages } : {}), ...appSize({ fit, spare }) })) } : {}),
    pages: project.pages.map(({ menu, html, children, ...p }) => ({ ...p, ...(menu === false ? { menu } : {}), ...(html === undefined ? {} : { html }), children: children.filter((n) => !isShared(n)) })),
  };
};
const stuck = (n) => (n.type === 'navbar' ? 'The navbar stays at the top of every page.' : isShared(n) ? 'This footer is on every page, so it stays at the bottom.' : '');

export const copyNodes = (list) => list.map(withIds); // the same things with ids of their own
// A page's file name, from its name: "About us" is about-us.html. `others`: the pages it mustn't clash with
export function fileFor(others, name) {
  const base = slug(name) || 'page', used = new Set(['index.html', ...others.map((p) => p.file)]);
  let file = base + '.html';
  for (let n = 2; used.has(file); n++) file = `${base}-${n}.html`;
  return file;
}
// `layout`: one of LAYOUTS, a ready-made row; `component`: a saved My component object
export const newNode = (type, layout, component) => (component
  ? withIds({ ...component.template, props: { ...component.template.props, component: component.id } })
  : withIds({ type, ...(LAYOUTS[layout] || TYPES[type]).start() }));

export const newProject = () => ({ tool: 'site-builder', version: VERSION, name: 'My site', look: newLook(), navbar: null, footer: null, uploads: [], sounds: [], components: [], apps: [], pages: [{ id: uid(), name: 'Home', file: 'index.html', title: 'My site', children: [] }] });

export function exampleProject() {
  const p = newProject(), page = p.pages[0];
  p.name = page.title = 'Bush Club';
  const hero = newNode('hero'), cards = newNode('cards'), footer = newNode('footer');
  hero.children[0].props.text = 'Come outside with Bush Club';
  hero.children[1].props.text = 'We walk, draw and look after the bush behind the school, every Thursday at lunch.';
  Object.assign(hero.children[2].props, { text: 'See what we do', href: '#what-we-do' });
  cards.props.anchor = 'what-we-do';
  [['forest', 'Grow', 'Raise seedlings and plant them out in winter.'], ['desk', 'Record', 'Keep a field journal of what you find.'], ['river', 'Explore', 'Take a longer walk once a term.']]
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

// '' if this can go straight inside `parent` (null = the page), or why not. On top of what HTML allows (whyNot), pages stay
// shallow: a row can go in a column once, and only where the column is half the page. A site saved with more still opens.
//   what: { type } for something new, { type, node } for something being moved
// A Container is only a box, so what can go in one also depends on what the Container itself is in.
const home = (page, parent) => { while (parent?.type === 'container') parent = find(page, parent.id)?.parent || null; return parent; };
const unboxed = (n) => (n.type === 'container' ? (n.children || []).flatMap(unboxed) : [n]);
export function cantHold(page, into, { type, node = null }) {
  const why = whyNot(typeOf(into), type);
  if (why) return why;
  const parent = home(page, into), inner = type === 'container' ? (node ? unboxed(node) : []) : [{ type, children: node?.children }];
  for (const n of inner) { const no = (parent !== into || type === 'container') && whyNot(typeOf(parent), n.type) || tooDeep(page, parent, n); if (no) return no; }
  return '';
}
function tooDeep(page, parent, node) {
  const { type } = node;
  const rowIn = (n) => !!n && (n.children || []).some((c) => c.type === 'row' || rowIn(c));
  if (type === 'row' && parent?.type === 'column') {
    const row = find(page, parent.id)?.parent, out = row && home(page, find(page, row.id)?.parent);
    if (out?.type === 'column') return 'This column can’t be split again. Add another row below.';
    if (row && row.children.length > 2) return 'A third of the page is too narrow to split. Add another row below.';
    if (rowIn(node)) return 'This row already has one inside it. Put it on the page.';
  }
  if (parent?.type === 'row' && rowIn(node) && home(page, find(page, parent.id)?.parent)?.type === 'column') return 'This has a row inside it, so it can’t go in a row that’s in a column.';
  return '';
}
const chainOf = (page, id) => { const chain = []; for (let f = find(page, id); f; f = f.parent && find(page, f.parent.id)) chain.push(f); return chain; };
// The outermost row around something that's in a column: where another row goes, below it
const outerRow = (chain) => (chain.some((f) => f.node.type === 'column') ? chain.findLast((f) => f.node.type === 'row') : null);
const SELF_CONTAINED = ['hero', 'footer'], OPEN = ['column', 'card', 'container']; // new things go after the first two, and into the others
const footerLast = (page) => page.children.at(-1)?.type === 'footer';

// Where a new `type` goes when `selectedId` is picked: inside it, or after it, or after whatever it's in.
// Returns { parent, index } or { why }. A footer that's last stays last.
export function placeFor(page, selectedId, type) {
  if (type === 'navbar') return page.children[0]?.type === 'navbar' ? { why: 'This site already has a navbar, on every page.' } : { parent: null, index: 0 };
  const what = { type }, chain = selectedId ? chainOf(page, selectedId) : [], at = chain[0];
  const place = (parent, index) => ({ parent, index: !parent && type !== 'footer' && footerLast(page) ? Math.min(index, page.children.length - 1) : index });
  if (!at) { const why = whyNot('page', type); return why ? { why } : place(null, page.children.length); }
  const outer = type === 'row' && outerRow(chain);
  if (outer) return place(outer.parent, outer.index + 1);
  if (at.node.type === 'row' && type !== 'column') { // fill its first empty column, or go below it
    const gap = at.node.children.find((c) => c.type === 'column' && !c.children.length && !cantHold(page, c, what));
    if (gap && type !== 'row') return { parent: gap, index: 0 };
  } else if (!(SELF_CONTAINED.includes(at.node.type) && at.node.children.length) && !cantHold(page, at.node, what)) return { parent: at.node, index: at.node.children.length };
  const next = chain.find((f) => !cantHold(page, f.parent, what));
  return next ? place(next.parent, next.index + 1) : { why: whyNot(at.node.type, type) };
}
export function add(page, selectedId, type, layout, component) {
  const place = placeFor(page, selectedId, type);
  if (place.why) return null;
  const n = newNode(type, layout, component); asMain(page, n, place.parent);
  (place.parent || page).children.splice(place.index, 0, n);
  return n;
}

// The drag rule. What a plain drop does depends on what's pointed at; Shift (other = true) does the other one:
//   column, card, container   inside, whether or not there's something in it   Shift: beside
//   hero, footer, the rest    beside                                            Shift: inside
//   a row, over a column      below the outer row                               Shift: inside, where a row can go
// Pointing at something inside one of them lands beside that thing. Where on a thing you point only ever picks the side.
// An empty container has nothing in it to be beside, so a plain drop goes in (not a row in a column, so nobody nests by
// accident). If it can't go at that level, the nearest level out where it can is used.
// Returns { id, where: 'inside' | 'beside' | 'after' }, { near: id } (beside whichever of that container's children is
// nearest), { stay: true } (over itself), or { why }.
export function dropAim(page, what, targetId, other = false) {
  const node = (what.id && find(page, what.id)?.node) || null, type = node ? node.type : what.type, it = { type, node };
  if (type === 'navbar') return node ? { stay: true } : page.children[0]?.type === 'navbar' ? { why: 'This site already has a navbar, on every page.' } : { id: page.children[0].id, where: 'before' };
  if (node && isShared(node)) return { why: stuck(node) };
  const chain = chainOf(page, targetId), target = chain[0];
  if (!target) return { why: 'That’s no longer on the page.' };
  if (node && contains(node, targetId)) return { stay: true };
  const { type: kind, children } = target.node, fits = !cantHold(page, target.node, it), column = type === 'row' && chain.find((f) => f.node.type === 'column');
  if (column) {
    if (!other) return { id: outerRow(chain).node.id, where: 'after' };
    const why = cantHold(page, column.node, it);
    return why ? { why } : { id: column.node.id, where: 'inside' };
  }
  const opens = OPEN.includes(kind) && fits;
  if (other && !opens) {
    const into = chain.find((f) => !cantHold(page, f.node, it));
    return into ? { id: into.node.id, where: 'inside' } : { why: whyNot(kind, type) };
  }
  if (!other && fits && !children.length) return { id: targetId, where: 'inside' };
  if (!other && opens) return { near: targetId };
  const beside = chain.find((f) => !cantHold(page, f.parent, it));
  if (beside) return { id: beside.node.id, where: 'beside' };
  const near = chain.find((f) => f.node.children?.length && !cantHold(page, f.node, it));
  return near ? { near: near.node.id } : { why: whyNot('page', type) };
}
// The navbar stays first and a footer that's last stays last: what would land beyond them goes just inside
export const aboveFooter = (page, what, aim) => (aim?.where === 'before' && page.children[0]?.type === 'navbar' && aim.id === page.children[0].id ? { ...aim, where: 'after' } : aim?.where === 'after' && footerLast(page) && aim.id === page.children.at(-1).id && (what.type || find(page, what.id)?.node.type) !== 'footer' ? { ...aim, where: 'before' } : aim);

// Dropping beside or inside a node (targetId null = the page). where: before | after | inside. what: { id } or { type, layout? }
export function dropPlace(page, what, targetId, where) {
  const moving = what.id && find(page, what.id);
  const type = moving ? moving.node.type : what.type;
  if (!targetId) { const why = whyNot('page', type); return why ? { why } : { parent: null, index: page.children.length }; }
  if (moving && contains(moving.node, targetId)) return { why: 'Something can’t go inside itself.' };
  const t = find(page, targetId);
  if (!t) return { why: 'That’s no longer on the page.' };
  const parent = where === 'inside' ? t.node : t.parent;
  const why = cantHold(page, parent, { type, node: moving?.node });
  if (why) return { why };
  return { parent, index: where === 'inside' ? t.node.children.length : t.index + (where === 'after' ? 1 : 0) };
}
export function drop(page, what, targetId, where) {
  const place = dropPlace(page, what, targetId, where);
  if (place.why) return null;
  return what.id ? relocate(page, what.id, place) : insert(page, newNode(what.type, what.layout, what.component), place);
}
// A new `type` at an exact place (a + slot). parentId null = the page.
export function addAt(page, type, parentId, index, layout, component) {
  const parent = parentId ? find(page, parentId)?.node : null;
  if ((parentId && !parent) || cantHold(page, parent, { type })) return null;
  const n = newNode(type, layout, component); asMain(page, n, parent); return insert(page, n, { parent, index });
}
// The first heading on a page is its main one. After that they start a section, as before
const anyHeading = (list) => list.some((n) => n.type === 'heading' || anyHeading(n.children || []));
function asMain(page, n, parent) { if (n.type === 'heading' && !n.props.component && !parent && !anyHeading(page.children)) n.props.level = '1'; }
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
  const { node, parent, index, siblings } = f, it = { type: node.type, node };
  if (stuck(node)) return { why: stuck(node) };
  if (dir === 'up' || dir === 'down') {
    const step = dir === 'up' ? -1 : 1;
    if (siblings[index + step] && !isShared(siblings[index + step])) return { parent, index: dir === 'up' ? index - 1 : index + 2 };
    const up = parent && find(page, parent.id), next = up?.siblings[up.index + step];
    if (next?.type === parent?.type && next && !cantHold(page, next, it)) return { parent: next, index: dir === 'up' ? next.children.length : 0 };
    return { why: dir === 'up' ? 'It’s already at the top.' : 'It’s already at the bottom.' };
  }
  if (dir === 'in') {
    let into = siblings[index - 1];
    if (!into) return { why: 'There’s nothing above it to go inside.' };
    const why = cantHold(page, into, it) || whyNot(into.type, node.type);
    if (into.type === 'row' && into.children.at(-1)?.type === 'column') into = into.children.at(-1); // into its last column, not beside them
    while (into && cantHold(page, into, it)) into = into.children?.at(-1);
    return into ? { parent: into, index: into.children.length } : { why };
  }
  if (!parent) return { why: 'It’s already straight on the page.' };
  for (let p = find(page, parent.id); p; p = p.parent && find(page, p.parent.id)) {
    if (!cantHold(page, p.parent, it)) return { parent: p.parent, index: p.index + 1 };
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
  if (!f || isShared(f.node)) return null;
  const copy = withIds(f.node);
  // A copied subtree must not duplicate any local HTML id or its page wiring.
  for (const { node } of walk({ children: [copy] })) if (node.props.anchor) node.props.anchor = '';
  f.siblings.splice(f.index + 1, 0, copy);
  return copy;
}

// Putting things that are already there side by side: the neighbours this could share a new row with
export function rowPartners(page, id) {
  const f = find(page, id);
  if (!f || cantHold(page, f.parent, { type: 'row' }) || whyNot('row', f.node.type)) return [];
  return [['above', f.siblings[f.index - 1]], ['below', f.siblings[f.index + 1]]].filter(([, n]) => n && !whyNot('row', n.type)).map(([where, node]) => ({ where, node }));
}
export function putInRow(page, id, partnerId) {
  if (!rowPartners(page, id).some((p) => p.node.id === partnerId)) return null;
  const { siblings, index } = find(page, id), first = Math.min(index, siblings.findIndex((n) => n.id === partnerId));
  const row = newNode('row');
  row.children = siblings.splice(first, 2, row);
  return row;
}
// Keeping things that are already there together: the neighbours this could share a new Container with, or a Container it could join
export function containerPartners(page, id) {
  const f = find(page, id);
  if (!f || f.node.type === 'container' || isShared(f.node)) return [];
  const it = { type: f.node.type, node: f.node }, apart = cantHold(page, f.parent, { type: 'container' }) || whyNot('container', f.node.type);
  return [['above', f.siblings[f.index - 1]], ['below', f.siblings[f.index + 1]]]
    .filter(([, n]) => n && (n.type === 'container' ? !cantHold(page, n, it) : !apart && !whyNot('container', n.type))).map(([where, node]) => ({ where, node }));
}
// Returns the Container they're in
export function putInContainer(page, id, partnerId) {
  const partner = containerPartners(page, id).find((p) => p.node.id === partnerId);
  if (!partner) return null;
  const { siblings, index, node } = find(page, id);
  if (partner.node.type === 'container') {
    siblings.splice(index, 1); partner.node.children[partner.where === 'above' ? 'push' : 'unshift'](node);
    return partner.node;
  }
  const box = newNode('container');
  box.children = siblings.splice(partner.where === 'above' ? index - 1 : index, 2, box);
  return box;
}
// Take a row or a Container away and leave what was in it, stacked, where it was
export function removeBox(page, id) {
  const f = find(page, id);
  if (!['row', 'container'].includes(f?.node.type)) return null;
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
  if (node.type === 'details' && name === 'label' && !String(value).trim()) return 'Give Show more a label.';
  if (name === 'anchor') {
    value = slug(value);
    if (/^\d/.test(value)) value = 'section-' + value;
    if (value && [...walk(page)].some(({ node: n }) => n !== node && n.props.anchor === value)) return `“${value}” is already used on this page. Each id can only be used once.`;
  }
  node.props[name] = value;
  return '';
}

// A saved project, checked and tidied: unknown or misplaced parts are left out rather than breaking the page.
// Class names are literal case-sensitive CSS identifiers in the supported authoring subset.
export const CLASS_TOKEN = /^-?[A-Za-z_][A-Za-z0-9_-]*$/;
export function readClasses(value) {
  return Array.isArray(value) ? [...new Set(value.filter(x => typeof x === 'string' && CLASS_TOKEN.test(x)))] : [];
}
function readCustomStyle(raw, props) {
  if (typeof raw?.inlineCss === 'string') props.inlineCss = raw.inlineCss.replace(/\r\n?/g, '\n');
  const classes = readClasses(raw?.classes);
  if (classes.length) props.classes = classes;
  const when = readShowWhen(raw?.showWhen); if (when) props.showWhen = when;
}
const FORM_KINDS = new Set(['text', 'email', 'long', 'number', 'choice']);
// What people can pick in a Choices box: words, each once
export const cleanOptions = (list) => [...new Set((Array.isArray(list) ? list : []).map((o) => String(o ?? '').replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean))].slice(0, 30);
// The app that fills a box in, and the message it sends. Kept even if the app has gone, so it can be put right
const cleanFrom = (raw) => (APP_SLUG_RE.test(raw?.app || '') && NAME.test(raw?.message || '') ? { from: { app: raw.app, message: raw.message } } : {});
function cleanTableProps(raw, props) {
  if (!Array.isArray(raw?.headers) || !raw.headers.length) return;
  const cols = Math.min(raw.headers.length, 12);
  props.headers = raw.headers.slice(0, cols).map((h) => String(h ?? ''));
  props.rows = (Array.isArray(raw.rows) ? raw.rows : []).slice(0, 50).map((r) => {
    const arr = Array.isArray(r) ? r : [];
    return Array.from({ length: cols }, (_, i) => String(arr[i] ?? ''));
  });
}
function cleanFormProps(raw, props) {
  if (!Array.isArray(raw?.fields)) return;
  const list = raw.fields.slice(0, 20)
    .filter((x) => x && typeof x.label === 'string')
    .map((x) => ({ label: x.label, kind: FORM_KINDS.has(x.kind) ? x.kind : 'text', ...(x.kind === 'choice' ? { options: cleanOptions(x.options) } : {}), ...cleanFrom(x.from), ...cleanEntry(x) }));
  if (list.length) props.fields = list;
  const google = list.length && cleanGoogle(raw.google, list);
  if (google) props.google = google;
  if (!google?.form) for (const f of list) delete f.entry; // a question's number means nothing without its form
}
const UPLOAD_DATA_RE = /^(media:[0-9a-f]{8}|data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+)$/;
const APP_DATA_RE = /^(media:[0-9a-f]{8}|data:application\/json;base64,[A-Za-z0-9+/=]+)$/;
const UPLOAD_TYPES = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
export function readProject(data) {
  if (data?.tool !== 'site-builder' || !Array.isArray(data.pages) || !data.pages.length) throw new Error('This isn’t a Site Builder project.');
  if (data.version > VERSION) throw new Error('This project was made with a newer Site Builder.');
  const words = (n, f, v) => (f.name === 'text' && RICH.includes(n.type) && !(data.version >= 9) ? asTyped(v) : v); // stars from before Markdown stay stars
  const seenFiles = new Set();
  const uploads = [];
  for (const u of Array.isArray(data.uploads) ? data.uploads : []) {
    if (typeof u?.file !== 'string' || !UPLOAD_FILE_RE.test(u.file) || seenFiles.has(u.file)) continue;
    if (typeof u?.data !== 'string' || !UPLOAD_DATA_RE.test(u.data)) continue;
    seenFiles.add(u.file);
    const ext = u.file.split('.').pop();
    const type = typeof u.type === 'string' && Object.values(UPLOAD_TYPES).includes(u.type) ? u.type : UPLOAD_TYPES[ext];
    uploads.push({ file: u.file, data: u.data, type, ...(typeof u.size === 'number' && u.size >= 0 ? { size: Math.round(u.size) } : {}) });
  }
  const sounds = [];
  for (const s of Array.isArray(data.sounds) ? data.sounds : []) {
    if (typeof s?.file !== 'string' || !SOUND_FILE_RE.test(s.file) || sounds.some((x) => x.file === s.file) || typeof s.data !== 'string' || !SOUND_DATA_RE.test(s.data)) continue;
    sounds.push({ file: s.file, data: s.data, type: SOUND_TYPES[soundEnding(s.file)], ...(typeof s.size === 'number' && s.size >= 0 ? { size: Math.round(s.size) } : {}) });
  }
  const seenApps = new Set(), apps = [];
  for (const a of Array.isArray(data.apps) ? data.apps : []) {
    if (typeof a?.slug !== 'string' || !APP_SLUG_RE.test(a.slug) || seenApps.has(a.slug)) continue;
    if (typeof a?.data !== 'string' || !APP_DATA_RE.test(a.data)) continue;
    seenApps.add(a.slug);
    const name = typeof a.name === 'string' && a.name.trim() ? a.name.trim() : a.slug;
    const device = Object.hasOwn(APP_DEVICES, a.device) ? a.device : 'web';
    const messages = cleanMessages(a.messages);
    apps.push({ slug: a.slug, name, device, data: a.data, ...(messages ? {messages} : {}), ...(typeof a.size === 'number' && a.size >= 0 ? { size: Math.round(a.size) } : {}), ...appSize(a) });
  }
  // Duplicate saved keys must not silently bind a row to a different part.
  const counts = new Map();
  const count = n => { if (!n || typeof n !== 'object') return; if (typeof n.id === 'string') counts.set(n.id, (counts.get(n.id) || 0) + 1); if (Array.isArray(n.children)) n.children.forEach(count); };
  count(data.navbar); count(data.footer);
  for (const p of data.pages) count(p);
  for (const p of data.pages) {
    const rows = readPageEvents(p?.events);
    if (rows?.length && typeof p.html === 'string') throw new Error('Events are only supported on built pages.');
    for (const row of rows || []) for (const id of eventReferences(row)) {
      if (counts.get(id) > 1) throw new Error('An event reference has a duplicate part key.');
    }
  }
  const ids = new Set();
  const freshId = (id) => { const k = typeof id === 'string' && id && !ids.has(id) ? id : uid(); ids.add(k); return k; };
  const COMP_CLASS_RE = /^[a-z][a-z0-9-]*$/;
  const cleanTemplate = (n, parent) => {
    if (!TYPES[n?.type] || (parent && whyNot(parent, n.type))) return null;
    const props = structuredClone(TYPES[n.type].start().props);
    for (const f of TYPES[n.type].fields) {
      if (f.kind === 'table') { cleanTableProps(n.props, props); continue; }
      if (f.kind === 'form') { cleanFormProps(n.props, props); continue; }
      if (f.kind === 'google') continue; // (with its boxes, above)
      const v = n.props?.[f.name];
      if (typeof v !== 'string') continue;
      if (f.kind === 'choice' && !f.options.some(([o]) => o === v)) continue;
      if (f.kind === 'tick' && v !== 'yes' && v !== '') continue;
      if (f.kind === 'picture' && !Object.hasOwn(PICTURES, v) && !(isUpload(v) && seenFiles.has(uploadFile(v))) && !(isWebPicture(v) && parseWebImageUrl(webPictureUrl(v)).ok)) continue;
      if (f.kind === 'app' && v && !seenApps.has(v)) continue;
      if (f.kind === 'anchor') continue;
      if (n.type === 'details' && f.name === 'label' && !v.trim()) continue;
      props[f.name] = f.kind === 'html' ? v.replace(/\r\n?/g, '\n').slice(0, 50000) : words(n, f, v);
    }
    readCustomStyle(n.props, props);
    if (n.type === 'footer') props.shared = '';
    return { type: n.type, props, ...(holds(n.type) ? { children: (Array.isArray(n.children) ? n.children : []).map((c) => cleanTemplate(c, n.type)).filter(Boolean) } : {}) };
  };
  const components = [], compById = new Map(), seenClasses = new Set(), migratedCss = [];
  for (const c of Array.isArray(data.components) ? data.components : []) {
    if (!c || typeof c.id !== 'string' || !c.id || compById.has(c.id)) continue;
    if (!COMPONENT_TYPES.includes(c.baseType)) continue;
    if (typeof c.className !== 'string' || !COMP_CLASS_RE.test(c.className) || seenClasses.has(c.className)) continue;
    const template = cleanTemplate(c.template?.type === c.baseType ? c.template : { type: c.baseType, props: {} }, null);
    if (!template) continue;
    const comp = {
      id: c.id,
      name: typeof c.name === 'string' && c.name.trim() ? c.name.trim() : TYPES[c.baseType].label,
      className: c.className,
      baseType: c.baseType,
      template,
    };
    if (!(data.version >= 28) && c.look) {
      const css = componentCss({ ...comp, look: readComponentLook(c.look) });
      if (css) migratedCss.push(css);
    }
    components.push(comp); compById.set(comp.id, comp); seenClasses.add(comp.className);
  }
  const nodes = (list, parent, anchors) => (Array.isArray(list) ? list : []).filter((n) => TYPES[n?.type] && !whyNot(parent, n.type)).map((n) => {
    const props = structuredClone(TYPES[n.type].start().props);
    for (const f of TYPES[n.type].fields) {
      if (f.kind === 'table') { cleanTableProps(n.props, props); continue; }
      if (f.kind === 'form') { cleanFormProps(n.props, props); continue; }
      if (f.kind === 'google') continue; // (with its boxes, above)
      const v = n.props?.[f.name];
      if (typeof v !== 'string') continue;
      if (f.kind === 'choice' && !f.options.some(([o]) => o === v)) continue;
      if (f.kind === 'tick' && v !== 'yes' && v !== '') continue;
      if (f.kind === 'picture' && !Object.hasOwn(PICTURES, v) && !(isUpload(v) && seenFiles.has(uploadFile(v))) && !(isWebPicture(v) && parseWebImageUrl(webPictureUrl(v)).ok)) continue;
      if (f.kind === 'app' && v && !seenApps.has(v)) continue;
      if (f.kind === 'anchor' && (v !== slug(v) || /^\d/.test(v) || anchors.has(v))) continue;
      if (f.kind === 'anchor' && v) anchors.add(v);
      if (n.type === 'details' && f.name === 'label' && !v.trim()) continue;
      props[f.name] = f.kind === 'html' ? v.replace(/\r\n?/g, '\n').slice(0, 50000) : words(n, f, v);
    }
    readCustomStyle(n.props, props);
    if (typeof n.props?.component === 'string' && compById.get(n.props.component)?.baseType === n.type) props.component = n.props.component;
    return { id: freshId(n.id), type: n.type, props, ...(holds(n.type) ? { children: nodes(n.children, n.type, anchors) } : {}) };
  });
  const files = []; // a file name that's fine is kept, as links may use it
  const file = (p, i) => { const f = !i ? 'index.html' : /^[a-z0-9]+(-[a-z0-9]+)*\.html$/.test(p?.file) && p.file !== 'index.html' && !files.some((x) => x.file === p.file) ? p.file : fileFor(files, text(p?.name, '')); files.push({ file: f }); return f; };
  const text = (v, or) => (typeof v === 'string' ? v : or);
  const own = (list) => nodes(list, 'page', new Set()).filter((n) => !isShared(n)), one = (n, type) => { const [x] = n?.type === type ? nodes([n], 'page', new Set()) : []; return x && isShared(x) ? x : null; };
  const rawCss = typeof data.customCss === 'string' ? data.customCss.replace(/\r\n?/g, '\n') : undefined;
  const customCss = migratedCss.length
    ? (rawCss?.trim() ? `${migratedCss.join('\n\n')}\n\n${rawCss.replace(/^\n+/, '')}` : migratedCss.join('\n\n'))
    : rawCss;
  return linkShared({ tool: 'site-builder', version: VERSION, ...(typeof customCss === 'string' ? { customCss } : {}), ...(typeof data.plan === 'string' && data.plan.trim() ? { plan: data.plan.replace(/\r\n?/g, '\n').slice(0, 25000) } : {}), name: text(data.name, 'My site'), look: readLook(data.look), navbar: one(data.navbar, 'navbar'), footer: one(data.footer, 'footer'), uploads, sounds, components, apps, ...(data.values?.length ? { values: readValues(data.values), valuesKey: readKey(data.valuesKey) || uid() } : {}),
    pages: data.pages.map((p, i) => ({ id: freshId(p?.id), name: text(p?.name, 'Page'), file: file(p, i), title: text(p?.title, 'My site'), ...(p?.menu === false ? { menu: false } : {}),
      ...(p?.events !== undefined ? { events: readPageEvents(p.events) } : {}),
      ...(typeof p?.html !== 'string' && readBehaviours(p?.behaviours).length ? { behaviours: readBehaviours(p.behaviours) } : {}),
      ...(typeof p?.customCss === 'string' ? { customCss: p.customCss.replace(/\r\n?/g, '\n') } : {}),
      ...(typeof p?.html === 'string' ? { html: p.html.replace(/\r\n?/g, '\n').slice(0, 200000), children: [] } : { children: own(p?.children) }) })) });
}
