// The bit of Markdown a sentence can use: **bold**, *italic* and [words](address). Only in paragraphs and list items; headings,
// lists and the rest are parts of the outline, so there's one way to make each. No DOM.
// What doesn't make sense stays as typed: a ** with no partner is two stars, and so are the stars in 5 * 3 * 2 or 5*3*2.
// (That last one, and no _underscores_, is where this is gentler than full Markdown.) A \ before a symbol keeps it as it is.
export const RICH = ['paragraph', 'item'];
const LINK = /\[((?:\\.|[^\[\]\\])+)\]\(((?:[^\s()]|\([^\s()]*\))*)\)/y;
const linkAt = (s, i) => { LINK.lastIndex = i; return LINK.exec(s); };
const letter = (c) => !!c && /[\p{L}\p{N}]/u.test(c), space = (c) => !c || /\s/.test(c);

// -> [{ text } | { type: 'strong' | 'em' | 'a', from, to, inner: [from, to], href?, hrefAt?, children }], places counted in the whole text
export function parse(text, from = 0, to = text.length, inLink = false) {
  const s = text.slice(0, to), out = []; let i = from, plain = '';
  const push = (token) => { if (plain) out.push({ text: plain }); plain = ''; out.push(token); i = token.to; };
  // where the matching * or ** is, passing over links, \* and the other kind of star
  const partner = (mark) => {
    for (let j = i + mark.length; j < to; j++) {
      const link = s[j] === '[' && linkAt(s, j);
      if (s[j] === '\\') { j++; continue; }
      if (link) { j += link[0].length - 1; continue; }
      if (s[j] !== '*') continue;
      if (mark === '**') { if (s[j + 1] !== '*') continue; while (s[j + 2] === '*') j++; if (!space(s[j - 1]) && j > i + 2) return j; j++; } else if (s[j + 1] === '*' ) j++; else if (!space(s[j - 1]) && !letter(s[j + 1])) return j;
    }
    return -1;
  };
  while (i < to) {
    const c = s[i];
    if (c === '\\' && /[*[\]\\]/.test(s[i + 1] || '')) { plain += s[i + 1]; i += 2; continue; }
    if (c === '*') {
      const mark = s[i + 1] === '*' ? '**' : '*', end = space(s[i + mark.length]) || (mark === '*' && letter(s[i - 1])) ? -1 : partner(mark);
      if (end > 0) { push({ type: mark === '**' ? 'strong' : 'em', from: i, to: end + mark.length, inner: [i + mark.length, end], children: parse(text, i + mark.length, end, inLink) }); continue; }
      plain += mark; i += mark.length; continue;
    }
    const m = c === '[' && !inLink && linkAt(s, i);
    if (m) { const at = i + 1 + m[1].length; push({ type: 'a', from: i, to: i + m[0].length, inner: [i + 1, at], href: m[2], hrefAt: [at + 2, at + 2 + m[2].length], children: parse(text, i + 1, at, true) }); continue; }
    plain += c; i++;
  }
  if (plain) out.push({ text: plain });
  return out;
}
function* tokens(list) { for (const t of list) if (t.type) { yield t; yield* tokens(t.children); } }
const all = (text) => [...tokens(parse(String(text ?? '')))];
const words = (list) => list.map((t) => (t.type ? words(t.children) : t.text)).join('');

export const plainWords = (text) => words(parse(String(text ?? ''))); // without the symbols: for the outline
export const linksIn = (text) => all(text).filter((t) => t.type === 'a').map((t) => t.href);
export const marksIn = (text) => ['strong', 'em', 'a'].filter((k) => all(text).some((t) => t.type === k)); // the kinds of symbol used
export const hasMarks = (text) => all(text).length > 0;
// Change where links go: change(href) gives the new address
export function changeLinks(text, change) {
  for (const t of all(text).filter((x) => x.type === 'a').reverse()) text = text.slice(0, t.hrefAt[0]) + change(t.href) + text.slice(t.hrefAt[1]);
  return text;
}
// Words from before sentences had Markdown: keep them looking just as they did
export const asTyped = (text) => (typeof text === 'string' && plainWords(text) !== text ? text.replace(/[*[\]\\]/g, '\\$&') : text);

// ---- What the buttons do: each takes the text and what's selected, and gives { text, from, to } or null ----
const around = (text, from, to) => { // no spaces at the ends, whole words, and never half a link
  while (from < to && space(text[from])) from++;
  while (to > from && space(text[to - 1])) to--;
  if (letter(text[from - 1]) && letter(text[from])) while (letter(text[from - 1])) from--;
  if (letter(text[to]) && letter(text[to - 1])) while (letter(text[to])) to++;
  for (const t of all(text)) if (t.type === 'a' && from < t.to && to > t.from && !(from >= t.inner[0] && to <= t.inner[1])) { from = Math.min(from, t.from); to = Math.max(to, t.to); }
  return [from, to];
};
// Bold ('**') or italic ('*'): on, or off if it's already on
export function toggleMark(text, from, to, mark) {
  [from, to] = around(text, from, to);
  const type = mark === '**' ? 'strong' : 'em', m = mark.length;
  if (from === to) return null;
  const cut = (list) => { for (const [a, b] of list.sort((x, y) => y[0] - x[0])) { text = text.slice(0, a) + text.slice(b); for (const k of [0, 1]) { const at = k ? to : from; const less = Math.max(0, Math.min(at, b) - a); if (k) to -= less; else from -= less; } } };
  const marks = all(text).filter((t) => t.type === type), ends = (t) => [[t.from, t.inner[0]], [t.inner[1], t.to]];
  const on = marks.find((t) => from >= t.from && to <= t.to);
  if (on) { cut(ends(on)); return { text, from, to }; }
  const touched = marks.filter((t) => from < t.to && to > t.from); // partly bold: make it all one
  for (const t of touched) { from = Math.min(from, t.from); to = Math.max(to, t.to); }
  cut(touched.flatMap(ends));
  return { text: text.slice(0, from) + mark + text.slice(from, to) + mark + text.slice(to), from: from + m, to: to + m };
}
export const linkTouching = (text, from, to) => all(text).find((t) => t.type === 'a' && from <= t.to && to >= t.from && (from !== to || (from > t.from && from < t.to))) || null;
const address = (href) => href.trim().replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
export function setLink(text, from, to, href) {
  const old = linkTouching(text, from, to);
  if (old) { text = text.slice(0, old.hrefAt[0]) + address(href) + text.slice(old.hrefAt[1]); return { text, from: old.inner[0], to: old.inner[1] }; }
  [from, to] = around(text, from, to);
  for (const t of all(text)) if (t.type !== 'a' && from < t.to && to > t.from && !(from >= t.inner[0] && to <= t.inner[1])) { from = Math.min(from, t.from); to = Math.max(to, t.to); } // not half of something bold
  if (from === to) return null;
  const inside = text.slice(from, to).replace(/(?<!\\)[[\]]/g, '\\$&');
  return { text: `${text.slice(0, from)}[${inside}](${address(href)})${text.slice(to)}`, from: from + 1, to: from + 1 + inside.length };
}
export function removeLink(text, from, to) {
  const t = linkTouching(text, from, to);
  return t && { text: text.slice(0, t.from) + text.slice(...t.inner) + text.slice(t.to), from: t.from, to: t.from + t.inner[1] - t.inner[0] };
}
// Enter in the middle: what's bold stays bold in both halves, and a link isn't cut in two
export function splitSentence(text, from, to = from) {
  const place = (at) => { for (const t of all(text)) { if (at > t.from && at <= t.inner[0]) at = t.from; if ((at >= t.inner[1] && at < t.to) || (t.type === 'a' && at > t.from && at < t.to)) at = t.to; } return at; };
  const open = (at) => all(text).filter((t) => t.type !== 'a' && at > t.inner[0] && at < t.inner[1]).map((t) => text.slice(t.from, t.inner[0]));
  const a = place(from), b = Math.max(a, place(to));
  return [text.slice(0, a).trimEnd() + open(a).reverse().join(''), open(b).join('') + text.slice(b).trimStart()];
}
