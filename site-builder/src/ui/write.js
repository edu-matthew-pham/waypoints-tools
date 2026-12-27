// Writing a page's HTML by hand. The student's lines sit between the page's own ones, which show in grey and can't be
// changed. The coloured text is drawn under a see-through text box laid exactly over it, so typing is the browser's own.
import { h } from './dom.js';
import { DESCRIBE, checkHtml, inShort } from '../core/check.js';
import { added, enter, on as addsEnds, spare } from './end-tags.js';
import { tagPairs } from '../core/tag-pairs.js';
import { putPicture, putSound } from '../core/put-picture.js';
import { openPageCss } from './css-editor.js';
import { isWritten, pageHtml, writtenAt } from '../core/generate.js';
import { commit, inLesson, page, pick, say, state } from '../state.js';
import { followLink } from '../core/pages.js';
import { colourHtml } from './code.js';
import { markOutline, openCode } from './panels.js';
import { readTyped } from './typed-outline.js';
import { openChoose } from './choose-picture.js';
import { openSounds } from './choose-sound.js';

let area, box, shade, top, bottom, list, scroller, burst = 0, last = 0, wait, found = [], on = null;

export function mountWrite(el) {
  area = el;
  box = h('textarea', { class: 'typing', 'aria-label': 'Your HTML', 'aria-describedby': 'write-keys', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', wrap: 'soft', oninput: typed, onkeydown: keys });
  box.setAttribute('autocorrect', 'off');
  shade = h('div', { class: 'shade', 'aria-hidden': 'true' }); top = h('div', { class: 'fixed' }); bottom = h('div', { class: 'fixed' });
  list = h('ul', { class: 'found', 'aria-live': 'polite', 'aria-label': 'Things to check' });
  scroller = h('div', { class: 'paper' }, top, h('div', { class: 'yours' }, shade, box), bottom);
  for (const e of ['keyup', 'click', 'focus', 'blur', 'select']) box.addEventListener(e, () => setTimeout(markPairs)); document.addEventListener('selectionchange', markPairs);
  area.append(h('div', { class: 'write-head' }, h('h2', {}, 'Your HTML'), h('p', { class: 'hint', id: 'write-keys' }, 'Type between the grey lines. Tab indents; press Escape then Tab to leave.'), h('button', { type: 'button', 'data-do': 'choose-image-full', onclick: openChoose }, 'Choose image…'), h('button', { type: 'button', 'data-do': 'choose-sound-full', onclick: openSounds }, 'Choose sound…')), scroller, list);
}

// A pause or a new line starts a new undo step, so Undo takes back a bit at a time
function typed(e) {
  box.classList.remove('to-write');
  const now = Date.now();
  if (now - last > 1200 || e?.inputType === 'insertLineBreak' || /Paste|Cut|Drop/.test(e?.inputType || '')) burst++;
  last = now;
  if (e?.inputType === 'insertText' && e.data?.endsWith('>') && box.selectionStart === box.selectionEnd && addsEnds()) endTag();
  commit(() => { page().html = box.value; }, { key: 'html' + burst });
}
// They've just typed a >. After an opening tag its end goes in after the caret; after an end tag that was already there, the spare one goes
function endTag() {
  const at = box.selectionStart, end = added(box.value, at), extra = end ? 0 : spare(box.value, at);
  if (end) box.setRangeText(end, at, at, 'start'); else if (extra) box.setRangeText('', at, at + extra, 'start');
}
// Home and End go to the ends of the whole line, as in a code editor. Left alone, they stop where a long line wraps, and do nothing on a Mac
const MAC = /Mac|iPad|iPhone/.test(navigator.platform);
function lineEnds(e) {
  const cmd = MAC && e.metaKey && { ArrowLeft: 'Home', ArrowRight: 'End' }[e.key], key = cmd || (!e.metaKey && ['Home', 'End'].includes(e.key) && e.key);
  if (!key || e.ctrlKey || e.altKey || e.isComposing) return false;
  e.preventDefault();
  const { selectionStart: a, selectionEnd: b, value } = box, back = box.selectionDirection === 'backward', caret = back ? a : b, anchor = back ? b : a;
  const start = value.lastIndexOf('\n', caret - 1) + 1, words = start + /^[ \t]*/.exec(value.slice(start))[0].length, end = value.indexOf('\n', caret);
  const to = key === 'End' ? (end < 0 ? value.length : end) : caret === words ? start : words; // Home: the first letter, then the very start
  if (e.shiftKey) box.setSelectionRange(Math.min(anchor, to), Math.max(anchor, to), to < anchor ? 'backward' : 'forward'); else box.setSelectionRange(to, to);
  keepInView(); return true;
}
let leaving = false;
function keys(e) {
  if (e.key === 'Escape') { leaving = true; return; }
  const out = leaving; leaving = false;
  if (lineEnds(e)) return;
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const { selectionStart: a, selectionEnd: b, value } = box, line = value.lastIndexOf('\n', a - 1) + 1;
  if (e.key === 'Enter') { // keep the indent of the line above
    e.preventDefault(); const by = a === b && addsEnds() && enter(value, a);
    if (by?.insert) { insert(by.insert, a, b); box.setSelectionRange(by.caret, by.caret); burst++; return; }
    if (by) return insert('\n' + /^[ \t]*/.exec(value.slice(line, a))[0], by.to, by.to), burst++;
    insert('\n' + /^[ \t]*/.exec(value.slice(line, a))[0], a, b); burst++; return;
  }
  if (e.key !== 'Tab' || out) return;
  e.preventDefault(); burst++;
  if (a === b && !e.shiftKey) return insert('  ', a, b);
  const end = Math.max(line, value[b - 1] === '\n' && b > a ? b - 1 : b), was = value.slice(line, end), now = e.shiftKey ? was.replace(/^( {1,2}|\t)/gm, '') : was.replace(/^(?=.)/gm, '  ');
  box.setRangeText(now, line, end, 'preserve');
  if (a !== b) box.setSelectionRange(line, line + now.length);
  typed();
}
// A picture they chose goes where the caret was, with the words they need to write selected
export function addPicture(file, opts) {
  openCode('html');
  const { html, from, to, kept } = putPicture(box.value, box.selectionEnd, file, opts);
  burst++; box.setRangeText(html, 0, box.value.length, 'end'); typed(); burst++;
  selectWords(from, to); checkNow();
  if (kept && !opts?.credit) say('New picture. Check the description still fits it.');
}
export function addSound(file) {
  openCode('html');
  const { html, from } = putSound(box.value, box.selectionEnd, file);
  burst++; box.setRangeText(html, 0, box.value.length, 'end'); typed(); burst++;
  box.focus({ preventScroll: true }); box.setSelectionRange(from, from); keepInView(); checkNow();
}
export function selectWords(from, to) { box.focus({ preventScroll: true }); box.setSelectionRange(from, to); keepInView(); box.classList.add('to-write'); }
function insert(text, a, b) { box.setRangeText(text, a, b, 'end'); typed(); keepInView(); }

export function renderWrite() {
  const p = page(), another = on !== p.id;
  area.hidden = !isWritten(p); on = isWritten(p) ? p.id : null;
  if (!on) return;
  if (another) { help = null; found = []; notes = new Map(); markOutline(false); list.replaceChildren(); scroller.scrollTop = 0; }
  if (box.value !== p.html) { // undone, or another page: put the caret where it changed
    const was = box.value, now = p.html, most = Math.min(was.length, now.length); let tail = 0;
    while (tail < most && was.at(-1 - tail) === now.at(-1 - tail)) tail++;
    box.value = now; box.setSelectionRange(now.length - tail, now.length - tail); burst++;
  }
  const { lines } = pageHtml(p), [from, to] = writtenAt(p);
  const row = (l, i) => h('div', { class: 'row-line', 'data-line': i + 1, 'data-page-css':l.pageCss,
    ...(l.pageCss ? { role:'button', tabindex:0, title:'Edit page CSS', onclick:()=>openPageCss(),
      onkeydown:e=>{ if(e.key==='Enter')openPageCss(); } } : {}) }, h('span', { class: 'n' }, String(i + 1)), h('span', { class: 't' }, ...colourHtml(l.text), l.text ? '' : '\u200b'));
  top.replaceChildren(...lines.slice(0, from).map(row));
  shade.replaceChildren(...lines.slice(from, to).map((l, i) => row(l, i + from)));
  bottom.replaceChildren(...lines.slice(to).map((l, i) => row(l, i + to)));
  mark(); drawSpots(); lonely = []; markPairs();
  clearTimeout(wait); wait = setTimeout(check, another ? 0 : 700, !another); // not while they're half way through a tag
}
// The outline is read at the same time, so its mark, its notes and the messages here always agree. A mistake that put something in the
// wrong place gets help with where its end tag could go, right here where they'd type it. The outline has the same, and what got caught.
let notes = new Map();
export const checkNow = () => { clearTimeout(wait); check(); };
// soon: leave out the line they're on, which may not be finished, and look again in a moment
function check(soon) {
  if (!isWritten(page())) return;
  found = checkHtml(page().html, (href) => followLink(state.project, page(), href).why || '', state.project.uploads, state.project.sounds, state.webPictures);
  held = holding && found.length > 0; if (held) found = [];
  const line = soon && document.activeElement === box ? box.value.slice(0, box.selectionEnd).split('\n').length : 0, all = found;
  found = all.filter((f) => f.line !== line || f.sure); more = all.length - found.length;
  if (more) wait = setTimeout(check, 2500);
  notes = held ? new Map() : readTyped(); if (help && !notes.has(help.at)) help = null; // fixed
  markOutline(found.some((f) => notes.has(f.unclosed)));
  lonely = held ? [] : tagPairs(page().html).filter((t) => t.alone && lineOf(t.from) !== line);
  mark(); markPairs(); show(); onMistake();
}
let more = 0;
// ---- Tags in pairs. With the caret in a tag, it and the one that goes with it are lit; one with nothing to go with is red, once
// they've had time to type it. Drawn by the browser over the words (CSS highlights), so nothing moves; an older browser just doesn't.
let lonely = [];
const lineOf = (at) => box.value.slice(0, at).split('\n').length;
function markPairs() {
  if (!globalThis.CSS?.highlights || !globalThis.Highlight) return;
  const lit = [], bad = lonely.map(rangeOf);
  if (area && !area.hidden && document.activeElement === box && box.selectionStart === box.selectionEnd && !held) {
    const at = box.selectionStart, on = tagPairs(box.value).find((t) => t.from < at && at < t.to) || tagPairs(box.value).find((t) => t.mate && (t.from === at || t.to === at));
    if (on?.mate) lit.push(rangeOf(on), rangeOf(on.mate));
  }
  CSS.highlights.set('tag-pair', new Highlight(...lit.filter(Boolean))); CSS.highlights.set('tag-alone', new Highlight(...bad.filter(Boolean)));
}
function rangeOf({ from, to }) { // a tag over more than one line is marked on its first
  const n = lineOf(from) - 1, start = box.value.lastIndexOf('\n', from - 1) + 1, end = box.value.indexOf('\n', from);
  return rangeAt(shade.children[n]?.querySelector('.t'), from - start, Math.min(to, end < 0 ? to : end) - start);
}
// Is anything wrong right now, on the line they're typing too? A step isn't done while there is
export const isWrong = () => isWritten(page()) && checkHtml(page().html, (href) => followLink(state.project, page(), href).why || '', state.project.uploads, state.project.sounds).some((f) => !f.tip);
// ---- The first real mistake, for a lesson's panel: { line, say, never?, at, now?, fixed? }, or null. now, fixed: their line, and the
// line put right, each a list of [words, changed?], when there's only one likely way to mend it
let onMistake = () => {};
export const whenMistake = (fn) => { onMistake = fn; };
export function mistake(tips) { // tips: a <p> or <li> left open counts too
  if (!area || area.hidden || !isWritten(page()) || box.value !== page().html) return null;
  const f = found.find((x) => !x.tip) || (tips && found.find((x) => x.leftOpen)); if (!f) return null;
  return { line: whichLine({ ...f, tip: false }, writtenAt(page())[0]), say: f.text, never: f.never, at: f.at, short: inShort(f, box.value), ...mended(f) };
}
function mended({ fix, line }) {
  const text = box.value, start = text.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0), end = text.indexOf('\n', start) < 0 ? text.length : text.indexOf('\n', start);
  if (!fix || fix.some(([a, b]) => a < start || b > end)) return {};
  const now = [], fixed = []; let at = start;
  for (const [a, b, put] of [...fix].sort((x, y) => x[0] - y[0])) { const same = [text.slice(at, a), false]; now.push(same, [text.slice(a, b), true]); fixed.push(same, [put, true]); at = b; }
  const rest = [text.slice(at, end), false]; return { now: [...now, rest], fixed: [...fixed, rest] };
}
// Where it is on the screen: the tag, or the words
export function mistakeSpot(at) {
  const line = box.value.slice(at).split('\n')[0], n = line[0] === '<' ? /^<[^<>]*>?/.exec(line)[0].length : /^[^<]+/.exec(line)?.[0].trimEnd().length || 1, r = area.checkVisibility() && rangeOf({ from: at, to: at + n })?.getBoundingClientRect();
  return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, el: shade } : null;
}
// While a lesson asks what they can see on the page, the messages wait, as they'd say it for them
let holding = false, held = false;
export function holdMessages(on) { if (on === holding) return; holding = on; if (area && isWritten(page())) checkNow(); }
const MOST = 4;
function mark() { const bad = new Set(found.filter((f) => !f.tip).flatMap((f) => f.lines || f.line)); [...shade.children].forEach((r, i) => r.classList.toggle('look', bad.has(i + 1))); }
function show() {
  const from = writtenAt(page())[0];
  const items = found.filter((f) => !help || f.unclosed !== help.at).slice(0, MOST).map((f) => h('li', { class: f.tip ? 'tip' : '' }, h('button', { type: 'button', onclick: () => goTo(f.line) }, h('strong', {}, whichLine(f, from)), ' ', f.text),
    notes.get(f.unclosed) && h('button', { type: 'button', class: 'see', 'data-do': 'where-here', onclick: () => notes.get(f.unclosed)?.() }, 'Where could it go?')));
  if (help) items.unshift(h('li', { class: 'spots' }, help.say.map((s) => h('button', { type: 'button', disabled: !s.spot, onclick: () => goToSpot(s.spot) }, s.ask && h('strong', {}, s.ask), s.ask && ' ', s.text)), help.say[0].spot && h('p', { class: 'hint' }, 'Only a suggestion. You know what you meant.')));
  if (found.length > MOST) items.push(h('li', { class: 'hint' }, `And ${found.length - MOST} more. Fixing the first often clears others.`));
  if (!box.value.trim() && !inLesson) items.push(h('li', {}, h('button', { type: 'button', 'data-do': 'build-instead', onclick: () => commit(() => { delete page().html; }, { message: 'Build the page from parts, or write it after all.' }) }, 'Build this page from parts instead')));
  const next = held ? [h('li', { class: 'hint' }, 'Look at your page, then answer the question in the lesson.')] : items.length || more ? items : [h('li', { class: 'hint' }, 'No common mistakes found.')];
  const key = next.map((x) => x.textContent).join('|') + found.map((f) => f.unclosed).join(); // (the same words can be about a tag that has moved)
  if (key !== showing || !list.children.length) { showing = key; list.replaceChildren(...next); }
}
let showing = '';
function whichLine(f, from) {
  const all = (f.lines || [f.line]).map((l) => l + from);
  if (all.length > 1) return all.length > 4 ? `Lines ${all[0]} to ${all.at(-1)}` : `Lines ${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;
  return `${f.tip ? 'Tip, line' : 'Line'} ${all[0]}`;
}
export function goTo(line) {
  const at = box.value.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0);
  const text = box.value.slice(at).split('\n')[0], words = text.indexOf(`"${DESCRIBE}"`) + 1;
  if (words) return selectWords(at + words, at + words + DESCRIBE.length); // so typing can't replace the whole tag
  box.focus({ preventScroll: true }); box.setSelectionRange(at, at + text.length); keepInView();
}
// ---- Where a missing closing tag could go (core/closing-spots.js), once they've asked ----
let help = null; // { at: where the open tag starts, tag, say: [{ spot, ask, text }], html: the text the lines are for }
export function suggest(at, tag, say) {
  help = { at, tag, say, html: page().html };
  drawSpots(); show();
  if (say[0].spot) goToSpot(say[0].spot);
}
// Marks beside the code, until the text changes and the lines may have moved. They lie over it, so nothing shifts under the caret
function drawSpots() {
  shade.querySelectorAll('.spot').forEach((s) => s.remove());
  if (!help || help.html !== page().html) return;
  help.say.forEach(({ spot }, i) => { if (spot) shade.children[Math.min(spot.line, shade.children.length) - 1]?.append(h('span', { class: `spot ${spot.at}${i ? ' other' : ''}` }, h('span', {}, h('b', {}, `</${help.tag}>`), i ? ' or here?' : ' here?'))); });
}
// The caret goes where they'd type: at the end of the line, or of the one before
function goToSpot({ at, line }) {
  const all = box.value.split('\n'), n = Math.min(at === 'above' ? line - 1 : line, all.length), to = all.slice(0, n).join('\n').length;
  box.focus({ preventScroll: true }); box.setSelectionRange(to, to); keepInView();
}
// Where a lesson's guide points in the code: { left, top, right, bottom, line? }, or null when it isn't certain, or they've begun there
//   above, after  a line above or below the first <tag>, unless they have done it
//   under  a line below the first <tag>, while there's nothing after it    last  a line below a list's last item
//   start, end  the first <tag> or </tag> itself    class  what's in the first <tag>'s class    empty  the whole box, until something's typed in it
export function codeSpot({ code, tag, unless }) {
  if (!area || area.hidden || !area.checkVisibility()) return null;
  const text = box.value, lineOf = (at) => text.slice(0, at).split('\n').length - 1;
  if (code === 'empty') { const r = !text.trim() && box.getBoundingClientRect(); return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, el: box } : null; }
  if (code === 'end' || code === 'start') {
    const m = new RegExp(code === 'end' ? `</${tag}>` : `<${tag}\\b[^<>\\n]*>`, 'i').exec(text); if (!m) return null; const at = m.index;
    const n = lineOf(at), from = at - (text.lastIndexOf('\n', at - 1) + 1), r = lettersAt(shade.children[n]?.querySelector('.t'), from, from + m[0].length);
    return r && { left: r.left, top: r.top, right: r.right, bottom: r.bottom, el: shade };
  }
  if (code === 'class') {
    const m = new RegExp(`<${tag}\\b[^<>\\n]*?\\bclass\\s*=\\s*(["'])([^"'<>\\n]+)\\1`, 'i').exec(text); if (!m) return null; const to = m.index + m[0].length - 1;
    const line = text.lastIndexOf('\n', to - 1) + 1, r = lettersAt(shade.children[lineOf(to)]?.querySelector('.t'), to - m[2].length - line, to - line);
    return r && { left: r.left, top: r.top, right: r.right, bottom: r.bottom, el: shade };
  }
  let n, top = false;
  if (unless && text.toLowerCase().includes(unless)) return null;
  if (code === 'above' || code === 'after') {
    const m = new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}>`, 'i').exec(text); if (!m) return null;
    top = code === 'above'; n = lineOf(m.index + (top ? 0 : m[0].length));
  } else if (code === 'under') {
    const m = new RegExp(tag === 'img' ? '<img\\b[^>]*>' : `<${tag}\\b[^>]*>[\\s\\S]*?</${tag}>`, 'i').exec(text); if (!m || text.slice(m.index + m[0].length).trim()) return null;
    n = lineOf(m.index + m[0].length);
  } else {
    const end = text.search(new RegExp(`</${tag}>`, 'i')), above = text.slice(0, Math.max(0, end)).trimEnd(); if (end < 0 || !/<\/li>$/i.test(above) || /<li>\s*<\/li>$/i.test(above)) return null; // (an empty one is where they are)
    n = lineOf(above.length);
  }
  const r = shade.children[n]?.getBoundingClientRect();
  const y = r && (top ? r.top : r.bottom); return r && { left: r.left + 48, top: y - 1, right: r.right - 12, bottom: y + 1, line: true, el: shade };
}
const lettersAt = (el, from, to) => rangeAt(el, from, to)?.getBoundingClientRect() || null;
function rangeAt(el, from, to) {
  if (!el) return null;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange(); let at = 0, open = false;
  for (let t = walk.nextNode(); t; at += t.length, t = walk.nextNode()) {
    if (!open && from < at + t.length) { range.setStart(t, from - at); open = true; }
    if (open && to <= at + t.length) { range.setEnd(t, to - at); return range; }
  }
  return null;
}
function keepInView() { // the box is as tall as its words, so it's the paper round it that scrolls
  const r = shade.children[box.value.slice(0, box.selectionEnd).split('\n').length - 1]?.getBoundingClientRect(), s = scroller.getBoundingClientRect();
  if (!r) return;
  if (r.bottom > s.bottom - 10) scroller.scrollTop += r.bottom - s.bottom + 30; else if (r.top < s.top + 10) scroller.scrollTop -= s.top - r.top + 30;
}

const starter = (p) => `<h1>${p === state.project.pages[0] ? 'My page' : p.name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</h1>\n<p>Write something here.</p>\n`;
export const startWriting = () => { commit(() => { page().html = starter(page()); }, { message: 'Type in the box on the left. The page changes as you go.' }); pick(null); openCode('html'); box.focus(); };
