// The Code tab: the site's files, exactly as the zip will hold them. Read-only, but for the HTML of a page typed by hand. Picking in the outline marks its lines; clicking a line
// picks what it belongs to.
import { behaviourPath, behaviourScript } from '../core/behaviour-script.js';
import { hasScript } from '../core/behaviour-messages.js';
import { oneChosenPath, oneChosenScript, usesOneChosen } from '../core/one-chosen-script.js';
import { fullScreenPath, fullScreenScript, usesFullScreen } from '../core/full-screen-script.js';
import { cssOffered, expandCss, openPageCss, pageCssOffered } from './css-editor.js';
import { isTag } from '../core/check.js';
import { h } from './dom.js';
import { isWritten, pageHtml, siteCss } from '../core/generate.js';
import { RICH } from '../core/markdown.js';
import { find, walk } from '../core/tree.js';
import { page, pick, pickedNode, state } from '../state.js';
import { keysFromCode } from './outline.js';
import { mountWrite } from './write.js';
import { kindOf } from './icons.js';

let tabs, pre, note, typing, pageButton, writeCss, shown = 'html', lines = [], ranges = {};
const byHand = () => shown === 'html' && isWritten(page()); // the box to type in takes the place of the lines (write.js)

export function mountCode(area) {
  const tab = (id, name) => h('button', { role: 'tab', id: 'tab-' + id, 'data-file': id, 'aria-controls': 'code', onclick: () => show(id),
    onkeydown: (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const available = [...tabs.children].filter(t => !t.hidden), i = available.findIndex(t => t.dataset.file === shown); show(available[(i+(e.key === 'ArrowRight' ? 1 : available.length-1))%available.length].dataset.file); tabs.querySelector('[aria-selected=true]').focus(); } } }, name);
  tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Your site’s files' }, tab('html', 'index.html'), tab('css', 'css/style.css'), tab('js', 'JavaScript'), tab('chosen', 'js/one-chosen.js'), tab('full', 'js/full-screen.js'));
  note = h('p', { class: 'hint' });
  pre = h('pre', { id: 'code', role: 'tabpanel', tabindex: '0', onkeydown: (e) => { if (!isWritten(page())) keysFromCode(e); } });
  const box = h('div', { class: 'writing' });
  typing = h('div', { class: 'typing-file', role: 'tabpanel', 'aria-labelledby': 'tab-html' }, box); mountWrite(box);
  writeCss = h("button", {type:"button", "data-do":"write-css", onclick:()=>expandCss()}, "Write CSS");
  pageButton = h('button', { type:'button', 'data-do':'write-page-css', onclick:()=>openPageCss() }, 'This page only');
  area.append(tabs, writeCss, pageButton, note, pre, typing);
}
export function show(id) { shown = id; renderCode(); pre.scrollTop = 0; showPickedCode(); }

// Colour a line: comments, tags or property names, and quoted or value text. Built as elements, so code stays text.
export const colourHtml = (text) => colour(text, 'html');
function colour(text, file = shown) {
  if (/^\s*(<!--|\/\*)/.test(text)) return [h('span', { class: 'c-note' }, text)];
  const parts = file === 'html' ? /(<\/?[a-zA-Z][a-zA-Z0-9]*|<!DOCTYPE html>|>)|("[^"]*")/g : /^(\s+[a-z-]+)(?=:)|(var\(--[a-z-]+\)|#[0-9a-f]{3,6}\b)/g;
  const out = []; let at = 0;
  for (const m of text.matchAll(parts)) { out.push(text.slice(at, m.index), h('span', { class: m[1] ? tagClass(m[0], text, m.index + m[0].length) : 'c-value' }, m[0])); at = m.index + m[0].length; }
  return [...out, text.slice(at)];
}
// Only a real tag is blue. A finished one that isn't is red, and one still being typed has no colour yet
function tagClass(tag, text, end) {
  const name = /^<\/?([a-z][a-z0-9]*)$/i.exec(tag)?.[1];
  return !name || isTag(name) || text[end] === '-' ? 'c-tag' : /[\s/>]/.test(text[end] ?? '') ? 'c-wrong' : null;
}
const indent = (text) => /^ */.exec(text)[0].length;
// In a sentence, the tags its Markdown became stand out when it's picked
function sentenceTags(text) {
  const match = /^(\s*<\w+(?:\s+[^>]*)?>)(.*)(<\/\w+>)$/.exec(text);
  if (!match) return colour(text);
  const [, open, inside, close] = match;
  return [...colour(open), ...inside.split(/(<[^>]+>)/).map((t) => (t[0] === '<' ? h('span', { class: 'from-md' }, ...colour(t)) : t)), ...colour(close)];
}
export function renderCode() {
  const jsTab = tabs.querySelector('[data-file=js]');
  jsTab.hidden = !hasScript(page()); jsTab.textContent = behaviourPath(page());
  const fullTab = tabs.querySelector('[data-file=full]');
  fullTab.hidden = !usesFullScreen(page(), state.project); fullTab.textContent = fullScreenPath(state.project);
  const chosenTab = tabs.querySelector('[data-file=chosen]');
  chosenTab.hidden = !usesOneChosen(page()); chosenTab.textContent = oneChosenPath(state.project);
  if ((shown === 'chosen' && chosenTab.hidden) || (shown === 'js' && jsTab.hidden) || (shown === 'full' && fullTab.hidden)) shown = 'html';
  const file = shown;
  tabs.firstChild.textContent = page().file;
  for (const t of tabs.children) { const on = t.dataset.file === file; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; }
  pre.setAttribute('aria-labelledby', 'tab-' + file);
  pageButton.hidden = file !== 'html' || !pageCssOffered();
  writeCss.hidden = file !== 'css' || !cssOffered();
  pre.hidden = note.hidden = byHand(); typing.hidden = !byHand();
  if (byHand()) { lines = []; ranges = {}; return pre.replaceChildren(); }
  if (file === 'html') ({ lines, ranges } = pageHtml(page(), state.project));
  else if (file === 'js') { ranges = {}; lines = behaviourScript(state.project,page()).trimEnd().split('\n').map(text => ({text, types: []})); }
  else if (file === 'chosen') { ranges = {}; lines = oneChosenScript(state.project).trimEnd().split('\n').map((text) => ({ text, types: [] })); }
  else if (file === 'full') { ranges = {}; lines = fullScreenScript().trimEnd().split('\n').map((text) => ({ text, types: [] })); }
  else lines = siteCss(state.project);
  pre.replaceChildren(...lines.map((l, i) => h('div', { class: 'line', style: `--in:${indent(l.text)}`, 'data-line': i, 'data-custom-line': l.custom || null,
    'data-page-css': l.pageCss, 'data-inline-css': l.inlineCss,
    ...(l.pageCss || l.inlineCss || l.custom ? { tabindex:0, role:'button', title:'Edit CSS', onkeydown:e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();fromLine(l);}
    }} : {}), onclick: () => fromLine(l) }, h('span', { class: 'n', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 't' }, ...(file === 'html' && RICH.includes(find(page(), l.node)?.node.type) ? sentenceTags(l.text) : colour(l.text))))));
}
function fromLine(l) {
  const file = shown;
  if (['js', 'chosen', 'full'].includes(file) || String(getSelection())) return; // selecting text to copy, not picking
  if (l.pageCss) {
    const rows = page().customCss.split('\n');
    const start = rows.slice(0,l.pageCss-1).reduce((a,b)=>a+b.length+1,0);
    return openPageCss({start,end:start+rows[l.pageCss-1].length});
  }
  if (l.inlineCss) return expandCss({start:0}, {pageId:page().id,nodeId:l.inlineCss});
  if (file === 'html') return pick(l.node);
  if (l.custom) { const rows=(state.project.customCss||'').split('\n');const start=rows.slice(0,l.custom-1).reduce((n,r)=>n+r.length+1,0);return expandCss({start,end:start+rows[l.custom-1].length}); }
  if (!l.types.length || l.types.includes(pickedNode()?.type)) return;
  const first = [...walk(page())].find((f) => l.types.includes(f.node.type));
  if (first) pick(first.node.id);
}
export function showPickedCode() {
  if (byHand()) return;
  const file = shown;
  const n = pickedNode(), [a, b] = (file === 'html' && ranges[n?.id]) || [1, 0];
  const on = (l, i) => !!n && (file === 'html' ? i >= a && i <= b : l.types.includes(n.type));
  let first = null;
  // A line down the code from the opening tag of what it's in to the closing one. For something on the page itself, that's <body>
  const up = file === 'html' && n && find(page(), n.id).parent, lineOf = (re) => lines.findIndex((l) => re.test(l.text));
  const [from, to] = !n || file !== 'html' ? [1, 0] : up ? [ranges[up.id][0] + /^\s*<!--/.test(lines[ranges[up.id][0]].text), ranges[up.id][1]] : [lineOf(/^\s*<body\b/), lineOf(/^\s*<\/body>/)], at = n && lines[from] ? indent(lines[from].text) : 0;
  pre.style.setProperty('--at', at); pre.dataset.kind = up ? kindOf(up.type) : 'page';
  [...pre.children].forEach((el, i) => { const is = on(lines[i], i); el.classList.toggle('on', is); el.classList.toggle('in-parent', i >= from && i <= to); if (is) first ??= el; });
  note.textContent = !n ? (isWritten(page()) ? 'Written for you: the look of your page.' : 'Pick something to see its code. This is what you’ll download.')
    : first ? 'Shaded: what you’ve picked.' + (to > from ? ' Line at the side: what it’s in.' : '')
      : n.type === 'item' || n.type === 'list' || n.type === 'heading' || n.type === 'paragraph' || n.type === 'link' ? 'No CSS of its own: it uses the “whole page” rules' + (find(page(), n.id).parent ? ', and any for what it’s in.' : '.') : '';
  if (file === 'js') note.textContent = 'JavaScript for this page. This is what you’ll download.';
  if (file === 'full') note.textContent = 'Written for you: it makes the Full screen buttons work.';
  if (file === 'css' && (page().customCss || n?.props.inlineCss)) note.textContent = 'Page and part styles are in the HTML file.';
  if (file === 'css' && state.project.customCss?.trim()) note.textContent = 'Written for you first. Your CSS is at the end (click a marked line to edit).';
  const top = to > from && pre.children[from], near = first && top && first.offsetTop - top.offsetTop < pre.clientHeight / 2 ? top : first; // the opening tag of what it's in too, if there's room
  if (first) pre.scrollTop = near.offsetTop - pre.offsetTop - (near === first ? 30 : 4);
}
