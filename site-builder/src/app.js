// Site Builder's page: the top bar, and the outline, preview, properties and code kept in step.
import { h } from './ui/dom.js';
import { mountOutline, renderOutline } from './ui/outline.js';
import { mountPreview, renderPreview, showPicked } from './ui/preview.js';
import { mountCode, renderCode, show, showPickedCode } from './ui/code.js';
import { mountProps, renderProps } from './ui/props.js';
import { dragging } from './ui/drag.js';
import { canRedo, canUndo, load, onChange, page, redo, say, startExample, startNew, state, undo } from './state.js';
import { siteFiles, zipName } from './core/generate.js';
import { makeZip } from '../../shared/zip.js';
import { VERSION } from './version.js';

function exportSite() {
  const files = siteFiles(state.project).map((f) => ({ name: f.name, bytes: new TextEncoder().encode(f.text) }));
  const url = URL.createObjectURL(new Blob([makeZip(files)], { type: 'application/zip' }));
  const a = h('a', { href: url, download: zipName(state.project) });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  say('Downloaded. Unzip it, then open index.html.');
}

const undoB = h('button', { 'data-do': 'undo', title: 'Undo (Ctrl + Z)', onclick: undo }, 'Undo');
const redoB = h('button', { 'data-do': 'redo', title: 'Redo (Ctrl + Y)', onclick: redo }, 'Redo');
const saved = h('span', { class: 'saved' });
const words = h('span', { role: 'status' }), see = h('button', { type: 'button', 'data-do': 'see-css', onclick: () => { show('css'); clear(); } }, 'See them');
const message = h('div', { class: 'message', hidden: true }, words, see);
const left = h('section', { class: 'left', 'aria-label': 'Add and outline' }), middle = h('section', { class: 'middle', 'aria-label': 'Preview' });
const props = h('div', { class: 'props' }), code = h('div', { class: 'codebox' });
document.getElementById('app').append(
  h('header', { class: 'top' }, h('h1', {}, 'Site Builder'), h('span', { class: 'tag' }, 'prototype'), h('span', { class: 'version' }, VERSION),
    undoB, redoB, h('button', { 'data-do': 'new', onclick: startNew }, 'New'), saved, h('span', { class: 'spacer' }),
    h('button', { class: 'main-button', 'data-do': 'export', title: 'Your site’s HTML, CSS and pictures, as a zip', onclick: exportSite }, 'Export website')),
  left, middle, h('section', { class: 'right', 'aria-label': 'Properties and code' }, props, code), message);

mountOutline(left); mountPreview(middle, { onExample: startExample }); mountProps(props); mountCode(code);

let fade;
function clear() { state.message = state.css = words.textContent = ''; message.hidden = true; }
function render(what) {
  words.textContent = [state.message, state.css].filter(Boolean).join(' '); message.hidden = !words.textContent;
  see.hidden = !/^(Added|No new)/.test(state.css);
  clearTimeout(fade); fade = setTimeout(clear, state.css ? 9000 : 6000);
  if (what === 'message') return;
  if (what === 'project') { renderPreview(); renderCode(); }
  renderOutline(); renderProps(); showPicked(!dragging()); showPickedCode(); // (the preview mustn't scroll away from what's just been lifted)
  undoB.disabled = !canUndo(); redoB.disabled = !canRedo();
  saved.textContent = !state.saved ? 'Not kept: this browser is blocking storage' : page().children.length ? 'Kept in this browser' : '';
}
onChange(render);

addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase(), back = k === 'z' && !e.shiftKey, forward = k === 'y' || (k === 'z' && e.shiftKey);
  if (!back && !forward) return;
  e.preventDefault();
  if (back) undo(); else redo();
  renderProps(true); // a box being typed in shows the undone text
});

load();
render('project');
