import { whyCss } from './css-why.js';
// The properties panel for what's picked, or for the page when nothing is.
import { cssSettings, classSettings, pageCssSettings, inlineSettings } from './css-editor.js';
import { markVisualCss, visualCssSection } from './css-controls.js';
import { h } from './dom.js';
import { componentsUsing, isWritten, pagesUsingUpload } from '../core/generate.js';
import { appField } from './app-field.js';
import { appSizeField } from './app-size.js';
import { blockChecks } from '../core/contain.js';
import { addPage, blockLinkProblem, brokenLinks, canMovePage, copyPage, followLink, linkPlaces, movePage, removePage, renamePage } from '../core/pages.js';
import { htmlToParts } from '../core/html-to-parts.js';
import { TYPES, describe, holds } from '../core/types.js';
import { offers, shows } from '../core/levels.js';
import { COMPONENT_ALIGNS, COMPONENT_BORDERS, COMPONENT_SURFACES, canSaveComponent, componentById, componentUsage, createComponent, deleteComponent, renameComponent } from '../core/components.js';
import { applyComponentLook, readComponentCssLook } from '../core/component-looks.js';
import { PICTURES, isWebPicture, uploadFileName, uploadId, webPictureId, webPictureUrl } from '../core/pictures.js';
import { COLOURS, CORNERS, HEADINGS, STYLES, changed, choose, lookVars, mainShows } from '../core/looks.js';
import { find, putInContainer, putInRow, containerPartners, removeBox, rowPartners, setProp, uid } from '../core/tree.js';
import { RICH, linksIn } from '../core/markdown.js';
import { markKey, markdownHelp } from './format.js';
import { footersReplaced } from '../core/shared.js';
import { keep, pictureSrc } from '../media.js';
import { clearConvertReport, commit, goToPage, openSettings, page, pick, pickedNode, say, setConvertReport, state } from '../state.js';
import { addNode, focusPicked } from './outline.js';
import { convertNote } from './convert-note.js';
import { pickPicture } from './upload.js';
import { choosePictureField } from './choose-picture.js';
import { findOnlineFold, pasteWebPanel } from './web-picture-ui.js';
import { boxMetrics, boxesOn, onBoxesChange } from './preview.js';
import { boxExtras } from './form-boxes.js';
import { googlePart } from './google-form.js';
import { syncPropTip } from './tips.js';
import { eventReferences } from '../core/behaviour.js';
import { behaviourSection } from './behaviours.js';
import { putValueIn, showWhenField, valuesSection } from './site-values.js';

const named = (list) => list.map((c) => `“${c.name}”`).join(' and ');
let area, shown, which;
export function mountProps(el) {
  area = el;
  // Always there, so whatever is picked, the page's and the site's own settings are one click away. Neither is on while something is picked
  const go = (id, text, title) => h('button', { type: 'button', 'data-settings': id, title, onclick: () => openSettings(id) }, text);
  which = h('nav', { class: 'tabs which', 'aria-label': 'Settings for' }, go('page', 'This page', 'The page’s name and file'), go('site', 'Whole site', 'Style and colours, for every page')); el.before(which);
  onBoxesChange(() => renderProps(true));
}

const field = (label, input, hint) => {
  const id = 'f-' + Math.random().toString(36).slice(2, 8);
  input.id = id;
  if (hint) input.setAttribute('aria-describedby', id + '-hint');
  return h('div', { class: 'field' }, h('label', { for: id }, label), input, hint && h('p', { class: 'hint', id: id + '-hint' }, hint));
};
const textField = (label, name, get, set, hint) => field(label, h('input', { type: 'text', name, value: get(), oninput: (e) => set(e.target.value) }), hint);

// Style and colours for the whole site: start from one of each, then change parts of it
const SAME = 'Only the top of style.css changed. The HTML is the same.';
// A tiny page in a style, from the same variables style.css gets, in the site's colours now
const paint = (el, style) => { const { colours, own } = state.project.look, v = lookVars({ style, colours, own: { background: own.background, primary: own.primary, accent: own.accent } });
  for (const [k, x] of Object.entries({ ...v.colours, ...v.style })) el.style.setProperty('--' + k, x); };
const sketch = (style) => { const el = h('span', { class: 'sketch', 'data-sketch': style, 'aria-hidden': 'true' }, h('span', { class: 's-hero' }, h('b', {}, 'Aa'), h('i', {})), h('span', { class: 's-cards' }, ...[1, 2, 3].map(() => h('span', {}, h('i', {}), h('u', {}))))); paint(el, style); return el; };
function lookFields() {
  const { look } = state.project, now = lookVars(look);
  const change = (name, fn, message, key) => { commit(() => fn(state.project.look), { message, css: SAME, key }); if (!key) { renderProps(true); area.querySelector(`[name=${name}]${['style', 'colours'].includes(name) ? ':checked' : ''}`)?.focus(); } };
  const cards = (half, title, all, inside) => h('fieldset', { class: 'field looks ' + half }, h('legend', {}, title), ...Object.entries(all).map(([id, l]) => h('label', {},
    h('input', { type: 'radio', name: half, value: id, checked: look[half] === id, onchange: () => change(half, (k) => choose(k, half, id), `${title}: ${l.label}.`) }), h('span', {}, ...inside(l, id), look[half] === id && h('em', { 'data-changed': half }, 'changed')))),
    h('button', { type: 'button', class: 'back', 'data-back': half, onclick: () => change(half, (k) => choose(k, half, k[half]), `Back to ${all[look[half]].label}.`) }, `Back to ${all[look[half]].label}`));
  const colour = (label, name) => field(label, h('input', { type: 'color', name, value: now.colours[name], oninput: (e) => { change(name, (k) => { k.own[name] = e.target.value; }, `${label} changed.`, 'look' + name); note(); } }));
  const pickOne = (label, name, all, is) => field(label, h('select', { name, onchange: (e) => change(name, (k) => { k.own[name] = e.target.value; }, `${label} changed.`) },
    ...(Object.values(all).some(([, v]) => v === is) ? [] : [h('option', { value: '', selected: true, disabled: true }, 'From the style')]), ...Object.entries(all).map(([v, [text, css]]) => h('option', { value: v, selected: css === is }, text))));
  const usesAccent = Object.values(STYLES[look.style].vars).some((v) => v.includes('--accent')); // no point offering a colour that shows nowhere
  const links = h('p', { class: 'hint', 'data-note': 'links' });
  const note = () => { area.querySelectorAll('[data-sketch]').forEach((el) => paint(el, el.dataset.sketch)); const see = mainShows(state.project.look);
    for (const half of ['style', 'colours']) area.querySelectorAll(`[data-changed=${half}], [data-back=${half}]`).forEach((el) => { el.hidden = !changed(state.project.look, half); });
    links.textContent = [!see.links && 'Links use the text colour: the main colour would be hard to read on this background.', !see.shapes && 'The main colour and background are close, so other things may be hard to spot too.'].filter(Boolean).join(' '); };
  queueMicrotask(note); // once these are on the page
  return [cards('style', 'Style', STYLES, (l, id) => [sketch(id), h('span', {}, h('strong', {}, l.label), h('small', {}, l.about))]),
    cards('colours', 'Colours', COLOURS, (l) => [h('span', { class: 'dots', 'aria-hidden': 'true' }, ...['background', 'primary', 'accent'].map((k) => h('i', { style: 'background:' + l.vars[k] }))), l.label]),
    h('fieldset', { class: 'field own' }, h('legend', {}, 'Make it yours'), colour('Background', 'background'), colour('Main colour', 'primary'), usesAccent && colour('Accent colour', 'accent'),
      pickOne('Corners', 'corners', CORNERS, now.style.radius), pickOne('Headings', 'headings', HEADINGS, now.style['heading-font'])), links];
}

// Which pages are in the navbar. Their names and order come from the tabs
const inMenu = (p, label) => h('label', { class: 'field tick' }, h('input', { type: 'checkbox', 'data-menu': p.id, checked: p.menu !== false, onchange: (e) => commit(() => { const q = state.project.pages.find((x) => x.id === p.id); if (e.target.checked) delete q.menu; else q.menu = false; }) }), label);
const menuPages = () => h('fieldset', { class: 'field' }, h('legend', {}, 'Pages in the menu'), ...state.project.pages.map((p) => inMenu(p, p.name || 'No name')), h('p', { class: 'hint' }, 'Rename or move a page’s tab and the menu follows.'));
function oneFooter(id, on) {
  const others = footersReplaced(state.project, page()), many = state.project.pages.length > 1;
  commit(() => setProp(page(), id, 'shared', on ? 'yes' : ''), { message: !on ? (many ? 'Each page has its own footer again.' : '') : many ? `Now on every page you build.${others ? ` It took the place of ${others === 1 ? 'another footer' : others + ' other footers'}. Undo brings ${others === 1 ? 'it' : 'them'} back.` : ''}` : 'New pages will have it too.' });
}

// After a page is renamed: links typed by hand that still go to its old file
export function leftBehind(was, p) {
  const n = p.file === was ? 0 : brokenLinks(state.project).filter((l) => l.href.split('#')[0] === was).length;
  if (n) say(`${n === 1 ? 'A link' : n + ' links'} typed by hand still ${n === 1 ? 'goes' : 'go'} to ${was}. The file is ${p.file} now.`);
}
// What the browser tab says is the page's name, unless they change it
function tabWords(p) {
  const box = textField('Browser tab says', 'title', () => p.title, (v) => commit(() => { page().title = v; }, { key: 'title' }), 'Shown in search results too.'); box.hidden = true;
  const line = h('p', { class: 'hint file-line' }, 'Browser tab: ', h('span', { class: 'tab-says' }, p.title || 'My site'), ' ', h('button', { type: 'button', 'data-do': 'tab-words', 'aria-label': 'Change what the browser tab says', onclick: () => { line.hidden = true; box.hidden = false; const i = box.querySelector('input'); i.value = page().title; i.focus(); i.select(); } }, 'Change'));
  return [line, box];
}
function pageName(p, file) {
  let was = p.file;
  const input = h('input', { type: 'text', name: 'page-name', value: p.name, autocomplete: 'off', onfocus: () => { was = page().file; },
    oninput: () => { const { title, name } = page(); commit(() => renamePage(state.project, p.id, input.value), { key: 'name ' + p.id }); file.textContent = page().file; if (title === name) { area.querySelector('[name=title]').value = page().title; area.querySelector('.tab-says').textContent = page().title || 'My site'; } },
    onchange: () => { // links picked from the list have followed; ones typed by hand haven't
      leftBehind(was, page()); was = page().file;
    } });
  return field('Page name', input);
}
function pageButtons(p, home) {
  const { project } = state, change = (fn, message, focus) => { commit(fn, { message }); renderProps(true); area.querySelector(`[data-do=${focus}]:not(:disabled)`)?.focus(); };
  const go = (id, text, label, fn, on = true) => h('button', { type: 'button', 'data-do': id, title: label, 'aria-label': label, disabled: !on, onclick: fn }, text);
  return h('div', { class: 'field page-buttons' },
    !home && go('page-left', '←', 'Move this page earlier', () => change(() => movePage(project, p.id, -1), 'Moved.', 'page-left'), canMovePage(project, p.id, -1)),
    !home && go('page-right', '→', 'Move this page later', () => change(() => movePage(project, p.id, 1), 'Moved.', 'page-right'), canMovePage(project, p.id, 1)),
    go('page-copy', 'Copy page', 'Copy this page', () => change(() => { state.pageId = copyPage(project, p.id).id; }, 'Copied. You’re on the copy.', 'page-copy')),
    !home && go('page-delete', 'Delete page', 'Delete this page', () => {
      const before = brokenLinks(project).length;
      commit(() => { state.pageId = removePage(project, p.id).id; });
      const n = brokenLinks(state.project).length - before;
      say(`Deleted ${p.name}. Undo brings it back.` + (n > 0 ? ` ${n === 1 ? 'A link' : n + ' links'} still ${n === 1 ? 'goes' : 'go'} to ${p.file}.` : ''));
    }));
}

// Shared look & reuse ("My components") for a saveable card or section.
function componentSection(n) {
  if (!canSaveComponent(n)) return '';
  const id = n.id, comp = n.props.component ? componentById(state.project, n.props.component) : null;
  if (!comp && !shows(state.set, 'my-components')) return '';
  if (!comp) {
    const matching = (state.project.components || []).filter((c) => c.baseType === n.type);
    const form = h('div', { class: 'comp-form', hidden: true });
    const nameBox = h('input', { type: 'text', name: 'comp-name', placeholder: `e.g. Event ${TYPES[n.type].label.toLowerCase()}`, 'aria-label': 'Component name' });
    const saveNow = () => {
      const val = nameBox.value.trim();
      if (!val) { nameBox.focus(); return; }
      let made;
      commit(() => { made = createComponent(state.project, find(page(), id).node, val, uid); }, { message: `Saved “${val}” in Add → My components (.${made?.className || ''}).` });
      if (made) say(`Saved “${made.name}” in Add → My components (.${made.className}).`);
      renderProps(true);
    };
    nameBox.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saveNow(); } if (e.key === 'Escape') { form.hidden = true; openBtn.hidden = false; openBtn.focus(); } });
    form.append(nameBox, h('div', { class: 'comp-actions' },
      h('button', { type: 'button', class: 'main-button', 'data-do': 'save-component-confirm', onclick: saveNow }, 'Save'),
      h('button', { type: 'button', onclick: () => { form.hidden = true; openBtn.hidden = false; openBtn.focus(); } }, 'Cancel')));
    const openBtn = h('button', { type: 'button', 'data-do': 'save-component', onclick: () => { openBtn.hidden = true; form.hidden = false; nameBox.value = ''; nameBox.focus(); } }, 'Save as my component…');
    const useExisting = matching.length ? field('Or use a saved look', h('select', { name: 'use-component', onchange: (e) => {
      if (!e.target.value) return;
      const picked = componentById(state.project, e.target.value);
      commit(() => { find(page(), id).node.props.component = e.target.value; }, { message: `Using .${picked.className}.` });
      renderProps(true);
    } }, h('option', { value: '' }, 'None (ordinary ' + TYPES[n.type].label.toLowerCase() + ')'), ...matching.map((c) => h('option', { value: c.id }, `${c.name} (.${c.className})`)))) : '';
    return h('div', { class: 'field comp-box' }, h('div', { class: 'legend' }, 'My component'), openBtn, form, useExisting);
  }
  const { count } = componentUsage(state.project, comp.id);
  const looksBox = h('div', { class: 'comp-looks' });
  const drawLooks = () => {
    const now = readComponentCssLook(comp, state.project.customCss);
    const setLook = (label, key, val, own) => {
      const next = applyComponentLook(state.project, comp, key, val);
      if (next === (state.project.customCss || '')) return;
      markVisualCss('.' + comp.className, key === 'surface' ? 'background' : key === 'align' ? 'text-align' : 'border');
      commit(() => { if (next) state.project.customCss = next; else delete state.project.customCss; },
        own && val !== 'default' ? { message: `Took the place of your own ${label.toLowerCase()}, ${own}. Undo brings it back.` } : { css: `Updated .${comp.className} in style.css.` });
      drawLooks();
      area.querySelector('.vc')?.refresh?.();
      looksBox.querySelector(`[data-comp-look="${key}:${val}"]`)?.focus();
    };
    const pills = (label, key, options) => {
      const own = now?.[key]?.own;
      return h('div', { class: 'comp-row-wrap' },
        h('div', { class: 'comp-row' },
          h('span', { class: 'comp-label' }, label),
          h('div', { class: 'comp-pills', role: 'radiogroup', 'aria-label': label }, ...options.map(([v, text]) => h('button', {
            type: 'button', role: 'radio', 'aria-checked': String(now?.[key] === v), 'data-comp-look': `${key}:${v}`,
            onclick: () => setLook(label, key, v, own),
          }, text)))),
        own ? h('p', { class: 'hint comp-own' }, 'Your own: ', h('code', {}, own)) : '');
    };
    looksBox.replaceChildren(...(now ? [
      pills('Surface', 'surface', COMPONENT_SURFACES),
      pills('Align', 'align', COMPONENT_ALIGNS),
      pills('Border', 'border', COMPONENT_BORDERS),
      h('p', { class: 'hint' }, count > 1 ? `Changing this updates all ${count} copies in style.css.` : 'Changing this writes .' + comp.className + ' in style.css.'),
    ] : [
      h('p', { class: 'hint' }, `The buttons are waiting: the CSS for .${comp.className} has something unfinished, or is there twice.${state.set < 3 ? ' Set Parts to Layout to fix it.' : ' Fix it in Your CSS.'}`),
    ]));
  };
  looksBox.refresh = drawLooks;
  drawLooks();
  const renameForm = h('div', { class: 'comp-form', hidden: true });
  const renameBox = h('input', { type: 'text', name: 'comp-rename', value: comp.name, 'aria-label': 'New component name' });
  const doRename = () => {
    const val = renameBox.value.trim();
    if (!val) { renameBox.focus(); return; }
    commit(() => { renameComponent(state.project, comp.id, val); }, { message: `Renamed to “${val}”.` });
    renderProps(true);
  };
  renameBox.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doRename(); } if (e.key === 'Escape') { renameForm.hidden = true; } });
  renameForm.append(renameBox, h('div', { class: 'comp-actions' },
    h('button', { type: 'button', class: 'main-button', 'data-do': 'rename-component-confirm', onclick: doRename }, 'Rename'),
    h('button', { type: 'button', onclick: () => { renameForm.hidden = true; } }, 'Cancel')));
  return h('div', { class: 'field comp-box' },
    h('div', { class: 'legend' }, `Shared look: ${comp.name}`),
    h('p', { class: 'hint comp-meta' }, 'Class: ', h('code', {}, '.' + comp.className), ` (used ${count === 1 ? 'once' : count + ' times'})`),
    looksBox,
    renameForm,
    h('div', { class: 'comp-actions' },
      h('button', { type: 'button', 'data-do': 'rename-component', onclick: () => { renameForm.hidden = false; renameBox.value = comp.name; renameBox.focus(); } }, 'Rename…'),
      h('button', { type: 'button', 'data-do': 'detach-component', onclick: () => { commit(() => { delete find(page(), id).node.props.component; }, { message: `Detached from .${comp.className}.` }); renderProps(true); } }, 'Detach copy'),
      h('button', { type: 'button', 'data-do': 'delete-component', onclick: () => { commit(() => { deleteComponent(state.project, comp.id); }, { message: `Deleted “${comp.name}”. Copies kept as ordinary ${TYPES[comp.baseType].label.toLowerCase()}s. Undo brings it back.` }); renderProps(true); } }, 'Delete')));
}

// Read-only computed CSS Box model + Grid/Flex diagram (teaching lens, never edits styles inline).
function boxModelSection(id) {
  const host = h('div', { class: 'bm-diagram-host' });
  const fill = () => {
    const m = boxMetrics(id);
    if (!m) { host.replaceChildren(); return; }
    const [mt, mr, mb, ml] = m.margin, [bt, br, bb, bl] = m.border, [pt, pr, pb, pl] = m.padding;
    const ring = (cls, name, [t, r, b, l], inner) => h('div', { class: 'bm-ring ' + cls },
      h('span', { class: 'bm-tag' }, name),
      h('span', { class: 'bm-v bm-t' }, String(t)),
      h('span', { class: 'bm-v bm-l' }, String(l)),
      inner,
      h('span', { class: 'bm-v bm-r' }, String(r)),
      h('span', { class: 'bm-v bm-b' }, String(b)));
    host.replaceChildren(
      ring('bm-m', 'margin', [mt, mr, mb, ml],
        ring('bm-b', 'border', [bt, br, bb, bl],
          ring('bm-p', 'padding', [pt, pr, pb, pl],
            h('div', { class: 'bm-c' }, `${m.width} × ${m.height}`)))),
      h('p', { class: 'hint bm-note' }, m.note));
  };
  fill();
  queueMicrotask(fill); // refresh once preview frame finishes laying out any edit
  return h('details', { class: 'field box-panel', open: boxesOn() }, h('summary', {}, 'Box model (px)'), host);
}

// Rebuilt when something else is picked or a change came from elsewhere (undo); left alone while typing in it.
export function renderProps(force = false) {
  const n = pickedNode(), site = !n && state.settings === 'site', key = n ? n.id : site ? 'site' : 'page ' + page().id;
  for (const b of which.children) { if (!n && b.dataset.settings === state.settings) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
  if (!force && shown === key && area.contains(document.activeElement)) { syncPropTip(area, n?.id ?? null); return; }
  shown = key;
  if (site) return area.replaceChildren(h('p', { class: 'about' }, 'These change every page.'), valuesSection(() => renderProps(true)), cssSettings(), ...lookFields());
  if (!n) {
    area.dataset.page = '';
    const p = page(), home = p === state.project.pages[0], file = h('code', { class: 'file' }, p.file);
    const report = !isWritten(p) && state.convertReport?.pageId === p.id ? state.convertReport : null;
    const note = report ? convertNote(report, {
      onPick: (id) => { pick(id); focusPicked(); },
      onBack: () => { if (state.project.pages.some((x) => x.id === report.fromId)) goToPage(report.fromId); },
      onDismiss: () => { clearConvertReport(); renderProps(true); },
    }) : '';
    const convertBox = isWritten(p) && p.html.trim() && state.turnIntoParts ? h('div', { class: 'field convert-box' },
      h('button', { type: 'button', 'data-do': 'turn-into-parts', onclick: () => turnPageIntoParts(p) }, 'Turn into parts'),
      h('p', { class: 'hint' }, 'Makes a new built page and keeps this one.')) : '';
    return area.replaceChildren(note, isWritten(p) ? choosePictureField() : '', isWritten(p) ? h('p', { class: 'about' }, 'You’re writing this page’s HTML. To build one from components instead, add another page.') : '',
      convertBox, pageCssSettings(),
      pageName(p, file), h('p', { class: 'hint file-line' }, 'File: ', file, home ? ', always the one a browser opens first' : ''), ...tabWords(p),
      home && state.project.pages.length === 1 ? '' : pageButtons(p, home),
      state.project.navbar ? inMenu(p, 'Show in the navbar’s menu') : '',
      isWritten(p) && state.project.navbar ? h('p', { class: 'hint' }, 'The navbar isn’t on pages you write. Type your own menu with <nav> and links.') : '');
  }
  delete area.dataset.page;
  const t = TYPES[n.type], id = n.id;
  const set = (name) => (v) => { let refused = ''; commit(() => { refused = setProp(page(), id, name, v); }, { key: id + name }); if (refused) say(refused); };
  const make = (f) => {
    const value = n.props[f.name];
    if (n.type === 'app' && f.name === 'size') return appSizeField(id, renderProps, area);
    if (n.type === 'app' && f.name === 'keep') return ''; // in the same box as the size
    if (n.type === 'app' && f.name === 'fill' && !value && !n.props.app) return ''; // nothing to open yet
    if (f.name === 'text' && RICH.includes(n.type)) { // a sentence: Markdown, as it is while typing on the page
      const note = h('p', { class: 'hint', 'data-note': 'links' }), check = () => { note.textContent = linksIn(find(page(), id).node.props.text).map((href) => followLink(state.project, page(), href).why).find(Boolean) || ''; };
      const box = h('textarea', { name: 'text', rows: f.kind === 'long' ? '4' : '3', value, oninput: () => { set('text')(box.value.replace(/\s*\n\s*/g, ' ')); check(); }, onkeydown: (e) => markKey(e, box, (r) => { box.value = r.text; set('text')(r.text); box.setSelectionRange(r.from, r.to); check(); }) });
      check(); return h('div', {}, field(f.label, box), putValueIn(box, () => { set('text')(box.value); check(); }), note, markdownHelp());
    }
    if (f.kind === 'long') return field(f.label, h('textarea', { name: f.name, rows: '4', value, oninput: (e) => set(f.name)(e.target.value) }));
    if (f.kind === 'html') {
      const notes = h('div', { class: 'block-check', 'aria-live': 'polite' });
      const renderNotes = (src) => {
        const found = blockChecks(src, state.project.uploads, state.project.sounds, state.webPictures,
          (href) => blockLinkProblem(state.project, page(), href));
        if (!found.length) {
          notes.replaceChildren(h('p', { class: 'hint html-ok' }, 'No mistakes spotted.'));
        } else {
          notes.replaceChildren(h('ul', { class: 'found block-found' }, ...found.map((m) => h('li', {}, h('strong', {}, `Line ${m.line}: `), m.text))));
        }
      };
      const box = h('textarea', {
        class: 'code-input', name: f.name, rows: '8', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', value,
        oninput: (e) => { set(f.name)(e.target.value); renderNotes(e.target.value); },
        onkeydown: (e) => {
          if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            const a = box.selectionStart, b = box.selectionEnd;
            box.setRangeText('  ', a, b, 'end');
            set(f.name)(box.value); renderNotes(box.value);
          }
        },
      });
      box.setAttribute('autocorrect', 'off');
      renderNotes(value);
      return h('div', { class: 'field' }, field(f.label, box, 'Use plain HTML tags. Classes like card or button use style.css automatically.'), notes);
    }
    if (f.name === 'shared') return h('label', { class: 'field tick' }, h('input', { type: 'checkbox', name: f.name, checked: value === 'yes', onchange: (e) => oneFooter(id, e.target.checked) }), f.label);
    if (f.kind === 'tick') return h('label', { class: 'field tick' }, h('input', { type: 'checkbox', name: f.name, checked: value === 'yes', onchange: (e) => set(f.name)(e.target.checked ? 'yes' : '') }), f.label);
    if (f.kind === 'choice') return field(f.label, h('select', { name: f.name, onchange: (e) => set(f.name)(e.target.value) }, f.options.map(([v, label]) => h('option', { value: v, selected: v === value }, label))));
    if (f.kind === 'picture') {
      const pickBuiltIn = (k, p) => () => {
        // a description that still says what the old picture shows changes with it; one the student wrote stays
        commit(() => {
          const node = find(page(), id).node;
          if (node.props.alt === PICTURES[node.props.picture]?.alt) node.props.alt = p.alt;
          node.props.picture = k;
        });
        const alt = area.querySelector('[name=alt]');
        if (alt) alt.value = find(page(), id).node.props.alt;
      };
      const pickUploaded = (u) => () => {
        const key = uploadId(u.file);
        commit(() => {
          const node = find(page(), id).node;
          if (node.props.alt === PICTURES[node.props.picture]?.alt) node.props.alt = '';
          node.props.picture = key;
        });
        const alt = area.querySelector('[name=alt]');
        if (alt) alt.value = find(page(), id).node.props.alt;
      };
      const removeUploaded = (u) => (e) => {
        e.preventDefault(); e.stopPropagation();
        const usedOn = pagesUsingUpload(state.project, u.file);
        if (usedOn.length) {
          say(`${u.file} is used on ${usedOn.map((p) => p.name).join(', ')}. Pick another picture there first.`);
          return;
        }
        const kept = componentsUsing(state.project, { picture: uploadId(u.file) });
        if (kept.length) return say(`${u.file} is part of ${named(kept)}, saved in My components. Delete that component first, or keep the picture.`);
        commit(() => {
          state.project.uploads = (state.project.uploads || []).filter((x) => x.file !== u.file);
        }, { message: `Removed ${u.file}. Undo brings it back.` });
        renderProps(true);
      };
      const uploadNew = () => pickPicture(async ({ fileName, data }) => {
        const kept = await keep(data);
        const file = uploadFileName(fileName, kept.type, state.project.uploads);
        const key = uploadId(file);
        commit(() => {
          const node = find(page(), id)?.node;
          if (!node) return;
          state.project.uploads = [...(state.project.uploads || []), { file, data: kept.data, type: kept.type, size: kept.size }];
          if (node.props.alt === PICTURES[node.props.picture]?.alt) node.props.alt = '';
          node.props.picture = key;
        }, { message: `Added ${file}. Describe what’s in your picture, or tick “Just decoration”.` });
        renderProps(true);
        const alt = area.querySelector('[name=alt]');
        if (alt) { alt.value = find(page(), id)?.node.props.alt ?? ''; alt.focus(); }
      }, say);
      const uploads = state.project.uploads || [];
      const webOn = state.webPictures !== 'off';
      const linkedUrl = isWebPicture(value) ? webPictureUrl(value) : '';
      const useWeb = ({ url, alt, decorative, creditBy, creditFrom }) => {
        commit(() => {
          const node = find(page(), id)?.node;
          if (!node) return;
          node.props.picture = webPictureId(url);
          node.props.alt = alt;
          node.props.decorative = decorative ? 'yes' : '';
          node.props.creditBy = creditBy;
          node.props.creditFrom = creditFrom;
        }, { message: 'Added picture from the web.' });
        renderProps(true);
      };
      return h('fieldset', { class: 'field' }, h('legend', {}, f.label),
        linkedUrl ? h('p', { class: 'hint web-current', 'data-sb': 'web-current' }, h('strong', {}, 'From the web: '), h('code', {}, linkedUrl)) : '',
        h('div', { class: 'pictures-sub' }, 'Your pictures'),
        h('div', { class: 'pictures uploads' },
          ...uploads.map((u) => {
            const key = uploadId(u.file);
            return h('div', { class: 'upload-tile' },
              h('label', { title: u.file },
                h('input', { type: 'radio', name: 'picture', value: key, checked: key === value, onchange: pickUploaded(u) }),
                h('img', { src: pictureSrc(state.project, key), alt: '' }),
                h('span', { class: 'upload-name' }, u.file)),
              h('button', { type: 'button', class: 'upload-remove', 'data-remove-upload': u.file, title: `Remove ${u.file}`, 'aria-label': `Remove ${u.file}`, onclick: removeUploaded(u) }, '×'));
          }),
          h('button', { type: 'button', class: 'upload-add', 'data-do': 'upload-picture', onclick: uploadNew }, '+ Upload')),
        webOn ? findOnlineFold() : '',
        h('div', { class: 'pictures-sub' }, 'Built-in pictures'),
        h('div', { class: 'pictures' }, Object.entries(PICTURES).map(([k, p]) => h('label', {},
          h('input', { type: 'radio', name: 'picture', value: k, checked: k === value, onchange: pickBuiltIn(k, p) }),
          h('img', { src: pictureSrc(state.project, k), alt: '' }), p.label))),
        webOn ? pasteWebPanel({
          mode: state.webPictures,
          onUse: useWeb,
          initialUrl: linkedUrl,
          initialAlt: n.props.alt || '',
          initialDecorative: n.props.decorative === 'yes',
          initialBy: n.props.creditBy || '',
          initialFrom: n.props.creditFrom || '',
        }) : '');
    }
    if (f.kind === 'table') {
      const headers = n.props.headers || ['Column 1'], rows = n.props.rows || [];
      const setCell = (r, c, v) => commit(() => {
        const node = find(page(), id).node;
        if (r < 0) node.props.headers[c] = v; else node.props.rows[r][c] = v;
      }, { key: `${id}-t-${r}-${c}` });
      const addRow = () => { commit(() => { const node = find(page(), id).node; node.props.rows.push(node.props.headers.map(() => '')); }, { message: 'Added a row.' }); renderProps(true); };
      const delRow = (r) => () => { commit(() => { find(page(), id).node.props.rows.splice(r, 1); }, { message: 'Removed a row.' }); renderProps(true); };
      const addCol = () => {
        if (headers.length >= 12) return say('A table can have up to 12 columns.');
        commit(() => {
          const node = find(page(), id).node;
          node.props.headers.push(`Column ${node.props.headers.length + 1}`);
          for (const r of node.props.rows) r.push('');
        }, { message: 'Added a column.' }); renderProps(true);
      };
      const delCol = () => {
        if (headers.length <= 1) return say('A table needs at least one column.');
        commit(() => {
          const node = find(page(), id).node;
          node.props.headers.pop();
          for (const r of node.props.rows) r.pop();
        }, { message: 'Removed the last column.' }); renderProps(true);
      };
      return h('fieldset', { class: 'field table-ed' }, h('legend', {}, f.label),
        h('div', { class: 'table-ed-scroll' },
          h('table', {},
            h('thead', {}, h('tr', {},
              ...headers.map((text, c) => h('th', {}, h('input', { type: 'text', value: text, 'aria-label': `Column ${c + 1} heading`, oninput: (e) => setCell(-1, c, e.target.value) }))),
              h('th', { class: 'ed-act' }))),
            h('tbody', {}, ...rows.map((row, r) => h('tr', {},
              ...headers.map((_, c) => h('td', {}, h('input', { type: 'text', value: row[c] ?? '', 'aria-label': `Row ${r + 1}, column ${c + 1}`, oninput: (e) => setCell(r, c, e.target.value) }))),
              h('td', { class: 'ed-act' }, h('button', { type: 'button', class: 'ed-del', 'data-del-row': String(r), title: 'Remove row', 'aria-label': `Remove row ${r + 1}`, onclick: delRow(r) }, '×'))))))),
        h('div', { class: 'comp-actions' },
          h('button', { type: 'button', 'data-do': 'table-add-row', onclick: addRow }, '+ Row'),
          h('button', { type: 'button', 'data-do': 'table-add-col', onclick: addCol }, '+ Column'),
          headers.length > 1 ? h('button', { type: 'button', 'data-do': 'table-del-col', onclick: delCol }, '− Column') : ''));
    }
    if (f.kind === 'google') return googlePart({ id, renderProps });
    if (f.kind === 'form') {
      const list = n.props.fields || [];
      const setField = (i, key, val) => commit(() => { find(page(), id).node.props.fields[i][key] = val; }, { key: `${id}-ff-${i}-${key}` });
      const setKind = (i, kind) => {
        commit(() => { const box = find(page(), id).node.props.fields[i]; box.kind = kind; if (kind === 'choice') box.options = ['Choice 1', 'Choice 2']; else delete box.options; }, { message: 'Changed what the box asks for.' });
        renderProps(true);
      };
      const addField = () => { commit(() => { find(page(), id).node.props.fields.push({ label: 'New field', kind: 'text' }); }, { message: 'Added a form field.' }); renderProps(true); };
      const delField = (i) => () => { commit(() => { find(page(), id).node.props.fields.splice(i, 1); }, { message: 'Removed a form field.' }); renderProps(true); };
      return h('fieldset', { class: 'field form-ed' }, h('legend', {}, f.label),
        ...list.map((item, i) => h('div', { class: 'form-ed-row' },
          h('input', { type: 'text', value: item.label, 'aria-label': `Field ${i + 1} label`, oninput: (e) => setField(i, 'label', e.target.value) }),
          h('select', { 'aria-label': `Field ${i + 1} type`, onchange: (e) => setKind(i, e.target.value) },
            [['text', 'Short text'], ['email', 'Email'], ['long', 'Long text'], ['number', 'Number'], ['choice', 'Choices']].map(([v, text]) => h('option', { value: v, selected: item.kind === v }, text))),
          list.length > 1 ? h('button', { type: 'button', class: 'ed-del', 'data-del-field': String(i), title: 'Remove field', 'aria-label': `Remove ${item.label}`, onclick: delField(i) }, '×') : '',
          boxExtras({ id, i, item, renderProps }))),
        h('div', { class: 'comp-actions' }, h('button', { type: 'button', 'data-do': 'form-add-field', onclick: addField }, '+ Add field')));
    }
    if (f.kind === 'app') return appField({ id, label: f.label, value, area, renderProps });
    if (f.kind === 'link') {
      // pick a page or a section, or type any address: the box always shows what the code will say
      const places = linkPlaces(state.project, page()), note = h('p', { class: 'hint', 'data-note': 'link' });
      const box = h('input', { type: 'text', name: f.name, 'aria-label': 'Address', value, oninput: () => { set(f.name)(box.value); show(); } });
      const list = h('select', { name: 'place', onchange: () => { if (list.value) { box.value = list.value; set(f.name)(box.value); } else { box.value = 'https://'; box.focus(); } show(); } },
        ...places.map((p) => h('option', { value: p.href }, p.label)), h('option', { value: '' }, 'Another address…'));
      const show = () => { list.value = places.some((p) => p.href === box.value) ? box.value : ''; note.textContent = followLink(state.project, page(), box.value).why || ''; };
      show();
      return h('div', { class: 'link-field' }, field(f.label, list), box, note);
    }
    if (f.kind === 'anchor') return field(f.label, h('input', { type: 'text', name: f.name, value, onchange: (e) => { set(f.name)(e.target.value); e.target.value = find(page(), id).node.props[f.name]; } }), 'Lets a link jump here: name it about, then link to #about.');
    return textField(f.label, f.name, () => value, set(f.name), f.hint);
  };
  const only = holds(n.type)?.length === 1 ? holds(n.type)[0] : null;
  const inRow = ['row', 'cards'].includes(find(page(), id).parent?.type);
  const flow = inRow ? 'The row it’s in puts it beside its neighbours.' : t.flow === 'inline' ? 'Inline: sits in the line, beside its neighbours if there’s room.'
    : n.type === 'image' ? 'Block: on its own line. (Images start out inline; the CSS changes that.)' : 'Block: starts on its own line.';
  const side = shows(state.set, 'put-in-row') ? rowPartners(page(), id).map(({ where, node }) => h('button', { 'data-row-with': where, onclick: () => commit(() => { state.picked = putInRow(page(), id, node.id).id; }, { message: 'Side by side, in a new row.' }) }, `Beside the one ${where}: ${describe(node)}`)) : [];
  const together = offers(state.set, 'container') ? containerPartners(page(), id).map(({ where, node }) => h('button', { 'data-together': where, onclick: () => commit(() => { state.picked = putInContainer(page(), id, node.id).id; }, { message: node.type === 'container' ? 'Added to the container.' : 'Together, in a new container.' }) },
    node.type === 'container' ? `Into the container ${where}${node.props.anchor ? ': ' + node.props.anchor : ''}` : `With the one ${where}: ${describe(node)}`)) : [];
  const unbox = () => {
    if (page().events?.some((r) => eventReferences(r).includes(n.id)) && !window.confirm('Removing this will break an event. You can repair it or undo. Remove it anyway?')) return;
    commit(() => { state.picked = removeBox(page(), id)?.id ?? null; }, { message: n.type === 'row' ? 'Row removed. What was in it is stacked again.' : 'Container removed. What was in it is still here.' });
  };
  area.replaceChildren(h('h2', {}, t.label), h('p', { class: 'about' }, t.about), h('p', { class: 'flow' }, flow), ...t.fields.map(make),
    behaviourSection(n, () => renderProps(true)), showWhenField(find(page(), id).node, () => renderProps(true)), componentSection(n),
    visualCssSection(n, area, () => renderProps(true)),
    classSettings(n, () => renderProps(true)), inlineSettings(n),
    shows(state.set, 'local-css') ? whyCss(id) : '',
    shows(state.set, 'box-model') ? boxModelSection(id) : '',
    side.length ? h('div', { class: 'field side' }, h('div', { class: 'legend' }, 'Put in a row'), ...side) : '',
    together.length ? h('div', { class: 'field side' }, h('div', { class: 'legend' }, 'Put in a container'), ...together) : '',
    n.type === 'navbar' ? menuPages() : '',
    ['row', 'container'].includes(n.type) ? h('button', { 'data-do': n.type === 'row' ? 'unrow' : 'unbox', onclick: unbox }, `Remove the ${n.type}, keep what’s in it`) : '',
    only && offers(state.set, only) ? h('button', { 'data-add': only, onclick: () => addNode(only) }, `Add ${/^[aeiou]/i.test(TYPES[only].label) ? 'an' : 'a'} ${TYPES[only].label.toLowerCase()}`) : '');
  syncPropTip(area, id);
}

function turnPageIntoParts(p) {
  const res = htmlToParts(p.html, state.project, (t) => new DOMParser().parseFromString(t, 'text/html'), shows(state.set, 'local-css'));
  let made = null;
  commit(() => {
    const at = state.project.pages.findIndex((x) => x.id === p.id);
    made = addPage(state.project, `${p.name || 'Page'} (parts)`);
    state.project.pages.splice(at + 1, 0, state.project.pages.pop());
    made.menu = false;
    if (typeof p.customCss === 'string') made.customCss = p.customCss;
    made.children = res.children;
    if (res.behaviours) made.behaviours = res.behaviours;
    state.pageId = made.id;
    state.picked = null;
    state.settings = 'page';
  }, { message: `Turned ${p.name || 'this page'} into parts. Undo removes the new page.` });
  if (made) {
    setConvertReport({ pageId: made.id, fromId: p.id, fromName: p.name || 'the typed page', ...res });
    renderProps(true);
  }
}
