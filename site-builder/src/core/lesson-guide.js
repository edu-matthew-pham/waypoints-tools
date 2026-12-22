// Where a step's numbered parts are done, for the ring (ui/guide.js). The lesson says all of it; nothing here is worked out:
//   guide:
//     - { part: 1, page: built, at: + Page, until: made }
//     - { part: 1, page: built, at: [Page name, This page], until: named }
//     - { part: 2, page: built, at: Add Heading, label: Press Heading, until: [{ has: h1 }] }
//     - { part: 2, page: built, at: Heading on the page, label: Type your own words, until: [{ has: h1, own: true }] }
// The one they're on is the first whose `until` isn't so yet.   part: which numbered part of the step to light.
// page: the kind of page it's about, typed or built.   until: made (there is one), named (it has a name of its own, not Page 2), or a check's words without `say`
// (lesson-checks.js).   at: a place, by name, or a few to try in order: the first one that's on the screen is ringed.
// label: a few words beside the ring, saying what to do there.
// Be explicit: one thing at a time. Where finding the place is the thinking, leave the guide out instead of ringing a lot of things.
import { readRules } from './lesson-checks.js';
import { TYPES } from './types.js';

// Only what a lesson has needed so far. Add a place when one needs it. { tags }: on the page itself, the first of them that still
// has the words it came with, or the one being typed in
export const PLACES = {
  '+ Page': '[data-do=add-page]',
  'Page name': '.props [name=page-name]',
  'This page': '.which [data-settings=page]',
  Add: '.add .tiles', // the elements, all of them
  Level: '.props .field:has([name=level])',
  'Outline rows': '.tree',
  ...Object.fromEntries(Object.entries(TYPES).filter(([, t]) => t.group).map(([k, t]) => [`Add ${t.label}`, `.tile[data-add=${k}]:not([data-layout], [data-component])`])),
  'Heading on the page': { tags: 'h1, h2, h3' },
  'Paragraph on the page': { tags: 'p' },
  'List item on the page': { tags: 'li' },
};
export function readGuide(raw) {
  if (!raw) return null;
  const wrong = (what) => { throw new Error(`This lesson has a guide Site Builder can’t read: ${what}.`); };
  if (!Array.isArray(raw) || !raw.length) wrong('it’s a list, with a line for each place');
  return raw.map((g) => {
    const odd = Object.keys(g || {}).find((k) => !['part', 'page', 'at', 'until', 'label'].includes(k)), at = [].concat(g?.at ?? []), none = at.find((name) => !Object.hasOwn(PLACES, name));
    if (odd) wrong(`it doesn’t know “${odd}”`);
    if (!(g?.part > 0)) wrong('each line says which part it’s for');
    if (!['typed', 'built'].includes(g?.page)) wrong('page is typed or built');
    if (!at.length) wrong('each line says at');
    if (none !== undefined) wrong(`there’s no place called “${none}”`);
    if (!g.until) wrong('each line says until');
    return { part: g.part, page: g.page, at, label: String(g.label || ''), until: ['made', 'named'].includes(g.until) ? g.until : { page: g.page, needs: readRules(g.until, wrong, false) } };
  });
}
