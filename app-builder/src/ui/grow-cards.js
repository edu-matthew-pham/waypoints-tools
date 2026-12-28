// Long words on a card (Cards you design): a Text that needs more room than it was given gets it. The things under it move
// down, a box around it gets taller, and so does the card, so a long message shows in full. Only while the app runs, and
// only when words would have been cut off: a card whose words fit is left exactly as it was designed.
const SLACK = 4; // a line that's a few pixels tight was always drawn that way

// parts: [{ x, y, w, h, needs }] on one card, needs being the height its words take (0 for anything else)
//   → { parts: [{ y, h }], more }   where each goes, and how much taller the card is
export function growCard(parts) {
  const out = parts.map((p) => ({ y: p.y, h: p.h })), order = parts.map((_, i) => i).sort((a, b) => parts[a].y - parts[b].y || parts[b].h - parts[a].h);
  const end = (p) => p.y + p.h, meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w;
  // how far everything from this height down has to move, going down the card
  const grown = []; // [{ from, by }]: below from, things are by lower
  const down = (y) => grown.reduce((m, g) => (y >= g.from - 1 ? Math.max(m, g.by) : m), 0);
  for (const i of order) {
    const p = parts[i], by = down(p.y), extra = p.needs > p.h + SLACK ? p.needs - p.h : 0;
    out[i] = { y: p.y + by, h: p.h + extra };
    if (extra) grown.push({ from: end(p), by: by + extra });
  }
  // a box drawn around words that grew
  for (const [i, p] of parts.entries()) if (!p.needs) {
    const inside = parts.filter((q, j) => j !== i && q.h < p.h && q.y >= p.y && end(q) <= end(p) && meets(p, q));
    if (inside.length) out[i].h = Math.max(out[i].h, p.h + Math.max(...inside.map((q) => { const o = out[parts.indexOf(q)]; return o.y + o.h - end(q); })) - (out[i].y - p.y));
  }
  const bottom = (list) => Math.max(0, ...list.map(end));
  return { parts: out, more: Math.max(0, bottom(out) - bottom(parts)) };
}

// How tall each Text's words are at its width, whatever its own height. All at once, as asking one by one is slow
export function wordsHeights(els) {
  const had = els.map((el) => el.style.height);
  for (const el of els) el.style.height = 'auto';
  const tall = els.map((el) => el.offsetHeight);
  els.forEach((el, i) => { el.style.height = had[i]; });
  return tall;
}
