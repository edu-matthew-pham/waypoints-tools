// How two things are compared, said as a sign and in words: "< is less than". The sign has the colour signs have in a formula,
// so it stands apart from the words (30 Dec 2026). Event text and saved files keep only the sign.
import { h } from './dom.js';

const SIGNS = new Set(['=', '≠', '<', '≤', '>', '≥']);
// for a list, where a browser can't colour part of a choice
export const comparisonLabel = (id, words) => (SIGNS.has(id) ? `${id}\u2002${words}` : words);
export const comparison = (id, words) => [SIGNS.has(id) ? h('span', { class: 'op-sign' }, id) : null, SIGNS.has(id) ? ' ' : null, h('span', { class: 'op-words' }, words)];

// The list itself, with its choice drawn on top in two colours. choices: [[id, words]]. The list under it does the work, so
// the keyboard, a screen reader and a phone's own picker are as for any list
export function comparisonPick(select, choices) {
  const face = h('span', { class: 'op-face', 'aria-hidden': 'true' });
  const draw = () => { const found = choices.find(([id]) => id === select.value); face.replaceChildren(...(found ? comparison(...found).filter(Boolean) : [select.selectedOptions[0]?.textContent ?? ''])); };
  select.addEventListener('change', draw);
  draw();
  const el = h('span', { class: 'op-pick' + (select.classList.contains('bad') ? ' bad' : '') }, face, select);
  el.redraw = draw; // after the choice is changed from code
  return el;
}
