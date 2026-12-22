// Which opening tag goes with which closing tag, for the marks in the code box.
//   tagPairs(html) -> [{ name, from, to, mate, alone }]   mate: the other one of the pair; alone: it needs one and hasn't got it
// A closing tag goes with the nearest one of its name that's open. With boxes of the same kind inside each other, nobody can say which
// was left open (check.js says so too), so none of those is called alone. Tags HTML lets you leave open aren't either, but <p> and <li> are.
import { endsItself, isHeading, isTag, mayStayOpen, readTag } from './check.js';

const NEVER_NESTED = (name) => isHeading(name) || name === 'p' || name === 'li' || name === 'a';
export function tagPairs(html) {
  const all = [], open = [], lower = html.toLowerCase(); let i = 0;
  while ((i = html.indexOf('<', i)) >= 0) {
    if (html.startsWith('<!--', i)) { i = html.indexOf('-->', i + 4); if (i < 0) break; continue; }
    const m = /^<(\/?)([a-z][a-z0-9-]*)/i.exec(html.slice(i, i + 60));
    if (!m) { i++; continue; }
    const name = m[2].toLowerCase(), t = readTag(html, i + m[0].length), x = { name, from: i, to: t.end, mate: null, alone: false };
    i = t.end;
    if (t.problem || !isTag(name) || endsItself(name) || t.selfClosing) continue; // the checker has its own words for these
    all.push(x);
    if (!m[1]) {
      open.push(x);
      if (name === 'script' || name === 'style' || name === 'textarea' || name === 'svg') { const end = lower.indexOf('</' + name, i); i = end < 0 ? html.length : end; }
      continue;
    }
    const k = open.findLastIndex((o) => o.name === name);
    if (k < 0) { x.alone = true; continue; }
    const [was, ...left] = open.splice(k); was.mate = x; x.mate = was; left.forEach(lonely);
  }
  open.forEach(lonely); return all;
  function lonely(x) { x.alone = !mayStayOpen(x.name) && (NEVER_NESTED(x.name) || !all.some((o) => o.name === x.name && o.mate && o.from > x.from && o.mate.from > o.from)); }
}
