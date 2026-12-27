// An icon and a colour for each kind of thing, used in the Add menu and the outline. The shapes differ too, so nothing
// depends on seeing the colour; the names beside them stay dark so they're easy to read.
import { h } from './dom.js';
import { TYPES } from '../core/types.js';

const KIND = { heading: 'text', paragraph: 'text', list: 'text', item: 'text', image: 'pic', link: 'go', button: 'go', actionButton: 'go', details: 'go', html: 'go', navbar: 'comp', hero: 'comp', section: 'comp', cards: 'comp', card: 'comp', gallery: 'comp', table: 'comp', form: 'comp', footer: 'comp', app: 'comp', row: 'lay', container: 'lay', column: 'lay', class: 'cls', siteValue: 'val' };
export const kindOf = (type) => KIND[type] || '';

const box = (x, y, w, hh, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="1.5"${fill ? ' fill="currentColor" stroke="none"' : ''}/>`;
const line = (...p) => `<path d="${p.join(' ')}"/>`;
// Drawn on a 20 by 14 grid. Fixed text from this file only, never anything a student typed.
const SHAPES = {
  heading: line('M6 2.5V11.5', 'M14 2.5V11.5', 'M6 7H14'),
  paragraph: line('M3 3H17', 'M3 7H17', 'M3 11H11'),
  list: line('M7 3H17', 'M7 7H17', 'M7 11H17', 'M3 3H3.6', 'M3 7H3.6', 'M3 11H3.6'),
  item: line('M7 7H17', 'M3 7H3.6'),
  image: box(2, 1.5, 16, 11) + line('M3 11L8 6L11 9L13.5 7L17 10.5'),
  link: line('M6 11L14 3', 'M8 3H14V9'),
  // raised, like a real button. The one that goes to a page has an arrow on it
  actionButton: '<path fill="currentColor" stroke="none" d="M4.8 2h10.4a3.8 3.8 0 0 1 0 7.6h-10.4a3.8 3.8 0 0 1 0 -7.6z"/><path fill="currentColor" stroke="none" fill-opacity=".45" d="M1 5.8a3.8 3.8 0 0 0 3.8 3.8h10.4a3.8 3.8 0 0 0 3.8 -3.8v2.4a3.8 3.8 0 0 1 -3.8 3.8h-10.4a3.8 3.8 0 0 1 -3.8 -3.8z"/>',
  button: '<path fill-rule="evenodd" fill="currentColor" stroke="none" d="M4.8 2h10.4a3.8 3.8 0 0 1 0 7.6h-10.4a3.8 3.8 0 0 1 0 -7.6zM10 2.5l3.3 3.3l-3.3 3.3l-1.2 -1.2l2.1 -2.1l-2.1 -2.1z"/><path fill="currentColor" stroke="none" fill-opacity=".45" d="M1 5.8a3.8 3.8 0 0 0 3.8 3.8h10.4a3.8 3.8 0 0 0 3.8 -3.8v2.4a3.8 3.8 0 0 1 -3.8 3.8h-10.4a3.8 3.8 0 0 1 -3.8 -3.8z"/>',
  details: line('M3 3L7 7L3 11Z', 'M10 4H17', 'M10 10H17'),
  html: line('M6.5 3.5L2.5 7L6.5 10.5', 'M13.5 3.5L17.5 7L13.5 10.5', 'M11.5 2.5L8.5 11.5'),
  navbar: box(1.5, 2, 17, 4.5, true) + line('M4 11H6', 'M9 11H11', 'M14 11H16'),
  hero: box(2, 1.5, 16, 7.5, true) + line('M2.5 12.3H17.5'),
  section: box(1.5, 1, 17, 12) + box(4.6, 3.4, 6.4, 2.6, true) + '<path stroke-width="1.3" d="M5.2 8.2H14.8M5.2 10.6H12.4"/>', // a container with a heading
  container: box(1.5, 1, 17, 12) + box(4.5, 3.7, 11, 2.6, true) + box(4.5, 7.8, 11, 2.6, true), // the same as App Builder's
  cards: box(1.5, 3, 4.6, 8, true) + box(7.7, 3, 4.6, 8, true) + box(13.9, 3, 4.6, 8, true),
  card: box(5, 1, 10, 12) + box(6.8, 2.8, 6.4, 4, true),
  gallery: box(2, 1.5, 7, 5) + box(11, 1.5, 7, 5) + box(2, 8, 7, 4.5) + box(11, 8, 7, 4.5),
  table: box(2, 1.5, 16, 11) + line('M2 5.5H18', 'M2 9H18', 'M8 5.5V12.5', 'M13.5 5.5V12.5'),
  form: line('M2 2.4H5', 'M2 7H5') + box(8, 1, 10.5, 3) + box(8, 5.6, 10.5, 3) + box(8, 10.6, 6, 3, true),
  footer: line('M2.5 2H17.5', 'M2.5 5H17.5') + box(2, 8, 16, 4.5, true),
  app: box(2, 1.5, 16, 11) + line('M8.5 4.8L13 7L8.5 9.2Z'),
  row: box(2, 2, 7, 10) + box(11, 2, 7, 10),
  column: box(6, 1.5, 8, 11),
  columns3: box(1.5, 2, 4.6, 10) + box(7.7, 2, 4.6, 10) + box(13.9, 2, 4.6, 10),
  class: line('M2.5 7L7 2.5H17.5V11.5H7Z') + '<circle cx="8" cy="7" r="1" fill="currentColor"/>',
  siteValue: box(3, 1, 14, 12) + '<path stroke-width="1.3" d="M6.6 4.4C9 3.6 9.4 5 10 7S11.2 10.4 13.4 9.6M13.4 4.4C11.4 4 10.8 5.6 10 7S8.6 10 6.6 9.6"/>',
  pictureText: box(1.5, 2, 8, 10, true) + line('M12.5 4H18.5', 'M12.5 7H18.5', 'M12.5 10H16'),
};
export function icon(type, shape = type) {
  const el = h('span', { class: 'icon k-' + kindOf(type), 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 20 14" width="20" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${SHAPES[shape] || SHAPES[type]}</svg>`;
  return el;
}

// Beside a target's name in Events. The kind is in words too: as a tooltip here, and in the name the row's button has for a screen reader
const WORDS = { class: 'Class', siteValue: 'Site value' };
export const kindWords = (type) => WORDS[type] || TYPES[type]?.label || '';
export function targetIcon(type) {
  if (!SHAPES[type]) return null;
  const el = icon(type); el.title = kindWords(type);
  return el;
}
