// Where a step's numbered parts are done, for the ring (ui/guide.js). The lesson says all of it; nothing here is worked out:
//   guide:
//     - { part: 1, page: built, at: + Page, until: made }
//     - { part: 1, page: built, at: [Page name, This page], until: named }
//     - { part: 2, page: built, at: Add, until: [{ has: img }, { has: ul }] }
//     - { part: 3, page: built, at: [Level, Outline rows], until: [{ has: h1 }] }
// The one they're on is the first whose `until` isn't so yet.   part: which numbered part of the step to light.
// page: the kind of page it's about, typed or built.   until: made (there is one), named (it has a name of its own, not Page 2), or a check's words without `say`
// (lesson-checks.js).   at: a place, by name, or a few to try in order: the first one that's on the screen is ringed.
// Point to where to go, not the answer: all the Add buttons, not the one that comes next.
import { readRules } from './lesson-checks.js';

// Only what a lesson has needed so far. Add a place when one needs it
export const PLACES = {
  '+ Page': '[data-do=add-page]',
  'Page name': '.props [name=page-name]',
  'This page': '.which [data-settings=page]',
  Add: '.add .tiles', // the elements, all of them
  Level: '.props .field:has([name=level])',
  'Outline rows': '.tree',
};
export function readGuide(raw) {
  if (!raw) return null;
  const wrong = (what) => { throw new Error(`This lesson has a guide Site Builder can’t read: ${what}.`); };
  if (!Array.isArray(raw) || !raw.length) wrong('it’s a list, with a line for each place');
  return raw.map((g) => {
    const odd = Object.keys(g || {}).find((k) => !['part', 'page', 'at', 'until'].includes(k)), at = [].concat(g?.at ?? []), none = at.find((name) => !Object.hasOwn(PLACES, name));
    if (odd) wrong(`it doesn’t know “${odd}”`);
    if (!(g?.part > 0)) wrong('each line says which part it’s for');
    if (!['typed', 'built'].includes(g?.page)) wrong('page is typed or built');
    if (!at.length) wrong('each line says at');
    if (none !== undefined) wrong(`there’s no place called “${none}”`);
    if (!g.until) wrong('each line says until');
    return { part: g.part, page: g.page, at, until: ['made', 'named'].includes(g.until) ? g.until : { page: g.page, needs: readRules(g.until, wrong, false) } };
  });
}
