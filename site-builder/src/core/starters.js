// The templates: six finished sites to edit, and for each, the sample words to change first. Content and reasons are in the
// Project doc claude/site-builder-starter-sites.md. A site made from one remembers which (project.starter), and nothing else:
// what's still to change is worked out by looking for the sample words, so copying, deleting and Undo need nothing special.
import { readProject, walk } from './tree.js';

// Short ways to write each part
const n = (type, props, children) => ({ type, props, ...(children ? { children } : {}) });
const h = (level, text, anchor = '') => n('heading', { text, level: String(level), anchor }), p = (text) => n('paragraph', { text });
const button = (text, href) => n('button', { text, href }), link = (text, href) => n('link', { text, href });
const items = (kind) => (...l) => n('list', { kind }, l.map((text) => n('item', { text }))), steps = items('numbers'), dots = items('bullets');
const ALT = { plant: 'A plant in a pot', planet: 'A planet with a ring', desk: 'An open notebook, a pencil and a mug on a wooden desk', forest: 'Fir trees in the mist', book: 'An open book', river: 'A river winding through green hills, with mountains behind', paper: 'Wavy layers of cut paper in cream, green and blue' };
const pic = (picture) => n('image', { picture, alt: ALT[picture], decorative: '' });
const hero = (layout, ...c) => n('hero', { layout, anchor: '' }, c), row = (align, anchor, ...c) => n('row', { align, anchor }, c), col = (...c) => n('column', {}, c);
const cards = (anchor, ...c) => n('cards', { anchor }, c), card = (...c) => n('card', {}, c), footer = (anchor, ...c) => n('footer', { shared: '', anchor }, c);
const pg = (name, file, title, children, more = {}) => ({ name, file, title, ...more, children });
const site = (name, style, colours, pages, more = {}) => ({ tool: 'site-builder', version: 3, name, look: { style, colours, own: {} }, pages, ...more });
const shared = (text) => ({ navbar: n('navbar', { brand: 'yes' }), footer: n('footer', { shared: 'yes', anchor: '' }, [p(text)]) });
const project = (name, file, picture, intro, purpose, tried, changed, next, [toText, to]) => pg(name, file, `${name}, by Ari`, [hero('left', h(1, name), p(intro)), row('middle', '', pic(picture), col(h(2, 'What it’s for'), p(purpose))),
  row('top', '', col(h(2, 'What I tried'), steps(...tried)), col(h(2, 'What changed after testing'), p(changed))), h(2, 'What I’d do next'), p(next), button('Next: ' + toText, to), link('All projects', 'index.html#projects')], { menu: false });
const product = (name, id, about, price, ...facts) => row('top', '', col(h(2, name, id), p(about)), col(h(3, price), dots(...facts)));

const SITES = {
  'app-launch': site('Water Buddy', 'playful', 'ocean', [pg('Home', 'index.html', 'Water Buddy: the app for thirsty plants', [
    hero('left', h(1, 'Never forget to water a plant again'), p('Water Buddy keeps a list of your plants and shows which ones are thirsty today.'), button('Try Water Buddy', 'https://example.com/water-buddy'), link('How to use it', '#how-to-use-it')),
    row('middle', '', pic('plant'), col(h(2, 'How to use it', 'how-to-use-it'), steps('Add a plant and give it a name.', 'Choose how many days it can go without water.', 'Press Watered each time you water it.', 'Check the Today screen to see who’s thirsty.'))),
    row('top', '', col(h(2, 'How I made it'), p('I made Water Buddy in App Builder. The hardest part was counting the days since each plant was last watered.'), p('Three friends tested it. Two of them missed the Watered button, so I made it bigger.')), col(h(2, 'What I’d add next'), dots('A photo of each plant', 'A holiday mode, so a friend can take over'))),
    footer('', p('Made by Sam. Water Buddy keeps your plant list in your own browser.'))])]),
  club: site('Night Sky Club', 'playful', 'night', [pg('Home', 'index.html', 'Night Sky Club', [
    hero('left', h(1, 'Look up with Night Sky Club'), p('We learn the stars, watch the planets and share a lot of hot chocolate. No telescope needed.'), button('When we meet', '#when-and-where')),
    cards('', card(pic('planet'), h(2, 'Spot planets'), p('Find out which planets are up tonight, and how to tell them from stars.')), card(pic('desk'), h(2, 'Keep a sky journal'), p('Draw the Moon each week and watch its shape change.')), card(pic('forest'), h(2, 'Go somewhere dark'), p('Once a term we head for the hills, away from the street lights.'))),
    row('top', 'when-and-where', col(h(2, 'When and where'), dots('Every second Wednesday, 6:30 to 8 pm', 'Meet at the oval gate', 'If it’s cloudy, we meet in the library')), col(h(2, 'What to bring'), dots('A warm jacket', 'A torch with red paper over the end', 'A friend, if you like'))),
    footer('', p('New members are welcome at any meeting. Ask at the library desk if you have a question.'))])]),
  'school-event': site('Book Swap Day', 'playful', 'berry', [pg('Home', 'index.html', 'Book Swap Day: Friday 18 June', [
    hero('centred', h(1, 'Book Swap Day'), p('Bring a book, take a book. Friday 18 June at lunch, in the library. It’s free.'), button('Offer to help', 'mailto:library@school.example')),
    row('top', '', col(h(2, 'When'), p('Friday 18 June, 12:40 to 1:20 pm')), col(h(2, 'Where'), p('The library. Come in by the courtyard door.')), col(h(2, 'What to bring'), p('Up to five books you’ve finished with, in good shape.'))),
    row('middle', '', col(h(2, 'How the day runs'), dots('8:30 am: drop your books at the library desk', '8:45 am: get one token for each book', '12:40 pm: doors open, one token for one book', '1:15 pm: last picks, and leftovers are free')), pic('book')),
    h(2, 'Good to know'), dots('No book to bring? Come anyway: there’s a free table.', 'Any language is welcome.', 'Leftover books go to the charity shop.'),
    footer('', p('Run by the library team. Questions? Ask at the desk.'))])]),
  portfolio: site('Ari’s work', 'editorial', 'nord', [pg('Home', 'index.html', 'Ari: things I’ve designed', [
    hero('left', h(1, 'I’m Ari. I design things people use.'), p('Three projects from this year, and what I learnt from each one.'), button('See the projects', '#projects')),
    cards('projects', card(pic('river'), h(2, 'Trail map'), p('A walking map that new walkers can follow without help.'), button('See the trail map', 'trail-map.html')), card(pic('paper'), h(2, 'Reading corner'), p('A quiet space for the library, planned in cardboard first.'), button('See the reading corner', 'reading-corner.html')), card(pic('planet'), h(2, 'Planet game'), p('A quiz game that Year 3 can play without asking for help.'), button('See the planet game', 'planet-game.html'))),
    h(2, 'Who’s Ari?'), p('I like maps, cardboard and asking why.'), button('More about me', 'about.html')]),
  project('Trail map', 'trail-map.html', 'river', 'A walking map with fewer symbols and fewer wrong turns.', 'New walkers kept getting lost on the river trail. The old map had 20 symbols, and nobody read the key.', ['Walked the trail and marked every place I had to stop and think.', 'Drew three maps: one with photos, one with symbols and one with words.', 'Gave each map to two people and followed them.'], 'The photo map was slowest, because people stopped to match every tree. The symbol map won once I cut it from 20 symbols to 7.', 'Test it in the rain, when people want to look at a map for about two seconds.', ['Reading corner', 'reading-corner.html']),
  project('Reading corner', 'reading-corner.html', 'paper', 'A quiet corner of the library, tested in cardboard before anyone bought a thing.', 'The library had one noisy room. People who wanted to read quietly went somewhere else.', ['Measured the corner and drew it to scale.', 'Built low walls from cardboard boxes.', 'Left it up for a week and counted who used it.'], 'My first walls were too high. The librarian couldn’t see in, so nobody was allowed to use it. Lower walls fixed that, and it was still quiet enough.', 'Choose a light. After 3 pm the corner is too dark to read in.', ['Planet game', 'planet-game.html']),
  project('Planet game', 'planet-game.html', 'planet', 'A quiz game about the planets, made for Year 3.', 'Year 3 were learning the order of the planets. Their teacher wanted a game they could play without asking for help.', ['Wrote the rules on one page.', 'Watched four students skip the rules and press things.', 'Turned the rules into a first question that shows you how to play.'], 'Instructions should fit on one line. Now the game explains itself, and nobody has asked me how it works.', 'Let players choose which planets to practise.', ['Trail map', 'trail-map.html']),
  pg('About', 'about.html', 'About Ari', [hero('left', h(1, 'About me'), p('I like maps, cardboard and asking why.')),
    row('top', '', col(h(2, 'How I work'), steps('Watch someone use what’s there now.', 'Sketch three ideas, not one.', 'Test the cheapest version first.')), col(h(2, 'What I want to learn'), dots('How to make animations', 'How to draw people who look like they’re moving', 'How to say no to a good idea that doesn’t fit'))),
    h(2, 'Get in touch'), p('If you have a project that needs testing in cardboard, I’d like to hear about it.'), button('Email me', 'mailto:ari@school.example')])], shared('Made by Ari in Site Builder.')),
  'topic-explainer': site('How a seed becomes a plant', 'clean', 'forest', [pg('Home', 'index.html', 'How a seed becomes a plant', [
    hero('left', h(1, 'How does a seed become a plant?'), p('A seed can wait for months, or even years. Then the right conditions come along and it starts to grow. This is called germination.'), button('Where I found this out', '#sources')),
    row('middle', '', col(h(2, 'What happens, in order'), steps('The seed soaks up water and swells.', 'Its coat splits open.', 'The root comes out first.', 'The shoot follows, with the first leaves.')), pic('plant')),
    row('top', '', col(h(2, 'What a seed needs'), dots('Water, to wake it up', 'Oxygen, to release the energy stored inside it', 'The right temperature, which depends on the plant'), p('Some seeds need light as well. Others need the dark.')), col(h(2, 'Why doesn’t it need soil at first?'), p('A seed carries its own packed lunch. It lives on stored food until its leaves can make their own, using sunlight.'))),
    h(2, 'Try it yourself'), p('Put a dry bean on wet paper towel in a clear jar. Keep it damp and look every day. Which part comes out first?'),
    footer('sources', h(2, 'Sources'), row('top', '', link('Germinating seeds, West Virginia University Extension', 'https://extension.wvu.edu/lawn-gardening-pests/news/2021/02/01/germinating-seeds'), link('Germination 101, University of Missouri Extension', 'https://extension.missouri.edu/news/germination-101'), link('The Great Plant Escape, University of Illinois Extension', 'https://web.extension.illinois.edu/gpe/case3/c3facts3.html')))])]),
  'small-business': site('Hill Road Honey', 'editorial', 'solarized', [pg('Home', 'index.html', 'Hill Road Honey: honey from ten hives', [
    hero('left', h(1, 'Honey from ten hives on Hill Road'), p('We take a little honey at a time and leave the rest for the bees.'), button('See the shop', 'shop.html'), link('Plan a visit', 'visit.html')),
    cards('', card(h(2, 'Clear honey'), p('Light and runny. Good on toast.'), link('About our clear honey', 'shop.html#clear-honey')), card(h(2, 'Honeycomb'), p('Cut straight from the frame.'), link('About our honeycomb', 'shop.html#honeycomb')), card(h(2, 'Beeswax candles'), p('Slow burning, with a faint honey smell.'), link('About our candles', 'shop.html#candles'))),
    row('middle', '', pic('river'), col(h(2, 'Why it tastes different every year'), p('Our bees feed along the river, on whatever is in flower. A wet spring and a dry one make two different honeys.'))),
    h(2, 'Open on Saturdays'), p('9 am to noon, at the farm gate. Bring a bag.'), button('How to find us', 'visit.html#find-us')]),
  pg('Shop', 'shop.html', 'Shop: Hill Road Honey', [hero('left', h(1, 'Shop'), p('Three things, all from the same ten hives. Order by email and collect from the gate.'), button('How to order', '#how-to-order')),
    product('Clear honey', 'clear-honey', 'Light and runny. It may turn cloudy in winter. Stand the jar in warm water and it clears again.', '$9 a jar', '400 g glass jar', 'Bring the empty jar back for $1 off', 'Not safe for babies under 12 months'),
    product('Honeycomb', 'honeycomb', 'Cut straight from the frame. Eat it wax and all, on warm bread.', '$14 a piece', 'About 300 g, in a box', 'Only from December to March', 'Not safe for babies under 12 months'),
    product('Beeswax candles', 'candles', 'Slow burning, with a faint honey smell. Trim the wick before you light one.', '$12 a pair', '20 cm tall', 'Made from wax left over from the honey'),
    h(2, 'How to order', 'how-to-order'), steps('Email us what you’d like and how many.', 'We reply with the total and a pick-up time.', 'Collect from the farm gate and pay there.'), button('Email your order', 'mailto:orders@hillroadhoney.example'), link('Where to collect', 'visit.html#find-us')]),
  pg('Visit', 'visit.html', 'Visit: Hill Road Honey', [hero('left', h(1, 'Visit the farm gate'), p('Saturdays, 9 am to noon. Come early for honeycomb.')),
    row('middle', '', col(h(2, 'Find us', 'find-us'), steps('Drive to the top of Hill Road.', 'Look for the blue gate, just past the fir trees.', 'Park on the grass, not in front of the gate.')), pic('forest')),
    row('top', '', col(h(2, 'What to expect'), dots('A table of honey, and some to taste', 'A hive behind glass, so you can see the bees at work', 'Someone who will talk about bees for as long as you let them')), col(h(2, 'Good to know'), dots('Pay by card or cash.', 'If you’re allergic to bee stings, stay by the gate and we’ll bring your order to you.', 'No dogs, please. The bees don’t like them.'))),
    button('See the shop', 'shop.html')])], shared('Hill Road Honey is a made-up business, for practice.')),
};

// To change first. names: anywhere they're said, in any words round them, page titles and the site's name included.
// find: whole texts or addresses, exactly as the template has them
const inPage = (site, i, not) => [...new Set([...walk(site.pages[i])].map((f) => f.node.props.text).filter((t) => t && !not.test(t)))];
const SAME = /^(What it’s for|What I tried|What changed after testing|What I’d do next|All projects|Next: .*)$/;
const project_ = (name, i, card) => ({ label: `${name} project`, names: [name], find: [card, ...inPage(SITES.portfolio, i, SAME)] });
const PRODUCTS = ['Light and runny. Good on toast.', 'Cut straight from the frame.', 'Slow burning, with a faint honey smell.', 'Light and runny. It may turn cloudy in winter. Stand the jar in warm water and it clears again.', '400 g glass jar', 'Bring the empty jar back for $1 off',
  'Cut straight from the frame. Eat it wax and all, on warm bread.', 'About 300 g, in a box', 'Only from December to March', 'Slow burning, with a faint honey smell. Trim the wick before you light one.', '20 cm tall', 'Made from wax left over from the honey'];

export const STARTERS = [
  { id: 'app-launch', label: 'App page', about: 'Show off an app you made', first: [
    { label: 'App name', names: ['Water Buddy'] },
    { label: 'What it does', find: ['Never forget to water a plant again', 'Water Buddy keeps a list of your plants and shows which ones are thirsty today.'] },
    { label: 'Where the button goes', find: ['https://example.com/water-buddy'] },
    { label: 'How to use it', find: ['Add a plant and give it a name.', 'Choose how many days it can go without water.', 'Press Watered each time you water it.', 'Check the Today screen to see who’s thirsty.'] },
    { label: 'How you made it', find: ['I made Water Buddy in App Builder. The hardest part was counting the days since each plant was last watered.', 'Three friends tested it. Two of them missed the Watered button, so I made it bigger.', 'A photo of each plant', 'A holiday mode, so a friend can take over'] },
    { label: 'Your name', names: ['Sam'] }] },
  { id: 'club', label: 'Club', about: 'What you do, when and where', first: [
    { label: 'Club name', names: ['Night Sky Club'] },
    { label: 'What you do', find: ['We learn the stars, watch the planets and share a lot of hot chocolate. No telescope needed.', 'Spot planets', 'Find out which planets are up tonight, and how to tell them from stars.', 'Keep a sky journal', 'Draw the Moon each week and watch its shape change.', 'Go somewhere dark', 'Once a term we head for the hills, away from the street lights.'] },
    { label: 'Day and time', find: ['Every second Wednesday, 6:30 to 8 pm'] },
    { label: 'Place', find: ['Meet at the oval gate', 'If it’s cloudy, we meet in the library'] }] },
  { id: 'school-event', label: 'School event', about: 'The date, place and what to bring', first: [
    { label: 'Event name', names: ['Book Swap Day'] },
    { label: 'Date', names: ['18 June'] },
    { label: 'Place', find: ['The library. Come in by the courtyard door.'] },
    { label: 'Times', find: ['8:30 am: drop your books at the library desk', '8:45 am: get one token for each book', '12:40 pm: doors open, one token for one book', '1:15 pm: last picks, and leftovers are free'] },
    { label: 'Email address', find: ['mailto:library@school.example'] }] },
  { id: 'portfolio', label: 'Portfolio', about: 'Your projects, a page for each', first: [
    { label: 'Your name', names: ['Ari'] },
    project_('Trail map', 1, 'A walking map that new walkers can follow without help.'), project_('Reading corner', 2, 'A quiet space for the library, planned in cardboard first.'), project_('Planet game', 3, 'A quiz game that Year 3 can play without asking for help.'),
    { label: 'About you', find: inPage(SITES.portfolio, 4, /^(About me|How I work|What I want to learn|Get in touch|Email me)$/) },
    { label: 'Email address', find: ['mailto:ari@school.example'] }] },
  { id: 'topic-explainer', label: 'Explain a topic', about: 'One idea, step by step', first: [
    { label: 'Your question', names: ['How a seed becomes a plant'], find: ['How does a seed become a plant?', 'A seed can wait for months, or even years. Then the right conditions come along and it starts to grow. This is called germination.'] },
    { label: 'Steps', find: ['The seed soaks up water and swells.', 'Its coat splits open.', 'The root comes out first.', 'The shoot follows, with the first leaves.'] },
    { label: 'Facts', find: ['What a seed needs', 'Water, to wake it up', 'Oxygen, to release the energy stored inside it', 'The right temperature, which depends on the plant', 'Some seeds need light as well. Others need the dark.', 'Why doesn’t it need soil at first?', 'A seed carries its own packed lunch. It lives on stored food until its leaves can make their own, using sunlight.'] },
    { label: 'Activity', find: ['Put a dry bean on wet paper towel in a clear jar. Keep it damp and look every day. Which part comes out first?'] },
    { label: 'Sources', find: ['Germinating seeds, West Virginia University Extension', 'Germination 101, University of Missouri Extension', 'The Great Plant Escape, University of Illinois Extension', 'https://extension.wvu.edu/lawn-gardening-pests/news/2021/02/01/germinating-seeds', 'https://extension.missouri.edu/news/germination-101', 'https://web.extension.illinois.edu/gpe/case3/c3facts3.html'] }] },
  { id: 'small-business', label: 'Small business', about: 'What you sell and how to get it', first: [
    { label: 'Business name', names: ['Hill Road Honey'], find: ['Honey from ten hives on Hill Road'] },
    { label: 'Products', names: ['Clear honey', 'Honeycomb', 'Beeswax candles', 'our candles'], find: PRODUCTS }, // not the warning about babies: keep it if you sell honey
    { label: 'Prices', find: ['$9 a jar', '$14 a piece', '$12 a pair'] },
    { label: 'Opening hours', find: ['Open on Saturdays', '9 am to noon, at the farm gate. Bring a bag.', 'Saturdays, 9 am to noon. Come early for honeycomb.'] },
    { label: 'How to find you', find: ['Drive to the top of Hill Road.', 'Look for the blue gate, just past the fir trees.', 'Park on the grass, not in front of the gate.'] },
    { label: 'Email address', find: ['mailto:orders@hillroadhoney.example'] }] },
].map((s) => ({ ...s, pages: SITES[s.id].pages.length }));
export const fromStarter = (id) => readProject({ ...SITES[id], starter: { id } });

const matcher = ({ names = [], find = [] }) => {
  const said = names.length && new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.join('|')})(?![\\p{L}\\p{N}])`, 'iu'), whole = new Set(find);
  return { says: (t) => !!t && ((said && said.test(t)) || whole.has(t.trim())), goes: (href) => whole.has(href) };
};
// What to change first and where its sample words still are: [{ label, places: [{ page, id, field }] }], or null.
// No id: it's one of the page's or site's own boxes, in the settings when nothing is picked
export function toChange(project) {
  const starter = STARTERS.find((s) => s.id === project.starter?.id);
  return starter ? starter.first.map((item) => {
    const { says, goes } = matcher(item), places = [], seen = new Set();
    for (const page of project.pages) for (const { node } of walk(page)) {
      const field = says(node.props.text) ? 'text' : goes(node.props.href) ? 'href' : '';
      if (field && !seen.has(node.id)) { seen.add(node.id); places.push({ page, id: node.id, field }); } // (one footer is on every page)
    }
    for (const page of project.pages) { if (says(page.name)) places.push({ page, id: null, field: 'page-name' }); if (says(page.title)) places.push({ page, id: null, field: 'title' }); }
    if (says(project.name)) places.push({ page: project.pages[0], id: null, field: 'name' });
    return { label: item.label, places };
  }) : null;
}
