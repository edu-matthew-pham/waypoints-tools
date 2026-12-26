// The site's pages and the links between them. No DOM. The first page is always index.html, the one a browser opens first;
// the others are named after their page. A link only counts as working if it would work once the site is exported and opened
// from a folder: about.html does, about and /about don't.
import { copyPageEvents } from './behaviour.js';
import { copyNodes, fileFor, isShared, uid, walk } from './tree.js';
import { cleanHref, isWritten } from './generate.js';
import { soundNamed } from './sounds.js';
import { pictureNamed } from './pictures.js';
import { tagsIn } from './check.js';
import { RICH, changeLinks, linksIn } from './markdown.js';

export function addPage(project, name = '') {
  let n = project.pages.length + 1;
  while (!name && project.pages.some((p) => p.name === `Page ${n}`)) n++;
  const p = { id: uid(), name: name || `Page ${n}`, file: '', title: '', children: [] };
  p.file = fileFor(project.pages, p.name); p.title = p.name;
  project.pages.push(p);
  return p;
}
export function copyPage(project, id) {
  const at = project.pages.findIndex((p) => p.id === id), from = project.pages[at], name = `${from.name} copy`;
  const p = { ...from, id: uid(), name, file: fileFor(project.pages, name), title: from.title === from.name ? name : from.title, children: copyNodes(from.children.filter((n) => !isShared(n))) };
  if (from.behaviours) p.behaviours = structuredClone(from.behaviours);
  if (from.events) {
    const before = [...walk({ children: from.children.filter(n => !isShared(n)) })];
    const after = [...walk(p)];
    const keys = new Map(before.map(({ node }, i) => [node.id, after[i].node.id]));
    p.events = copyPageEvents(from.events, keys, uid);
  }
  project.pages.splice(at + 1, 0, p);
  return p;
}
export function removePage(project, id) { // the page to show next, or null: the home page stays
  const at = project.pages.findIndex((p) => p.id === id);
  if (at < 1) return null;
  project.pages.splice(at, 1);
  return project.pages[at] || project.pages[at - 1];
}
export function canMovePage(project, id, step) { const at = project.pages.findIndex((p) => p.id === id); return at > 0 && at + step > 0 && at + step < project.pages.length; }
export function movePage(project, id, step) {
  if (!canMovePage(project, id, step)) return false;
  const at = project.pages.findIndex((p) => p.id === id);
  project.pages.splice(at + step, 0, ...project.pages.splice(at, 1));
  return true;
}
// A new name is a new file name (except for home), and links that were picked follow it. HTML typed by hand is never changed.
export function renamePage(project, id, name) {
  const p = project.pages.find((x) => x.id === id), was = p.file;
  if (p.title === p.name) p.title = name;
  p.name = name;
  if (p === project.pages[0]) return;
  p.file = fileFor(project.pages.filter((x) => x !== p), name);
  if (p.file === was) return;
  const follow = (href) => { const [path, ...rest] = href.split('#'); return path === was ? [p.file, ...rest].join('#') : href; };
  const update = (node) => {
    if ('href' in node.props) node.props.href = follow(String(node.props.href ?? ''));
    if (RICH.includes(node.type)) node.props.text = changeLinks(node.props.text, follow);
    (node.children || []).forEach(update);
  };
  for (const q of project.pages) q.children.forEach(update);
  for (const c of project.components || []) update(c.template); // the next copy of a saved component too
}

const htmlIds = (html) => [...tagsIn(html)].map((t) => t.attrs.id || (t.name === 'a' && t.attrs.name)).filter(Boolean);
const idsOn = (page) => isWritten(page) ? htmlIds(page.html) : [...walk(page)].flatMap(({ node }) =>
  node.type === 'html' ? htmlIds(node.props.html || '') : node.props.anchor ? [node.props.anchor] : []);
const bare = (s) => s.toLowerCase().replace(/^(\.?\/)+/, '').replace(/\/$/, '').replace(/\.html?$/, '').replace(/%20|[\s_]+/g, '-');
// Where a link on `page` goes: { page, id }, { web }, { file } or { why }, what's wrong with it in plain words
export function followLink(project, page, href, raw = isWritten(page)) {
  const h = raw ? String(href).trim() : cleanHref(href);
  if (h === '' || h === '#') return { why: 'This link doesn’t go anywhere yet.' };
  if (/^(https?:)?\/\//i.test(h) || /^(mailto|tel):/i.test(h)) return { web: h };
  if (/^www\./i.test(h)) return { why: `Add https:// to the front: https://${h}` };
  if (/^[a-z][a-z0-9+.-]*:/i.test(h)) return { why: `Links can’t start with ${h.split(':')[0]}: here.` };
  const [path, id] = h.split('#'), file = path.split('?')[0].replace(/^\.\//, '');
  const to = file ? project.pages.find((p) => p.file === file) : page;
  if (!to) {
    if (file === 'css/style.css' || pictureNamed(file, project.uploads) || soundNamed(file, project.sounds)) return { file };
    if (/^[^@\s/]+@[^@\s/]+\.[a-z]+$/i.test(h)) return { why: `Did you mean mailto:${h}? That opens an email to them.` };
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/|$)/i.test(file) && !/\.(html?|css|js|svg|png|jpe?g|gif|webp|pdf)$/i.test(file)) return { why: `Did you mean https://${h}? A web address needs https:// at the front.` };
    const near = bare(file) === '' ? project.pages[0] : project.pages.find((p) => bare(p.file) === bare(file)) || project.pages.find((p) => bare(p.name) === bare(file)) || project.pages.find((p) => bare(p.file).startsWith(bare(file) + '-'));
    return { why: `There’s no file called ${file.slice(0, 40)}.` + (near ? ` Did you mean ${near.file}?` : ` Your pages are: ${project.pages.map((p) => p.file).join(', ')}.`) };
  }
  if (id && !(id === 'top' && !idsOn(to).includes('top')) && !idsOn(to).includes(id)) return { why: to === page ? `Nothing on this page has the id ${id}.` : `Nothing on ${to.file} has the id ${id}.` };
  return { page: to, id: id || '' };
}
// A bare # in hand-written blocks is a valid jump to the top of the exported page.
export const blockLinkProblem = (project, page, href) =>
  href.trim() === '#' ? '' : followLink(project, page, href, true).why || '';
const htmlLinks = (html) => [...tagsIn(html)].filter((t) => t.name === 'a' && typeof t.attrs.href === 'string').map((t) => t.attrs.href);

// Every link that wouldn't work: [{ page, href, why }]
export function brokenLinks(project) {
  return project.pages.flatMap((page) => {
    const checked = (href) => ({ page, href, why: followLink(project, page, href).why });
    if (isWritten(page)) return htmlLinks(page.html).map(checked);
    return [...walk(page)].flatMap(({ node }) => {
      if (node.type === 'html') return htmlLinks(node.props.html || '').map((href) => ({ page, href, why: blockLinkProblem(project, page, href) }));
      if ('href' in node.props) return [checked(node.props.href)];
      return RICH.includes(node.type) ? linksIn(node.props.text).map(checked) : [];
    });
  }).filter((l) => l.why);
}
// Places a link on `page` can go: [{ href, label }]
export const linkPlaces = (project, page) => [...project.pages.map((p) => ({ href: p.file, label: `${p.name} (${p.file})` })),
  ...idsOn(page).map((id) => ({ href: '#' + id, label: `On this page: #${id}` })),
  ...project.pages.filter((p) => p !== page).flatMap((p) => idsOn(p).map((id) => ({ href: `${p.file}#${id}`, label: `${p.name}: #${id}` })))];
