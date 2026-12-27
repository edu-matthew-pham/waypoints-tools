// Which parts and tools are offered, so a lesson can show only what it needs. Four sets, and each adds to the one before.
// Nothing made is ever hidden or removed: a site with parts above its set opens, changes, copies and exports as always. A set
// only decides what can be added new, on built pages. Typed HTML always works, whatever tags it uses.
//
// "level" is only the word in a lesson and an address (level: 2, ?level=2). On screen a set goes by its name, because Level 1 is
// already a heading's setting.
//
//   parts   what Add and the + offer: types (core/types.js) and layouts, by their keys
//   tools   what else shows: see shows()
// A new part or layout has to be put in a set: a test fails if one is forgotten (until then it's in Everything).
import { LAYOUTS, TYPES } from './types.js';

export const SETS = {
  1: { name: 'Basics', parts: ['heading', 'paragraph', 'image', 'list', 'link', 'button', 'details'], tools: [] },
  2: { name: 'Components', parts: ['navbar', 'hero', 'cards', 'section', 'gallery', 'footer', 'app'], tools: ['my-components', 'outlines'] },
  3: { name: 'Layout', parts: ['actionButton', 'table', 'form', 'row', 'container', 'columns2', 'columns3', 'pictureText'], tools: ['boxes', 'box-model', 'put-in-row', 'custom-css', 'behaviour', 'behaviours'] },
  4: { name: 'Everything', parts: ['html'], tools: ['ai', 'local-css', 'text'] },
};
export const EVERYTHING = 4;
// These only go inside one kind of thing, so they're offered wherever that thing already is: another card is a change to a card row
export const PIECES = ['item', 'card', 'column'];

// A lesson's `level`, or the address's, as a set's number. null if it isn't one.
export const readSet = (value) => (/^[1-4]$/.test(String(value ?? '').trim()) ? Number(value) : null);
const at = (set) => readSet(set) ?? EVERYTHING;

// The first set that has this part. A layout counts as itself, not as the row it's made of.
export function setOf(type, layout) {
  if (PIECES.includes(type)) return 1;
  const key = layout || type;
  return Number(Object.keys(SETS).find((n) => SETS[n].parts.includes(key)) ?? EVERYTHING);
}
export const offers = (set, type, layout) => setOf(type, layout) <= at(set);

// Is this tool shown? A saved My component also needs its own part offered: check offers(set, its baseType) too.
// text: the site as text (ui/text-view.js), at Everything, and never in a lesson or on a locked link either.
// ai: a place kept for the AI button, which isn't built. As in App Builder: only at Everything, and never in a lesson or on a
// locked link.
export function shows(set, tool, { locked = false, lesson = false } = {}) {
  if (['ai', 'text'].includes(tool) && (locked || lesson)) return false;
  const from = Object.keys(SETS).find((n) => SETS[n].tools.includes(tool));
  if (!from) throw new Error(`No set has the tool “${tool}”.`); // a spelling mistake here would hide it without a word
  return Number(from) <= at(set);
}

// ?level=2&lock=1 -> { set, locked }. set is null when the address doesn't say.
export function fromAddress(search) {
  const p = new URLSearchParams(search);
  return { set: readSet(p.get('level')), locked: p.get('lock') === '1' };
}
// Where a visit starts, and what New goes back to: the address, then the lesson, then everything
export const homeSet = (address, lessonLevel) => address?.set ?? readSet(lessonLevel) ?? EVERYTHING;

// What the switch lists, in order
export const setChoices = () => Object.entries(SETS).map(([n, s]) => ({ set: Number(n), name: s.name }));

// Every part that has to have a set, for the test
export const allParts = () => [...Object.keys(TYPES).filter((t) => !PIECES.includes(t)), ...Object.keys(LAYOUTS)];
