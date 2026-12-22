// The Outline tab of a page typed by hand: what's inside what, as the browser reads it. It's only for looking: the page is
// changed in the code. Where a mistake left something open, what it caught is in a box, with why and the lines it's about.
import { h } from './dom.js';
import { icon } from './icons.js';
import { colourHtml } from './code.js';
import { structureOf } from '../core/structure.js';
import { nameOf, noteOf, tagOf, wordsOf } from '../core/structure-words.js';
import { spotWords, spotsFor } from '../core/closing-spots.js';
import { writtenAt } from '../core/generate.js';
import { page } from '../state.js';
import { goTo, suggest } from './write.js';
import { openCode, openOutline } from './panels.js';

const ICONS = { p: 'paragraph', img: 'image', ul: 'list', ol: 'list', li: 'item', a: 'link', button: 'button', footer: 'footer', strong: 'paragraph', b: 'paragraph', em: 'paragraph', i: 'paragraph', span: 'paragraph' };
const iconFor = (tag) => (/^h[1-6]$/.test(tag) ? icon('heading') : ICONS[tag] ? icon(ICONS[tag]) : icon('column'));
const QUIET = ['br', 'wbr']; // nothing to see in an outline
const parse = (text) => new DOMParser().parseFromString(text, 'text/html');

let area, shown = null, from = 0, source = [];
export function mountTypedOutline(el) { area = el; }

// Read the page again (write.js calls this at each pause in typing, with its messages). Returns where the tags are that have
// a note here: Map(where the tag starts in the text -> how to show its note)
export function readTyped() {
  const html = page().html, is = structureOf(html, parse), notes = new Map(), key = page().id + html;
  const look = (n) => n.children.forEach((c) => { if (noteOf(c)) notes.set(c.unclosed.at, () => showNote(c.unclosed.at)); look(c); });
  look(is);
  if (key !== shown) { shown = key; from = writtenAt(page())[0]; source = html.split('\n'); draw(is); }
  return notes;
}
function showNote(at) {
  openOutline();
  const note = area.querySelector(`[data-at="${at}"]`);
  note?.scrollIntoView({ block: 'center' }); note?.focus({ preventScroll: true });
}
const toLine = (line) => { openCode('html'); goTo(line); };

function draw(is) {
  const kids = is.children.filter((c) => !QUIET.includes(c.tag));
  area.replaceChildren(h('p', { class: 'hint' }, 'What’s inside what, as the browser reads your HTML. Change it in the code.'),
    kids.length ? h('ul', { class: 'made', 'aria-label': 'Page outline' }, kids.map((c) => thing(c, is))) : h('p', {}, 'Nothing here yet. Things show up once they have a tag, like <h1>.'));
}
function thing(node, parent) {
  const words = wordsOf(node), label = node.added ? 'added by the browser' : node.copyOf ? 'repeated by the browser' : '';
  const row = [iconFor(node.tag), h('b', {}, nameOf(node)), h('span', { class: 'words' }, label ? h('small', {}, label) : null, label && words ? ' ' : null, words), h('code', {}, tagOf(node))];
  const note = noteOf(node), kids = note ? node.children.slice(0, note.from) : node.children, caught = note ? node.children.slice(note.from) : [];
  const list = (nodes) => { const some = nodes.filter((c) => !QUIET.includes(c.tag)); return some.length ? h('ul', { class: 'made' }, some.map((c) => thing(c, node))) : null; };
  return h('li', {}, node.line ? h('button', { type: 'button', class: 'thing', 'data-line': node.line, title: `Go to line ${node.line + from}`, onclick: () => toLine(node.line) }, row) : h('div', { class: 'thing' }, row),
    list(kids), note && h('div', { class: 'caught' }, h('p', { tabindex: '-1', 'data-at': node.unclosed.at }, h('strong', {}, note.what), note.so), snippet(note),
      !node.unclosed.mistyped && h('button', { type: 'button', class: 'where', 'data-do': 'where', onclick: () => ask(node, parent) }, 'Where could it go?'), list(caught)));
}
// A suggested spot, only when they ask. Nothing is typed for them: they decide, and write the tag
function ask(node, parent) {
  openCode('html'); suggest(node.unclosed.at, node.tag, spotWords(node, spotsFor(node, parent, source.join('\n')), from));
}
// The lines of code the note is about, each a way to it
function snippet({ lines, more }) {
  return h('div', { class: 'snippet' }, lines.map(({ line, label }) => h('button', { type: 'button', title: `Go to line ${line + from}`, onclick: () => toLine(line) },
    h('span', { class: 'n' }, String(line + from)), h('span', { class: 't' }, colourHtml(source[line - 1].trim())), h('em', {}, label))), more > 0 && h('p', {}, `and ${more} more line${more === 1 ? '' : 's'}`));
}
