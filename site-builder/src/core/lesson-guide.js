// Where a step's numbered parts are done, for the ring (ui/guide.js). The lesson says all of it; nothing here is worked out:
//   guide:
//     - { part: 1, page: built, at: + Page, until: made }
//     - { part: 1, page: built, at: [Page name, This page], until: named }
//     - { part: 2, page: built, at: Add Heading, label: Press Heading, until: [{ has: h1 }] }
//     - { part: 2, page: built, at: Heading on the page, label: Type your own words, until: [{ has: h1, own: true }] }
// The one they're on is the first whose `until` isn't so yet.   part: which numbered part of the step to light.
// page: the kind of page it's about, typed or built.   until: made (there is one), named (it has a name of its own, not Page 2), or a check's words without `say`
// (lesson-checks.js), done: once the step's own check says that part is, or home, last page: once that's the page that's open.   at: a place, by name, or a few to try in order: the first one that's on the screen is ringed.
// label: a few words beside the ring, saying what to do there.
// Be explicit: one thing at a time. Where finding the place is the thinking, leave the guide out instead of ringing a lot of things.
import { readRules } from './lesson-checks.js';
import { TYPES } from './types.js';

// Only what a lesson has needed so far. Add a place when one needs it. { tags }: on the page itself, the first of them that still
// has the words it came with, or the one being typed in. { first }: the first of them, whatever it says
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
  'Banner sentence on the page': { first: 'section p' }, 'Banner button on the page': { first: 'section a' }, // whatever it says
  'Card heading on the page': { first: 'article h2' }, 'Card sentence on the page': { first: 'article p' }, // the first card's
  'Home tab': '.pages [data-page]', // the first one
  'Last page tab': '.pages [data-page]:not(:has(~ [data-page]))',
  'Page in the outline': '.tree [data-tag=body][aria-selected=false]',
  Colours: '.props .looks.colours', 'style.css tab': '#tab-css',
  'The button\'s link': '.props .field:has([name=href])',
  'Hero in the outline': '.tree [data-tag="section.hero"][aria-selected=false]', // until it's picked
  'Card row in the outline': '.tree [data-tag^="div.card-row"][aria-selected=false]',
  'Card in the outline': '.tree [data-tag="article.card"]',
  'Copy a card': '.left:has(.tree [data-tag="article.card"][aria-selected=true]) [data-tool=copy]', // once a card's picked
  Preview: '[data-do=preview]', // it says Back to editing once they're there
  Save: '[data-do=save]',
  Share: '[data-do=share]',
  'Export website': '[data-do=export]',
  Style: '[data-do=look]',
  Looks: '.props .looks.style',
  'Picture choices': '.props .pictures:has([name=picture])',
  'Code tab': '#panel-code',
  'Outline tab': '#panel-outline',
  'Events tab': '[data-workspace=behaviour][aria-selected=false]', 'Design tab': '[data-workspace=design][aria-selected=false]',
  'Class in Events': '.class-chips [data-class][aria-pressed=false]', // until it's pressed
  'CSS of the class': '.class-card button', 'Your CSS': '.css-wide textarea', // its button in Events, then the CSS itself
  '+ Add event': '[data-do=add-event]',
  'Action button on the page': { first: 'button.button' }, // the first one
  // In the code of a typed page (ui/write.js finds them). under: a line below that thing, while there's nothing after it yet
  'Code box': { code: 'empty' }, // while there's nothing in it
  'The section tag in the code': { code: 'start', tag: 'section' },
  'The section\'s class in the code': { code: 'class', tag: 'section' }, // the name between the quotes
  // above, after: a line above it, or below it, whatever else is there. unless: words that mean they've done it
  'Above the heading in the code': { code: 'above', tag: 'h1', unless: '<section' },
  'After the sentence in the code': { code: 'after', tag: 'p', unless: '</section' },
  'Under the heading in the code': { code: 'under', tag: 'h1' },
  'Under the sentence in the code': { code: 'under', tag: 'p' },
  'Under the picture in the code': { code: 'under', tag: 'img' },
  'End of the list in the code': { code: 'last', tag: 'ul' },
  'The heading\'s end tag in the code': { code: 'end', tag: 'h1' },
  'List item on the page': { tags: 'li' },
};
export function readGuide(raw) {
  if (!raw) return null;
  const wrong = (what) => { throw new Error(`This lesson has a guide Site Builder can’t read: ${what}.`); };
  if (!Array.isArray(raw) || !raw.length) wrong('it’s a list, with a line for each place');
  return raw.map((g) => {
    const odd = Object.keys(g || {}).find((k) => !['part', 'page', 'at', 'until', 'label'].includes(k)), at = [].concat(g?.at ?? []), none = at.find((name) => !Object.hasOwn(PLACES, name));
    if (odd) wrong(`it doesn’t know “${odd}”`);
    if (g?.part !== undefined && !(g.part > 0)) wrong('part is a number');
    if (!['typed', 'built'].includes(g?.page)) wrong('page is typed or built');
    if (!at.length) wrong('each line says at');
    if (none !== undefined) wrong(`there’s no place called “${none}”`);
    if (!g.until) wrong('each line says until');
    return { part: g.part, page: g.page, at, label: String(g.label || ''), until: ['made', 'named', 'done', 'home', 'last page'].includes(g.until) ? g.until : { page: g.page, needs: readRules(g.until, wrong, false) } };
  });
}
