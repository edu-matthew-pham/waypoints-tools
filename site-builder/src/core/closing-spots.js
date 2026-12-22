// Where a missing closing tag could go, for a student who asks. Only ever a suggestion: what they meant can't be known, so
// it goes by clues they left (indenting, what comes next), says which, and says nothing when there's no good one.
//   spotsFor(node, parent, html) -> [{ at: 'end' | 'above' | 'last', line, why, tag }], likeliest first. node: from structure.js, with `unclosed`
//     end: at the end of that line. above: on a line of its own above that one. last: after everything (line: the last one)
//     why: which clue. 'words' the heading's own words end there; 'indent' that line is back out; 'next' something that
//          doesn't belong inside starts there; 'twin' another of the same starts there; 'all' everything below belongs in it
// How good it is: closing tags were taken one at a time out of 18 pages (the templates, and six typed by hand). With indenting
// the first spot was right all 179 times. Without it, 119 of 124, and it said nothing 55 times. Clues that did worse were left out.
import { inText } from './structure-words.js';

const HEADING = /^h[1-6]$/, PARTS = ['section', 'article', 'header', 'footer', 'main', 'nav', 'aside'];
const BOXES = [...PARTS, 'div', 'ul', 'ol', 'figure', 'form', 'blockquote', 'details', 'table'];
const BELONGS = { ul: ['li'], ol: ['li'], nav: ['a', 'ul', 'ol', 'button'], figure: ['img', 'figcaption', 'a', 'svg', 'picture', 'video'] };

export function spotsFor(node, parent, html) {
  const u = node.unclosed, lines = html.split('\n');
  if (!u || u.mistyped) return [];
  if (HEADING.test(node.tag)) return heading(node, lines, html);
  if (!BOXES.includes(node.tag)) return [];
  const spot = (at, line, why, tag = node.tag) => ({ at, line, why, tag }), indent = (n) => /^\s*/.exec(lines[n - 1])[0].replace(/\t/g, '  ').length, blank = (n) => !lines[n - 1].trim();
  // The first line after `from` that's back out as far as it, if what's inside it was indented
  const back = (from) => {
    let n = from + 1; while (n <= lines.length && blank(n)) n++;
    if (n > lines.length || indent(n) <= indent(from)) return null;
    while (n <= lines.length && (blank(n) || indent(n) > indent(from))) n++;
    return n;
  };
  const end = () => { const n = parentEnd(parent, html, u.at); if (n) return spot('above', n, 'all'); let last = lines.length; while (last > 1 && blank(last)) last--; return spot('last', last, 'all'); };
  const out = [], put = (s) => { if (s && !out.some((o) => o.at === s.at && o.line === s.line)) out.push(s); };
  const opened = u.among ? u.among.opened : [u.line];
  for (const from of opened) { // by its indenting, which of them has no end where one should be?
    const n = back(from);
    if (n === null) continue;
    if (n > lines.length) { put(end()); break; }
    if (lines[n - 1].trim().toLowerCase().startsWith(`</${node.tag}`) && indent(n) === indent(from)) continue;
    put(spot('above', n, 'indent')); break;
  }
  const twin = u.among && twinIn(node);
  if (twin) put(spot('above', twin.line, 'twin'));
  if (!out.length || twin) {
    const kids = node.children.filter((c) => c.line > u.line);
    // only for things where it's plain what belongs. For a section or a div, "what comes next" was wrong as often as right
    const next = !u.among && BELONGS[node.tag] ? kids.find((c) => !BELONGS[node.tag].includes(c.tag)) : null;
    if (next) put(spot('above', next.line, 'next'));
  }
  if (twin || (!out.length && BELONGS[node.tag] && !u.among)) put(end());
  return out.slice(0, 2);
}
// One of the same (same tag, same classes) inside another: they were probably meant to be side by side
function twinIn(node) {
  const like = (a, b) => a.tag === b.tag && (a.attrs.class || '').trim() === (b.attrs.class || '').trim();
  const find = (n, above) => { for (const c of n.children) { if (c.line && above.some((a) => like(a, c))) return c; const deeper = find(c, c.line ? [...above, c] : above); if (deeper) return deeper; } return null; };
  return find(node, [node]);
}
// The line the end of the thing round it is on, if that has one
function parentEnd(parent, html, from) {
  if (!parent?.line) return null;
  let depth = 0;
  for (const m of html.slice(from).matchAll(new RegExp(`<(/?)${parent.tag}(?![a-z0-9-])`, 'gi'))) { if (!m[1]) depth++; else if (!depth--) return html.slice(0, from + m.index).split('\n').length; }
  return null;
}
function heading(node, lines, html) {
  const u = node.unclosed, first = html.slice(u.at).split('\n')[0].replace(/^<[^>]*>/, '');
  if (/<(p|div|ul|ol|section|img|h[1-6])[\s>]/i.test(first)) return []; // more on the same line: nowhere simple to point at
  if (first.trim()) return [{ at: 'end', line: u.line, why: 'words', tag: node.tag }];
  let n = u.line; while (n < lines.length && lines[n].trim() && !/^\s*</.test(lines[n])) n++;
  return n > u.line ? [{ at: 'end', line: n, why: 'words', tag: node.tag }] : [];
}

// What to tell the student: [{ spot?, ask?, text }]. from: how many lines come before theirs
export function spotWords(node, spots, from) {
  const it = inText(node), end = `</${node.tag}>`, put = (s) => (s.at === 'above' ? `above line ${s.line + from}` : s.at === 'last' ? `after line ${s.line + from}` : `at the end of line ${s.line + from}`);
  if (!spots.length) return [{ text: `There’s no clear clue here. Find the last thing that belongs inside this ${it}: ${end} goes straight after it.` + (HEADING.test(node.tag) || !BOXES.includes(node.tag) ? '' : ' Indenting what’s inside makes it easier to see.') }];
  if (spots.length > 1) return [{ spot: spots[0], ask: 'Meant to be side by side?', text: `${end} could go ${put(spots[0])}, before the next one starts.` }, { spot: spots[1], ask: 'Meant to be one inside the other?', text: `${end} could go ${put(spots[1])}, at the very end.` }];
  const [s] = spots, n = s.line + from;
  return [{ spot: s, text: { words: `The heading’s words stop here, so ${end} could go ${put(s)}.`, indent: `Line ${n} isn’t indented as far, so the ${it} could end just above it.`,
    next: `Line ${n} doesn’t look like part of the ${it}, so ${end} could go just above it.`, all: `Everything below looks like part of the ${it}, so ${end} could go ${put(s)}.`, twin: `${end} could go ${put(s)}.` }[s.why] }];
}
