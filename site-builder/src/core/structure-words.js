// The words for a page's structure (structure.js): what each thing is called, and what to say about one that was left open.
const NAMES = { h1: 'Heading', h2: 'Heading', h3: 'Heading', h4: 'Heading', h5: 'Heading', h6: 'Heading', p: 'Paragraph', img: 'Image', ul: 'List', ol: 'Numbered list', li: 'List item', a: 'Link', button: 'Button',
  section: 'Section', article: 'Article', header: 'Header', footer: 'Footer', main: 'Main part', nav: 'Menu', aside: 'Aside', figure: 'Figure', figcaption: 'Caption', table: 'Table', caption: 'Caption', tr: 'Row', td: 'Cell', th: 'Heading cell',
  thead: 'Table head', tbody: 'Table body', tfoot: 'Table foot', strong: 'Strong', b: 'Bold', em: 'Emphasis', i: 'Italic', blockquote: 'Quote', hr: 'Line', form: 'Form', input: 'Input', label: 'Label', svg: 'Drawing', style: 'Style', script: 'Script', title: 'Title' };
export const nameOf = (node) => NAMES[node.tag] || `<${node.tag}>`;
// As in style.css: div.card
export const tagOf = (node) => node.tag + (node.attrs.class || '').split(/\s+/).filter(Boolean).slice(0, 2).map((c) => '.' + c).join('');
export function wordsOf(node) {
  const n = node.children.filter((c) => c.tag === 'li').length;
  return node.tag === 'img' ? node.attrs.alt || '' : node.tag === 'ul' || node.tag === 'ol' ? `${n} item${n === 1 ? '' : 's'}` : node.words;
}

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], count = (n) => COUNT[n] || String(n);
// In a sentence: "this heading", but "this <b>", as "this bold" isn't English
const PLAIN = ['b', 'i', 'em', 'strong', 'main'];
export const inText = (node) => (NAMES[node.tag] && !PLAIN.includes(node.tag) ? NAMES[node.tag].toLowerCase() : `<${node.tag}>`), many = (node) => inText(node) + 's';
const MOST = 8;
// What to say where something was left open, or null when nothing ended up in the wrong place:
//   { what, so, lines: [{ line, label }], more, from }   what + so: one sentence. lines: the code it's about. more: how many
//   lines were left out. from: which of the node's children the mistake may have caught, up to the last
export function noteOf(node) {
  const u = node.unclosed;
  if (!u || (!u.holds.length && !u.copies)) return null;
  if (!u.among) {
    const lines = [{ line: u.line, label: `no </${node.tag}>` }], what = `This ${inText(node)} isn’t closed,`;
    if (!u.holds.length) return { what, so: ' so the browser repeats it on what comes after.', lines, more: 0, from: node.children.length };
    return { what, so: ' so everything in this box is inside it.', lines, more: 0, from: node.children.indexOf(u.holds[0]) };
  }
  const { opened, closed } = u.among, missing = opened.length - closed.length, two = opened.length === 2;
  const all = [...opened.map((line) => ({ line, label: 'opened' })), ...closed.map((line) => ({ line, label: 'closed' }))].sort((a, b) => a.line - b.line);
  all.findLast((l) => l.label === 'closed').label = `only ${count(closed.length)} ${closed.length === 1 ? 'is' : 'are'} closed`;
  const kept = all.length > MOST ? [...all.slice(0, MOST - 1), all.at(-1)] : all, holds = (n) => n.tag === node.tag || n.children.some(holds);
  return { what: missing === 1 ? `One of these ${count(opened.length)} ${many(node)} isn’t closed,` : `${count(missing)[0].toUpperCase()}${count(missing).slice(1)} of these ${count(opened.length)} ${many(node)} aren’t closed,`,
    so: two ? ' so the second one is inside the first.' : ' so some things are inside the wrong one.', lines: kept, more: all.length - kept.length, from: node.children.findIndex(holds) };
}
