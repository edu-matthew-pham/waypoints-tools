// Likely mistakes in HTML a student typed, in plain words with the line. Browsers quietly repair broken HTML, so without this
// nobody would know. It looks for the common ones and says nothing when unsure: a wrong warning is worse than a missed one.
//   checkHtml(text, link?, uploads?, sounds?) -> [{ line, text, tip? }] (lines count from 1): mistakes in line order, then tips
//   tip: it works, but there's a better way. Said once a page, not once each time.
//   unclosed: where the tag starts in the text, when a mistake left it open (structure.js uses it to say what ended up inside)
//   leftOpen: the <p> or <li> a tip is about, which a browser closes itself
//   lines: every line it could be about, when tags of the same kind are inside each other and any of them could be the one
//   at: where in the text it is.   sure: it can't be something they're half way through typing, so it needn't wait
//   fix: [[from, to, text]…], the changes that would put it right, when there's only one likely way (a hint shows them; nothing makes them)
//   link(href): what's wrong with where a link goes, or '' (it knows the site's pages)
//   uploads, sounds: the student's own pictures and sounds, [{ file }]
// The examples it was written for are in tests/mistakes.js, many of them from real beginners' pages.
import { PICTURES, pictureNamed } from './pictures.js';
import { DEFAULT_FREE_WEB_MODE, webImageAllowed } from './web-pictures.js';
import { SOUNDS, soundNamed } from './sounds.js';

export const DESCRIBE = 'Describe the picture'; // what a chosen picture's alt says until the student writes over it
const words = (s) => new Set(s.split(' '));
const VOID = words('area base br col embed hr img input link meta source track wbr');
const KNOWN = words('a abbr address article aside audio b bdi bdo blockquote br button canvas caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr i iframe img input ins kbd label legend li link main map mark menu meta meter nav noscript object ol optgroup option output p picture pre progress q rp rt ruby s samp script search section select slot small source span strong style sub summary sup svg table tbody td template textarea tfoot th thead time title tr track u ul var video wbr center font');
const FRAME = words('html head body title');       // already on the page, round the student's part
const IN_HEAD = words('title meta link style script base noscript template');
const ON_COMPUTER = /^([a-z]:[\\/]|file:|\/(users|home)\/)/i;
const HEADINGS = words('h1 h2 h3 h4 h5 h6');
const RAW = words('script style textarea svg');    // what's inside isn't ordinary HTML
const ENDS_P = words('address article aside blockquote details div dl fieldset figure footer form h1 h2 h3 h4 h5 h6 header hr main menu nav ol p pre section table ul'); // these close an open <p>
const CELLS = words('tr td th');
const OPTIONAL = words('tbody thead tfoot tr td th dt dd option colgroup'); // may be left unclosed
const HINTS = { image: 'img', picture: 'img', heading: 'h1', header1: 'h1', para: 'p', paragraph: 'p', text: 'p', link: 'a', bold: 'strong', italic: 'em', list: 'ul', item: 'li', bullet: 'li', line: 'hr', break: 'br', h: 'h1', pp: 'p', il: 'li', lu: 'ul', lo: 'ol', sp: 'p', imge: 'img', igm: 'img', figurecaption: 'figcaption' };
const SLIPS = { scr: 'src', rsc: 'src', crs: 'src', scource: 'src', source: 'src', herf: 'href', hfer: 'href', hrf: 'href', hre: 'href', ref: 'href', calss: 'class', clas: 'class', clss: 'class' };
const IN_SVG = words('circle path rect g line polygon polyline ellipse text tspan defs use lineargradient radialgradient stop clippath mask pattern symbol');
export const isTag = (name) => { const n = name.toLowerCase(); return KNOWN.has(n) || FRAME.has(n) || IN_SVG.has(n); };
export const endsItself = (name) => VOID.has(name), mayStayOpen = (name) => OPTIONAL.has(name) || FRAME.has(name), isHeading = (name) => HEADINGS.has(name);
const andList = (names) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
const tag = (n) => `<${n}>`;

export function checkHtml(html, link, uploads = [], sounds = [], webMode = DEFAULT_FREE_WEB_MODE) {
  const found = [], open = [], slipped = [], closed = [], told = new Set(); // open: tags waiting to be closed; closed: ones that were; slipped: ones closed by something round them; told: tips given
  const starts = [0]; for (let i = 0; i < html.length; i++) if (html[i] === '\n') starts.push(i + 1);
  const lineOf = (at) => { let a = 0, b = starts.length; while (b - a > 1) { const m = (a + b) >> 1; if (starts[m] <= at) a = m; else b = m; } return a + 1; };
  const say = (at, text) => { const f = { line: lineOf(at), text, at }; found.push(f); return f; };
  const sure = (f, ...fix) => { f.sure = true; if (fix.length) f.fix = fix; return f; };
  const tip = (at, text, once) => { if (told.has(once)) return null; told.add(once); const f = say(at, text); f.tip = true; return f; };
  const lower = html.toLowerCase(), all = [...tagsIn(html)], ids = new Set(all.map((t) => t.attrs.id).filter(Boolean)), seen = new Set(), bare = [];
  let i = 0, spare = null, level = 0, inHead = false, endedP = null, pasted = false, fences = [], justOpened = null, untagged = null;
  const inCode = () => open.some((t) => t.name === 'code' || t.name === 'pre');

  while (i < html.length) {
    let at = html.indexOf('<', i);
    if (at < 0) at = html.length;
    onText(html.slice(i, at), i);
    if (at === html.length) break;
    if (html.startsWith('<!--', at)) {
      const end = html.indexOf('-->', at + 4), again = html.indexOf('<!--', at + 4);
      if (end < 0) { say(at, 'This comment is never closed, so everything after it is hidden. End it with -->.'); return finish(); }
      if (again >= 0 && again < end) say(at, `This comment runs on to line ${lineOf(end)}, so everything between is hidden. Put --> at the end of the comment on line ${lineOf(at)}.`);
      i = end + 3; continue;
    }
    if (/^<!doctype/i.test(html.slice(at, at + 9))) { if (!wholePage(at)) say(at, '<!DOCTYPE html> is already at the top of your page. Take this one out.'); i = html.indexOf('>', at) + 1 || at + 9; continue; }
    const m = /^<(\/?)([a-z][a-z0-9-]*)/i.exec(html.slice(at, at + 60));
    if (!m) { i = odd(at); continue; }
    const name = m[2].toLowerCase(), closing = !!m[1], t = readTag(html, at + m[0].length);
    const stuck = !closing && t.problem && /^(h[1-6])./.exec(name)?.[1]; // <h1Netball</h1>
    if (stuck) { say(at, `<${stuck}> is missing its > at the end.`).fix = [[at + 3, at + 3, '>']]; opening(stuck, at, { ...t, problem: null }); i = t.end; continue; }
    if (t.problem) {
      const f = say(t.problemAt ?? at, t.problem(closing ? `</${name}>` : `<${name}>`)), after = at + m[0].length, rest = html.slice(after, t.end);
      if (t.problemAt === undefined && (closing || !rest.includes('='))) f.fix = [[after, after + (/^ \S/.test(rest) ? 1 : 0), '>']];
    }
    i = t.end;
    if (FRAME.has(name)) {
      if (name === 'head') inHead = !closing;
      if (!closing && !(name === 'html' ? wholePage(at) : pasted)) say(at, `${tag(name)} is already on your page, in the grey lines. Take this one out.`);
      continue;
    }
    if (closing) { close(name, at, t.end); continue; }
    if (inHead && !IN_HEAD.has(name) && !told.has('head')) { told.add('head'); say(at, `${tag(name)} is in the <head>, which is for information about the page. Move it into the <body>.`); }
    if (!KNOWN.has(name) && !name.includes('-')) {
      const hint = HINTS[name] || nearest(name);
      const f = say(at, name === 'hl' ? '<hl> has the letter l. Use the number 1: <h1>.' : `${tag(name)} isn’t an HTML tag.${hint ? ` Did you mean ${tag(hint)}?` : ' Check the spelling.'}`);
      if (!t.problem) {
        const good = name === 'hl' ? 'h1' : hint, end = html.slice(t.end).split('\n')[0].toLowerCase().indexOf(`</${name}>`);
        sure(f, ...(good ? [[at + 1, at + 1 + name.length, good], ...(end < 0 ? [] : [[t.end + end + 2, t.end + end + 2 + name.length, good]])] : []));
      }
      if (!t.selfClosing) open.push({ name, at, end: t.end, unknown: true }); // so its closing tag isn't reported as well
      continue;
    }
    opening(name, at, t);
    if (RAW.has(name) && !t.selfClosing) { // skip to its end
      const end = lower.indexOf('</' + name, i);
      if (end < 0) { unclosed({ name, at }); return finish(); }
      i = html.indexOf('>', end) + 1 || html.length;
    }
  }
  for (const t of open) left(t);
  return finish();

  function finish() {
    if (untagged && !found.some((f) => !f.tip && f.line === lineOf(untagged.at))) { // said last, as another slip on the line may be why
      const { at, text, alone } = untagged, short = text.length > 40 ? `${text.slice(0, 40).trim()}…` : text, name = all.some((t) => HEADINGS.has(t.name)) || /[.!?]$/.test(text) || text.length > 40 ? 'p' : 'h1';
      const f = say(at, `“${short}” isn’t inside a tag. ${!alone || text.length > 40 ? 'Put <p> before it and </p> after it.' : `For a ${name === 'p' ? 'sentence' : 'heading'}, write <${name}>${text}</${name}>.`}`);
      f.words = text.length; if (alone) f.fix = [[at, at, `<${name}>`], [at + text.length, at + text.length, `</${name}>`]];
    }
    if (bare.length === 1) say(bare[0], 'Add alt="…" to say what the picture shows, for people who can’t see it.');
    if (bare.length > 1) say(bare[0], `${bare.length} pictures need alt text (lines ${lineOf(bare[0])} to ${lineOf(bare.at(-1))}). Add alt="…" to say what each one shows.`);
    if (fences.length) { const l = fences.map(lineOf); say(fences[0], `The \`\`\` lines aren’t HTML, so they show on the page. Take out line${l.length > 1 ? 's' : ''} ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]}.`); }
    return found.map((f, k) => [f, k]).sort(([a, j], [b, k]) => !!a.tip - !!b.tip || a.line - b.line || j - k).map(([f]) => f);
  }
  // Something was never closed. Browsers finish a <p>, an <li> and a table cell themselves, so those are tips
  // With one inside another, the end that's there closes the inner one, whichever was meant, so nobody can say which it is
  function unclosed(t) {
    const others = closed.filter((c) => c.name === t.name && c.at > t.at), f = leftOpen(say(t.at, `${others.length ? `One of these ${tag(t.name)}s` : tag(t.name)} is never closed. Add </${t.name}> after what’s in it.`), t.at);
    f.never = t.name;
    const rest = html.slice(t.end ?? t.at).split('\n')[0].trimEnd();
    if (HEADINGS.has(t.name) && rest.trim() && !rest.includes('<')) f.fix = [[t.end + rest.length, t.end + rest.length, `</${t.name}>`]];
    if (others.length) f.lines = [...new Set([t, ...others].sort((a, b) => a.at - b.at).map((x) => lineOf(x.at)))];
    return f;
  }
  function forgiven(t, f) { if (f) f.leftOpen = t.name; return f; }
  function leftOpen(f, at) { f.unclosed = at; return f; }
  function left(t) {
    if (t.unknown || t.unfinished) return null;
    if (t.name === 'p') return forgiven(t, tip(t.at, 'This works, but add </p> so it’s clear where each paragraph ends.', 'p'));
    if (t.name === 'li') return html.slice(t.end).match(/^\s*(<\/|$)/) ? null : forgiven(t, tip(t.at, 'This works, but add </li> so it’s clear where each item ends.', 'li'));
    if (CELLS.has(t.name)) return tip(t.at, 'This works, but close each cell and row: </th>, </td> and </tr>. It’s easier to read and fix.', 'cells');
    return OPTIONAL.has(t.name) ? null : unclosed(t);
  }
  // <!DOCTYPE> or <html> with a <head> or <body> after it: a whole page was pasted in. One message, not one for each part
  function wholePage(at) {
    if (!pasted && /<(head|body)[\s>]/i.test(html.slice(at))) { pasted = true; say(at, 'A whole page has been pasted in here. Keep only the part between its <body> and </body>, and take out the rest.'); }
    return pasted;
  }
  function onText(text, from) {
    // h1>Title</h1> and <h1>Title/h1>: the < was missed
    const first = !inCode() && /^(\s*)([a-z][a-z0-9]*)>/i.exec(text), tagName = first && first[2].toLowerCase();
    if (first && KNOWN.has(tagName) && !VOID.has(tagName) && lower.slice(from).split('\n')[0].includes(`/${tagName}>`)) {
      const at = from + first[1].length, end = from + first[0].length; sure(say(at, `${tagName}> is missing its < at the start. Write <${tagName}>.`), [at, at, '<']);
      open.push({ name: tagName, at, end }); if (HEADINGS.has(tagName)) level = +tagName[1]; onText(text.slice(first[0].length), end); return;
    }
    const last = !inCode() && /\/([a-z][a-z0-9]*)>/i.exec(text), was = last && open.findLast((t) => t.name === last[1].toLowerCase());
    if (was) {
      const at = from + last.index, end = at + last[0].length;
      onText(text.slice(0, last.index), from); leftOpen(sure(say(at, `/${was.name}> is missing its < at the start. Write </${was.name}>.`), [at, at, '<']), was.at);
      close(was.name, at, end); onText(text.slice(end - from), end); return;
    }
    const after = justOpened; justOpened = null;
    if (!text.trim()) return;
    spare = null;
    if (inCode()) return;
    const loose = after && /^\s*((?:id|class|href|src|alt|style)\s*=\s*(["'])[^"'\n]*\2)/i.exec(text);
    if (from && html[from - 1] === '>' && /^>(?!>)/.test(text) && !/^>\s*$/.test(after ? text + (html[from + text.length] === '<' ? '' : '.') : '.')) { // <h1>>Title. A > alone in a tag of its own may be meant, as an arrow
      const was = html.slice(html.lastIndexOf('<', from - 1), from); if (/^<\/?[a-z]/i.test(was)) { sure(say(from, `There’s an extra > after ${was.length > 30 ? `${tag(/^<\/?([a-z0-9]+)/i.exec(was)[1])}` : was}. Take it out.`), [from, from + 1, '']); onText(text.slice(1), from + 1); return; }
    }
    if (loose) say(from + text.indexOf(loose[1]), `${loose[1].slice(0, 60)} is outside the tag, so it shows on the page. Move it inside: <${after} ${loose[1].slice(0, 60)}>.`);
    for (const f of text.matchAll(/^[ \t]*```\w*[ \t]*$/gm)) fences.push(from + f.index);
    const css = !told.has('css') && /^[ \t]*[.#*]?[a-z][^\n<>{}]*\{\s*[a-z-]+\s*:[^;{}<>]+;[^{}<>]*\}/im.exec(text);
    if (css) { told.add('css'); say(from + css.index, 'This looks like CSS, so it shows as words. Put <style> before it and </style> after it.'); }
    // Words on their own. Browsers show them, so nothing on the page says anything is missing
    if (!open.length && !untagged && !pasted && !inHead && !loose && !css) for (const l of text.matchAll(/[^\n]+/g)) {
      const own = l[0].trim(); if (!/[\p{L}\p{N}]/u.test(own) || /^```/.test(own)) continue;
      const at = from + l.index + l[0].indexOf(own), line = starts[lineOf(at) - 1];
      untagged = { at, text: own, alone: html.slice(line).split('\n')[0].trim() === own }; break;
    }
    const list = open.at(-1);
    if ((list?.name === 'ul' || list?.name === 'ol') && !list.told) { list.told = true; const first = text.trim().split('\n')[0].trim(); say(from + text.indexOf(first), `Each thing in a list needs its own tag: <li>${first.slice(0, 30)}</li>.`); }
  }
  // A < with no tag name straight after it. Returns where to carry on from
  function odd(at) {
    const near = html.slice(at, at + 200), back = /^<[\\.,|]\/?\s*([a-z][a-z0-9]*)\s*>/i.exec(near), gap = /^<\s*(\/?)\s*([a-z][a-z0-9]*)[^<>]*>/i.exec(near);
    const numericEnd = /^<\/[0-9][a-z0-9-]*\s*>/i.exec(near);
    if (numericEnd) {
      const end = at + numericEnd[0].length, top = open.at(-1);
      const message = numericEnd[0] + ' isn’t a closing tag. Tag names start with a letter.';
      if (top && !top.unknown) {
        leftOpen(say(at, message + ' Did you mean </' + top.name + '>?'), top.at);
        close(top.name, at, end);
      } else say(at, message);
      return end;
    }
    if (back && KNOWN.has(back[1].toLowerCase())) {
      const name = back[1].toLowerCase(), f = say(at, near[1] === '\\' ? `The slash leans the other way in a closing tag: </${name}>, not ${back[0]}.` : `A closing tag needs a slash: </${name}>, not ${back[0]}.`), was = open.findLast((t) => t.name === name);
      sure(f, [at, at + back[0].length, `</${name}>`]); if (was) leftOpen(f, was.at);
      if (open.some((t) => t.name === name)) close(name, at, at + back[0].length);
      return at + back[0].length;
    }
    if (/^<<\/?[a-z]/i.test(near)) { sure(say(at, 'There’s an extra < here. Take it out.'), [at, at + 1, '']); return at + 1; }
    if (gap && KNOWN.has(gap[2].toLowerCase())) {
      const name = gap[2].toLowerCase(), tight = gap[0].replace(/^<\s*(\/?)\s*/, '<$1'), t = readTag(html, at + gap[0].length - tight.length + 1 + gap[1].length + name.length);
      sure(say(at, `Take out the space: write <${gap[1]}${name}>.`), [at, at + gap[0].length, tight]);
      if (gap[1]) close(name, at, t.end); else if (!t.problem) opening(name, at, t); return at + gap[0].length;
    }
    else if (/^<\/?>/.test(near)) say(at, 'There’s no tag name between < and >.');
    return at + 1;
  }
  function opening(name, at, t) {
    spare = null;
    for (const [bad, good] of Object.entries(SLIPS)) if (bad in t.attrs && !(good in t.attrs) && (good === 'class' || (good === 'src' ? name === 'img' || name === 'audio' : name === 'a'))) {
      const f = say(at, `${bad} should be ${good}.${[...bad].sort().join() === [...good].sort().join() ? ' The letters are swapped.' : ''}`), k = html.slice(at, t.end).search(new RegExp(`\\s${bad}\\s*=`, 'i')) + 1; if (k) f.fix = [[at + k, at + k + bad.length, good]]; t.attrs[good] = undefined;
    }
    const { id } = t.attrs;
    if (id) {
      if (seen.has(id)) {
        const own = /^\s*([a-z]{3,20})\s*</i.exec(html.slice(t.end))?.[1].toLowerCase();
        say(at, `Two things have id="${id}", so links always go to the first. Give this one its own id${own && !ids.has(own) ? `, like id="${own}"` : ''}.`);
      }
      seen.add(id);
    }
    if (/^\s*\./.test(t.attrs.class ?? '')) say(at, `Leave out the dot here: class="${t.attrs.class.trim().replace(/(^|\s)\./g, '$1')}". The dot is only for CSS.`);
    if (name === 'script') say(at, 'Scripts don’t run in Site Builder yet, so this won’t do anything here.');
    if (name === 'iframe' || name === 'embed' || name === 'object') say(at, `${tag(name)} doesn’t show in the preview yet.`);
    if (name === 'img') image(at, t);
    if (name === 'audio' || name === 'source') sound(at, t, name);
    if (name === 'a') anchor(at, t);
    if (name === 'button' && open.some((x) => x.name === 'a' && !x.unknown)) say(at, 'A button can’t go inside a link. Use a link that looks like one: <a class="button" href="…">.');
    if (HEADINGS.has(name)) {
      const now = +name[1];
      if (level && now > level + 1) tip(at, `This works, but ${tag(name)} skips a level. Use <h${level + 1}> under an <h${level}>.`, 'levels');
      level = now;
    }
    const top = open.at(-1), next = html.slice(t.end).match(/^[ \t]*(\n|$|<)/);
    // <h1>Title<h1>: the slash was forgotten
    if (top?.name === name && next && html.slice(top.end, at).trim()) {
      const line = starts[lineOf(at) - 1], alone = html.slice(line).split('\n')[0].trim() === tag(name);
      if (HEADINGS.has(name) && alone && lineOf(top.at) !== lineOf(at)) { leftOpen(sure(say(at, `This opens a second ${tag(name)}. To end the first one, add a slash: </${name}>.`), [at, t.end, `</${name}>`]), at); open.pop(); return; }
      if ((HEADINGS.has(name) || ['p', 'a', 'li', 'strong', 'em', 'b', 'i'].includes(name)) && lineOf(top.at) === lineOf(at)) { leftOpen(sure(say(at, `${tag(name)} is opened again here. To close it, add a slash: </${name}>.`), [at, t.end, `</${name}>`]), at); open.pop(); return; }
    }
    if (name === 'p') endedP = null;
    const head = ENDS_P.has(name) && open.findLast((x) => HEADINGS.has(x.name)), within = head && !head.holds && ends(head.name, t.end);
    if (within) head.holds = { name, at }; // said when the heading ends
    if (ENDS_P.has(name) && !within) {
      const p = open.findLastIndex((x) => x.name === 'p');
      if (p >= 0) { endedP = name === 'p' ? null : { at: open[p].at, by: name }; if (name === 'p' || !laterEnd(t.end)) left(open[p]); open.splice(p); }
      else if (HEADINGS.has(name) && HEADINGS.has(top?.name)) unclosed(open.pop());
    }
    const parent = open.at(-1)?.name;
    if (name === 'li') {
      const li = open.findLastIndex((x) => x.name === 'li'), list = open.findLastIndex((x) => ['ul', 'ol', 'menu'].includes(x.name));
      if (li > list) { left(open[li]); open.splice(li); } else if (list < 0) say(at, '<li> only works inside a list. Put <ul> before the first one and </ul> after the last.');
    } else if ((parent === 'ul' || parent === 'ol') && name !== 'script' && name !== 'template') say(at, `Only <li> goes straight inside ${tag(parent)}. Put this ${tag(name)} inside an <li>.`);
    if (VOID.has(name) || RAW.has(name)) return;
    if (t.selfClosing) {
      const end = lower.indexOf(`</${name}`, t.end), again = lower.indexOf(`<${name}`, t.end);
      if (end < 0 || (again >= 0 && again < end)) { say(at, `<${name} /> doesn’t close itself. Write <${name}></${name}>, with what goes in it between.`); return; }
      say(at, `Take out the / before the >. ${name === 'a' ? 'The link' : 'It'} ends at </${name}>.`);
    }
    open.push({ name, at, end: t.end, unfinished: !!t.problem }); justOpened = name;
  }
  // After something ended a paragraph early: is there a </p> further on that was meant for it?
  function laterEnd(from) { return ends('p', from); }
  function ends(name, from) { return new RegExp(`<(/?)${name}[\\s>]`, 'i').exec(html.slice(from))?.[1] === '/'; }
  function anchor(at, t) {
    if (open.some((x) => x.name === 'button')) say(at, `A link can’t go inside a button. Use a link that looks like one: <a class="button" href="${t.attrs.href || '…'}">.`);
    if (t.problem) return;
    const { href } = t.attrs;
    if (!('href' in t.attrs)) {
      if ('name' in t.attrs) tip(at, `This works, but it’s the old way. Take it out and put the id on the heading: <h2 id="${t.attrs.name}">.`, 'a name');
      else if (!('id' in t.attrs)) say(at, '<a> needs an href to go anywhere, like <a href="https://example.com">.');
      return;
    }
    if (href === undefined) return; // misspelt, and said so
    const to = href.trim(), marks = new Set([...ids, ...all.filter((x) => x.name === 'a').map((x) => x.attrs.name).filter(Boolean)]);
    if (/^www\./i.test(to)) return say(at, `Web addresses need https:// at the front: href="https://${to}".`);
    if (marks.has(to)) return say(at, `To jump to a place on this page, add a #: href="#${to}".`);
    if (to[0] === '#' && (marks.has(to.slice(1)) || to === '#top')) return;
    if (to[0] === '#' && to.length > 1 && marks.size && (!link || link(href))) return say(at, `Nothing on this page has id="${to.slice(1)}", so this link won’t go anywhere. Add it to the heading you want: <h2 id="${to.slice(1)}">.`);
    const why = link?.(href); if (why) say(at, why);
  }
  function sound(at, t, name) {
    if (t.problem || (name === 'source' && !open.some((x) => x.name === 'audio'))) return;
    const { src } = t.attrs, inside = name === 'audio' && /^[^<]*(<!--[^]*?-->[^<]*)*<source\b/i.test(html.slice(t.end));
    if (!('src' in t.attrs) || src === '') { if (!inside) say(at, `<${name}> needs a src: the sound to play, like src="sounds/calm.mp3".`); }
    else if (src === undefined) { /* misspelt, and said so */ }
    else if (ON_COMPUTER.test(src)) say(at, 'This sound is on your own computer, so nobody else can play it. Use one from the sounds/ folder, like sounds/calm.mp3.');
    else if (/^(https?:)?\/\//i.test(src)) say(at, 'Sounds from other websites don’t play here. They may in your exported site.');
    else if (!soundNamed(src, sounds)) say(at, `There’s no sound called ${src.slice(0, 40)}. ${otherSounds(src, sounds)}`);
    if (name === 'audio' && !('controls' in t.attrs)) say(at, 'Add controls, as in <audio controls …>, or nobody will see a play button.');
  }
  function image(at, t) {
    if (t.problem) return;
    const { src } = t.attrs;
    if (!('src' in t.attrs) || src === '') say(at, '<img> needs a src: the picture to show, like src="images/river.svg".');
    else if (src === undefined) { /* misspelt, and said so */ }
    else if (ON_COMPUTER.test(src)) say(at, 'This picture is on your own computer, so nobody else can see it. Use one from the images/ folder, like images/river.svg.');
    else if (/^(https?:)?\/\//i.test(src)) {
      const res = webImageAllowed(src, webMode);
      if (!res.ok) say(at, res.problem);
    }
    else if (!pictureNamed(src, uploads)) {
      const like = nearlyNamed(src, [...(uploads || []).map((u) => u.file), ...READY]), f = say(at, `There’s no picture called ${src.slice(0, 40)}. ${otherPictures(src, uploads)}`), k = html.slice(at, t.end).indexOf(src);
      if (like && k > 0 && src) f.fix = [[at + k, at + k + src.length, `images/${like}`]];
    } else {
      const other = Object.entries(PICTURES).find(([, p]) => p.alt === t.attrs.alt?.trim());
      if (other && !new RegExp(`(^|/)${other[0]}\\.svg$`, 'i').test(src)) tip(at, `“${other[1].alt}” goes with another picture. Change it to say what this one shows.`, 'other alt');
    }
    if (!('alt' in t.attrs)) bare.push(at);
    else if (t.attrs.alt?.trim() === DESCRIBE) say(at, `Now write over “${DESCRIBE}” with what it shows. It’s read out to people who can’t see it.`).tip = true;
  }
  function close(name, at, end) {
    if (VOID.has(name)) { if (name !== 'br') say(at, `${tag(name)} doesn’t need closing. Take out </${name}>.`); return; }
    const top = open.at(-1);
    const holds = (open.findLast((x) => x.name === name))?.holds;
    if (holds) {
      const what = holds.name === 'ul' || holds.name === 'ol' ? 'list' : tag(holds.name), f = say(holds.at, `A ${what} can’t go inside a heading. Put </${name}> before the ${tag(holds.name)}, and take out the </${name}> after ${what === 'list' ? 'the list' : 'it'}.`);
      sure(f, [holds.at, holds.at, `</${name}>`], [at, end, '']);
    }
    if (top?.name === name) { closed.push(open.pop()); spare = null; return; }
    const k = open.findLastIndex((x) => x.name === name);
    if (k >= 0) {
      spare = null;
      for (const t of open.splice(k).slice(1)) { const said = left(t); if (said && !said.tip) slipped.push({ ...t, by: name, at2: at, said }); }
      return;
    }
    if (name === 'p' && endedP) { // <p>words<ul>…</ul></p>
      const { by } = endedP, what = by === 'ul' || by === 'ol' ? 'list' : tag(by);
      say(endedP.at, `A ${what} can’t go inside a paragraph. Put </p> before the ${tag(by)}, and take out the </p> after ${what === 'list' ? 'the list' : 'it'}.`); endedP = null; return;
    }
    const s = slipped.findLastIndex((x) => x.name === name);
    if (s >= 0) { // <b><i>…</b></i>
      const [x] = slipped.splice(s, 1);
      delete x.said.lines; x.said.line = lineOf(x.at2); x.said.text = `</${x.by}> and </${name}> are the wrong way round. Close ${tag(name)} first, as it was opened last.`;
      return;
    }
    if (!KNOWN.has(name)) {
      const j = open.findLastIndex((x) => !x.unknown && apart(x.name, name) <= (name.length > 4 ? 2 : 1));
      if (j < 0) { say(at, `</${name}> isn’t an HTML tag. Check the spelling.`); return; }
      const [was] = open.splice(j).slice(0, 1); leftOpen(sure(say(at, `</${name}> is spelt wrong. It should be </${was.name}>.`), [at, end, `</${was.name}>`]), was.at); return;
    }
    if (top?.unknown) { open.pop(); return; }
    // <h1>…</h2>, or anything opened and closed on one line, unless its own end is just about to come
    if (top && ((HEADINGS.has(top.name) && HEADINGS.has(name)) || lineOf(top.at) === lineOf(at)) && !new RegExp(`^\\s*</${top.name}[\\s>]`, 'i').test(html.slice(end))) {
      open.pop(); const f = sure(say(at, `This starts as ${tag(top.name)} but ends with </${name}>. Make them the same.`), [at, end, `</${top.name}>`]);
      if (!HEADINGS.has(top.name) || !HEADINGS.has(name)) leftOpen(f, top.at); // (any heading's end closes any heading)
      return;
    }
    if (found.some((f) => f.never === name)) return;
    if (spare) { // a run of leftover ends, as when a menu is pasted
      spare.names.push(`</${name}>`);
      spare.said.text = `These closing tags don’t match anything: ${spare.names.join(', ')} (lines ${spare.said.line} to ${lineOf(at)}). Take them out.`;
    } else spare = { names: [`</${name}>`], said: say(at, `</${name}> has nothing to close. Is its ${tag(name)} missing?`) };
  }
}

// A few words for beside the tag itself, saying what to do there. The message has the reason
export function inShort(f, html) {
  if (f.never) return `This needs its </${f.never}>`;
  const [a, b] = f.fix || [], LONG = 24; if (!a || a[2].length > LONG) return 'Look here';
  if (f.words) return `Put this in <${a[2].slice(1, -1)}>`;
  if (a[0] === a[1]) return b ? `Put ${a[2]} before this` : `Add the missing ${a[2]}`;
  if (!a[2]) return 'Take this out';
  if (/^images\//.test(a[2])) return `Try ${a[2]}`;
  if (/^[a-z0-9]+$/.test(a[2])) return a[0] === f.at + 1 ? `Make this <${a[2]}>` : `Change ${html.slice(a[0], a[1])} to ${a[2]}`;
  return `Make this ${a[2]}`;
}
// What to use instead of a picture that isn't there: their own with nearly that name (My Dog.JPG was kept as my-dog.jpg), or a list
const MOST_NAMES = 5, READY = Object.keys(PICTURES).map((name) => `${name}.svg`);
function nearlyNamed(src, own) {
  const bare = (s) => s.replace(/^.*\//, '').replace(/\.[a-z0-9]+$/i, '').toLowerCase().replace(/%20|[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, ''), want = bare(src);
  const like = own.find((f) => bare(f) === want) || (want.length > 2 && want.length < 40 && own.find((f) => apart(bare(f), want) === 1));
  return like;
}
const otherPictures = (src, uploads) => others(src, uploads, 'images', Object.keys(PICTURES), 'river.svg'), otherSounds = (src, sounds) => others(src, sounds, 'sounds', Object.keys(SOUNDS), 'calm.mp3');
function others(src, mine, folder, ready, example) {
  const own = (mine || []).map((u) => u.file), like = nearlyNamed(src, [...own, ...ready.map((r) => r + (folder === 'sounds' ? '.mp3' : '.svg'))]);
  if (like) return `Did you mean ${folder}/${like}?`;
  const some = own.slice(-MOST_NAMES).map((f) => `${folder}/${f}`), left = own.length - some.length, names = `use ${andList(ready)}, written like ${folder}/${example}.`;
  return own.length ? `Yours: ${left ? `${some.join(', ')} and ${left} more` : andList(some)}. You can also ${names}` : `You can ${names}`;
}

// Does every picture say what it shows, in words of their own?
export const allDescribed = (html) => [...tagsIn(html)].filter((t) => t.name === 'img').every((t) => t.attrs.alt?.trim() && t.attrs.alt.trim() !== DESCRIBE);
// How many letters apart two words are: swapped neighbours count as one
function apart(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const nearest = (name) => { const close = name.length < 4 || name.length > 14 ? [] : [...KNOWN].filter((k) => k.length > 3 && apart(k, name) === 1); return close.length === 1 ? close[0] : ''; };

// Every opening tag in some HTML, with its attributes read as a browser would: { name, attrs }. Comments, scripts and styles are skipped
export function* tagsIn(html) {
  let i = 0;
  while ((i = html.indexOf('<', i)) >= 0) {
    if (html.startsWith('<!--', i)) { i = html.indexOf('-->', i + 4); if (i < 0) return; continue; }
    const m = /^<([a-z][a-z0-9-]*)/i.exec(html.slice(i, i + 60));
    if (!m) { i++; continue; }
    const name = m[1].toLowerCase(), t = readTag(html, i + m[0].length);
    yield { name, attrs: t.attrs, at: i };
    i = t.end;
    if (name === 'script' || name === 'style' || name === 'textarea') { i = html.toLowerCase().indexOf('</' + name, i); if (i < 0) return; }
  }
}
// The rest of a tag from just after its name: { attrs, end (after the >), selfClosing, problem? (tag -> words), problemAt? }
export function readTag(html, i) {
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
      // a value may run over two lines, if what comes after its end quote looks like the end of a value
      if (end < 0 || value.includes('<') || /\s[a-z-]+=$/i.test(value) || (value.includes('\n') && !/[\s/>]/.test(html[end + 1] ?? ''))) return bad(() => `${name} is missing its closing ${q} after the value.`, nextEnd(i), at);
      const stuck = /^[^\s/>="'<]+(?=[\s/>])/.exec(html.slice(end + 1, end + 60))?.[0]; // alt="A rive"r
      if (stuck) return bad(() => `The closing ${q} for ${name} is too early. Put it after ${stuck}.`, nextEnd(end), at);
      attrs[name.toLowerCase()] ??= value; i = end + 1; continue;
    }
    const value = /^[^\s>]*/.exec(html.slice(i, i + 5000))[0];
    if (/["']$/.test(value)) return bad(() => `${name} is missing its opening " before the value.`, nextEnd(i), at);
    attrs[name.toLowerCase()] ??= value; i += value.length;
  }
}
