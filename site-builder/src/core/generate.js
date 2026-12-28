// The site's files, from the project. The code view, the preview and the zip all use this one output, so they can't
// differ. Lines carry the id of the node they came from (outside the text: nothing of the builder is in the code).
import { RICH, linksIn, parse } from './markdown.js';
import { TYPES } from './types.js';
import { PICTURES, isWebPicture, pictureFile, pictureNamed, uploadId, webPictureUrl } from './pictures.js';
import { NOT_SENT, sendAddress } from './google-form.js';
import { formatCredit, parseWebImageUrl } from './web-pictures.js';
import { SOUNDS, soundNamed } from './sounds.js';
import { tagsIn } from './check.js';
import { contain } from './contain.js';
import { isShared, walk, slug, readClasses } from './tree.js';
import { lookVars } from './looks.js';
import { componentById, componentCss } from './components.js';
import { behaviourPath, behaviourScript } from './behaviour-script.js';
import { appHtmlId, boxFrom, hasScript, usesApp, keepsWords } from './behaviour-messages.js';
import { blockedBehaviour } from './behaviour.js';
import { chosenClasses, membersOf, onlyOneOpen } from './behaviours.js';
import { oneChosenPath, oneChosenScript, usesOneChosen } from './one-chosen-script.js';
import { analyzeCss, blockedCss, cssInHtml } from './custom-css.js';
import { FULL_BUTTON, fullScreenPath, fullScreenScript, opensFull, usesFullScreen } from './full-screen-script.js';
import { GROW, appBySlug, appPath, appSizeOf, boxClasses, fitClass, hasBox, keepsInView } from './apps.js';
import { usesValues, valueWords, whenTag } from './site-values.js';
import { valuesPath, valuesScript } from './site-values-script.js';

const oneLine = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const escapeText = (s) => escape(oneLine(s));
export const escapeAttr = (s) => escapeText(s).replace(/"/g, '&quot;');

// A link's address: a web page, an email or phone link, a place on this page (#name) or a file in the site.
// Anything else that names a scheme (javascript: and so on) goes nowhere.
export function cleanHref(v) {
  const s = String(v ?? '').replace(/[\u0000-\u0020]+/g, (m) => (/^ +$/.test(m) ? ' ' : '')).trim().replace(/ /g, '%20');
  if (!s) return '#';
  if (/^www\./i.test(s)) return 'https://' + s;
  return /^[a-z][a-z0-9+.-]*:/i.test(s) && !/^(https?|mailto|tel):/i.test(s) ? '#' : s;
}

export const CHOOSE = 'Choose one'; // the first line of a Choices box, which isn't an answer
const idAttr = (n) => (n.props.anchor ? ` id="${escapeAttr(n.props.anchor)}"` : '');
const extraClass = (n, project) => { const c = n.props.component && componentById(project, n.props.component); return c ? ` ${c.className}` : ''; };
// type -> [opening tag, text or null for "children go inside", closing tag]
// A paragraph's or list item's words: its Markdown as tags, and everything else as text
const inline = (list) => list.map((t) => (!t.type ? escape(t.text) : t.type === 'a' ? `<a href="${escapeAttr(cleanHref(t.href))}">${inline(t.children)}</a>` : `<${t.type}>${inline(t.children)}</${t.type}>`)).join('');
export const sentence = (text) => inline(parse(oneLine(text)));
const imageCredit = (n) => formatCredit(n.props?.creditBy, n.props?.creditFrom);
const imageTag = (n) => `<img src="${escapeAttr(pictureFile(n.props.picture))}" alt="${n.props.decorative ? '' : escapeAttr(n.props.alt)}">`;
const TAGS = {
  heading: (n) => [`<h${n.props.level}${idAttr(n)}>`, escapeText(n.props.text), `</h${n.props.level}>`],
  paragraph: (n) => ['<p>', sentence(n.props.text), '</p>'],
  image: (n) => (imageCredit(n) ? ['<figure class="picture-credit">', null, '</figure>'] : [imageTag(n), '', '']),
  list: (n) => (n.props.kind === 'numbers' ? ['<ol>', null, '</ol>'] : ['<ul>', null, '</ul>']),
  item: (n) => ['<li>', sentence(n.props.text), '</li>'],
  link: (n) => [`<a href="${escapeAttr(cleanHref(n.props.href))}">`, escapeText(n.props.text), '</a>'],
  button: (n) => [`<a class="button" href="${escapeAttr(cleanHref(n.props.href))}">`, escapeText(n.props.text), '</a>'],
  actionButton: (n) => [`<button class="button" type="button"${idAttr(n)} hidden>`, escapeText(n.props.text), '</button>'],
  details: (n, p, page) => { const set = onlyOneOpen(page, n); return [`<details${set ? ` name="${escapeAttr(set.name)}"` : ''}${n.props.open === 'yes' && !set?.startsShut ? ' open' : ''}>`, null, '</details>']; },
  html: () => ['<div class="custom-html">', null, '</div>'],
  navbar: () => ['<nav class="navbar">', null, '</nav>'],
  hero: (n, p) => [`<section class="hero${n.props.layout === 'centred' ? ' hero-centred' : ''}${extraClass(n, p)}"${idAttr(n)}>`, null, '</section>'],
  section: (n, p) => [`<section class="text-section${opensFull(n, p) ? ' can-fill' : ''}${extraClass(n, p)}"${idAttr(n)}>`, null, '</section>'],
  row: (n, p) => [`<div class="row${n.props.align === 'middle' ? ' row-middle' : ''}${extraClass(n, p)}"${idAttr(n)}>`, null, '</div>'],
  container: (n, p) => { const made = extraClass(n, p).trim(); return [`<div${made ? ` class="${made}"` : ''}${idAttr(n)}>`, null, '</div>']; },
  column: () => ['<div class="column">', null, '</div>'],
  cards: (n, p) => [`<div class="card-row${extraClass(n, p)}"${idAttr(n)}>`, null, '</div>'],
  card: (n, p) => [`<article class="card${extraClass(n, p)}">`, null, '</article>'],
  gallery: (n, p) => [`<div class="gallery${extraClass(n, p)}"${idAttr(n)}>`, null, '</div>'],
  table: (n) => [`<div class="table-wrap"${idAttr(n)}>`, null, '</div>'],
  // Connected to a Google Form, it's an ordinary form that sends there, or a button that opens it. If not, Send does nothing and says so
  form: (n) => { const g = n.props.google; return g?.page ? [`<a class="button" href="${escapeAttr(g.page)}"${idAttr(n)}>`, escapeText(n.props.submit) || 'Fill in the form', '</a>']
    : [`<form class="site-form" ${g ? `method="post" action="${escapeAttr(sendAddress(g.form))}"` : 'method="dialog" onsubmit="this.lastElementChild.hidden = false"'}${idAttr(n)}>`, null, '</form>']; },
  footer: (n, p) => [`<footer class="site-footer${extraClass(n, p)}"${idAttr(n)}>`, null, '</footer>'],
  app: (n, p) => {
    const a = n.props.app && appBySlug(p, n.props.app);
    if (!a) return ['<div class="app-frame app-frame-empty">', 'Choose an App Builder file in Settings.', '</div>'];
    const size = (a.device === 'wide' ? ' app-frame-wide' : a.device === 'phone' ? ' app-frame-phone' : '') + (a.fit ? ' ' + fitClass(a) : '');
    return [`<iframe class="app-frame${size}" src="${escapeAttr(appPath(a.slug))}" title="${escapeAttr(n.props.title || a.name)}">`, '', '</iframe>'];
  },
};

// Append literal extra tokens to the actual outer element, including void and App tags.
export function withClasses(tag, values) {
  const classes = readClasses(values);
  if (!classes.length) return tag;
  if (/ class="[^"]*"/.test(tag)) return tag.replace(/ class="([^"]*)"/, (_, existing) => ' class="' + [...new Set([...existing.split(/\s+/), ...classes])].join(' ') + '"');
  return tag.replace(/^<[^\s>]+/, '$& class="' + classes.join(' ') + '"');
}
function includeCss(text, options, inline = false) {
  return text?.trim() && (!options.preview || (!options.paused && analyzeCss(text, inline).ok));
}
function styledTag(tag, props, options) {
  const opening = withClasses(tag, props.classes);
  if (!includeCss(props.inlineCss, options, true)) return opening;
  // Keep whitespace and line breaks without adding extra generated HTML lines.
  const value = escape(props.inlineCss).replace(/"/g, '&quot;').replace(/\n/g, '&#10;');
  return opening.slice(0, -1) + ' style="' + value + '">';
}
export function partTag(node, project, page) { return styledTag(TAGS[node.type](node, project, page)[0], node.props, {}); }

// ---- Pages written by hand ----
export const isWritten = (page) => typeof page.html === 'string';
// Which lines of the page are the student's: [first, one past the last], from 0
export const writtenAt = (page) => { const { lines } = pageHtml(page), from = lines.findIndex((l) => l.text === '<body>') + 1; return [from, from + page.html.split('\n').length]; };
// What a written page uses, as if they were outline types, so style.css gets the rules for a tag or a class typed by hand
const CLASSES = { navbar: 'navbar', button: 'button', hero: 'hero', 'hero-centred': 'hero', 'text-section': 'section', row: 'row', 'row-middle': 'row', column: 'column', 'card-row': 'cards', card: 'card', gallery: 'gallery', 'data-table': 'table', 'site-form': 'form', 'site-footer': 'footer' };
function* usedIn(html, uploads = [], components = []) {
  const byClass = new Map((components || []).map((c) => [c.className, c]));
  for (const { name, attrs } of tagsIn(html)) {
    if (name === 'nav') yield { type: 'nav', props: {} };
    if (name === 'img') yield { type: 'image', props: { picture: pictureNamed(attrs.src, uploads) } };
    const list = (attrs.class || '').split(/\s+/);
    if (name === 'figure' && list.includes('picture-credit')) yield { type: 'image', props: { hasFigureCredit: true } };
    for (const type of new Set(list.filter((c) => Object.hasOwn(CLASSES, c)).map((c) => CLASSES[c]))) yield { type, props: { layout: list.includes('hero-centred') ? 'centred' : '', align: list.includes('row-middle') ? 'middle' : '' } };
    for (const c of list) { const comp = byClass.get(c); if (comp) yield { type: comp.baseType, props: { component: comp.id } }; }
  }
}
const pageNodes = (p, uploads, components) => (isWritten(p)
  ? [...usedIn(p.html, uploads, components)]
  : [...walk(p)].flatMap((f) => (f.node.type === 'html' ? [f.node, ...usedIn(f.node.props.html, uploads, components)] : [f.node])));
// Pictures in some HTML or in one part of a page: the ones it shows, and the ones its links open
const picturesInHtml = (html, uploads) => [...tagsIn(html || '')].map((t) => (t.name === 'img' ? t.attrs.src : t.name === 'a' ? t.attrs.href : '')).map((at) => pictureNamed(at, uploads));
const picturesOf = ({ type, props }, uploads) => (type === 'html' ? picturesInHtml(props.html, uploads)
  : [type === 'image' && props.picture, ...['href' in props ? props.href : '', ...(RICH.includes(type) ? linksIn(props.text) : [])].map((at) => pictureNamed(at, uploads))]);
const picturesOn = (page, uploads) => new Set((isWritten(page) ? picturesInHtml(page.html, uploads) : [...walk(page)].flatMap((f) => picturesOf(f.node, uploads))).filter(Boolean));
const allPictures = (project) => new Set(project.pages.flatMap((p) => [...picturesOn(p, project.uploads)]));
// Sounds, the same way: the ones that can be played, and the ones a link opens
const soundsInHtml = (html, own) => [...tagsIn(html || '')].map((t) => (['audio', 'source'].includes(t.name) ? t.attrs.src : t.name === 'a' ? t.attrs.href : '')).map((at) => soundNamed(at, own));
const soundsOf = ({ type, props }, own) => (type === 'html' ? soundsInHtml(props.html, own) : ['href' in props ? props.href : '', ...(RICH.includes(type) ? linksIn(props.text) : [])].map((at) => soundNamed(at, own)));
const soundsOn = (page, own) => new Set((isWritten(page) ? soundsInHtml(page.html, own) : [...walk(page)].flatMap((f) => soundsOf(f.node, own))).filter(Boolean));
// The sounds on any page, for export: { own: [the student's], ready: ['calm.mp3'] }
export function usedSounds(project) {
  const used = new Set(project.pages.flatMap((p) => [...soundsOn(p, project.sounds)]));
  return { own: (project.sounds || []).filter((s) => used.has(s.file)), ready: Object.keys(SOUNDS).map((s) => `${s}.mp3`).filter((f) => used.has(f)) };
}
export const pagesUsingSound = (project, file) => project.pages.filter((p) => soundsOn(p, project.sounds).has(file));
const everything = (project) => project.pages.flatMap((p) => pageNodes(p, project.uploads, project.components));

// The navbar's links, one line each: the site's name, then every page that's in the menu
function menuLines(project, page, n) {
  const link = (p, cls = '', text = p.name) => `<a${cls} href="${escapeAttr(p.file)}"${!cls && p === page ? ' aria-current="page"' : ''}>${escapeText(text)}</a>`;
  return [...(n.props.brand ? [link(project.pages[0], ' class="navbar-name"', project.name)] : []), ...project.pages.filter((p) => p.menu !== false).map((p) => link(p))];
}
// Lines of { text, node } plus where each node's code starts and ends (line numbers from 0, both included).
export function pageHtml(page, project = { name: '', pages: [page] }, options = {}) {
  const lines = [], ranges = {};
  const put = (depth, text, node = null) => lines.push({ text: text && '  '.repeat(depth) + text, node });
  const nodes = (list, depth) => list.forEach((n) => {
    const from = lines.length, t = TYPES[n.type], comp = n.props.component && componentById(project, n.props.component);
    const name = comp ? `My component: ${comp.name}` : t.component ? `Component: ${t.component}${isShared(n) && project.pages.length > 1 ? ' (the same on every page)' : ''}` : t.comment;
    let [tag, text, close] = TAGS[n.type](n, project, page);
    if (options.preview && n.type === 'form') tag = tag.replace(/ onsubmit="[^"]*"/, ''); // no scripts run there, and ui/try-form.js answers Send
    text = valueWords(text, project);
    if(keepsWords(page,n))tag=tag.replace(" hidden>"," disabled>");
    if(n.type==="app" && usesApp(page,n))tag=tag.replace("<iframe",`<iframe id="${escapeAttr(appHtmlId(page,n))}"`);
    const placed = depth === 1 && hasBox(n, project), full = opensFull(n, project); // placed: an app straight on the page with a size, or kept in view
    const boxed = placed || (full && n.type === 'app');
    if (placed && appSizeOf(n)) tag = tag.replace('/index.html"', `/index.html${GROW}"`);
    const styled = styledTag(tag, n.props, options), open = boxed ? styled : whenTag(styled, n, project); // an app's box hides with it
    if (name) { put(0, ''); put(depth, `<!-- ${name.replace(/--/g, "- -").replace(/</g, "&lt;")} -->`, n.id); }
    if (n.type === 'navbar') { put(depth, open, n.id); menuLines(project, page, n).forEach((l) => put(depth + 1, l, n.id)); put(depth, close, n.id); }
    else if (boxed) {
      put(depth, whenTag(`<div class="${boxClasses(n, full, placed).join(' ')}">`, n, project), n.id);
      if (full) put(depth + 1, FULL_BUTTON, n.id);
      put(depth + 1, open + close, n.id);
      put(depth, '</div>', n.id);
    }
    else if (n.type === 'image' && imageCredit(n)) {
      put(depth, open, n.id);
      put(depth + 1, imageTag(n), n.id);
      put(depth + 1, `<figcaption>${escapeText(imageCredit(n))}</figcaption>`, n.id);
      put(depth, close, n.id);
    }
    else if (n.type === 'details') {
      put(depth, open, n.id);
      put(depth + 1, `<summary>${escapeText(n.props.label) || 'Need a hint?'}</summary>`, n.id);
      nodes(n.children, depth + 1);
      put(depth, close, n.id);
    }
    else if (n.type === 'html') {
      put(depth, open, n.id);
      const raw = contain(String(n.props.html ?? '').replace(/\r\n?/g, '\n')).html; // a mistake in it stays in it
      if (raw.trim()) for (const line of raw.split('\n')) put(line ? depth + 1 : 0, line, n.id);
      put(depth, close, n.id);
    }
    else if (n.type === 'table') {
      put(depth, open, n.id);
      put(depth + 1, '<table class="data-table">', n.id);
      put(depth + 2, '<thead>', n.id);
      put(depth + 3, `<tr>${(n.props.headers || []).map((c) => `<th>${escapeText(c)}</th>`).join('')}</tr>`, n.id);
      put(depth + 2, '</thead>', n.id);
      put(depth + 2, '<tbody>', n.id);
      for (const r of n.props.rows || []) put(depth + 3, `<tr>${r.map((c) => `<td>${escapeText(c)}</td>`).join('')}</tr>`, n.id);
      put(depth + 2, '</tbody>', n.id);
      put(depth + 1, '</table>', n.id);
      put(depth, close, n.id);
    }
    else if (n.type === 'form' && !n.props.google?.page) {
      put(depth, open, n.id);
      const usedNames = new Set();
      for (const f of n.props.fields || []) {
        const base = slug(f.label) || 'field';
        let fname = base;
        for (let k = 2; usedNames.has(fname); k++) fname = `${base}-${k}`;
        usedNames.add(fname);
        const google = n.props.google, named = !google ? ` name="${escapeAttr(fname)}"` : f.entry ? ` name="${f.entry}"` : ''; // no name: the browser doesn't send it
        if (google && !f.entry) put(depth + 1, '<!-- The Google Form has no question for this one, so it isn’t sent -->', n.id);
        put(depth + 1, '<label>', n.id);
        put(depth + 2, `<span>${escapeText(f.label) || 'Field'}</span>`, n.id);
        const filled = f.from ? ` data-filled-by="${escapeAttr(boxFrom(f.from))}"` : '';
        if (f.kind === 'long') put(depth + 2, `<textarea${named} rows="4"${filled}></textarea>`, n.id);
        else if (f.kind === 'choice') {
          put(depth + 2, `<select${named}${filled}>`, n.id);
          put(depth + 3, `<option value="">${CHOOSE}</option>`, n.id);
          for (const o of f.options || []) put(depth + 3, `<option>${escapeText(o)}</option>`, n.id);
          put(depth + 2, '</select>', n.id);
        } else put(depth + 2, `<input type="${f.kind === 'number' ? 'number" step="any' : f.kind === 'email' ? 'email' : 'text'}"${named}${filled}>`, n.id);
        put(depth + 1, '</label>', n.id);
      }
      put(depth + 1, `<button class="button" type="submit">${escapeText(n.props.submit) || 'Send'}</button>`, n.id);
      if (!n.props.google) put(depth + 1, `<p role="status" hidden>${NOT_SENT}</p>`, n.id);
      put(depth, close, n.id);
    }
    else if (text !== null || (!n.children.length && !full)) put(depth, open + (text ?? '') + close, n.id);
    else { put(depth, open, n.id); if (full) put(depth + 1, FULL_BUTTON, n.id); nodes(n.children, depth + 1); put(depth, close, n.id); }
    if (open.includes(' style="')) lines[(name ? from + 2 : from) + (boxed ? (full ? 2 : 1) : 0)].inlineCss = n.id;
    ranges[n.id] = [name ? from + 1 : from, lines.length - 1];
  });
  put(0, '<!DOCTYPE html>'); put(0, '<html lang="en">'); put(0, '<head>');
  put(1, '<meta charset="utf-8">');
  put(1, '<meta name="viewport" content="width=device-width, initial-scale=1">');
  put(1, `<title>${escapeText(page.title) || 'My site'}</title>`);
  put(1, '<link rel="stylesheet" href="css/style.css">');
  if (includeCss(page.customCss, options)) {
    put(1, '<style>');
    cssInHtml(page.customCss).split('\n').forEach((text, i) => lines.push({ text, node: null, pageCss: i + 1 }));
    put(1, '</style>');
  }
  if (!options.preview && usesValues(page, project)) put(1, `<script src="${valuesPath(project)}"></script>`); // in the head and not deferred, so nothing hidden flashes up
  if (hasScript(page) && !options.preview) put(1, `<script src="${behaviourPath(page)}" defer></script>`);
  if (!options.preview && usesOneChosen(page)) put(1, `<script src="${oneChosenPath(project)}" defer></script>`); // after the events, which show their own buttons
  if (!options.preview && usesFullScreen(page, project)) put(1, `<script src="${fullScreenPath(project)}" defer></script>`);
  put(0, '</head>'); put(0, '<body>');
  if (isWritten(page)) for (const text of page.html.split('\n')) put(0, text); // exactly as typed
  else { nodes(page.children, 1); if (lines.at(-1).text !== '<body>') put(0, ''); }
  put(0, '</body>'); put(0, '</html>');
  return { lines, ranges };
}

// style.css in sections. `types`: the outline types a section styles; a section is only written if the site uses one.
const vars = (list) => Object.entries(list).map(([k, v]) => `  --${k}: ${v};`).join('\n');
const theme = (look) => { const { colours, style } = lookVars(look); return `/* Theme: change something here and it changes everywhere */
:root {
  /* Colours */
${vars(colours)}

  /* Style */
${vars(style)}
}`; };
const BASE = `/* The whole page */
body {
  max-width: 64rem;
  margin: 0 auto;
  padding: 1.5rem;
  background: var(--background);
  color: var(--text);
  font-family: var(--font);
  line-height: 1.6;
  overflow-wrap: break-word;
}

h1, h2, h3 {
  font-family: var(--heading-font);
  line-height: 1.2;
}

a {
  color: var(--link);
}`;
const SECTIONS = [
  { name: 'menu', types: ['nav', 'navbar'], css: `/* Menu: the links in a <nav> sit side by side, and wrap if there's no room */
nav, nav ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
}

nav ul {
  margin: 0;
  padding: 0;
  list-style: none;
}` },
  { name: 'navbar', types: ['navbar'], css: `/* Component: Navbar */
.navbar {
  align-items: baseline;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--line);
}

.navbar-name {
  margin-right: auto;
  color: var(--text);
  font-family: var(--heading-font);
  font-size: 1.2rem;
  font-weight: 700;
  text-decoration: none;
}

/* The page you're on */
.navbar [aria-current="page"] {
  color: var(--text);
  font-weight: 700;
  text-decoration: none;
}` },
  { name: 'image', types: ['image'], css: `/* Images: never wider than the space they're in */
img {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: var(--radius);
}`, variant: { name: 'picture credit', when: (n) => Boolean(imageCredit(n) || n.props?.hasFigureCredit), css: `/* Image credit */
.picture-credit {
  margin: 0;
}

.picture-credit figcaption {
  margin-top: 0.35rem;
  font-size: 0.85rem;
  opacity: 0.75;
}` } },
  { name: 'button', types: ['button', 'actionButton', 'form'], css: `/* Button: a link that looks like a button */
.button {
  display: inline-block;
  padding: 0.7rem 1.3rem;
  border-radius: var(--radius);
  background: var(--button-background);
  color: var(--button-text);
  font-weight: 600;
  text-decoration: none;
}

.button:hover {
  text-decoration: underline;
}

/* Some space when a link or button comes straight after */
.button:has(+ a) {
  margin-right: 0.75rem;
}` },
  { name: 'action button', types: ['actionButton'], css: `/* Action buttons stay hidden until their event is ready. */
button.button[hidden] {
  display: none !important;
}` },
  { name: 'hero', types: ['hero'], css: `/* Component: Hero */
.hero {
  --link: var(--hero-text);
  margin-bottom: 2rem;
  padding: var(--hero-padding);
  border-radius: var(--radius);
  background: var(--hero-background);
  color: var(--hero-text);
  font-size: 1.2rem;
}

.hero h1 {
  max-width: 18ch;
  margin-top: 0;
  font-size: clamp(2.2rem, 6vw, 3.5rem);
}

.hero p {
  max-width: 34rem;
}`, variant: { name: 'centred hero', when: (n) => n.props.layout === 'centred', css: `/* Hero, centred */
.hero-centred {
  text-align: center;
}

.hero-centred h1,
.hero-centred p,
.hero-centred img {
  margin-left: auto;
  margin-right: auto;
}` } },
  { name: 'row', types: ['row', 'column'], css: `/* Layout: Row (side by side, all the same width) */
.row {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 1.5rem 2rem;
  margin: 2rem 0;
}

.row > * {
  margin: 0;
}

.row > .button {
  justify-self: start;
}

.column > :first-child {
  margin-top: 0;
}

/* On a small screen, stack them instead */
@media (max-width: 34rem) {
  .row {
    grid-auto-flow: row;
  }
}`, variant: { name: 'middle row', when: (n) => n.props.align === 'middle', css: `/* Row, middles lined up */
.row-middle {
  align-items: center;
}` } },
  { name: 'card row', types: ['cards', 'card'], css: `/* Component: Card row (as many cards side by side as fit) */
.card-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 1.5rem;
  margin: 2rem 0;
}

.card {
  padding: var(--card-padding);
  border: var(--card-border);
  border-radius: var(--radius);
  background: var(--card-background);
}` },
  { name: 'text section', types: ['section'], css: `/* Component: Text section */
.text-section {
  max-width: 42rem;
  margin: 2.5rem 0;
}` },
  { name: 'gallery', types: ['gallery'], css: `/* Component: Gallery */
.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
  margin: 2rem 0;
}

.gallery img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}` },
  { name: 'table', types: ['table'], css: `/* Component: Table */
.table-wrap {
  overflow-x: auto;
  margin: 2rem 0;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th,
.data-table td {
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--line);
  text-align: left;
}

.data-table th {
  background: var(--soft);
  font-weight: 700;
}` },
  { name: 'form', types: ['form'], when: (n) => !n.props.google?.page, css: `/* Component: Form */
.site-form {
  display: grid;
  gap: 1rem;
  max-width: 32rem;
  margin: 2rem 0;
}

.site-form label {
  display: grid;
  gap: 0.35rem;
  font-weight: 600;
}

.site-form input,
.site-form select,
.site-form textarea {
  font: inherit;
  padding: 0.55rem 0.7rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--background);
  color: var(--text);
}

.site-form button {
  justify-self: start;
  border: 0;
  font: inherit;
  cursor: pointer;
}` },
  { name: 'footer', types: ['footer'], css: `/* Component: Footer */
.site-footer {
  margin-top: 3rem;
  padding: 1rem 0;
  border-top: 1px solid var(--line);
}` },
  { name: 'app', types: ['app'], css: `/* Component: App */
.app-frame {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  margin: 1.5rem 0;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--soft);
}`, variant: { name: 'wide app', when: (n, p) => appBySlug(p, n.props.app)?.device === 'wide', css: `/* App, widescreen */
.app-frame-wide {
  aspect-ratio: 5 / 3;
}` } },
  // Only when an app straight on the page asks for it, so other sites' CSS is as it was
  { name: 'app box', types: ['app'], when: (n, p) => boxed(p).has(n) || opensFull(n, p), css: `/* App with a size of its own on the page */
.app-part {
  margin: 1.5rem 0;
}

.app-part .app-frame {
  box-sizing: border-box;
  margin-top: 0;
  margin-bottom: 0;
}` },
  { name: 'wide on the page', types: ['app'], when: (n, p) => boxed(p).has(n) && appSizeOf(n) === 'wide', css: `/* App, wide: past the text, as far as 90rem */
.app-part-wide {
  margin-left: calc(50% - min(50vw - 1.5rem, 45rem));
  margin-right: calc(50% - min(50vw - 1.5rem, 45rem));
}

.app-part-wide .app-frame {
  max-width: none;
  max-height: calc(100svh - 6rem);
}` },
  { name: 'whole page app', types: ['app'], when: (n, p) => boxed(p).has(n) && appSizeOf(n) === 'whole', css: `/* App, whole page: edge to edge, and as tall as the window under the navbar */
.app-part-whole {
  margin-left: calc(50% - 50vw + 0.75rem);
  margin-right: calc(50% - 50vw + 0.75rem);
}

.app-part-whole .app-frame {
  max-width: none;
  height: calc(100svh - 7rem);
  aspect-ratio: auto;
}` },
  { name: 'kept in view', types: ['app'], when: (n, p) => boxed(p).has(n) && keepsInView(n), css: `/* App kept at the top while the page scrolls under it (not on a short screen, where it would hide the page) */
@media (min-height: 500px) {
  .app-part-keep {
    position: sticky;
    top: 0;
    z-index: 1;
    padding-bottom: 0.5rem;
    background: var(--background);
  }

  .app-part-keep .app-frame {
    max-height: 60svh;
  }
}` },
  { name: 'phone app', types: ['app'], when: (n, p) => appBySlug(p, n.props.app)?.device === 'phone', css: `/* App, phone */
.app-frame-phone {
  max-width: 25rem;
  aspect-ratio: 390 / 700;
  margin-left: auto;
  margin-right: auto;
}` },
  // !important where your own CSS could otherwise leave part of the page showing
  { name: 'full screen', types: ['app', 'section'], when: (n, p) => opensFull(n, p), css: `/* Full screen: a button that makes a part fill the window (js/full-screen.js) */
.full-screen-button {
  display: block;
  margin: 0 0 0.5rem auto;
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--background);
  color: var(--text);
  font: inherit;
  font-size: 0.95rem;
  cursor: pointer;
}

.full-screen-button[hidden],
.fills-screen .can-fill > .full-screen-button {
  display: none;
}

.text-section > .full-screen-button {
  float: right;
  margin: 0 0 0.5rem 1rem;
}

/* The part that fills the window */
.fills-screen {
  position: fixed !important;
  inset: 0 !important;
  z-index: 10 !important;
  box-sizing: border-box !important;
  width: auto !important;
  max-width: none !important;
  height: auto !important;
  max-height: none !important;
  margin: 0 !important;
  padding: 3.5rem 2rem 1rem !important;
  overflow: auto !important;
  overscroll-behavior: contain;
  transform: none !important;
  columns: var(--columns, auto);
  column-gap: 3rem;
  background: var(--background);
}

.fills-screen > * {
  break-inside: avoid;
}

.fills-screen > :not(.full-screen-button, .app-part, .app-frame) {
  zoom: var(--words, 1);
}

/* An app inside it leaves room for the words */
.fills-screen .app-frame {
  max-height: 60svh;
}

.fills-screen > .full-screen-button {
  position: absolute;
  top: 0.5rem;
  right: 1rem;
  margin: 0;
}

.fills-screen > .full-screen-button + * {
  margin-top: 0;
}

/* The page behind it, and anything the part is inside */
.has-full-screen {
  overflow: hidden;
}

.has-full-screen [inert] {
  visibility: hidden;
}

.holds-full-screen {
  transform: none !important;
  translate: none !important;
  rotate: none !important;
  scale: none !important;
  perspective: none !important;
  filter: none !important;
  backdrop-filter: none !important;
  opacity: 1 !important;
  contain: none !important;
  container-type: normal !important;
  will-change: auto !important;
  animation: none !important;
  transition: none !important;
}

/* An app gets all the room, and grows to fit it */
.app-part.fills-screen {
  display: flex !important;
  flex-direction: column;
  padding: 3.5rem 0 0 !important;
}

.app-part.fills-screen .app-frame {
  flex: 1;
  width: 100% !important;
  max-width: none !important;
  height: auto !important;
  min-height: 0 !important;
  max-height: none !important;
  aspect-ratio: auto !important;
  border: 0;
  border-radius: 0;
}

.turn-hint {
  display: none;
}

@media (max-width: 40rem) and (orientation: portrait) {
  .fills-screen > .turn-hint {
    display: block;
    position: absolute;
    top: 0.75rem;
    left: 1rem;
    max-width: 50%;
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.3;
  }
}` },
];

// The app parts that get a box round them: straight on a built page, with a size or kept in view
const boxed = (project) => new Set((project?.pages || []).flatMap((p) => (isWritten(p) ? [] : p.children.filter((n) => hasBox(n, project)))));

// The buttons in a class with One chosen, drawn as choices
const chosenSets = (project) => [...new Set((project?.pages || []).flatMap(chosenClasses))];
const chosenCss = (name) => `/* One chosen: buttons with class ${name} are outlined, and the chosen one is filled in with a tick */
button.${name} {
  position: relative;
  padding: 0.6rem 1.7rem;
  border: 2px solid var(--button-background);
  background: var(--background);
  color: var(--text);
}

button.${name}.chosen {
  background: var(--button-background);
  color: var(--button-text);
}

button.${name}.chosen::before {
  content: "✓";
  position: absolute;
  left: 0.5rem;
}`;

// Which sections a project uses, and how many things use each: Map(name -> count)
export function cssInUse(project) {
  const nodes = everything(project), out = new Map();
  for (const s of SECTIONS) {
    const used = nodes.filter((n) => s.types.includes(n.type) && (!s.when || s.when(n, project))), varied = s.variant ? used.filter((n) => s.variant.when(n, project)) : [];
    if (used.length) out.set(s.name, used.length);
    if (varied.length) out.set(s.variant.name, varied.length);
  }
  const chosen = (project?.pages || []).flatMap((p) => (p.behaviours || []).filter((b) => b.id === 'oneChosen').flatMap((b) => membersOf(p, b))).length;
  if (chosen) out.set('One chosen', chosen);
  for (const c of project?.components || []) {
    if (!componentCss(c)) continue;
    const used = nodes.filter((n) => n.props?.component === c.id).length;
    if (used) out.set('.' + c.className, used);
  }
  return out;
}
// What a change did to style.css, in words: rules arrive with the first thing that needs them, and are shared after that
export function cssNews(before, after) {
  const list = (names) => names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0];
  const came = [...after.keys()].filter((k) => !before.has(k)), went = [...before.keys()].filter((k) => !after.has(k));
  const shared = [...after.keys()].filter((k) => before.has(k) && after.get(k) > before.get(k));
  return [came.length && `Added the ${list(came)} rules to style.css.`, went.length && `Took the ${list(went)} rules out of style.css: nothing uses them now.`,
    shared.length && !came.length && !went.length && `No new CSS: it shares the ${list(shared)} rules.`].filter(Boolean).join(' ');
}

// Lines of { text, types } (types: what in the outline that line styles; empty for the theme and whole-page rules).
const fitCss = (a) => `/* App, only as tall as it needs: ${String(a.name).replace(/\*\//g, '').replace(/\s+/g, ' ')} */
.${fitClass(a)} {
  aspect-ratio: ${a.fit[0]} / ${a.fit[1]};
}`;

export function siteCss(project, { preview = false, paused = false } = {}) {
  const nodes = everything(project);
  const lines = [];
  const put = (css, types = []) => { if (lines.length) lines.push({ text: '', types: [] }); css.split('\n').forEach((text) => lines.push({ text, types })); };
  put(theme(project.look)); put(BASE);
  for (const s of SECTIONS) {
    const used = nodes.filter((n) => s.types.includes(n.type) && (!s.when || s.when(n, project)));
    if (used.length) put(s.css, s.types);
    if (s.variant && used.some((n) => s.variant.when(n, project))) put(s.variant.css, s.types);
  }
  for (const name of chosenSets(project)) put(chosenCss(name), ['actionButton']);
  // Each fitted app on the site has its own shape, after the App rules it takes over from
  for (const a of project.apps || []) {
    if (a.fit && nodes.some((n) => n.type === 'app' && n.props.app === a.slug)) put(fitCss(a), ['app']);
  }
  for (const c of project?.components || []) {
    const css = componentCss(c);
    if (css && nodes.some((n) => n.props?.component === c.id)) put(css, [c.baseType]);
  }
  if (includeCss(project.customCss, {preview, paused})) {
    lines.push({ text: '', types: [] });
    project.customCss.split('\n').forEach((text, i) => lines.push({ text, types: [], custom: i + 1 }));
  }
  return lines;
}

export const linesToText = (lines) => lines.map((l) => l.text).join('\n') + '\n';

// Everything in the exported website that's text: [{ name, text }]
export function siteFiles(project) {
  const behaviour = blockedBehaviour(project);
  if (behaviour) throw new Error(behaviour.page.name + ': ' + behaviour.message);
  const issue = blockedCss(project);
  if (issue) throw new Error('Your CSS, line ' + issue.line + ': ' + issue.message);
  const pictures = [...allPictures(project)].filter((id) => Object.hasOwn(PICTURES, id));
  return [
    ...project.pages.map((p) => ({ name: p.file, text: linesToText(pageHtml(p, project).lines) })),
    { name: 'css/style.css', text: linesToText(siteCss(project)) },
    ...project.pages.filter(hasScript).map(p => ({ name: behaviourPath(p), text: behaviourScript(project,p) })),
    ...(project.pages.some((p) => usesValues(p, project)) ? [{ name: valuesPath(project), text: valuesScript(project) }] : []),
    ...(project.pages.some(usesOneChosen) ? [{ name: oneChosenPath(project), text: oneChosenScript(project) }] : []),
    ...(project.pages.some((p) => usesFullScreen(p, project)) ? [{ name: fullScreenPath(project), text: fullScreenScript() }] : []),
    ...[...pictures].map((id) => ({ name: pictureFile(id), text: PICTURES[id].svg })),
  ];
}
// Pages with a Custom HTML block that had to be put right, for Export's message
export const pagesWithFixes = (project) => project.pages.filter((p) => !isWritten(p) && [...walk(p)].some((f) => f.node.type === 'html' && contain(f.node.props.html).changed));
// Uploaded pictures used on any built or written page, for export
export function usedUploads(project) {
  const used = allPictures(project);
  return (project.uploads || []).filter((u) => used.has(uploadId(u.file)));
}
// Pages that currently use an uploaded picture (by filename)
export function pagesUsingUpload(project, file) {
  const id = `upload:${file}`;
  return project.pages.filter((p) => picturesOn(p, project.uploads).has(id));
}
// Embedded App Builder apps used on any built page, for export
export function usedApps(project) {
  const used = new Set(everything(project).filter((n) => n.type === 'app' && n.props.app).map((n) => n.props.app));
  return (project.apps || []).filter((a) => used.has(a.slug));
}
// Pages that currently use an embedded App Builder app (by slug)
export function pagesUsingApp(project, slug) {
  return project.pages.filter((p) => pageNodes(p, project.uploads, project.components).some((n) => n.type === 'app' && n.props.app === slug));
}
// Saved components that have an uploaded picture (`upload:<file>`) or an app (its slug) in them, so it isn't taken from under them
export function componentsUsing(project, { picture, app, sound }) {
  const uses = (n) => [n, ...(n.type === 'html' ? usedIn(n.props.html, project.uploads, project.components) : [])].some((x) => (picture && picturesOf(x, project.uploads).includes(picture)) || (sound && soundsOf(x, project.sounds).includes(sound)) || (app && x.type === 'app' && x.props.app === app)) || (n.children || []).some(uses);
  return (project.components || []).filter((c) => uses(c.template));
}
// Web picture URLs used anywhere on built or typed pages (for export notes and shared-view opt-in)
export function usedWebPictures(project) {
  const urls = new Set();
  const addUrl = (src) => { const p = parseWebImageUrl(src); if (p.ok) urls.add(p.url); };
  const fromHtml = (html) => { for (const t of tagsIn(html || '')) if (t.name === 'img') addUrl(t.attrs.src); };
  for (const p of project?.pages || []) {
    if (isWritten(p)) fromHtml(p.html);
    else for (const { node } of walk(p)) {
      if (node.type === 'image' && isWebPicture(node.props?.picture)) addUrl(webPictureUrl(node.props.picture));
      else if (node.type === 'html') fromHtml(node.props?.html);
    }
  }
  return [...urls];
}
export const zipName = (project) => `${slug(project.name) || 'my-site'}-website.zip`;
