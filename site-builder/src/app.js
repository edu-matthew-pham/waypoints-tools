// Site Builder's page: the top bar, and the outline, preview, properties and code kept in step.
import { h } from './ui/dom.js';
import { focusPicked, mountOutline, renderOutline } from './ui/outline.js';
import { mountPreview, renderPreview, showPicked } from './ui/preview.js';
import { mountCode, renderCode, show, showPickedCode } from './ui/code.js';
import { mountWrite, renderWrite } from './ui/write.js';
import { mountProps, renderProps } from './ui/props.js';
import { dragging } from './ui/drag.js';
import { hasFile, open, recentButton, save, savedNote } from './ui/files.js';
import { canRedo, canUndo, load, onChange, page, redo, say, setView, startExample, startNew, state, undo, watchTabs } from './state.js';
import { isWritten, siteFiles, zipName } from './core/generate.js';
import { brokenLinks } from './core/pages.js';
import { makeZip } from '../../shared/zip.js';
import { VERSION } from './version.js';

function exportSite() {
  const files = siteFiles(state.project).map((f) => ({ name: f.name, bytes: new TextEncoder().encode(f.text) }));
  const url = URL.createObjectURL(new Blob([makeZip(files)], { type: 'application/zip' }));
  const a = h('a', { href: url, download: zipName(state.project) });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  const bad = brokenLinks(state.project);
  say('Downloaded the finished website. Unzip it, then open index.html. To keep editing here, use Save.' + (bad.length ? ` ${bad.length === 1 ? 'One link won’t' : bad.length + ' links won’t'} work: look on ${[...new Set(bad.map((l) => l.page.name))].slice(0, 3).join(', ')}.` : ''));
}

const undoB = h('button', { 'data-do': 'undo', title: 'Undo (Ctrl + Z)', onclick: undo }, 'Undo');
const redoB = h('button', { 'data-do': 'redo', title: 'Redo (Ctrl + Y)', onclick: redo }, 'Redo');
const saveB = h('button', { 'data-do': 'save', title: 'Save an editable file, to carry on later or on another computer (Ctrl + S)', onclick: () => save() }, 'Save');
const saveAsB = h('button', { 'data-do': 'save-as', title: 'Save as another file (Ctrl + Shift + S)', onclick: () => save({ as: true }) }, 'Save as…');
const saved = h('span', { class: 'saved' });
// How the builder itself looks, never the student's page. Named for what it does, so nobody has to label themselves to use it.
const LOOK = 'site-builder.reading';
const reading = h('select', { 'aria-label': 'Easier reading', 'data-do': 'reading', title: 'Changes the builder, not your page', onchange: (e) => { look(e.target.value); try { localStorage.setItem(LOOK, e.target.value); } catch { /* this visit only */ } } },
  [['', 'Standard text'], ['large', 'Easier reading'], ['large cream', 'Easier reading, cream']].map(([v, t]) => h('option', { value: v }, t)));
function look(v) { document.documentElement.className = ['large', 'large cream'].includes(v) ? v : ''; reading.value = document.documentElement.className; }
try { look(localStorage.getItem(LOOK) || ''); } catch { /* standard */ }
const words = h('span', { role: 'status' }), see = h('button', { type: 'button', 'data-do': 'see-css', onclick: () => { if (state.view === 'preview') setView('edit'); showCode(true, true); show('css'); clear(); } }, 'See them');
const message = h('div', { class: 'message', hidden: true }, words, see);
const left = h('section', { class: 'left', 'aria-label': 'Add and outline' }), writing = h('section', { class: 'writing', 'aria-label': 'Write the HTML', hidden: true }), middle = h('section', { class: 'middle', 'aria-label': 'Preview' });
const props = h('div', { class: 'props' }), code = h('div', { class: 'codebox' });
const right = h('section', { class: 'right', 'aria-label': 'Properties and code' }, props, code);
document.getElementById('app').append(
  h('header', { class: 'top' }, h('h1', {}, 'Site Builder'), h('span', { class: 'tag' }, 'prototype'), h('span', { class: 'version' }, VERSION),
    h('button', { 'data-do': 'new', title: 'Start a new site', onclick: startNew }, 'New'), h('button', { 'data-do': 'open', title: 'Open a site you saved (Ctrl + O)', onclick: open }, 'Open'), recentButton(), saveB, saveAsB, undoB, redoB, saved, reading,
    h('button', { class: 'main-button', 'data-do': 'export', title: 'The finished website: HTML, CSS and pictures, as a zip. It can’t be opened here again; use Save for that.', onclick: exportSite }, 'Export website')),
  left, writing, middle, right, message);

// Views: a laptop's screen is small for all three parts at once
const views = h('div', { class: 'views', role: 'group', 'aria-label': 'View' }, [['edit', 'Edit', 'The parts, the page and the code'], ['code', 'Code', 'Only the code'], ['preview', 'Preview', 'Only the page, as a visitor would use it (Escape goes back)']]
  .map(([id, text, title]) => h('button', { 'data-view': id, title, onclick: () => setView(id) }, text)));
function showView() {
  document.getElementById('app').dataset.view = state.view;
  for (const b of views.children) b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
  code.hidden = state.view !== 'code' && codeB.getAttribute('aria-pressed') !== 'true';
}

// Hide the code if it's too much for now. It's on to start with: seeing it is the point
const CODE = 'site-builder.code';
const codeB = h('button', { 'data-do': 'code', title: 'Show or hide the code', onclick: () => showCode(code.hidden, true) });
function showCode(on, keep) {
  code.hidden = !on; right.classList.toggle('no-code', !on); codeB.setAttribute('aria-pressed', String(on)); codeB.textContent = on ? 'Hide code' : 'Show code';
  if (keep) try { localStorage.setItem(CODE, on ? 'on' : 'off'); } catch { /* this visit only */ }
}
reading.before(views); code.before(h('div', { class: 'code-bar' }, codeB));

mountOutline(left); mountWrite(writing); mountPreview(middle, { onExample: () => { startExample(); focusPicked(); } }); mountProps(props); mountCode(code);

let fade;
function clear() { state.message = state.css = ''; words.textContent = state.notice; message.hidden = !state.notice; }
function render(what) {
  words.textContent = [state.notice, state.message, state.css].filter(Boolean).join(' '); message.hidden = !words.textContent;
  see.hidden = !/^(Added|No new|Only)/.test(state.css);
  clearTimeout(fade); fade = setTimeout(clear, state.css ? 7000 : 5000);
  const kept = savedNote();
  saved.textContent = kept || (!state.saved ? 'Not kept: this browser is blocking storage. Use Save.' : state.project.pages.some((p) => p.children.length || isWritten(p)) ? 'Kept in this browser' : '');
  saved.title = saved.textContent; // the whole of it, if there's no room
  saveAsB.hidden = !hasFile();
  if (what === 'message' || what === 'saved') return;
  if (what === 'view') { showView(); renderPreview(); renderCode(); showPicked(); showPickedCode(); return; }
  if (what === 'project' || what === 'page') { const by = isWritten(page()); left.hidden = by; document.getElementById('app').classList.toggle('by-hand', by); renderWrite(); renderPreview(); renderCode(); }
  renderOutline(); renderProps(); showPicked(!dragging()); showPickedCode(); // (the preview mustn't scroll away from what's just been lifted)
  undoB.disabled = !canUndo(); redoB.disabled = !canRedo();
}
onChange(render);

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.view === 'preview') { setView('edit'); views.firstChild.focus(); return; }
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 's' || (k === 'o' && !e.shiftKey)) { e.preventDefault(); if (k === 'o') open(); else save({ as: e.shiftKey }); return; }
  const back = k === 'z' && !e.shiftKey, forward = k === 'y' || (k === 'z' && e.shiftKey);
  if (!back && !forward) return;
  e.preventDefault();
  if (back) undo(); else redo();
  renderProps(true); // a box being typed in shows the undone text
});

let codeOn = true;
try { codeOn = localStorage.getItem(CODE) !== 'off'; } catch { /* on */ }
showCode(codeOn);
showView(); load(); watchTabs();
render('project');
