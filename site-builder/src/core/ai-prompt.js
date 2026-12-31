// The prompt to copy into an AI chat, and the errors to copy back. There's no AI in here: see plans/site-builder-design-text-plan.md.
// Its lists come from the tool's own (FORMS, STYLES, COLOURS, PICTURES, the events' words) and its example is a real template
// written by siteText, so it can't ask for something the reader doesn't know. tests/ai-coverage.test.js fails when the tool
// gets something this doesn't say.
import { COLOURS, CORNERS, HEADINGS, STYLES } from './looks.js';
import { PICTURES } from './pictures.js';
import { fromStarter } from './starters.js';
import { FORMS, FORM_BOXES, OWN_LOOK, OWN_NAMES, siteText } from './site-text.js';
import { EVENT_TEXT_NUMBER } from './events-text.js';
import { SITE_CATALOG } from './behaviour.js';
import { STYLES as EVENT_STYLES } from './class-style.js';
import { SIGNS } from './site-values.js';
import { PAGE_HOLDS, TYPES } from './types.js';
import { uid } from './tree.js';

const names = (list) => Object.values(list).map((x) => x.label).join(', ');
const listed = (words) => `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

// What each app setting is for. The names are the form's own
const APP_SETTINGS = {
  wide: 'makes it wider than the words',
  'whole page': 'fills the window, for an app that is the main thing',
  'keep in view': 'holds it at the top while people scroll, for an app the page’s buttons change (not with whole page)',
  'full screen': 'adds a button that makes it fill the window',
};

// ---- Page events: each line is the catalog's own words with an example in each slot ----
const { conditions, actions } = SITE_CATALOG;
const line = (entry, slots) => entry.text.replace(/\{(\w+)\}/g, (m, name) => {
  if (!(name in slots)) throw new Error(`The AI's example has nothing for {${name}} in “${entry.text}”.`);
  return slots[name];
});
const EVENT_STARTS = {
  pressed: ['an Action button with that id', { target: 'menu-button' }],
  pressedAny: ['any Action button with that class', { target: 'class planet' }],
  appSends: ['the app sends that param (only with an app)', { target: 'planet-picker', message: 'planetPicked' }],
};
const EVENT_ACTIONS = {
  disclosure: () => [`${line(actions.disclosure, { target: 'menu' })} (shows or hides the Container, Text section or Hero with that id; add \`: open = true\` if it starts open. Its button must be outside it)`],
  changeClass: () => [
    line(actions.changeClass.words.add, { classes: 'highlight', target: 'class beginner' }),
    line(actions.changeClass.words.remove, { classes: 'highlight', target: 'judo' }),
    line(actions.changeClass.words.toggle, { classes: 'highlight', target: 'class beginner' }),
    line(actions.changeClass.words.clear, { target: 'class beginner' }),
    `${line(actions.changeClass.words.match, { target: 'class chosen', value: 'button.text', choices: '"Mars" = class about-mars, "Venus" = class about-venus' })} (puts the class on what that value names, and takes it off the others)`,
  ],
  classStyle: () => [
    `${line(actions.classStyle, { target: 'class chosen.background', value: '"gold"' })} (changes how a class looks. It can change ${listed(Object.keys(EVENT_STYLES))})`,
    line(actions.changeClass.words.match, { target: 'class chosen.background', value: 'button.text', choices: '"C" = "gold", "F" = "lightgreen"' }),
  ],
  siteValue: () => [
    line(actions.siteValue.words.set, { name: 'expert', value: 'true' }),
    `${line(actions.siteValue.words.add, { name: 'found', value: '1' })} (adds to a number)`,
    line(actions.siteValue.words.subtract, { name: 'found', value: '1' }),
  ],
  resetSite: () => [`${line(actions.resetSite, {})} (puts every site value back to its start)`],
  send: () => [`${line(actions.send, { target: 'planet-picker', message: 'showPlanet', value: 'button.text' })} (only with an app)`],
};
// Always there, like App Builder's extensions: the AI decides whether a page needs them
function eventRules(includeApp) {
  const starts = Object.entries(conditions).filter(([id]) => includeApp || id !== 'appSends').map(([id, entry]) => {
    const [when, slots] = EVENT_STARTS[id];
    return `  - \`## ${line(entry, slots)}\`: ${when}`;
  });
  const acts = Object.entries(actions).filter(([id]) => includeApp || id !== 'send').flatMap(([id]) => EVENT_ACTIONS[id]()).map((a) => '  - ' + a);
  return `Page events (what happens on a page when something is clicked):
- Add them only where they help a visitor. Plenty of sites need none.
- With events, put "- event text: ${EVENT_TEXT_NUMBER}" on the first line under # Site.
- After all of a page's parts, add that page's events. Each is a line starting with ## that says what starts it, then its actions as - lines:
${starts.join('\n')}
- The actions:
${acts.join('\n')}
- "class name" means every part with that class. A name by itself is the part with that id. Only the CSS uses dots.
- Text is in quotes and numbers aren't. button.text is the words on the button that was clicked.
- One event for each button, with all its actions under it. Keep each action on one line. Actions run in order, so clear before you add.
- Give each class an event adds a rule in the CSS under # Site, such as .highlight, or nothing will look different. Use an outline or bold as well as a colour, as some people can't see a colour change. Don't use that class to find parts: give them another one.
- Name an id by what the part is for, then what it is, in small letters with hyphens: save-button, times-section. Use whole words, so button, not btn. Keep the ids a site already has.
- Only Action buttons are clicked. To run one event from many buttons, give them all a class.
- Two events can't change the same class on the same part, or toggle the same section. The exception is Match: several events may match the same class if they all give exactly the same list, and have only Match, Send and look (class name.background =) lines.
- There are no conditions, Else, sums, timers or // notes. Site values can remember and count (below). Anything more to work out goes in an app${includeApp ? '' : ', which this site hasn’t got'}.

Site values (what every page shares, such as an expert mode, or ticks that stay when a visitor changes page):
- Add them only if the site needs them. Each is a line under # Site, before the CSS: \`- value expert = false\` or \`- value found = 0 (remembered)\`. It starts as true, false, a number or "text", and stays that kind.
- They last until the visitor closes the tab. (remembered) keeps one for their next visit.
- \`@show when: Site.expert == true\` on the line under a part, two spaces in, shows it only while that's true. One check for each part, with ${listed(SIGNS.map(([s]) => s))}. Everything inside the part hides with it.
- \`{Site.found}\` in a part's words shows the value.
- For a switch, use two Action buttons: one shows when the value is false and sets it to true, and the other does the opposite.
- To count something once, give it a value of its own, and show its button only while that's false: its event has \`- Site.frog = true\` and \`- Site.found += 1\`.
- A hidden part is still in the page's code, so never use this for answers or anything private.
- Apps can't read or change site values yet${includeApp ? '. An app can send a message, and the page event it starts can change one' : ''}.
`;
}
const MESSAGE_RULES = `Messages between the page and the app:
- Only if they help. Decide them first, and use exactly the same names and values in both halves. Each message has a param (its name) and a value.
- In the app's app lines: "- web page: on", "- sends to the page: param planetPicked (\\"Mars\\", \\"Venus\\")" and "- gets from the page: param showPlanet (\\"Mars\\", \\"Venus\\")", with events that use them: "## WebPage sends param showPlanet" and "Send to WebPage: param planetPicked = PlanetButtons.text". Put the allowed values in quotes; if any value will do, leave the brackets off.
- On the page, app.planetPicked is the value the app sent:
  ## planet-picker sends param planetPicked
  - Match class chosen to app.planetPicked: "Mars" = class about-mars, "Venus" = class about-venus
  ## class planet clicked
  - Send to planet-picker: param showPlanet = button.text
  - Match class chosen to button.text: "Mars" = class about-mars, "Venus" = class about-venus
- Never send an app something in the event that its own message starts.
- The app sends planetPicked only when someone picks it in the app, not when the page chose it.
- To save people typing something they already picked in the app, let the app fill in a form's box. It needs no event on the page. The app and the form go on the same page, the app has "- sends to the page: param classChosen" and sends it when someone picks, and the line under the box names the app and the message. Send words that make sense to the person reading the answer. For a Choices box, send exactly one of its choices:
  - Short text: Which class?
    @filled in by: class-finder.classChosen

`;

// The example with events, made with the tool's own parts, so it reads
function addExampleEvents(example) {
  const [page] = example.pages, hero = page.children.find((n) => n.type === 'hero');
  const part = (type, props, children) => ({ id: uid(), type, props: { ...structuredClone(TYPES[type].start().props), ...props }, ...(children ? { children } : {}) });
  const button = part('actionButton', { text: 'Show meeting times', anchor: 'times-button' });
  hero.children.push(button);
  const times = part('section', { anchor: 'times' }, [part('paragraph', { text: 'Thursdays at lunch, in Room 4.' })]);
  page.children.splice(page.children.indexOf(hero) + 1, 0, times);
  page.events = [{ id: uid(), else: false, conds: [{ type: 'pressed', target: button.id }], actions: [{ type: 'disclosure', target: times.id, startOpen: false }], children: [] }];
}

export function buildPrompt({ what = '', who = '', style = 'clean', colours = 'ocean', includeApp = false, includeCss = false, finishFrom = '' } = {}) {
  const offered = (type) => type !== 'html' && type !== 'app' && type !== 'item';
  const parts = Object.entries(FORMS).filter(([type, f]) => f.how && offered(type)).map(([, f]) => `- ${f.how}`);
  if (includeApp) parts.push('- App tool-finder: Find a tool to borrow (matches # App Tool finder; the words are its title for screen readers)');
  const inside = (type) => TYPES[type].holds.filter((t) => offered(t)).map((t) => TYPES[t].label);
  const onPage = PAGE_HOLDS.filter((t) => t !== 'navbar' && offered(t)).map((t) => TYPES[t].label);
  const look = Object.entries(OWN_LOOK).map(([said, key]) => `\`- ${said}: ${OWN_NAMES[key] ? Object.values(OWN_NAMES[key]).map(([l]) => l).join(' or ') : '#1f4e5f'}\``);
  const example = fromStarter('club');
  addExampleEvents(example);
  if (includeCss) {
    example.customCss = '.featured { color: purple; padding: 8px; }';
    example.pages[0].customCss = '.featured { color: green; }';
    const heading = example.pages[0].children[0].children[0];
    heading.props.classes = ['featured'];
    heading.props.inlineCss = 'color: teal;';
  }
  return `You are helping someone make a small website in Site Builder. Site Builder reads a short text format and makes the site from ready-made parts.

## The site
${finishFrom ? finishFrom : `What it's for: ${what.trim() || '(say what the site is for)'}
Who it's for, and what they should find or do: ${who.trim() || '(say who will visit, and what they should find or do)'}`}
Style: ${STYLES[style].label}. Colours: ${COLOURS[colours].label}.

## Your reply
1. First, 3 to 5 short bullets in plain language: what a visitor sees first and why, what each page is for, and **everything you made up** (names, dates, prices, places, contact details), so it can be checked.
2. Then the whole site in one \`\`\`text code block, so the spaces at the start of each line are kept. Put nothing else in the block.
3. After it, if real photos would help, say which ones to add.

## Design
- Start each page with a Hero that has one Heading 1. Use Heading 2 for each section, and Heading 3 inside one.
- Put what visitors came for near the top. Use as few pages as the site needs; one is often enough.
- Name each page for what is actually on it, so links and the menu match.
- Write real, specific words in Australian English unless asked for another language. Don't write "Lorem ipsum" or gaps to fill in.
- With more than one page, add a Navbar and a Footer under # Every page. Write \`- Navbar\` (or \`- Navbar, site name first\`) with no words after it: the menu makes itself from the pages.
- ${includeCss ? "Don't write HTML or scripts. Use the named look first, then shared CSS classes and local exceptions. CSS must not load anything from outside (no imports, URLs or external fonts)." : "Don't write HTML or scripts. The named look does the styling: write CSS only for the classes your page events change."}

## The format
- \`# Site <name>\` comes first, with \`- style:\` and \`- colours:\` under it. Styles: ${names(STYLES)}. Colours: ${names(COLOURS)}.
- Only if asked for a particular colour or shape, add it under \`- colours:\`: ${look.join(', ')}.
- \`# Every page\` holds only a Navbar and a Footer. Leave it out for a one-page site, and end the page with its own Footer.
- \`# Page <name>\` starts each page, with \`- title:\` (the words on the browser tab) under it. \`- not in the menu\` leaves a page out of the Navbar.
- Everything else is a list. Each line starts with \`- \`. Something inside another thing goes on the lines below it, two more spaces in. To put something after a Row or Card row, go back out to its spaces.
- Settings come before the colon, words after it. Keep each part on one line, however long.
- In paragraphs and list items, **bold**, *italic* and [links](about.html) work. Not in headings or buttons.

${includeCss ? `Custom CSS:
- One \`- css:\` under # Site and one under each # Page, after the ordinary settings and before parts. Never under # Every page.
- Attach classes with \`@classes:\` followed by space-separated class names, without dots. Add \`@inline-css:\` for declarations only. Both go two spaces inside their part, before children, without a list dash.
- CSS begins on the next line, two more spaces in than its setting. Keep relative indentation and use no inner code fences. Put the entire site in the one text block.
- Prefer reusable classes. Ensure the selectors match parts in the site.

` : `CSS, only for the classes your page events change:
- One \`- css:\` under # Site, after the other settings, with its rules on the lines below, two more spaces in.
- Give a part a class with \`@classes:\` on the line under it, two spaces in, without dots or a list dash.

`}Parts:
${parts.join('\n')}

What goes where:
- Straight on a page: ${listed([...onPage, ...(includeApp ? ['App'] : [])])}.
- Card row holds only Cards. A Card holds only: ${inside('card').join(', ')}.
- Show more is useful for hints and FAQs. It holds only: ${inside('details').join(', ')}. Its label is plain text and required.
- For a long FAQ where opening one answer should close the others, put \`- class questions: behaviour OnlyOneOpen\` under # Page, after its title, and \`@classes: questions\` under each Show more. Only one of them can start open.
- Where the button people press should stay marked, such as picking a topic or a filter, put \`- class choices: behaviour OneChosen\` under # Page, after its title, and \`@classes: choices\` under each Action button. It marks the button itself, with class chosen and a style, so events only say what a choice does. \`@classes: choices chosen\` starts with that one chosen. OnlyOneOpen and OneChosen are the only behaviours there are.
- Row holds Columns or single parts, side by side. Use two or three. A Column, Container, Hero, Text section or Footer holds: ${inside('column').filter((l) => l !== 'App').join(', ')}.
- Use a Text section for a topic with its own heading, and a Container only to keep things together. A Container in a Card can't hold a Row.
- A Gallery holds only Images.
- Under List, each line is only the words of one item.
- A form's boxes are ${listed(Object.values(FORM_BOXES))}. Under a Choices box, put each thing people can pick on its own line, two more spaces in: \`- Yes\`. The form only pretends to send until it's connected, so use one only if asked, and say so. If you're given a link to a Google Form, put \`@answers go to: <that link>\` on the line under the Form, two spaces in. A pre-filled link (with entry. numbers in it) keeps the boxes; any other link makes a button that opens it. Copy the link exactly, and never make one up.
${includeApp ? `
The app's place on the page, only for an app straight on the page (not inside a Row, Card or section):
${Object.keys(FORMS.app.extra).map((said) => `- \`- App tool-finder, ${said}: …\` ${APP_SETTINGS[said]}.`).join('\n')}
` : ''}
Pictures: use only these names, and describe what the picture shows: ${Object.entries(PICTURES).map(([id, p]) => `${id} (${p.alt.toLowerCase()})`).join('; ')}. They're simple drawings, so only use one if it suits the site.

Links: a page's file is its name in small letters with dashes, so "About us" is about-us.html. The first page is always index.html. \`#prices\` goes to the part with \`id prices\` on the same page, and \`shop.html#prices\` to one on another page. Web addresses start with https:// and email with mailto:. Every link has to go to a page or id that's in the site.

${eventRules(includeApp)}
${includeApp ? MESSAGE_RULES : ''}## An example, for the format only
\`\`\`text
${siteText(example)}\`\`\`
`;
}

export const errorsForAi = (errors) => `Site Builder couldn't read these lines. Please fix them, and give me the whole site again in one \`\`\`text code block:

${errors.map((e) => `- ${e.text ? `\`${e.text}\`: ` : ''}${e.message + (/CSS|class names|@classes|customCss|inlineCss/i.test(e.message) ? ' (line ' + e.line + ')' : '')}`).join('\n')}
`;
