// "Did you mean…?" for the text readers. No DOM.
const low = (s) => s.trim().toLowerCase();
// How many letters apart two words are
function apart(a, b) {
  let row = [...b].map((_, i) => i + 1);
  [...a].forEach((x, i) => { let left = i + 1, up = i; row = row.map((above, j) => { const now = Math.min(above + 1, left + 1, up + (x === b[j] ? 0 : 1)); up = above; left = now; return now; }); });
  return row.at(-1) ?? a.length;
}
export function near(word, list) {
  const [best] = list.map((name) => [apart(low(word), low(name)), name]).sort((a, b) => a[0] - b[0]);
  return best && best[0] <= Math.max(1, Math.floor(best[1].length / 3)) ? best[1] : '';
}
export const meant = (word, list) => { const n = near(word, list); return n ? ` Did you mean ${n}?` : ''; };
export const oneOf = (list) => `Use one of these: ${list.join(', ')}.`;
