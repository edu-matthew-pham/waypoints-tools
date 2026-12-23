// Puts a chosen picture or sound into HTML a student is typing.
//   putPicture(html, caret, file), putSound(html, caret, file) -> { html, from, to, kept } (from, to: what to select next; kept: a description that was already there)
// Inside an <img> or <audio>, only its address changes. Anywhere else a whole tag goes in, with words to write over, and never in the middle
// of another tag, a comment or a word.
import { DESCRIBE, readTag } from './check.js';

const RAW = /^(script|style|textarea|title|svg)$/;
const lineEnd = (s, i) => { const n = s.indexOf('\n', i); return n < 0 ? s.length : n; };

// The tag, comment or script the caret is inside: { at, end, name, whole } (whole: a tag that's finished properly)
function around(html, caret) {
  let i = 0;
  while ((i = html.indexOf('<', i)) >= 0 && i < caret) {
    const at = i, m = /^<(\/?)([a-z][a-z0-9-]*)/i.exec(html.slice(i, i + 60)); let end, whole = false;
    if (html.startsWith('<!--', i)) { end = html.indexOf('-->', i + 4) + 3; if (end < 3) end = html.length; }
    else if (!m) { i++; continue; }
    else {
      const t = readTag(html, i + m[0].length); end = t.end; whole = !t.problem && !html.slice(at + 1, end).includes('<');
      if (!whole) end = Math.min(end, lineEnd(html, at)); // a quote left open runs on into other lines: only this one is it
      if (!m[1] && whole && RAW.test(m[2].toLowerCase()) && !t.selfClosing) { const to = html.toLowerCase().indexOf('</' + m[2].toLowerCase(), end); if (caret >= end) end = to < 0 ? html.length : html.indexOf('>', to) + 1 || html.length; }
    }
    if (caret < end || (caret === end && !whole && m)) return { at, end, name: m && !m[1] ? m[2].toLowerCase() : '', whole };
    i = Math.max(end, at + 1);
  }
  return null;
}

const escapeAttr = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escapeText = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function putPicture(html, caret, file, { alt = '', credit = '' } = {}) {
  const cleanCredit = String(credit ?? '').replace(/\s+/g, ' ').trim();
  const cleanAlt = String(alt ?? '').replace(/\s+/g, ' ').trim();
  if (cleanCredit) {
    const imgLine = `<img src="${escapeAttr(file)}" alt="${escapeAttr(cleanAlt)}">`;
    const fig = (indent = '') => `<figure class="picture-credit">\n${indent}  ${imgLine}\n${indent}  <figcaption>${escapeText(cleanCredit)}</figcaption>\n${indent}</figure>`;
    const t = around(html, caret);
    let at = caret, moved = false;
    for (let cur = t; cur; cur = around(html, at)) { const next = lineEnd(html, cur.end); moved = true; if (next === at) break; at = next; }
    const start = html.lastIndexOf('\n', at - 1) + 1, end = lineEnd(html, at), indent = /^[ \t]*/.exec(html.slice(start, end))[0];
    const before = html.slice(start, at).trim(), after = html.slice(at, end).trim();
    const block = fig(indent);
    const done = (from, to, pre = '', post = '') => {
      const pos = from + pre.length + block.length;
      return { html: html.slice(0, from) + pre + block + post + html.slice(to), from: pos, to: pos, kept: cleanAlt };
    };
    if (moved || (before && !after)) return done(end, end, '\n' + indent);
    if (!before && !after) return done(at, at);
    if (!before) return done(start + indent.length, start + indent.length, '', '\n' + indent);
    return done(at, at, '\n' + indent);
  }
  const src = `src="${file}"`, fresh = `<img ${src} alt="${DESCRIBE}">`;
  const done = (from, to, tag, before = '', after = '') => {
    const at = from + before.length + tag.indexOf(DESCRIBE);
    return { html: html.slice(0, from) + before + tag + after + html.slice(to), from: at, to: at + DESCRIBE.length, kept: '' };
  };
  const t = around(html, caret);
  if (t?.name === 'img') {
    const was = html.slice(t.at, t.end);
    if (t.whole) return change(html, t, was, src);
    if (/^<img(\s+(src|alt)(\s*=\s*("[^"]*"?|'[^']*'?|[^\s"'>]*))?)*\s*$/i.test(was)) { // half typed, like <img src=": finish it
      const alt = /\salt\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(was), said = alt?.[1] ?? alt?.[2];
      if (!said) return done(t.at, t.end, fresh);
      const start = `<img ${src} alt=${alt[1] ? '"' : "'"}`, to = t.at + start.length + said.length;
      return { html: html.slice(0, t.at) + start + said + start.at(-1) + '>' + html.slice(t.end), from: to, to, kept: said };
    }
  }
  return place(html, caret, t, fresh, done);
}
export function putSound(html, caret, file) {
  const src = `src="${file}"`, fresh = `<audio controls ${src}></audio>`;
  const done = (from, to, tag, before = '', after = '') => { const at = from + before.length + tag.length; return { html: html.slice(0, from) + before + tag + after + html.slice(to), from: at, to: at, kept: '' }; };
  const t = around(html, caret);
  if (t?.name === 'audio') {
    const was = html.slice(t.at, t.end);
    if (t.whole) { const tag = swapSrc(was, 6, src), at = t.at + tag.length; return { html: html.slice(0, t.at) + tag + html.slice(t.end), from: at, to: at, kept: '' }; }
    if (/^<audio(\s+(controls|src(\s*=\s*("[^"]*"?|'[^']*'?|[^\s"'>]*))?))*\s*$/i.test(was)) return done(t.at, t.end, fresh);
  }
  return place(html, caret, t, fresh, done);
}
// A whole tag, where the caret is or as near as it can go
function place(html, caret, t, fresh, done) {
  let at = caret, moved = false;
  for (; t; t = around(html, at)) { const next = lineEnd(html, t.end); moved = true; if (next === at) break; at = next; }
  const start = html.lastIndexOf('\n', at - 1) + 1, end = lineEnd(html, at), indent = /^[ \t]*/.exec(html.slice(start, end))[0];
  const before = html.slice(start, at).trim(), after = html.slice(at, end).trim();
  if (moved || (before && !after)) return done(end, end, fresh, '\n' + indent);
  if (!before && !after) return done(at, at, fresh);
  if (!before) return done(start + indent.length, start + indent.length, fresh, '', '\n' + indent);
  if (/[\p{L}\p{N}]$/u.test(html.slice(0, at))) at += /^[\p{L}\p{N}\p{M}'’-]*/u.exec(html.slice(at))[0].length; // to the end of the word
  return done(at, at, fresh);
}

// A tag with a new address. `after`: where the tag's name ends
function swapSrc(was, after, src) {
  const parts = /([^\s"'<>/=]+)(\s*=\s*("[^"]*"|'[^']*'|[^\s>"']+))?/g; parts.lastIndex = after;
  for (let m; (m = parts.exec(was));) if (m[1].toLowerCase() === 'src') return was.slice(0, m.index) + src + was.slice(parts.lastIndex);
  return `${was.slice(0, after)} ${src}${was.slice(after)}`;
}

// A finished <img>: a new address, and room for a description if it has none
function change(html, t, was, src) {
  const parts = /([^\s"'<>/=]+)(\s*=\s*("[^"]*"|'[^']*'|[^\s>"']+))?/g; parts.lastIndex = 4;
  let tag = was, address, alt;
  for (let m; (m = parts.exec(was));) { const name = m[1].toLowerCase(), part = { at: m.index, end: parts.lastIndex, value: m[3] }; if (name === 'src') address ??= part; if (name === 'alt') alt ??= part; }
  const swaps = [address ? [address.at, address.end, src] : [4, 4, ' ' + src]];
  if (!alt) swaps.push([address ? address.end : 4, address ? address.end : 4, ` alt="${DESCRIBE}"`]);
  let shift = 0, wrote = -1;
  swaps.forEach(([a, b, text], i) => { tag = tag.slice(0, a + shift) + text + tag.slice(b + shift); if (i) wrote = a + shift; shift += text.length - (b - a); });
  const out = html.slice(0, t.at) + tag + html.slice(t.end), words = alt?.value ? alt.value.replace(/^["']|["']$/g, '') : '';
  if (!alt) { const from = t.at + wrote + 6; return { html: out, from, to: from + DESCRIBE.length, kept: '' }; }
  const moved = !address || address.at < alt.at ? swaps[0][2].length - (swaps[0][1] - swaps[0][0]) : 0;
  const to = t.at + alt.end + moved - (/["']$/.test(alt.value || '') ? 1 : 0);
  return words === DESCRIBE ? { html: out, from: to - words.length, to, kept: '' } : { html: out, from: to, to, kept: words };
}
