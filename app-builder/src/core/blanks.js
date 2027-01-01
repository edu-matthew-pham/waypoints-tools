// Blanks to fill in (the HasBlanks behaviour, behaviours.js): words in square brackets, as in "Send it by [date]". No DOM.
// The box's text is all there is to keep. A blank that's been filled in is ordinary words, and one that hasn't still has its
// brackets, so it can be saved to a table, sent or opened again like any other text. The same blank twice is filled in once.
const BLANK = /\[(?=[^[\]\n]*[^\s[\]])([^[\]\n]+)\]/g; // "[ ]" is a box to tick, not a blank

// the words and the blanks, in order: [{ text }, { blank: 'date' }, …]
export function partsOf(text) {
  const all = String(text ?? ''), out = [];
  let at = 0;
  for (const m of all.matchAll(BLANK)) {
    if (m.index > at) out.push({ text: all.slice(at, m.index) });
    out.push({ blank: m[1].trim() });
    at = m.index + m[0].length;
  }
  if (at < all.length) out.push({ text: all.slice(at) });
  return out;
}
export const blanksIn = (text) => [...new Set(partsOf(text).flatMap((p) => (p.blank ? [p.blank] : [])))];
// answers: a Map from a blank to what was typed. An empty one keeps its brackets
export const filledIn = (text, answers) => partsOf(text).map((p) => (p.blank ? (answers.get(p.blank)?.trim() ? answers.get(p.blank) : `[${p.blank}]`) : p.text)).join('');
// an answer with square brackets in it would be another blank
export const asAnswer = (typed) => typed.replaceAll('[', '(').replaceAll(']', ')');

export function blanksProblem(text) {
  const left = blanksIn(text);
  return !left.length ? '' : left.length === 1 ? `Fill in the blank: ${left[0]}.` : `Fill in the ${left.length} blanks that are left.`;
}
