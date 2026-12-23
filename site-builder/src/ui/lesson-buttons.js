// In a lesson's words, **bold** that is exactly what a button here says is drawn like that button, so it's quick to spot on the
// screen. A part's name (Heading, Hero) has its icon but no button around it: the lesson may mean its row in the outline. The lesson needs nothing special, and the website shows it bold. Anything else in bold (a page's name) stays bold.
import { h } from './dom.js';
import { icon } from './icons.js';
import { LAYOUTS, TYPES } from '../core/types.js';

const PARTS = Object.fromEntries([...Object.entries(TYPES).filter(([, t]) => t.group).map(([k, t]) => [t.label, () => icon(k)]), ...Object.entries(LAYOUTS).map(([k, l]) => [l.label, () => icon('row', k)])]);
const PLAIN = new Set(['Outline', 'Code', 'Preview', 'Back to editing', 'Full screen', 'Outlines', 'Boxes', 'Style', 'This page', 'Whole site', 'File', 'New', 'Open', 'Options', 'Templates', 'Save', 'Undo', 'Redo', 'Share', 'Export website',
  'Copy', 'Delete', '↑', '↓', '←', '→', 'Choose image…', 'Choose sound…', 'Start with an example', 'Write the HTML']);
export function buttonLook(words) {
  const part = Object.hasOwn(PARTS, words) && PARTS[words];
  if (part) return h('strong', { class: 'like-part' }, part(), words); // the Add button and its row in the outline share this icon, and the words say which
  if (words === '+ Page') return h('strong', { class: 'like-button new' }, words);
  return PLAIN.has(words) || /^Level [1-6]$/.test(words) ? h('strong', { class: 'like-button' }, words) : null;
}
