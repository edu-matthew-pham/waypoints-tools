// What a page can be made of (data). Each type is one HTML element, or a component: basic elements grouped in one
// element with a class. No DOM here.
//
//   label     its name in the outline and the Add menu
//   about     one plain sentence for the properties panel
//   group     'element', 'component' or 'layout' in the Add menu; none = only added inside its parent (a card, a list item)
//   component the name in its code comment ("Component: Hero")
//   holds     the types it can contain (missing = it contains nothing)
//   fields    what the properties panel edits: { name, label, kind: text | long | choice | tick ('yes' or '') | picture | link | anchor }
//   start()   a new one's props and children

//   flow      'inline' if it sits in the line with its neighbours (everything else is a block, on its own line)

import { PICTURES } from './pictures.js';
import { RICH, plainWords } from './markdown.js';

const BASIC = ['heading', 'paragraph', 'image', 'list', 'link', 'button', 'actionButton', 'details', 'html'];
const WITH_ROWS = [...BASIC, 'row', 'container', 'app'];

// A button that makes it fill the window (full-screen.js). Missing until someone ticks it
const FILL = { name: 'fill', label: 'Let visitors open it full screen', kind: 'tick' };

export const TYPES = {
  heading: {
    label: 'Heading', group: 'element', about: 'A title. Level 1 is the page’s main heading; level 2 starts a section, and level 3 is inside a section.',
    fields: [{ name: 'text', label: 'Text', kind: 'text' }, { name: 'level', label: 'Level', kind: 'choice', options: [['1', '1 (main heading)'], ['2', '2 (section)'], ['3', '3 (inside a section)']] }, { name: 'anchor', label: 'Name for links (id)', kind: 'anchor' }],
    start: () => ({ props: { text: 'New heading', level: '2', anchor: '' } }),
  },
  paragraph: {
    label: 'Paragraph', group: 'element', about: 'Ordinary writing.',
    fields: [{ name: 'text', label: 'Text', kind: 'long' }],
    start: () => ({ props: { text: 'Write something here.' } }),
  },
  image: {
    label: 'Image', group: 'element', about: 'A picture, kept in the images folder beside your page.',
    fields: [{ name: 'picture', label: 'Picture', kind: 'picture' }, { name: 'alt', label: 'Description (alt text)', kind: 'text', hint: 'Read aloud to people who can’t see the picture. Say what matters in it.' },
      { name: 'decorative', label: 'Just decoration (nothing to describe)', kind: 'tick' },
      { name: 'creditBy', label: 'Made by', kind: 'text', hint: 'Who took or made the picture.' },
      { name: 'creditFrom', label: 'Where it’s from', kind: 'text', hint: 'The website or collection, e.g. Openverse or Pics4Learning.' }],
    start: () => ({ props: picture('river') }),
  },
  list: {
    label: 'List', group: 'element', about: 'Bullet points, or numbered steps.', holds: ['item'],
    fields: [{ name: 'kind', label: 'Kind', kind: 'choice', options: [['bullets', 'Bullet points'], ['numbers', 'Numbers']] }],
    start: () => ({ props: { kind: 'bullets' }, children: [{ type: 'item', props: { text: 'First item' } }, { type: 'item', props: { text: 'Second item' } }] }),
  },
  item: {
    label: 'List item', about: 'One line of a list.',
    fields: [{ name: 'text', label: 'Text', kind: 'text' }],
    start: () => ({ props: { text: 'New item' } }),
  },
  link: {
    label: 'Link', group: 'element', flow: 'inline', about: 'Text that goes somewhere when it’s clicked.',
    fields: [{ name: 'text', label: 'Text', kind: 'text' }, { name: 'href', label: 'Goes to', kind: 'link' }],
    start: () => ({ props: { text: 'Find out more', href: 'https://example.com' } }),
  },
  button: {
    label: 'Button', group: 'element', flow: 'inline', about: 'A link that looks like a button. In HTML, something that takes you somewhere is a link (<a>), even when it looks like a button.',
    fields: [{ name: 'text', label: 'Text', kind: 'text' }, { name: 'href', label: 'Goes to', kind: 'link' }],
    start: () => ({ props: { text: 'Click me', href: 'https://example.com' } }),
  },
  actionButton: {
    label: 'Action button', group: 'element', flow: 'inline', about: 'A button that runs an event on this page.',
    fields: [{ name: 'text', label: 'Text', kind: 'text' }, { name: 'anchor', label: 'Name (id)', kind: 'anchor' }],
    start: () => ({ props: { text: 'Action', anchor: '' } }),
  },
  details: {
    label: 'Show more', group: 'element', about: 'A label visitors can open to see more, such as a hint or answer.',
    holds: ['paragraph', 'image', 'list', 'link'],
    fields: [{ name: 'label', label: 'Label', kind: 'text' }, { name: 'open', label: 'Start open', kind: 'tick' }],
    start: () => ({ props: { label: 'Need a hint?', open: '' }, children: [{ type: 'paragraph', props: { text: 'Write your hint here.' } }] }),
  },
  html: {
    label: 'Custom HTML', group: 'element', comment: 'Custom HTML', about: 'Type your own HTML for this spot. Scripts don’t run in the preview.',
    fields: [{ name: 'html', label: 'HTML', kind: 'html' }],
    start: () => ({ props: { html: '<details>\n  <summary>Read more</summary>\n  <p>Write your own HTML here.</p>\n</details>' } }),
  },
  navbar: {
    label: 'Navbar', group: 'component', component: 'Navbar', about: 'The menu at the top of every page you build. It fills itself in from your pages.',
    fields: [{ name: 'brand', label: 'Show the site’s name first', kind: 'tick' }],
    start: () => ({ props: { brand: 'yes' } }),
  },
  hero: {
    label: 'Hero', group: 'component', component: 'Hero', about: 'The big opening section: what the page is about and what to do first.', holds: WITH_ROWS,
    fields: [{ name: 'layout', label: 'Layout', kind: 'choice', options: [['left', 'Left'], ['centred', 'Centred']] }, { name: 'anchor', label: 'Name for links (id)', kind: 'anchor' }],
    start: () => ({ props: { layout: 'left', anchor: '' }, children: [
      { type: 'heading', props: { text: 'Say what your site is about', level: '1' } },
      { type: 'paragraph', props: { text: 'One or two sentences that make someone want to keep reading.' } },
      { type: 'button', props: { text: 'Find out more', href: 'https://example.com' } }] }),
  },
  row: {
    label: 'Row', comment: 'Layout: Row', about: 'Puts what’s in it side by side, all the same width. On a small screen they stack.', holds: [...BASIC, 'column'],
    fields: [{ name: 'align', label: 'Line up', kind: 'choice', options: [['top', 'Tops'], ['middle', 'Middles']] }, { name: 'anchor', label: 'Name for links (id)', kind: 'anchor' }],
    start: () => ({ props: { align: 'top', anchor: '' }, children: [] }),
  },
  // A plain <div>. It has no class of its own, so it changes nothing on the page until someone gives it one
  container: {
    label: 'Container', group: 'layout', comment: 'Layout: Container', about: 'A plain box that keeps things together, so you can style, show or move them as one. If it’s a topic with its own heading, use a Text section.', holds: WITH_ROWS,
    fields: [{ name: 'anchor', label: 'Name (id)', kind: 'anchor' }],
    start: () => ({ props: { anchor: '' }, children: [] }),
  },
  column: {
    label: 'Column', about: 'One part of a row. What’s in it stacks, as it does on the page.', holds: WITH_ROWS,
    fields: [],
    start: () => ({ props: {}, children: [] }),
  },
  cards: {
    label: 'Card row', group: 'component', component: 'Card row', about: 'Cards side by side. They wrap onto new lines on a small screen.', holds: ['card'],
    fields: [{ name: 'anchor', label: 'Name for links (id)', kind: 'anchor' }],
    start: () => ({ props: { anchor: '' }, children: [
      card('forest', 'First card'), card('desk', 'Second card'), card('coast', 'Third card')] }),
  },
  section: {
    label: 'Text section', group: 'component', component: 'Text section', about: 'A comfortable width for reading a heading and paragraphs.', holds: WITH_ROWS,
    fields: [{ name: 'anchor', label: 'Name for links (id)', kind: 'anchor' }, FILL],
    start: () => ({ props: { anchor: '' }, children: [
      { type: 'heading', props: { text: 'Section heading', level: '2' } },
      { type: 'paragraph', props: { text: 'Write a short paragraph here. Keep lines a comfortable width to read.' } }] }),
  },
  gallery: {
    label: 'Gallery', group: 'component', component: 'Gallery', about: 'Pictures arranged in a neat grid that adjusts to the screen.', holds: ['image'],
    fields: [{ name: 'anchor', label: 'Name for links (id)', kind: 'anchor' }],
    start: () => ({ props: { anchor: '' }, children: [
      { type: 'image', props: picture('river') },
      { type: 'image', props: picture('forest') },
      { type: 'image', props: picture('coast') }] }),
  },
  table: {
    label: 'Table', group: 'component', component: 'Table', about: 'Rows and columns of information, with a heading row at the top.',
    fields: [{ name: 'table', label: 'Columns and rows', kind: 'table' }, { name: 'anchor', label: 'Name for links (id)', kind: 'anchor' }],
    start: () => ({ props: {
      anchor: '',
      headers: ['Day', 'Activity', 'Where'],
      rows: [['Thursday', 'Bush walk', 'Back gate'], ['Friday', 'Seedlings', 'Greenhouse']],
    } }),
  },
  form: {
    label: 'Form', group: 'component', component: 'Form', about: 'Boxes for visitors to type into. Send only pretends until you choose where answers go.',
    fields: [
      { name: 'fields', label: 'Form fields', kind: 'form' },
      { name: 'submit', label: 'Button text', kind: 'text' },
      { name: 'google', label: 'Where answers go', kind: 'google' },
      { name: 'anchor', label: 'Name for links (id)', kind: 'anchor' },
    ],
    start: () => ({ props: {
      anchor: '',
      submit: 'Send',
      fields: [
        { label: 'Your name', kind: 'text' },
        { label: 'Email', kind: 'email' },
        { label: 'Message', kind: 'long' },
      ],
    } }),
  },
  card: {
    label: 'Card', about: 'A box for one idea.', holds: [...BASIC, 'container'],
    fields: [],
    start: () => card('river', 'New card'),
  },
  footer: {
    label: 'Footer', group: 'component', component: 'Footer', about: 'The end of the page: who made it, and useful links.', holds: WITH_ROWS,
    fields: [{ name: 'shared', label: 'The same footer on every page', kind: 'tick' }, { name: 'anchor', label: 'Name for links (id)', kind: 'anchor' }],
    start: () => ({ props: { shared: '', anchor: '' }, children: [{ type: 'paragraph', props: { text: 'Made by me' } }] }),
  },
  app: {
    label: 'App', group: 'component', component: 'App', about: 'An App Builder app, kept in the apps folder beside your page.',
    fields: [
      { name: 'app', label: 'App', kind: 'app' },
      { name: 'title', label: 'Title (for screen readers)', kind: 'text', hint: 'Says what this app is for visitors who can’t see it.' },
      // Both only for an app straight on the page, and both missing until someone picks them
      { name: 'size', label: 'Size on the page', kind: 'choice', options: [['', 'Normal'], ['wide', 'Wide'], ['whole', 'Whole page']] },
      { name: 'keep', label: 'Keep in view while scrolling', kind: 'tick' },
      FILL,
    ],
    start: () => ({ props: { app: '', title: '' } }),
  },
};
function picture(id) { return { picture: id, alt: PICTURES[id].alt, decorative: '', creditBy: '', creditFrom: '' }; }
function card(id, title) {
  return { type: 'card', props: {}, children: [
    { type: 'image', props: picture(id) },
    { type: 'heading', props: { text: title, level: '2' } },
    { type: 'paragraph', props: { text: 'A sentence about it.' } }] };
}

// A node in a few words, to tell one card from another: Card “Grow”
export const titleOf = (card) => card.children.find((c) => c.type === 'heading')?.props.text || '';
export function describe(node) {
  if (!node) return 'the page';
  const words = (n) => (RICH.includes(n.type) ? plainWords(n.props.text) : n.props.text) || (n.type === 'image' ? n.props.alt : '') || '';
  const inside = (n) => words(n) || (n.children || []).map((c) => (c.type === 'image' ? '' : inside(c))).find(Boolean) || '';
  const text = holds(node.type) && node.type !== 'card' ? '' : inside(node); // a whole section's name is enough
  return TYPES[node.type].label + (text ? ` “${text.length > 22 ? text.slice(0, 20).trimEnd() + '…' : text}”` : '');
}

// Ready-made rows for the Add menu: each is a row with something in it, nothing more
const column = (...children) => ({ type: 'column', props: {}, children });
export const LAYOUTS = {
  columns2: { label: '2 columns', about: 'Two empty columns side by side, to fill.', start: () => ({ props: { align: 'top' }, children: [column(), column()] }) },
  columns3: { label: '3 columns', about: 'Three empty columns side by side, to fill.', start: () => ({ props: { align: 'top' }, children: [column(), column(), column()] }) },
  pictureText: { label: 'Picture + text', about: 'A picture with a heading and writing beside it.', start: () => ({ props: { align: 'middle' }, children: [
    { type: 'image', props: picture('river') },
    column({ type: 'heading', props: { text: 'New heading', level: '2' } }, { type: 'paragraph', props: { text: 'Write something here.' } })] }) },
};

// A long line cut short for the outline, at the end of a word if there is one: "Come…"
export function brief(text, max = 10) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max + 2) return s;
  const cut = s.slice(0, max + 1), space = cut.lastIndexOf(' ');
  return (space > 2 ? cut.slice(0, space) : s.slice(0, max)).replace(/[\s,.;:!?–-]+$/, '') + '…';
}

export const PAGE_HOLDS = [...BASIC, 'navbar', 'hero', 'section', 'cards', 'gallery', 'table', 'form', 'footer', 'app', 'row', 'container']; // (the order the + menu lists them)
export const holds = (type) => (type === 'page' ? PAGE_HOLDS : TYPES[type]?.holds);

// '' if `child` can go straight inside `parent`, or the reason it can't, in plain words.
export function whyNot(parent, child) {
  if (holds(parent)?.includes(child)) return '';
  const c = TYPES[child].label.toLowerCase();
  if (child === 'item') return 'A list item only goes in a list.';
  if (child === 'card') return 'A card only goes in a card row.';
  if (child === 'column') return 'A column only goes in a row.';
  if (child === 'row' && parent === 'card') return 'A card is too narrow to split into a row.';
  if (['row', 'container'].includes(child) && parent === 'row') return 'Put it in a column of the row.';
  if (child === 'app' && parent === 'card') return 'A card is too narrow for an app.';
  if (TYPES[child].group === 'component') return `A ${c} is a whole section, so it goes straight on the page.`;
  if (parent === 'cards') return `A card row only holds cards. Put the ${c} inside a card.`;
  if (parent === 'gallery') return 'A gallery only holds images.';
  if (parent === 'details') return 'Show more only holds paragraphs, images, lists and links.';
  if (parent === 'list') return 'A list only holds list items.';
  return `A ${TYPES[parent].label.toLowerCase()} can’t have anything inside it.`;
}

// The words a new thing comes with, so typing can replace them and a lesson can tell them from a student's own
const wordsIn = (n) => [...(n.props?.text ? [n.props.text] : []), ...(n.children || []).flatMap(wordsIn)];
export const STARTING_WORDS = new Set([...Object.values(TYPES), ...Object.values(LAYOUTS)].flatMap((t) => wordsIn(t.start())));
