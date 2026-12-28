// A site as text: "# Site", "# Every page" and "# Page" lines, and under a page an indented list that matches the Outline.
// Settings come before the colon and words after it: "- Button to shop.html: See the shop". The rules and the reasons are in
// plans/site-builder-design-text-plan.md. Reading it back is site-text-read.js; every template goes there and back unchanged.
//
// FORMS says how each part is written, for the writer, the reader and the prompt, so the three can't drift apart:
// A part whose form has no `how` isn't offered to an AI: it can still be written and read. tests/ai-coverage.test.js asks for
// one for every part, or a reason why not.
//   words   the setting that comes after the colon (none: a container, with things inside it)
//   says    the setting written straight after the name: Heading 2, Image river, Button to about.html
//   extra   { what's written: [setting, value] }. The usual value of each isn't written
//   how     one line for the prompt
import { COLOURS, CORNERS, HEADINGS, STYLES } from './looks.js';
import { TYPES } from './types.js';
import { PICTURES, isUpload, isWebPicture, uploadFile, webPictureUrl } from './pictures.js';
import { fileFor, isShared } from './tree.js';
import { googleLink } from './google-form.js';
import { behaviourLine } from './behaviours.js';
import { EVENT_TEXT_NUMBER, eventsText } from './events-text.js';
import { whenText, written } from './site-values.js';

export const FORMS = {
  heading: { words: 'text', says: 'level', how: 'Heading 2, id prices: Our prices' },
  paragraph: { words: 'text', how: 'Paragraph: We open every Saturday at nine.' },
  image: { words: 'alt', says: 'picture', extra: { decoration: ['decorative', 'yes'] }, how: 'Image river: What the picture shows (Image river, decorative if there’s nothing to describe)' },
  list: { extra: { numbers: ['kind', 'numbers'] }, how: 'List, or List, numbers' },
  item: {},
  link: { words: 'text', says: 'href', how: 'Link to about.html: Who we are' },
  button: { words: 'text', says: 'href', how: 'Button to #prices: See our prices' },
  details: { words: 'label', extra: { open: ['open', 'yes'] }, how: 'Show more: Need a hint? (or Show more, open: Need a hint?)' },
  hero: { extra: { centred: ['layout', 'centred'] }, how: 'Hero, or Hero, centred' },
  cards: { how: 'Card row' },
  card: { how: 'Card' },
  row: { extra: { middles: ['align', 'middle'] }, how: 'Row, or Row, middles (lines things up by their middles)' },
  container: { how: 'Container, id meeting-place (a plain box that keeps things together so they can be styled or shown as one; the id is only needed for a link or an event)' },
  column: { how: 'Column' },
  footer: { how: 'Footer' },
  navbar: { extra: { 'site name first': ['brand', 'yes'] }, how: 'Navbar, site name first' },
  actionButton: { words: 'text', how: 'Action button, id menu-button: Show the menu (runs an event; a plain Button only goes to a link)' },
  section: { extra: { 'full screen': ['fill', 'yes'] }, how: 'Text section, or Text section, full screen (a comfortable width for reading, with things inside it; it can have an id, such as Text section, id menu; full screen adds a button that makes it fill the window)' },
  gallery: { how: 'Gallery (a grid of pictures: its Image lines go inside it)' },
  app: { words: 'title', says: 'app', extra: { wide: ['size', 'wide'], 'whole page': ['size', 'whole'], 'keep in view': ['keep', 'yes'], 'full screen': ['fill', 'yes'] } },
  table: { how: 'Table (then its rows on the lines below, two spaces in, the headings first: | Day | Activity |)' }, // up to 12 columns, 50 rows
  form: { words: 'submit', how: 'Form: Send (the words are its button; then its boxes on the lines below, two spaces in, each like - Short text: Your name)' },
  html: {},               // and its HTML
};
export const FORM_BOXES = { text: 'Short text', email: 'Email', long: 'Long text', number: 'Number', choice: 'Choices' };
// Changes on top of the look: what's written, and what it's called in project.look.own
export const OWN_LOOK = { background: 'background', 'main colour': 'primary', 'accent colour': 'accent', corners: 'corners', headings: 'headings' };
export const OWN_NAMES = { corners: CORNERS, headings: HEADINGS };
export const hasId = (type) => TYPES[type].fields.some((f) => f.name === 'anchor');
export const oneLine = (words) => String(words ?? '').replace(/\s*\n\s*/g, ' ').trim();

export function cssLines(key, source, depth = 0) {
  const prefix = '  '.repeat(depth);
  return [prefix + key + ':', ...source.replace(/\r\n?/g, '\n').split('\n').map(line => prefix + '  ' + line)];
}
const cell = (v) => String(v ?? '').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, '\\n').trim();
const tableRow = (cells) => `| ${cells.map(cell).join(' | ')} |`;
const pictureSays = (id) => (isUpload(id) ? uploadFile(id) : isWebPicture(id) ? webPictureUrl(id) : id);
const KEPT = ['anchor', 'classes', 'inlineCss', 'component', 'creditBy', 'creditFrom', 'shared', 'text', 'headers', 'rows', 'fields', 'google', 'html', 'showWhen'];

// One part without what's inside it: its own line, then the lines that belong to it. `inside`: it's in another part
export function partLines(node, project, depth = 0, inside = depth > 0) {
  const form = FORMS[node.type], { props } = node, dash = '  '.repeat(depth) + '- ', under = '  '.repeat(depth + 1);
  if (!form) throw new Error(`${TYPES[node.type].label} has no text form yet.`);
  // Anything this can't write has to stop it, so a new setting can't be lost without a word
  const allowed = new Set([form.words, form.says, ...Object.values(form.extra || {}).map(([key]) => key), ...KEPT]);
  const defaults = TYPES[node.type].start().props;
  for (const [key, value] of Object.entries(props)) if (!allowed.has(key) && value !== defaults[key]) throw new Error(TYPES[node.type].label + ' has an unsupported setting: ' + key + '. Save the project instead.');
  if (node.type === 'image' && !Object.hasOwn(PICTURES, props.picture) && !isUpload(props.picture) && !isWebPicture(props.picture)) throw new Error('This picture has no text form. Save the project instead.');
  const made = props.component && project?.components?.find((c) => c.id === props.component);
  const meta = [
    ...(props.classes?.length ? [under + '@classes: ' + props.classes.join(' ')] : []),
    ...(props.showWhen ? [`${under}@show when: ${whenText(props.showWhen)}`] : []),
    ...(props.creditBy ? [`${under}@made-by: ${oneLine(props.creditBy)}`] : []),
    ...(props.creditFrom ? [`${under}@from: ${oneLine(props.creditFrom)}`] : []),
    ...(typeof props.inlineCss === 'string' ? cssLines('@inline-css', props.inlineCss, depth + 1) : []),
    ...(node.type === 'table' ? [props.headers, ...props.rows].map((r) => under + tableRow(r)) : []),
    ...(props.google ? [`${under}@answers go to: ${googleLink(props)}`] : []),
    ...(node.type === 'form' ? props.fields.flatMap((f) => [`${under}- ${FORM_BOXES[f.kind]}: ${oneLine(f.label)}`.trimEnd(), ...(f.from ? [`${under}  @filled in by: ${f.from.app}.${f.from.message}`] : []), ...(f.options || []).map((o) => `${under}  - ${oneLine(o)}`)]) : []),
  ];
  if (node.type === 'item') return [(dash + oneLine(props.text)).trimEnd(), ...meta];
  if (node.type === 'html') return cssLines('- ' + TYPES.html.label, props.html, depth); // it makes no element of its own, so it has no classes
  const says = node.type === 'image' ? pictureSays(props.picture) : form.says && String(props[form.says] ?? '').trim(), to = form.says === 'href' ? 'to ' : '';
  // How big an app is only counts straight on the page
  const extras = Object.entries(form.extra || {}).filter(([, [name, value]]) => props[name] === value && !(inside && ['size', 'keep'].includes(name))).map(([said]) => said);
  const head = [TYPES[node.type].label + (says ? ` ${to}${says}` : to ? ` ${to}""` : ''), ...extras, ...(made ? [`component ${made.className}`] : []), ...(props.anchor ? [`id ${props.anchor}`] : [])].join(', ');
  return [dash + head + (form.words && !(node.type === 'app' && !oneLine(props.title)) ? `: ${oneLine(props[form.words])}`.trimEnd() : ''), ...meta];
}
// Every line, with the part and page it belongs to
export function siteTextLines(project) {
  const out = [], put = (texts, page = null, node = null) => texts.forEach((text) => out.push({ text, page, node }));
  const parts = (n, page, depth) => { put(partLines(n, project, depth), page, n.id); (n.children || []).forEach((c) => parts(c, page, depth + 1)); };
  const events = project.pages.map((p) => (p.events?.length ? eventsText(project, p) : [])), own = project.look.own || {};
  put([`# Site ${project.name}`, ...(events.some((e) => e.length) ? [`- event text: ${EVENT_TEXT_NUMBER}`] : []), `- style: ${STYLES[project.look.style].label}`, `- colours: ${COLOURS[project.look.colours].label}`]);
  for (const [said, name] of Object.entries(OWN_LOOK)) if (own[name]) put([`- ${said}: ${OWN_NAMES[name]?.[own[name]][0] ?? own[name]}`]);
  for (const v of project.values || []) put([`- value ${v.name} = ${written(v.start)}${v.keep ? ' (remembered)' : ''}`]);
  if (typeof project.customCss === 'string') put(cssLines('- css', project.customCss));
  const shared = [project.navbar, project.footer].filter(Boolean);
  if (shared.length) { put(['', '# Every page']); shared.forEach((n) => parts(n, null, 0)); }
  project.pages.forEach((p, i) => {
    put([''], project.pages[i - 1]?.id); put([`# Page ${p.name}`, `- title: ${p.title}`], p.id);
    if (i && p.file !== fileFor(project.pages.slice(0, i), p.name)) put([`- file: ${p.file}`], p.id);
    if (p.menu === false) put(['- not in the menu'], p.id);
    put((p.behaviours || []).map(behaviourLine), p.id);
    if (typeof p.customCss === 'string') put(cssLines('- css', p.customCss), p.id);
    if (typeof p.html === 'string') return put(cssLines('- html', p.html), p.id);
    p.children.filter((n) => !isShared(n)).forEach((n) => parts(n, p.id, 0));
    put(events[i], p.id);
  });
  return out;
}
export const siteText = (project) => siteTextLines(project).map((l) => l.text).join('\n') + '\n';
