// The Events tab's Text view (event text, core/event-text.js): read-only for now, with Copy.
// Display only: lines are indented by heading level and coloured like the blocks (amber conditions, blue actions,
// faded #, quoted text and {values} highlighted). The text underneath stays plain Markdown, and Copy copies that.
// Built with text nodes only (names and quoted text come from the student's app).
import { h } from './dom.js';

// "text with {values}" and {values} outside quotes: [kind, text] pieces
function pieces(s) {
  const out = [];
  const re = /"(?:[^"\\]|\\.)*"|\{[^{}]*\}/g;
  let at = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > at) out.push(['', s.slice(at, m.index)]);
    if (m[0][0] === '{') out.push(['et-val', m[0]]);
    else {
      // inside quotes, {values} stand out from the plain text around them
      const q = h('span', { class: 'et-str' });
      for (const part of m[0].split(/(\{[^{}]*\})/)) if (part) q.append(part[0] === '{' ? h('span', { class: 'et-val' }, part) : part);
      out.push([q, '']);
    }
    at = re.lastIndex;
  }
  if (at < s.length) out.push(['', s.slice(at)]);
  return out.map(([k, t]) => (typeof k !== 'string' ? k : k ? h('span', { class: k }, t) : t));
}

// One element per line. Indent: a ## event at 0, each sub-event one more; actions one deeper than their event;
// "- " lines straight under a # section (app lines, objects) at 0, keeping their own leading spaces.
export function drawEventText(el, text) {
  let depth = -1; // the heading level of the event we are in (-1: none yet in this section)
  const rows = text.replace(/\n$/, '').split('\n').map((line) => {
    const head = /^(#+) (.*)$/.exec(line);
    if (head) {
      const n = head[1].length;
      depth = n === 1 ? -1 : n - 2;
      return h('div', { class: 'et-line ' + (n === 1 ? 'et-section' : 'et-event'), style: `--d:${Math.max(0, depth)}` },
        h('span', { class: 'et-mark' }, head[1] + ' '), h('span', { class: n === 1 ? '' : 'et-cond' }, ...pieces(head[2])));
    }
    if (line.trimStart().startsWith('//')) { depth = -1; return h('div', { class: 'et-line et-comment' }, line); }
    if (line === '---') return h('div', { class: 'et-line et-rule' }, line);
    const item = /^(\s*)- (.*)$/.exec(line);
    if (item) {
      const action = depth >= 0 && !item[1];
      return h('div', { class: 'et-line' + (action ? ' et-act' : ''), style: `--d:${action ? depth + 1 : 0}` },
        item[1], h('span', { class: 'et-mark' }, '- '), ...pieces(item[2]));
    }
    return h('div', { class: 'et-line' }, line || ' ');
  });
  el.replaceChildren(...rows);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  const ta = h('textarea', { style: 'position:fixed;left:-9999px', 'aria-hidden': 'true' });
  ta.value = text;
  document.body.append(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* ignore */ }
  ta.remove();
  return ok;
}
