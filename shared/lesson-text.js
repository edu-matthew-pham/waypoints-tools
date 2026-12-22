// A lesson's words as elements: paragraphs, lists, bold, italic, code and links. It only ever makes text and these few
// elements, never HTML from the lesson, so a lesson can't put a script on the page.
const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };

// full: tables and ``` code too, for lessons that use them
export function markdown(src, { full = false } = {}) {
  const frag = document.createDocumentFragment();
  const text = String(src || '');
  if (full && /^```/m.test(text)) { // each code block by itself, as it can have empty lines in it
    text.split(/^```[^\n]*\n([\s\S]*?)\n?^```[ \t]*$/m).forEach((part, i) => frag.append(i % 2 ? el('pre', {}, el('code', {}, part)) : markdown(part, { full })));
    return frag;
  }
  const blocks = text.split(/\n\s*\n/);
  for (const b of blocks) {
    const lines = b.split('\n');
    if (full && /^\s*\|.*\|\s*$/.test(lines[0]) && /^\s*\|[\s|:-]+\|\s*$/.test(lines[1] || '')) { frag.append(table(lines)); continue; }
    const kind = /^\s*\d+\.\s/.test(lines[0]) ? 'ol' : /^\s*[-*]\s/.test(lines[0]) ? 'ul' : 'p';
    if (kind === 'p') { const txt = lines.join(' ').trim(); if (txt && !/^!\[[^\]]*\]\([^)]*\)$/.test(txt)) frag.append(el('p', {}, ...inline(txt))); continue; }
    const list = el(kind, {});
    for (const line of lines) {
      const m = line.match(kind === 'ol' ? /^\s*\d+\.\s+(.*)$/ : /^\s*[-*]\s+(.*)$/);
      if (m) { list.append(el('li', {})); list.lastChild.dataset.src = m[1]; }
      else if (list.lastChild) list.lastChild.dataset.src += ' ' + line.trim();
    }
    for (const li of list.children) { li.append(...inline(li.dataset.src)); delete li.dataset.src; }
    frag.append(list);
  }
  return frag;
}
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
function table([head, , ...rows]) {
  const row = (line, tag) => el('tr', {}, ...cells(line).map((c) => el(tag, {}, ...inline(c))));
  return el('table', {}, row(head, 'th'), ...rows.filter((l) => l.trim()).map((l) => row(l, 'td')));
}
function inline(text) {
  const out = [];
  const re = /!\[[^\]]*\]\([^)]*\)|\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    out.push(text.slice(last, m.index));
    if (m[1]) out.push(el('strong', {}, ...inline(m[1])));
    else if (m[2]) out.push(el('em', {}, ...inline(m[2])));
    else if (m[3]) out.push(el('code', {}, m[3]));
    else if (m[4]) out.push(/^https?:\/\//.test(m[5]) ? el('a', { href: m[5], target: '_blank', rel: 'noopener' }, m[4]) : m[4]);
    last = re.lastIndex;
  }
  out.push(text.slice(last));
  return out;
}
