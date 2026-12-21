// Site Builder's page: the top bar, and the outline, preview, properties and code kept in step.
import { h } from './ui/dom.js';
import { mountOutline, renderOutline } from './ui/outline.js';
import { mountPreview, renderPreview, showPicked } from './ui/preview.js';
import { mountCode, renderCode, showPickedCode } from './ui/code.js';
import { mountProps, renderProps } from './ui/props.js';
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
const message = h('div', { class: 'message', role: 'status' });
const left = h('section', { class: 'left', 'aria-label': 'Add and outline' }), middle = h('section', { class: 'middle', 'aria-label': 'Preview' });
const props = h('div', { class: 'props' }), code = h('div', { class: 'codebox' });
document.getElementById('app').append(
  h('header', { class: 'top' }, h('h1', {}, 'Site Builder'), h('span', { class: 'tag' }, 'prototype'), h('span', { class: 'version' }, VERSION),
    undoB, redoB, h('button', { 'data-do': 'new', onclick: startNew }, 'New'), saved, h('span', { class: 'spacer' }),
    h('button', { class: 'main-button', 'data-do': 'export', title: 'Your site’s HTML, CSS and pictures, as a zip', onclick: exportSite }, 'Export website')),
  left, middle, h('section', { class: 'right', 'aria-label': 'Properties and code' }, props, code), message);

mountOutline(left); mountPreview(middle, { onExample: startExample }); mountProps(props); mountCode(code);

let fade;
function render(what) {
  message.textContent = state.message;
  clearTimeout(fade); fade = setTimeout(() => { message.textContent = state.message = ''; }, 6000);
  if (what === 'message') return;
  if (what === 'project') { renderPreview(); renderCode(); }
  renderOutline(); renderProps(); showPicked(); showPickedCode();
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
