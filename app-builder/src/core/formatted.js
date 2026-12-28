// Formatted text (2.58.0): words with Markdown's marks, as a plain tree. No DOM, and never HTML: a < is only ever a <.
//   # Heading, ## and ###   **bold**  *italic*  ~~crossed out~~  `code`  - list  1. list  - [x] done  > quote  --- line
//   [words](https://… or an email, a phone number, or a screen's name)   ![what it shows](a picture's name)   | tables |
// A block is { t: 'h' | 'p' | 'list' | 'quote' | 'code' | 'line' | 'table', ... }. Words are [text or { t, kids | text, to }].
const ITEM = /^(\s*)(?:([-*+])|(\d{1,9})[.)])\s+(.*)$/, FENCE = /^\s*(```|~~~)/, HEAD = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/, LINE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/, ROW = /^\s*\|.*\|\s*$/, SPLIT = /^\s*\|[\s|:-]*-[\s|:-]*\|\s*$/;

export const blocksOf = (src) => read(String(src ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n'), 0);

function read(lines, deep) {
  const out = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i]; let m;
    if (!line.trim()) { i++; continue; }
    if ((m = FENCE.exec(line))) {
      const from = ++i, end = new RegExp(`^\\s*${m[1]}\\s*$`);
      while (i < lines.length && !end.test(lines[i])) i++;
      out.push({ t: 'code', text: lines.slice(from, i++).join('\n') });
    } else if ((m = HEAD.exec(line))) { out.push({ t: 'h', level: Math.min(3, m[1].length), words: wordsOf(m[2]) }); i++; }
    else if (LINE.test(line)) { out.push({ t: 'line' }); i++; }
    else if (/^\s{0,3}>/.test(line) && deep < 6) {
      const own = [];
      while (i < lines.length && /^\s{0,3}>/.test(lines[i])) own.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push({ t: 'quote', blocks: read(own, deep + 1) });
    } else if (ROW.test(line) && SPLIT.test(lines[i + 1] || '')) {
      const from = i;
      while (i < lines.length && ROW.test(lines[i])) i++;
      const cells = (l) => l.trim().slice(1, -1).split(/(?<!\\)\|/).map((c) => wordsOf(c.trim().replace(/\\\|/g, '|')));
      out.push({ t: 'table', head: cells(lines[from]), rows: lines.slice(from + 2, i).map(cells) });
    } else if ((m = ITEM.exec(line)) && deep < 6) i = list(lines, i, m, out, deep);
    else {
      const from = i++;
      while (i < lines.length && lines[i].trim() && !HEAD.test(lines[i]) && !FENCE.test(lines[i]) && !LINE.test(lines[i]) && !ITEM.test(lines[i]) && !/^\s{0,3}>/.test(lines[i])) i++;
      out.push({ t: 'p', words: lined(lines.slice(from, i)) });
    }
  }
  return out;
}
// a new line stays one, as someone typing an address in a box expects
const lined = (lines) => lines.flatMap((l, i) => (i ? [{ t: 'br' }, ...wordsOf(l.trim())] : wordsOf(l.trim())));

function list(lines, i, first, out, deep) {
  const numbered = first[3] !== undefined, edge = first[1].length, items = [];
  const starts = (l) => { const m = ITEM.exec(l || ''); return m && m[1].length >= edge && m[1].length < edge + 2 && (m[3] !== undefined) === numbered ? m : null; };
  for (let m; i < lines.length && !LINE.test(lines[i]) && (m = starts(lines[i]));) {
    const tick = /^\[([ xX])\]\s+(.*)$/.exec(m[4]), words = [tick ? tick[2] : m[4]], inside = [];
    for (i++; i < lines.length; i++) {
      const l = lines[i];
      if (!l.trim()) { const next = lines.slice(i).find((x) => x.trim()); if (next && /^\s*/.exec(next)[0].length >= edge + 2) { inside.push(''); continue; } break; }
      if (/^\s*/.exec(l)[0].length >= edge + 2) { if (inside.length || ITEM.test(l) || FENCE.test(l) || !lines[i - 1].trim()) inside.push(l.slice(edge + 2)); else words.push(l); continue; }
      break;
    }
    items.push({ words: lined(words), blocks: read(inside, deep + 1), ...(tick ? { done: tick[1] !== ' ' } : {}) });
    while (i < lines.length && !lines[i].trim() && starts(lines.slice(i).find((x) => x.trim()))) i++;
  }
  out.push({ t: 'list', numbered, start: numbered ? Number(first[3]) : 1, items });
  return i;
}

const IN = /\\([\\`*_~[\]()#>|!-])|`([^`\n]+)`|!\[([^\]]*)\]\(([^)\n]+)\)|\[([^\]\n]+)\]\(((?:[^()\n]|\([^()\n]*\))+)\)|\*\*(?=\S)(.+?)(?<=\S)\*\*(?!\*)|~~(?=\S)(.+?)(?<=\S)~~|\*(?=[^\s*])(.+?)(?<=[^\s*])\*|(?<![\w_])_(?=\S)(.+?)(?<=\S)_(?!\w)|(https?:\/\/[^\s<>]*[^\s<>.,;:!?)'"\]])/g;
export function wordsOf(text, deep = 0) {
  if (deep > 6 || text.length > 5000) return [text]; // a line longer than that is somebody trying to stop the app
  const out = []; let last = 0;
  const say = (s) => { if (!s) return; if (typeof out.at(-1) === 'string') out[out.length - 1] += s; else out.push(s); };
  for (const m of String(text).matchAll(IN)) {
    say(text.slice(last, m.index)); last = m.index + m[0].length;
    const kids = (s) => wordsOf(s, deep + 1);
    if (m[1] !== undefined) say(m[1]);
    else if (m[2] !== undefined) out.push({ t: 'code', text: m[2] });
    else if (m[4] !== undefined) out.push({ t: 'picture', text: m[3], to: m[4].trim() });
    else if (m[6] !== undefined) out.push({ t: 'link', kids: [m[5]].flatMap((s) => kids(s).map((k) => (k.t === 'link' ? k.kids.join('') : k))), to: m[6].trim() });
    else if (m[7] !== undefined) out.push({ t: 'bold', kids: kids(m[7]) });
    else if (m[8] !== undefined) out.push({ t: 'gone', kids: kids(m[8]) });
    else if (m[9] !== undefined || m[10] !== undefined) out.push({ t: 'italic', kids: kids(m[9] ?? m[10]) });
    else if (m[11]) out.push({ t: 'link', kids: [m[11]], to: m[11] });
  }
  say(text.slice(last));
  return out;
}

// Where a link goes: { screen } for one of the app's screens by name, { href } for the web, an email or a phone number,
// or null, and then it's only words. Nothing else can be opened, so not javascript: or a file.
export function placeFor(to, screens = []) {
  const t = String(to ?? '').trim(), screen = screens.find((s) => s.toLowerCase() === t.toLowerCase());
  if (screen) return { screen };
  if (/^https?:\/\/[^\s]+$/i.test(t) || /^mailto:[^\s@]+@[^\s@]+$/i.test(t) || /^tel:\+?[\d ()-]+$/i.test(t)) return { href: t };
  if (/^[^\s@:/]+@[^\s@:/]+\.[^\s@:/]+$/.test(t)) return { href: 'mailto:' + t };
  if (/^\+?[\d ()-]{6,}$/.test(t)) return { href: 'tel:' + t.replace(/[^\d+]/g, '') };
  return null;
}
// every place its links name, for checking them before the app runs
export function linksIn(src) {
  const out = [], look = (x) => { if (Array.isArray(x)) x.forEach(look); else if (x && typeof x === 'object') { if (x.t === 'link') out.push(x.to); Object.values(x).forEach(look); } };
  look(blocksOf(src));
  return out;
}
