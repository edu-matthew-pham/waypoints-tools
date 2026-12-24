// Mock-up. The real Site Builder with one new section in Settings, and a dark strip to jump between the moments.
// Nothing is kept: storage.js stands in for this browser's storage, so it can't touch anyone's real sites.
import '../../../src/app.js';
import { h } from '../../../src/ui/dom.js';
import { chooseSet, goToPage, onChange, page, pick, state } from '../../../src/state.js';
import { openMade, setView } from '../../../src/state.js';
import { clubSite } from './site.js';
import { reset, seeNote, showAll } from './controls.js';

const MOMENTS = [
  ['1', 'Change a rule', 'Drag Width, or type a colour. Watch the banner, and the marked line in Your CSS.', { page: 0, part: 0, open: ['Border'] }],
  ['2', 'No CSS yet', 'This card has no CSS of yours. Choose what should change, then give it more space inside.', { page: 0, part: 'card', open: ['Space'] }],
  ['3', 'What else changes', 'See every banner this rule changes before you touch anything.', { page: 0, part: 0, open: ['Border'], show: '.club-banner' }],
  ['4', 'It doesn’t show', 'On Events, a rule for that page wins. Look under Colour.', { page: 1, part: 0, open: ['Border'] }],
  ['5', 'Not for a control', 'The space inside is a calc(). It’s shown, not changed.', { page: 0, part: 0, open: ['Space'] }],
  ['6', 'Buttons, then CSS', 'Parts is on Components. Press Border: Show, then change Parts to Layout: the rule you made is there to open.', { page: 0, part: 0, open: ['Border'], set: 2, plain: true, at: '.comp-box' }],
  ['7', 'After a hand edit', 'This rule was typed by hand, so no Border button is on. Press one, then Undo.', { page: 0, part: 0, open: ['Border'], set: 3, at: '.comp-box' }],
];
const tip = h('span', { class: 'vc-tip' });
const buttons = MOMENTS.map((m) => h('button', { type: 'button', 'data-moment': m[0], onclick: () => go(m) }, `${m[0]} · ${m[1]}`));
document.body.prepend(h('div', { class: 'vc-strip', role: 'group', 'aria-label': 'Mock-up: jump to a moment' }, h('strong', {}, 'Mock-up'), ...buttons, tip));

function go([id, , words, m]) {
  document.querySelector('.vc-all')?.close();
  if (state.view !== 'edit') setView('edit');
  openMade(clubSite(m)); reset(m); chooseSet(m.set || 4);
  if (m.page) goToPage(state.project.pages[m.page].id);
  const top = page().children, part = m.part === 'card' ? top.find((n) => n.type === 'cards').children[0] : top[m.part];
  pick(part.id); state.message = state.css = '';
  tip.textContent = words;
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.moment === id));
  requestAnimationFrame(() => { document.querySelector(m.at || '.vc')?.scrollIntoView({ block: 'start' }); if (!m.at) seeNote(document.querySelector('.props')); document.querySelector('.message').hidden = true; if (m.show) showAll(part, m.show, 'Every “Club banner”'); });
}
state.set = 4;
const start = MOMENTS.find((m) => '#' + m[0] === location.hash) || MOMENTS[0];
const frame = document.querySelector('.sheet iframe');
if (frame.contentDocument?.head?.querySelectorAll('style').length === 3) go(start); else frame.addEventListener('load', () => go(start), { once: true });
