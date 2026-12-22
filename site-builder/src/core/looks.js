// How a site looks: a style (shapes, space, type) and colours, chosen separately, then anything the student changes on top.
//   project.look = { style, colours, own: { background?, primary?, accent?, corners?, headings? } }
// It all comes out as the variables at the top of style.css. The rules below them, and the HTML, are the same in every look.
const SANS = 'system-ui, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';

export const STYLES = {
  clean: { label: 'Clean', about: 'A pale banner, outlined cards. Suits most sites.', vars: {
    font: SANS, 'heading-font': 'var(--font)', radius: '8px', 'hero-background': 'var(--soft)', 'hero-text': 'var(--text)', 'hero-padding': '3.5rem 2.5rem',
    'button-background': 'var(--primary)', 'button-text': 'var(--on-primary)', 'card-background': 'var(--background)', 'card-border': '1px solid var(--line)', 'card-padding': '1.25rem' } },
  editorial: { label: 'Editorial', about: 'Serif headings, square corners, no boxes. Suits writing, portfolios and exhibitions.', vars: {
    font: SANS, 'heading-font': SERIF, radius: '0px', 'hero-background': 'none', 'hero-text': 'var(--text)', 'hero-padding': '3.5rem 0',
    'button-background': 'var(--primary)', 'button-text': 'var(--on-primary)', 'card-background': 'none', 'card-border': 'none', 'card-padding': '0px' } },
  playful: { label: 'Playful', about: 'A solid banner, tinted cards, round corners. Suits clubs, events and younger readers.', vars: {
    font: SANS, 'heading-font': 'var(--font)', radius: '12px', 'hero-background': 'var(--primary)', 'hero-text': 'var(--on-primary)', 'hero-padding': '3.5rem 2.5rem',
    'button-background': 'var(--accent)', 'button-text': 'var(--on-accent)', 'card-background': 'var(--soft)', 'card-border': 'none', 'card-padding': '1.25rem' } },
};
// Text on each colour is checked in tests/looks.test.js: at least 4.5 to 1
export const COLOURS = {
  ocean: { label: 'Ocean', vars: { primary: '#1f4e5f', 'on-primary': '#ffffff', accent: '#ffc857', 'on-accent': '#20302f', background: '#ffffff', soft: '#eef4f3', line: '#d5dfde', text: '#20302f' } },
  forest: { label: 'Forest', vars: { primary: '#2f5d3a', 'on-primary': '#ffffff', accent: '#e9b44c', 'on-accent': '#26301f', background: '#fdfcf8', soft: '#f1f0e6', line: '#dcdccb', text: '#26301f' } },
  berry: { label: 'Berry', vars: { primary: '#8a2846', 'on-primary': '#ffffff', accent: '#f6b99d', 'on-accent': '#33202a', background: '#ffffff', soft: '#f9f1f2', line: '#e6d6d9', text: '#33202a' } },
  // Two well-known palettes, credited in README.md. Which colour does which job here is our choice.
  solarized: { label: 'Solarized', vars: { primary: '#cb4b16', 'on-primary': '#ffffff', accent: '#073642', 'on-accent': '#fdf6e3', background: '#fdf6e3', soft: '#eee8d5', line: '#d9d2bd', text: '#073642' } },
  nord: { label: 'Nord', vars: { primary: '#5e81ac', 'on-primary': '#03060b', accent: '#88c0d0', 'on-accent': '#070d10', background: '#eceff4', soft: '#e5e9f0', line: '#d8dee9', text: '#2e3440' } },
  night: { label: 'Night', vars: { primary: '#8cc8ff', 'on-primary': '#0f1a23', accent: '#ffd166', 'on-accent': '#0f1a23', background: '#14202b', soft: '#1e2d3a', line: '#3a4b5a', text: '#e8eef2' } },
};
export const CORNERS = { square: ['Square', '0px'], soft: ['Soft', '8px'], round: ['Round', '20px'] };
export const HEADINGS = { plain: ['Plain', 'var(--font)'], serif: ['Serif', SERIF] };

export const newLook = () => ({ style: 'clean', colours: 'ocean', own: {} });
// Sites saved before there were looks keep the one they were made with
const FIRST = { style: 'playful', colours: 'ocean' };
const isColour = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const OWN = { background: isColour, primary: isColour, accent: isColour, corners: (v) => Object.hasOwn(CORNERS, v), headings: (v) => Object.hasOwn(HEADINGS, v) };
export function readLook(v) {
  return { style: Object.hasOwn(STYLES, v?.style) ? v.style : FIRST.style, colours: Object.hasOwn(COLOURS, v?.colours) ? v.colours : FIRST.colours,
    own: Object.fromEntries(Object.entries(OWN).filter(([k, ok]) => ok(v?.own?.[k])).map(([k]) => [k, v.own[k]])) };
}
// Choosing a style or colours starts from it afresh: it drops the student's changes to that half, and keeps the other half's
const HALF = { style: ['corners', 'headings'], colours: ['background', 'primary', 'accent'] };
export function choose(look, half, id) { look[half] = id; for (const k of HALF[half]) delete look.own[k]; }

// How far apart two colours are in brightness, 1 to 21 (WCAG contrast). 4.5 is the least for ordinary text.
const light = (c) => [[1, 0.2126], [3, 0.7152], [5, 0.0722]].reduce((sum, [i, share]) => {
  const v = parseInt(c.slice(i, i + 2), 16) / 255;
  return sum + share * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
}, 0);
export function contrast(a, b) { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); }
const textOn = (c) => (contrast('#ffffff', c) >= 4.5 ? '#ffffff' : '#000000'); // one of the two always reads well

const mix = (a, b, share) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - share) + parseInt(b.slice(i, i + 2), 16) * share).toString(16).padStart(2, '0')).join('');
// A background of the student's own: the text, tint and lines that go with it follow
function onBackground(background, text) {
  if (contrast(text, background) < 7) text = textOn(background);
  let soft = mix(background, text, 0.06);
  if (contrast(text, soft) < 4.5) soft = mix(background, text === '#000000' ? '#ffffff' : '#000000', 0.12); // a middling colour: tint the other way
  return { background, soft, line: mix(background, text, 0.2), text };
}

// { colours, style }: the variables, in order. A colour of the student's own gets text that can be read on it, and links
// only use the main colour where it can be read on the page.
export function lookVars({ style, colours, own }) {
  const c = { ...COLOURS[colours].vars }, s = { ...STYLES[style].vars };
  if (own.background) Object.assign(c, onBackground(own.background, c.text));
  for (const k of ['primary', 'accent']) if (own[k]) { c[k] = own[k]; c['on-' + k] = textOn(own[k]); }
  c.link = contrast(c.primary, c.background) >= 4.5 && contrast(c.primary, c.soft) >= 4.5 ? c.primary : c.text;
  if (own.corners) s.radius = CORNERS[own.corners][1];
  if (own.headings) s['heading-font'] = HEADINGS[own.headings][1];
  return { colours: c, style: s };
}
// Has the student changed this half ('style' or 'colours') from what they chose?
export const changed = (look, half) => JSON.stringify(lookVars(look)[half]) !== JSON.stringify(lookVars({ ...look, own: {} })[half]);
// Where the main colour is hard to see: on the background as words (links), or even as a shape (a button)
export function mainShows(look) {
  const { colours: c } = lookVars(look), on = contrast(c.primary, c.background);
  return { links: c.link === c.primary, shapes: on >= 3 };
}
