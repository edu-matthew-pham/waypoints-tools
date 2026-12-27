// Mock-up. The made-up club site each moment starts from.
import { newNode, newProject, readProject, packed, uid } from '../../../src/core/tree.js';
import { createComponent } from '../../../src/core/components.js';

const CSS = `/* Club banners: our blue, all the way round */
.club-banner {
  border: 3px solid blue; /* was 2px */
  padding: calc(1.5rem + 1vw);
}
`;
export function clubSite({ plain = false } = {}) {
  const p = newProject();
  p.name = 'Chess club';
  const banner = (title, words, comp) => {
    const n = newNode('hero');
    n.children = n.children.slice(0, 2);
    Object.assign(n.children[0].props, { text: title, level: '1' });
    n.children[1].props.text = words;
    if (comp) n.props.component = comp;
    return n;
  };
  const cards = (list) => {
    const n = newNode('cards');
    n.children = list.map(([title, words]) => { const c = newNode('card'); c.children = c.children.filter((x) => x.type !== 'image'); c.children[0].props.text = title; c.children[1].props.text = words; return c; });
    return n;
  };
  const home = p.pages[0];
  home.title = 'Chess club';
  const first = banner('Chess club', 'Fridays at lunch in the library. Beginners welcome.');
  const comp = createComponent(p, first, 'Club banner', uid);
  home.children = [first, cards([['Learn', 'Start with the pieces and a short game.'], ['Play', 'Find a partner at your level.'], ['Solve', 'Try the puzzle of the week.']])];
  const second = banner('Sunday practice', 'Bring a friend and a board.', comp.id);
  second.children[0].props.level = '2';
  p.pages.push({ id: uid(), name: 'Events', file: 'events.html', title: 'Events', customCss: '.club-banner {\n  border-color: green;\n}',
    children: [banner('Friday tournament', 'Four rounds, ten minutes each.', comp.id), second, cards([['Sign up', 'Add your name by Wednesday.'], ['Watch', 'Families can come too.'], ['Help', 'Set up the boards with us.']])] });
  if (plain) delete p.pages[1].customCss; else p.customCss = CSS;
  return readProject(JSON.parse(JSON.stringify(packed(p))));
}
