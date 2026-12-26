// Mock-up. The real Site Builder with site values added, and a dark strip to jump between the moments.
// Nothing is kept: storage.js stands in for this browser's storage, so it can't touch anyone's real sites.
import '../../../src/app.js';
import { h } from '../../../src/ui/dom.js';
import { chooseSet, goToPage, openMade, openSettings, page, pick, setView, state, showBehaviour } from '../../../src/state.js';
import { walk } from '../../../src/core/tree.js';
import { trailSite } from './site.js';
import { forgetValues } from './values-ui.js';

const part = (at) => [...walk(page())].find(({ node }) => at(node.props))?.node.id;
const MOMENTS = [
  ['1', 'Try it as a visitor', 'Turn on expert mode, then open Explore. Press “I found it” a few times, and go back Home. No app is used.', () => setView('preview')],
  ['2', 'The list of values', 'On the right: each value has a name, a kind and a start. Try renaming found, or press “Used in”.', () => openSettings('site')],
  ['3', 'Show when', 'This note shows only in expert mode. Look at Show when on the right, and the yellow tags in the Outline.', () => { goToPage(state.project.pages[2].id); pick(part((p) => p.showWhen)); }],
  ['4', 'A value in words', 'This paragraph has {Site.found} in it. Type in the box on the right, or choose another value to put in.', () => pick(part((p) => /\{Site/.test(p.text || '')))],
  ['5', 'A button changes it', 'Click an action to change it, or press a button on the page. + Add event has “Change a site value” too.', () => { showBehaviour(true); }],
  ['6', 'The same as text', 'The whole site as text, with its values, Show when lines and events. Change it, and the page follows.', () => { document.querySelector('[data-tab=text]')?.click(); }],
];
const tip = h('span', { class: 'mk-tip', role: 'status' });
const buttons = MOMENTS.map((m) => h('button', { type: 'button', 'data-moment': m[0], onclick: () => go(m) }, `${m[0]} · ${m[1]}`));
document.body.prepend(h('div', { class: 'mk-strip', role: 'group', 'aria-label': 'Mock-up: jump to a moment' }, h('strong', {}, 'Mock-up'), ...buttons, tip));
function go([id, , words, show]) {
  document.querySelector('dialog[open] header button')?.click();
  if (state.behaviourShown) showBehaviour(false);
  if (state.view !== 'edit') setView('edit');
  forgetValues(); openMade(trailSite()); chooseSet(4);
  document.querySelector('[data-tab=outline]')?.click();
  show(); state.message = state.css = '';
  tip.textContent = words;
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.moment === id));
  requestAnimationFrame(() => {
    document.querySelector('.message').hidden = true;
    if (id === '6') document.querySelector('.text-typing').parentElement.parentElement.scrollTop = 0;
    const at = { 2: '.sv', 3: '.sv-when' }[id]; if (at) document.querySelector(at)?.scrollIntoView({ block: 'start' });
  });
}
const first = MOMENTS.find((m) => '#' + m[0] === location.hash) || MOMENTS[0], frame = document.querySelector('.sheet iframe');
if (frame.contentDocument?.head?.querySelectorAll('style').length === 3) go(first); else frame.addEventListener('load', () => go(first), { once: true });
