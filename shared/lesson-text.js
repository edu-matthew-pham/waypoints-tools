// A lesson's words as elements: paragraphs, lists, bold, italic, code and links. It only ever makes text and these few
// elements, never HTML from the lesson, so a lesson can't put a script on the page.
const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };

// full: tables and ``` code too, and lists whose items have more in them (see fuller, below)
// button(words): what to show for **bold** words that name a button, or nothing to leave them bold. full only
export function markdown(src, { full = false, button } = {}) {
  if (full) return fuller(String(src || '').split('\n'), button);
  const frag = document.createDocumentFragment();
  const blocks = String(src || '').split(/\n\s*\n/);
  for (const b of blocks) {
    const lines = b.split('\n');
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
function table([head, , ...rows], button) {
  const row = (line, tag) => el('tr', {}, ...cells(line).map((c) => el(tag, {}, ...inline(c, button))));
  return el('table', {}, row(head, 'th'), ...rows.filter((l) => l.trim()).map((l) => row(l, 'td')));
}
const ROW = /^\s*\|.*\|\s*$/, FENCE = /^```(.*)$/, ITEM = /^(?:(\d+)\.|[-*])\s+/;
function fuller(lines, button) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < lines.length;) {
    const line = lines[i], start = i, fence = FENCE.exec(line), item = ITEM.exec(line);
    if (!line.trim()) { i++; continue; }
    if (fence) {
      i++; while (i < lines.length && !/^```\s*$/.test(lines[i])) i++;
      frag.append(codeBlock(lines.slice(start + 1, i++).join('\n'), fence[1]));
    } else if (ROW.test(line) && /^\s*\|[\s|:-]+\|\s*$/.test(lines[i + 1] || '')) {
      while (i < lines.length && ROW.test(lines[i])) i++;
      frag.append(table(lines.slice(start, i), button));
    } else if (item) {
      const list = el(item[1] ? 'ol' : 'ul', item[1] && item[1] !== '1' ? { start: item[1] } : {}), same = (l) => { const m = ITEM.exec(l || ''); return m && !!m[1] === !!item[1]; };
      while (same(lines[i])) { // what's indented under an item is in it, blank lines and code too
        const mine = [lines[i].replace(ITEM, '')]; i++;
        for (; i < lines.length; i++) {
          if (/^\s{2,}\S/.test(lines[i])) mine.push(lines[i].replace(/^ {1,3}/, ''));
          else if (!lines[i].trim()) { const next = lines.slice(i).find((l) => l.trim()); if (!next || !/^\s{2,}/.test(next)) break; mine.push(''); } else if (ITEM.test(lines[i]) || FENCE.test(lines[i]) || !lines[i - 1].trim()) break; else mine.push(lines[i].trim());
        }
        while (i < lines.length && !lines[i].trim() && same(lines.slice(i).find((l) => l.trim()))) i++;
        const words = mine.findIndex((l, k) => k && (!l.trim() || FENCE.test(l) || ITEM.test(l))), first = words < 0 ? mine : mine.slice(0, words);
        list.append(el('li', {}, ...inline(first.map((l) => l.trim()).join(' '), button), ...(words < 0 ? [] : [fuller(mine.slice(words), button)])));
      }
      frag.append(list);
    } else {
      i++; while (i < lines.length && lines[i].trim() && !FENCE.test(lines[i]) && !ITEM.test(lines[i])) i++;
      const txt = lines.slice(start, i).map((l) => l.trim()).join(' '); if (!/^!\[[^\]]*\]\([^)]*\)$/.test(txt)) frag.append(el('p', {}, ...inline(txt, button)));
    }
  }
  return frag;
}
// ```html find="</h2>" marks that part of the code, to say where to look. (The website shows the code without the mark.)
function codeBlock(code, info) {
  const find = /\bfind="([^"]+)"/.exec(info)?.[1], at = find ? code.indexOf(find) : -1;
  return el('pre', {}, el('code', {}, ...(at < 0 ? [code] : [code.slice(0, at), el('mark', {}, find), code.slice(at + find.length)])));
}
function inline(text, button) {
  const out = [];
  const re = /!\[[^\]]*\]\([^)]*\)|\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    out.push(text.slice(last, m.index));
    if (m[1]) out.push(button?.(m[1]) || el('strong', {}, ...inline(m[1], button)));
    else if (m[2]) out.push(el('em', {}, ...inline(m[2], button)));
    else if (m[3]) out.push(el('code', {}, m[3]));
    else if (m[4]) out.push(/^https?:\/\//.test(m[5]) ? el('a', { href: m[5], target: '_blank', rel: 'noopener' }, m[4]) : m[4]);
    last = re.lastIndex;
  }
  out.push(text.slice(last));
  return out;
}
