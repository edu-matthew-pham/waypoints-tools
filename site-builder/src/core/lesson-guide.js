// Where a guided step points: one place for each numbered part, in order. Where to go, never the answer. In a lesson:
//   tool:
//     name: site-builder
//     guide:
//       - { page: built, at: "+ Page" }
//       - { page: built, at: Add, until: [{ has: img }, { has: ul }] }
//       - { page: built, at: Level, until: [{ has: h1 }] }
// page: which kind of page it's done on, typed or built, as in a check. On another page, the ring shows the way back.
// at: the place, by the name it has on the screen (PLACES). until: when this part is over, in a check's words (lesson-checks.js),
// without `say`. Without it: + Page is over once there's a built page, List once it's picked, Outline and Code once they've been
// open long enough to look, and anything else when the whole step is done.
import { readRules } from './lesson-checks.js';

// find: the thing itself. tab: the left tab it's on. pick: what must be picked for it to be there. over: how it ends by itself
export const PLACES = {
  '+ Page': { find: '[data-do=add-page]', over: 'page' },
  Add: { find: '.add .tiles' }, // all the elements, not the one that comes next
  'Your HTML': { find: '.typing', tab: 'code' },
  Outline: { find: '#panel-outline', over: 'open' },
  Code: { find: '#panel-code', over: 'open' },
  List: { find: '.tree [data-tag=ul], .tree [data-tag=ol]', tab: 'outline', over: 'picked', pick: 'list' },
  '↑': { find: '[data-tool=up]', tab: 'outline' },
  '↓': { find: '[data-tool=down]', tab: 'outline' },
  Level: { find: '.props .field:has([name=level])', pick: 'heading' },
  Undo: { find: '[data-do=undo]' },
};
export function readGuide(raw) {
  if (!raw) return null;
  const wrong = (what) => { throw new Error(`This lesson has a guide Site Builder can’t read: ${what}.`); };
  if (!Array.isArray(raw) || !raw.length) wrong('it’s a list, one line for each numbered part');
  return raw.map((g) => {
    const odd = Object.keys(g || {}).find((k) => !['page', 'at', 'until'].includes(k));
    if (odd) wrong(`it doesn’t know “${odd}”`);
    if (!['typed', 'built'].includes(g?.page)) wrong('page is typed or built');
    if (!Object.hasOwn(PLACES, g.at)) wrong(`there’s no place called “${g.at}”`);
    return { page: g.page, at: g.at, until: g.until ? { page: g.page, needs: readRules(g.until, wrong, false) } : null };
  });
}
