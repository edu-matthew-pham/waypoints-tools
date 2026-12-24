// A site as text: "# Site", "# Every page" and "# Page" lines, and under a page an indented list that matches the Outline.
// Settings come before the colon and words after it: "- Button to shop.html: See the shop". The rules and the reasons are in
// plans/site-builder-design-text-plan.md. Reading it back is site-text-read.js; every template goes there and back unchanged.
//
// FORMS says how each part is written, for the writer, the reader and the prompt, so the three can't drift apart:
//   words   the setting that comes after the colon (none: a container, with things inside it)
//   says    the setting written straight after the name: Heading 2, Image river, Button to about.html
//   extra   { what's written: [setting, value] }. The usual value of each isn't written
//   how     one line for the prompt
import { COLOURS, STYLES } from './looks.js';
import { TYPES } from './types.js';
import { fileFor, isShared } from './tree.js';

export const FORMS = {
  heading: { words: 'text', says: 'level', how: 'Heading 2, id prices: Our prices' },
  paragraph: { words: 'text', how: 'Paragraph: We open every Saturday at nine.' },
  image: { words: 'alt', says: 'picture', extra: { decoration: ['decorative', 'yes'] }, how: 'Image river: What the picture shows' },
  list: { extra: { numbers: ['kind', 'numbers'] }, how: 'List, or List, numbers' },
  item: {},
  link: { words: 'text', says: 'href', how: 'Link to about.html: Who we are' },
  button: { words: 'text', says: 'href', how: 'Button to #prices: See our prices' },
  details: { words: 'label', extra: { open: ['open', 'yes'] }, how: 'Show more: Need a hint? (or Show more, open: Need a hint?)' },
  hero: { extra: { centred: ['layout', 'centred'] }, how: 'Hero, or Hero, centred' },
  cards: { how: 'Card row' },
  card: { how: 'Card' },
  row: { extra: { middles: ['align', 'middle'] }, how: 'Row, or Row, middles (lines things up by their middles)' },
  column: { how: 'Column' },
  footer: { how: 'Footer' },
  navbar: { extra: { 'site name first': ['brand', 'yes'] }, how: 'Navbar, site name first' },
};
export const hasId = (type) => TYPES[type].fields.some((f) => f.name === 'anchor');
const oneLine = (words) => String(words ?? '').replace(/\s*\n\s*/g, ' ').trim();

function lines(node, depth) {
  const form = FORMS[node.type], { props } = node, dash = '  '.repeat(depth) + '- ';
  if (!form) throw new Error(`${TYPES[node.type].label} has no text form yet.`);
  if (node.type === 'item') return [(dash + oneLine(props.text)).trimEnd()];
  const to = ['link', 'button'].includes(node.type) ? 'to ' : '';
  const head = [TYPES[node.type].label + (form.says ? ` ${to}${props[form.says]}` : ''), ...Object.entries(form.extra || {}).filter(([, [name, value]]) => props[name] === value).map(([said]) => said), ...(props.anchor ? [`id ${props.anchor}`] : [])].join(', ');
  return [dash + head + (form.words ? `: ${oneLine(props[form.words])}`.trimEnd() : ''), ...(node.children || []).flatMap((c) => lines(c, depth + 1))];
}
export function siteText(project) {
  const out = [`# Site ${project.name}`, `- style: ${STYLES[project.look.style].label}`, `- colours: ${COLOURS[project.look.colours].label}`], shared = [project.navbar, project.footer].filter(Boolean);
  if (shared.length) out.push('', '# Every page', ...shared.flatMap((n) => lines(n, 0)));
  project.pages.forEach((p, i) => {
    out.push('', `# Page ${p.name}`, `- title: ${p.title}`);
    if (i && p.file !== fileFor(project.pages.slice(0, i), p.name)) out.push(`- file: ${p.file}`);
    if (p.menu === false) out.push('- not in the menu');
    out.push(...p.children.filter((n) => !isShared(n)).flatMap((n) => lines(n, 0)));
  });
  return out.join('\n') + '\n';
}
