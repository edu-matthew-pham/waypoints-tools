// Picking from a long list by typing (31 Dec 2026): a Dropdown with search on. Rules only, no DOM and no running app:
// ui/stage-pick.js listens, component-ui.js draws it.
//
// Settings on the copy, both off until they're chosen, so a Dropdown from before looks and works as it did:
//   search  true: a box to type in, and the choices that match
//   also    more columns of the same table, with commas ("suburb, phone"): shown beside each choice, and searched too
//
// It holds what a Dropdown holds: .value, one of the choices, or '' when nothing is chosen. It starts with nothing chosen,
// as the first of 300 customers is never the one that's wanted.
import { fmt } from '../../../event-core/expr.js';
import { dropdownOptions } from './components.js';
import { namesOf } from './table-view.js';

export const MOST = 50; // choices drawn at a time: more than that is quicker to type than to scroll

// Upper or lower case and accents don't matter: "jose" finds José
const plain = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// The choices, each offered once: [{ value, note }]
export function choicesOf(props, items, fields) {
  const values = dropdownOptions(props, items, fields), also = props.source ? namesOf(props.also) : [], out = new Map();
  values.forEach((value, i) => {
    if (value === '' || out.has(value)) return;
    const row = items?.[i];
    out.set(value, { value, note: row && typeof row === 'object' ? also.map((f) => fmt(row[f] ?? '')).filter(Boolean).join(' · ') : '' });
  });
  return [...out.values()];
}

// Every word typed has to be somewhere in the choice or beside it. Those that begin with what was typed come first, then
// those with a word that does, then the rest, each in the table's own order.
export function matching(choices, words) {
  const typed = plain(words), want = typed.split(/\s+/).filter(Boolean);
  if (!want.length) return choices;
  const rank = (c) => {
    const v = plain(c.value), all = `${v} ${plain(c.note)}`;
    if (!want.every((w) => all.includes(w))) return -1;
    return v.startsWith(typed) ? 0 : ` ${v}`.includes(` ${want[0]}`) ? 1 : 2;
  };
  return choices.map((c) => [rank(c), c]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
}

// What leaving the box means. Nothing typed is nothing chosen; a choice typed in full is that choice; anything else isn't
// a choice, so null: it goes back to what it was.
export function settled(choices, words) {
  const typed = plain(words);
  if (!typed) return '';
  return (choices.find((c) => c.value === String(words).trim()) || choices.find((c) => plain(c.value) === typed))?.value ?? null;
}
