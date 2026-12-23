// What a browser really makes of some HTML: which thing ended up inside which, including what a missing closing tag did.
// One piece for everything that needs it (the outline of a typed page, and the ticks in guided lessons), so they always agree.
//
//   structureOf(html, parse) -> the page: { tag: 'body', words, children, traced }
//     html:   what goes inside <body>, typed or made by the builder
//     parse:  (text) => a document, from the browser's own reader (there's no DOM in core/):
//             (text) => new DOMParser().parseFromString(text, 'text/html')
//   Each child: { tag, attrs, words, line, children, added?, copyOf?, unclosed? }
//     words     its own words, without those in blocks inside it (so a heading that swallowed a list still has only its title)
//     line      the line its tag was typed on, from 1, or null when that isn't known
//     added     true: nobody typed it. The browser put it in, like the <tbody> in a table
//     copyOf    a line: the browser repeated the tag from there, as it does with a <b> that's never closed
//     unclosed  a mistake left it open: { at, line, holds, copies, among? }
//       at      where its tag starts in the text, as in checkHtml's messages
//       holds   the children it may have caught: those typed on later lines
//       mistyped  true: something was typed for its end, but wrongly (</aritcle>), so nothing needs adding
//       copies  how many times the browser repeated it further down
//       among   when others of the same kind inside it are closed, any of them could be the one that isn't:
//               { opened: [lines], closed: [lines of the ends that are there] }. Then only the outermost has `unclosed`
//   traced: false when the lines couldn't all be worked out. The structure is still right.
//
// How lines are found: a browser doesn't say where an element came from. So the HTML is read twice, once as it is and once
// with a number in every tag. If the numbers changed what the browser made, they aren't used.
import { checkHtml, readTag } from './check.js';

const MARK = 'data-structure-tag', SKIPS = new Set(['script', 'style', 'textarea']);
const WHOLE = new Set(['svg', 'math', 'template', 'script', 'style']); // one thing to a student, whatever is inside
const BLOCKS = new Set('address article aside blockquote body center dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li main menu nav ol option p pre script section select style summary svg table tbody td template tfoot th thead tr ul'.split(' '));

// Every opening tag: { at, nameEnd, line, whole } (whole: false if its end is a guess, as when a quote is missing)
function openings(html) {
  const out = []; let i = 0, line = 1, seen = 0;
  while ((i = html.indexOf('<', i)) >= 0) {
    if (html.startsWith('<!--', i)) { i = html.indexOf('-->', i + 4); if (i < 0) break; continue; }
    const m = /^<([a-z][a-z0-9-]*)/i.exec(html.slice(i, i + 60));
    if (!m) { i++; continue; }
    for (; seen < i; seen++) if (html[seen] === '\n') line++;
    const nameEnd = i + m[0].length, t = readTag(html, nameEnd), name = m[1].toLowerCase();
    out.push({ at: i, nameEnd, line, whole: !t.problem });
    i = t.end;
    if (SKIPS.has(name)) { i = html.toLowerCase().indexOf('</' + name, i); if (i < 0) break; }
  }
  return out;
}
// Where each </name> after a point is, as line numbers
function endsAfter(html, name, at) {
  const out = [], skip = /<!--[\s\S]*?(?:-->|$)|<\/([a-z][a-z0-9-]*)/gi; skip.lastIndex = at;
  for (const m of html.matchAll(skip)) if (m[1]?.toLowerCase() === name) out.push(html.slice(0, m.index).split('\n').length);
  return out;
}
const numbered = (html, tags) => { let out = '', from = 0; tags.forEach((t, n) => { out += html.slice(from, t.nameEnd) + ` ${MARK}="${n}"`; from = t.nameEnd; }); return out + html.slice(from); };
const inPage = (html) => `<!DOCTYPE html>\n<html lang="en">\n<head>\n</head>\n<body>\n${html}\n</body>\n</html>\n`;

// The same tree in both? (Compared by hand, as a template's insides aren't among its children)
function same(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.nodeValue !== b.nodeValue) return false;
  const x = [...(a.attributes || [])], y = [...(b.attributes || [])].filter((t) => t.name !== MARK);
  if (x.length !== y.length || x.some((t, i) => t.name !== y[i].name || t.value !== y[i].value)) return false;
  if (a.content?.nodeType === 11 && !same(a.content, b.content)) return false;
  return a.childNodes.length === b.childNodes.length && [...a.childNodes].every((n, i) => same(n, b.childNodes[i]));
}

export function structureOf(html, parse) {
  const plain = parse(inPage(html)), tags = openings(html), broken = tags.findIndex((t) => !t.whole);
  // all of them; or, if a half-typed tag got in the way, only those before it; or none
  let marks = [], doc = plain;
  for (const some of [tags, broken > 0 ? tags.slice(0, broken) : []]) {
    if (!some.length) continue;
    const tried = parse(inPage(numbered(html, some)));
    if (same(plain.documentElement, tried.documentElement)) { marks = some; doc = tried; break; }
  }
  const traced = marks.length === tags.length, used = new Map(); // mark -> the thing it's on
  const wasOpen = new Set(); // things left open, before the ones inside another of their kind are folded into it
  const left = new Map(checkHtml(html).filter((f) => f.unclosed !== undefined).map((f) => [f.unclosed, !f.never])); // where it starts -> is its end there, but mistyped?

  const read = (el) => {
    const mark = el.getAttribute(MARK), t = mark === null ? null : marks[mark], node = { tag: el.localName, attrs: {}, words: wordsOf(el), line: t?.line ?? null, children: [] };
    for (const a of el.attributes) if (a.name !== MARK) node.attrs[a.name] = a.value;
    if (!t) { if (traced) node.added = true; } else if (used.has(mark)) { node.copyOf = t.line; node.line = null; const first = used.get(mark); if (first.unclosed) first.unclosed.copies++; } else used.set(mark, node);
    if (t && !node.copyOf && left.has(t.at)) { node.unclosed = { at: t.at, line: t.line, holds: [], copies: 0, mistyped: left.get(t.at) }; wasOpen.add(node); }
    if (!WHOLE.has(node.tag)) node.children = [...el.children].map(read);
    if (node.unclosed) {
      node.unclosed.holds = node.children.filter((c) => c.line > t.line);
      const inside = [], look = (n) => n.children.forEach((c) => { if (c.tag === node.tag && c.line) inside.push(c); look(c); });
      look(node);
      const shut = inside.filter((c) => !wasOpen.has(c)).length;
      if (shut) {
        node.unclosed.among = { opened: [t.line, ...inside.map((c) => c.line)], closed: endsAfter(html, node.tag, t.at).slice(0, shut) };
        inside.forEach((c) => { delete c.unclosed; });
      }
    }
    return node;
  };
  return { tag: 'body', words: wordsOf(doc.body), children: [...doc.body.children].map(read), traced };
}
function wordsOf(el) {
  if (WHOLE.has(el.localName)) return '';
  const inside = (n) => [...n.childNodes].map((c) => (c.nodeType === 3 ? c.nodeValue : c.nodeType !== 1 || BLOCKS.has(c.localName) ? ' ' : c.localName === 'br' ? ' ' : inside(c))).join('');
  return inside(el).replace(/\s+/g, ' ').trim();
}
