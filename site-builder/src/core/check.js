// Likely mistakes in HTML a student typed, in plain words with the line. Browsers quietly repair broken HTML, so without this
// nobody would know. It looks for the common ones and says nothing when unsure: a wrong warning is worse than a missed one.
//   checkHtml(text, link?) -> [{ line, text }], in line order (lines count from 1)
//   link(href): what's wrong with where a link goes, or '' (it knows the site's pages)
import { PICTURES, pictureFile } from './pictures.js';

const words = (s) => new Set(s.split(' '));
const VOID = words('area base br col embed hr img input link meta source track wbr');
const KNOWN = words('a abbr address article aside audio b bdi bdo blockquote br button canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr i iframe img input ins kbd label legend li link main map mark menu meta meter nav noscript object ol optgroup option output p picture pre progress q rp rt ruby s samp script search section select slot small source span strong style sub summary sup svg table tbody td template textarea tfoot th thead time title tr track u ul var video wbr center font');
const FRAME = words('html head body title');       // already on the page, round the student's part
const HEADINGS = words('h1 h2 h3 h4 h5 h6');
const RAW = words('script style textarea svg');    // what's inside isn't ordinary HTML
const ENDS_P = words('address article aside blockquote details div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main menu nav ol p pre section table ul'); // these close an open <p>
const OPTIONAL = words('tbody thead tfoot tr td th dt dd option colgroup'); // may be left unclosed
const HINTS = { image: 'img', picture: 'img', heading: 'h1', header1: 'h1', para: 'p', paragraph: 'p', text: 'p', link: 'a', bold: 'strong', italic: 'em', list: 'ul', item: 'li', bullet: 'li', line: 'hr', break: 'br', h: 'h1', pp: 'p', il: 'li', lu: 'ul', lo: 'ol', sp: 'p', imge: 'img', igm: 'img' };
const tag = (n) => `<${n}>`;

export function checkHtml(html, link = () => '') {
  const found = [], open = [], slipped = []; // open: tags waiting to be closed; slipped: ones closed by something round them
  const starts = [0]; for (let i = 0; i < html.length; i++) if (html[i] === '\n') starts.push(i + 1);
  const lineOf = (at) => { let a = 0, b = starts.length; while (b - a > 1) { const m = (a + b) >> 1; if (starts[m] <= at) a = m; else b = m; } return a + 1; };
  const say = (at, text) => { const f = { line: lineOf(at), text }; found.push(f); return f; };
  const unclosed = (t) => say(t.at, `${tag(t.name)} is never closed. Add </${t.name}> after what’s in it.`);
  const lower = html.toLowerCase();
  let i = 0;
  while (i < html.length) {
    const at = html.indexOf('<', i);
    if (at < 0) break;
    if (html.startsWith('<!--', at)) {
      const end = html.indexOf('-->', at + 4);
      if (end < 0) { say(at, 'This comment is never closed, so everything after it is hidden. End it with -->.'); return sorted(found); }
      i = end + 3; continue;
    }
    if (/^<!doctype/i.test(html.slice(at, at + 9))) { say(at, '<!DOCTYPE html> is already at the top of your page. Take this one out.'); i = at + 9; continue; }
    const m = /^<(\/?)([a-z][a-z0-9-]*)/i.exec(html.slice(at, at + 60));
    if (!m) {
      const gap = /^<\s*(\/?)\s*([a-z][a-z0-9]*)[^<>]*>/i.exec(html.slice(at, at + 200));
      if (gap && KNOWN.has(gap[2].toLowerCase())) say(at, `Take out the space: write <${gap[1]}${gap[2].toLowerCase()}>.`);
      else if (/^<\/?>/.test(html.slice(at, at + 3))) say(at, 'There’s no tag name between < and >.');
      i = at + 1; continue;
    }
    const name = m[2].toLowerCase(), closing = !!m[1];
    const t = readTag(html, at + m[0].length);
    if (t.problem) say(t.problemAt ?? at, t.problem(closing ? `</${name}>` : `<${name}>`));
    i = t.end;
    if (FRAME.has(name)) { if (!closing) say(at, `${tag(name)} is already on your page, in the grey lines. Take this one out.`); continue; }
    if (closing) { close(name, at); continue; }
    if (!KNOWN.has(name) && !name.includes('-')) {
      const hint = HINTS[name];
      say(at, `${tag(name)} isn’t an HTML tag.${hint ? ` Did you mean ${tag(hint)}?` : ' Check the spelling.'}`);
      if (!t.selfClosing) open.push({ name, at, unknown: true }); // so its closing tag isn't reported as well
      continue;
    }
    opening(name, at, t);
    if (RAW.has(name) && !t.selfClosing) { // skip to its end
      const end = lower.indexOf('</' + name, i);
      if (end < 0) { unclosed({ name, at }); return sorted(found); }
      i = html.indexOf('>', end) + 1 || html.length;
    }
  }
  for (const t of open) if (!t.unknown && !OPTIONAL.has(t.name)) unclosed(t);
  return sorted(found);

  function opening(name, at, t) {
    if (name === 'script') say(at, 'Scripts don’t run in Site Builder yet, so this won’t do anything here.');
    if (name === 'iframe' || name === 'embed' || name === 'object') say(at, `${tag(name)} doesn’t show in the preview yet.`);
    if (name === 'img') image(at, t);
    if (name === 'a' && !t.problem && !('href' in t.attrs) && !('id' in t.attrs)) say(at, '<a> needs an href to go anywhere, like <a href="https://example.com">.');
    if (name === 'a' && !t.problem && 'href' in t.attrs) { const why = link(t.attrs.href); if (why) say(at, why); }
    const top = open.at(-1), next = html.slice(t.end).match(/^[ \t]*(\n|$|<)/);
    // <h1>Title<h1>: the slash was forgotten
    if (top?.name === name && next && !VOID.has(name) && (HEADINGS.has(name) || ['p', 'a', 'li', 'strong', 'em', 'b', 'i'].includes(name)) && html.slice(top.end, at).trim() && lineOf(top.at) === lineOf(at)) {
      say(at, `${tag(name)} is opened again here. To close it, add a slash: </${name}>.`); open.pop(); return;
    }
    if (ENDS_P.has(name)) {
      const p = open.findLastIndex((x) => x.name === 'p');
      if (p >= 0) { unclosed(open[p]); open.splice(p); }
      else if (HEADINGS.has(name) && HEADINGS.has(top?.name)) unclosed(open.pop());
    }
    const parent = open.at(-1)?.name;
    if (name === 'li') {
      const li = open.findLastIndex((x) => x.name === 'li'), list = open.findLastIndex((x) => ['ul', 'ol', 'menu'].includes(x.name));
      if (li > list) { unclosed(open[li]); open.splice(li); } else if (list < 0) say(at, '<li> only works inside a list. Put <ul> before the first one and </ul> after the last.');
    } else if ((parent === 'ul' || parent === 'ol') && name !== 'script' && name !== 'template') say(at, `Only <li> goes straight inside ${tag(parent)}. Put this ${tag(name)} inside an <li>.`);
    if (VOID.has(name) || RAW.has(name)) return;
    if (t.selfClosing) { say(at, `<${name} /> doesn’t close itself. Write <${name}></${name}>, with what goes in it between.`); return; }
    open.push({ name, at, end: t.end });
  }
  function image(at, t) {
    if (t.problem) return;
    const src = t.attrs.src;
    if (!src) say(at, '<img> needs a src: the picture to show, like src="images/hills.svg".');
    else if (/^(https?:)?\/\//i.test(src)) say(at, 'Pictures from other websites don’t show in the preview yet. They will in your exported site.');
    else if (!Object.keys(PICTURES).some((id) => pictureFile(id) === src)) say(at, `There’s no picture called ${src.slice(0, 40)}. You can use: ${Object.keys(PICTURES).map(pictureFile).join(', ')}.`);
    if (!('alt' in t.attrs)) say(at, 'Add alt="…" to say what the picture shows, for people who can’t see it.');
  }
  function close(name, at) {
    if (VOID.has(name)) { if (name !== 'br') say(at, `${tag(name)} doesn’t need closing. Take out </${name}>.`); return; }
    const top = open.at(-1);
    if (top?.name === name) { open.pop(); return; }
    const k = open.findLastIndex((x) => x.name === name);
    if (k >= 0) {
      for (const t of open.splice(k).slice(1)) if (!t.unknown && !OPTIONAL.has(t.name)) slipped.push({ ...t, by: name, at2: at, said: unclosed(t) });
      return;
    }
    const s = slipped.findLastIndex((x) => x.name === name);
    if (s >= 0) { // <b><i>…</b></i>
      const [x] = slipped.splice(s, 1);
      x.said.line = lineOf(x.at2); x.said.text = `</${x.by}> and </${name}> are the wrong way round. Close ${tag(name)} first, as it was opened last.`;
      return;
    }
    if (top && (top.unknown || (HEADINGS.has(top.name) && HEADINGS.has(name)))) { // <h1>…</h2>
      open.pop();
      if (!top.unknown) say(at, `This starts as ${tag(top.name)} but ends with </${name}>. Make them the same.`);
      return;
    }
    if (!KNOWN.has(name)) { say(at, `</${name}> isn’t an HTML tag. Check the spelling.`); return; }
    if (!found.some((f) => f.text.startsWith(`<${name}> is never closed`))) say(at, `</${name}> has nothing to close. Is its ${tag(name)} missing?`);
  }
}
const sorted = (list) => list.map((f, i) => [f, i]).sort(([a, i], [b, j]) => a.line - b.line || i - j).map(([f]) => f);

// The rest of a tag from just after its name: { attrs, end (after the >), selfClosing, problem? (tag -> words), problemAt? }
function readTag(html, i) {
  const attrs = {}, bad = (problem, end, problemAt) => ({ attrs, end, selfClosing: false, problem, problemAt });
  const nextEnd = (from) => { const gt = html.indexOf('>', from), nl = html.indexOf('\n', from); return gt >= 0 && (nl < 0 || gt < nl) ? gt + 1 : nl < 0 ? html.length : nl; };
  for (;;) {
    while (/\s/.test(html[i] ?? '')) i++;
    if (html[i] === '>') return { attrs, end: i + 1, selfClosing: false };
    if (html[i] === '/' && html[i + 1] === '>') return { attrs, end: i + 2, selfClosing: true };
    if (i >= html.length || html[i] === '<') return bad((t) => `${t} is missing its > at the end.`, i);
    if (html[i] === '/') { i++; continue; }
    if (/["“”]/.test(html[i])) return bad((t) => `There’s a quote mark in ${t} that doesn’t match another. Check that each value has one at the start and one at the end.`, nextEnd(i), i);
    const name = /^[^\s"'<>/=]+/.exec(html.slice(i, i + 200))?.[0];
    if (!name) { i++; continue; }
    const at = i; i += name.length;
    const eq = /^\s*=\s*/.exec(html.slice(i, i + 50));
    if (!eq) { attrs[name.toLowerCase()] ??= ''; continue; }
    i += eq[0].length;
    const q = html[i];
    if (q === '“' || q === '”' || q === '‘' || q === '’') return bad(() => `Use straight quotes for ${name}: "like this". Curly ones (“ ”) don’t work in code.`, nextEnd(i), at);
    if (q === '"' || q === "'") {
      const end = html.indexOf(q, i + 1), value = html.slice(i + 1, end < 0 ? html.length : end);
      if (end < 0 || /[<\n]/.test(value) || /\s[a-z-]+=$/i.test(value)) return bad(() => `${name} is missing its closing ${q} after the value.`, nextEnd(i), at);
      attrs[name.toLowerCase()] ??= value; i = end + 1; continue;
    }
    const value = /^[^\s>]*/.exec(html.slice(i))[0];
    if (/["']$/.test(value)) return bad(() => `${name} is missing its opening " before the value.`, nextEnd(i), at);
    attrs[name.toLowerCase()] ??= value; i += value.length;
  }
}
