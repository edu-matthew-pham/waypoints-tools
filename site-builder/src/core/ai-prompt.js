// The prompt to copy into an AI chat, and the errors to copy back. There's no AI in here: see plans/site-builder-design-text-plan.md.
// Its lists come from the tool's own (FORMS, STYLES, COLOURS, PICTURES) and its example is a real template written by siteText, so
// it can't ask for something the reader doesn't know.
import { COLOURS, STYLES } from './looks.js';
import { PICTURES } from './pictures.js';
import { fromStarter } from './starters.js';
import { FORMS, siteText } from './site-text.js';

const names = (list) => Object.values(list).map((x) => x.label).join(', ');

export function buildPrompt({ what = '', who = '', style = 'clean', colours = 'ocean', includeApp = false, includeCss = false } = {}) {
  const parts = Object.values(FORMS).filter((f) => f.how).map((f) => `- ${f.how}`);
  if (includeApp) parts.push('- App tool-finder: Find a tool to borrow (matches # App Tool finder; the words are its title for screen readers)');
  const example = fromStarter('club');
  if (includeCss) {
    example.customCss = '.featured { color: purple; padding: 8px; }';
    example.pages[0].customCss = '.featured { color: green; }';
    const heading = example.pages[0].children[0].children[0];
    heading.props.classes = ['featured'];
    heading.props.inlineCss = 'color: teal;';
  }
  return `You are helping someone make a small website in Site Builder. Site Builder reads a short text format and makes the site from ready-made parts.

## The site
What it's for: ${what.trim() || '(say what the site is for)'}
Who it's for, and what they should find or do: ${who.trim() || '(say who will visit, and what they should find or do)'}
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
- ${includeCss ? "Don't write HTML or scripts. Use the named look first, then shared CSS classes and local exceptions. CSS must not load anything from outside (no imports, URLs or external fonts)." : "Don't write HTML, CSS or scripts."}

## The format
- \`# Site <name>\` comes first, with \`- style:\` and \`- colours:\` under it. Styles: ${names(STYLES)}. Colours: ${names(COLOURS)}.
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

` : ''}Parts:
${parts.join('\n')}

What goes where:
- Straight on a page: Hero, Card row, Row, Footer,${includeApp ? ' App,' : ''} and any Heading, Paragraph, Image, List, Link, Button or Show more.
- Card row holds only Cards. A Card holds headings, paragraphs, images, lists, links, buttons and Show more.
- Show more is useful for hints and FAQs. It holds paragraphs, images, lists and links only; its label is plain text and required.
- Row holds Columns or single parts, side by side. Use two or three. A Column or Hero holds any parts, and can hold a Row.
- Under List, each line is only the words of one item.

Pictures: use only these names, and describe what the picture shows: ${Object.entries(PICTURES).map(([id, p]) => `${id} (${p.alt.toLowerCase()})`).join('; ')}. They're simple drawings, so only use one if it suits the site.

Links: a page's file is its name in small letters with dashes, so "About us" is about-us.html. The first page is always index.html. \`#prices\` goes to the part with \`id prices\` on the same page, and \`shop.html#prices\` to one on another page. Web addresses start with https:// and email with mailto:. Every link has to go to a page or id that's in the site.

## An example, for the format only
\`\`\`text
${siteText(example)}\`\`\`
`;
}

export const errorsForAi = (errors) => `Site Builder couldn't read these lines. Please fix them, and give me the whole site again in one \`\`\`text code block:

${errors.map((e) => `- ${e.text ? `\`${e.text}\`: ` : ''}${e.message + (/CSS|class names|@classes|customCss|inlineCss/i.test(e.message) ? ' (line ' + e.line + ')' : '')}`).join('\n')}
`;
