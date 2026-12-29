// The page as it will look. The frame shows the generated HTML and CSS and runs no scripts; everything else (outlines, the
// picked box, + slots, drop lines) is drawn on a cover above it, so none of it can end up in the student's code. The page's
// elements and the outline are the same tree, so walking both together says which is which without ids in the code.
import { pageSandbox } from '../page-sandbox.js';
import { runPageBehaviour } from '../behaviour-runtime.js';
import { bindFullScreen } from '../full-screen.js';
import { bindOneChosen } from '../one-chosen.js';
import { hasScript } from '../core/behaviour-messages.js';
import { chosenClasses } from '../core/behaviours.js';
import { h, onDoubleTap } from './dom.js';
import { isWritten, linesToText, pageHtml, sentence, siteCss } from '../core/generate.js';
import { valueWords } from '../core/site-values.js';
import { pictureNamed } from '../core/pictures.js';
import { webImageAllowed, webImgCsp } from '../core/web-pictures.js';
import { soundNamed } from '../core/sounds.js';
import { pictureSrc, soundSrc, uploadBytes } from '../media.js';
import { APP_PREVIEW_ESCAPE, appBySlug, appFrameHtml } from '../core/apps.js';
import { RICH, marksIn, splitSentence } from '../core/markdown.js';
import { formatBar } from './format.js';
import { LAYOUTS, STARTING_WORDS, TYPES, holds, whyNot } from '../core/types.js';
import { offers, shows } from '../core/levels.js';
import { followLink } from '../core/pages.js';
import { addAt, cantHold, isShared, dropAim, find, remove, setProp, splitText, walk } from '../core/tree.js';
import { addZone, dragFrom, dragging } from './drag.js';
import { focusPicked } from './outline.js';
import { kindOf } from './icons.js';
import { startWriting } from './write.js';
import { drawForms, filledIn, formLayer, labelAt } from './try-form.js';
import { focusPreview, pageTabs, renderTabs } from './pages.js';
import { mountValues, runValues } from './site-values.js';
export { focusPreview } from './pages.js';
import { commit, goToPage, justAdded, onAdded, onHoverRow, openSettings, page, pick, say, setView, state, undo } from '../state.js';

let forms, howTo, example, frame, cover, box, marks, boxOverlay, liveApps, liveSounds, hint, dropMark, plus, menu, scroller, empty, toggle, boxesToggle, byElement = new Map(), byId = new Map();
const KEY = 'site-builder.outlines', BOX_KEY = 'site-builder.boxes', OURS = '.slotmenu, .editor, .fbar, .linkbox'; // on the cover, but not the page
let outlines = true, boxes = false, hoveredId = null;
const boxListeners = [];
export const boxesOn = () => boxes;
export const onBoxesChange = (fn) => boxListeners.push(fn);
try { outlines = localStorage.getItem(KEY) !== 'off'; } catch { /* storage blocked: on */ }
try { boxes = localStorage.getItem(BOX_KEY) === 'on'; } catch { /* storage blocked: off */ }
// Trying the page out: links go where they say, and nothing can be changed. A page written by hand is always like this, as
// it's changed in the code
const WIDTHS = { full: ['Full width', ''], tablet: ['Tablet', '768px'], phone: ['Phone', '375px'] };
let widths, sheet, showingPage = null;
const using = () => ['preview','behaviour'].includes(state.view) && !targetPicker || isWritten(page());
let targetPicker = null;
export function pickBehaviourTarget(fn) { targetPicker = fn; renderPreview(); }
const outlinesOn = () => outlines && shows(state.set, 'outlines');

const previewSrcdoc = (mode) => `<!DOCTYPE html><html lang="en"><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webImgCsp(mode)}; style-src 'unsafe-inline'"><style></style><style></style><style></style></head><body></body></html>`;
let frameWebMode = null, behaviourRun = null, fullScreen = null, oneChosen = null;
// Escape closes what's full screen first, and only then leaves Preview (app.js)
export const closeFullScreen = () => Boolean(fullScreen?.close());
// While something is full screen, only what's in it shows
const covered = (el) => Boolean(fullScreen?.isOpen() && !el.closest('.fills-screen'));
const appHost = { windowOf: (el) => mountedApps.find((m) => m.el === el)?.player?.contentWindow, frameOf: (el) => mountedApps.find((m) => m.el === el)?.player };
const behaviourListeners = [];
export const onBehaviourResult = fn => behaviourListeners.push(fn);
export const focusActionButton = id => byId.get(id)?.focus();
export const previewFrame = () => frame;
const fitListeners = [];
export const onFit = fn => fitListeners.push(fn);

export function mountPreview(area, { onExample }) {
  // It can be read, and nothing in the page can run: page-sandbox.js
  frameWebMode = state.webPictures;
  frame = h('iframe', { title: 'Preview of your page', sandbox: pageSandbox(), tabindex: '-1', srcdoc: previewSrcdoc(frameWebMode) });
  box = h('div', { class: 'pickbox', hidden: true }, h('span', {}));
  marks = h('div', { class: 'marks' }); boxOverlay = h('div', { class: 'box-overlay', 'aria-hidden': 'true' }); liveApps = h('div', { class: 'live-apps' }); liveSounds = h('div', { class: 'live-apps', tabindex: '-1', onclick: (e) => e.stopPropagation() }); hint = h('div', { class: 'hintbox', hidden: true });
  onHoverRow((id) => {
    hoveredId = id;
    const el = !dragging() && byId.get(id);
    hint.hidden = !el; if (el) hint.style.cssText = place(el.getBoundingClientRect());
    drawBoxOverlay();
  });
  dropMark = h('div', { class: 'dropmark', hidden: true });
  plus = h('button', { class: 'plus', type: 'button', tabindex: '-1', 'aria-label': 'Add something here', hidden: true, onclick: (e) => { e.stopPropagation(); openMenu(); } }, '+');
  menu = h('div', { class: 'slotmenu', role: 'menu', 'aria-label': 'Add here', hidden: true, onkeydown: menuKeys });
  const openEdit = (e) => { if (!targetPicker && !using() && !e.target.closest('.plus, ' + OURS)) startEdit(hit(e.clientX, e.clientY)); };
  cover = h('div', { class: 'cover', onpointermove: hover, onpointerleave: () => hideSlot(), onclick: (e) => {
    if (targetPicker) { targetPicker(hit(e.clientX,e.clientY)); return; }
    if (e.target.closest(OURS)) return;
    if (using()) return labelAt(frame.contentDocument.elementFromPoint(...local(e.clientX, e.clientY))) || follow(linkAt(e.clientX, e.clientY));
    if (!menu.hidden) return closeMenu();
    pick(e.target.closest('[data-handle]')?.dataset.handle || hit(e.clientX, e.clientY));
    focusPicked(); // so the outline's keys (Shift + arrows, Delete, Enter) work from here too
  }, ondblclick: openEdit }, marks, boxOverlay, liveApps, liveSounds, hint, box, dropMark, plus, menu);
  onDoubleTap(cover, openEdit);
  empty = h('div', { class: 'empty' }, h('p', {}, h('strong', {}, 'Your page is empty.')), h('p', {}, 'Add a heading to start, or something else from the left.'),
    example = h('button', { class: 'main-button', 'data-do': 'example', onclick: onExample }, 'Start with an example'),
    h('p', { class: 'or' }, 'Or type the code yourself, with this page beside it.'), h('button', { class: 'quiet', 'data-do': 'write', onclick: startWriting }, 'Write the HTML'));
  sheet = h('div', { class: 'sheet' }, frame, cover, forms = formLayer(), empty); scroller = h('div', { class: 'scroller', onscroll: () => { if (using()) { keepInView(); placeLiveApps(); } } }, sheet);
  toggle = h('button', { 'data-do': 'outlines', 'aria-pressed': String(outlines), title: 'Show where each container is. Never part of your page.', onclick: () => {
    outlines = !outlines; toggle.setAttribute('aria-pressed', String(outlines));
    try { localStorage.setItem(KEY, outlines ? 'on' : 'off'); } catch { /* this visit only */ }
    renderPreview(); showPicked(false);
  } }, 'Outlines');
  boxesToggle = h('button', { 'data-do': 'boxes', 'aria-pressed': String(boxes), title: 'Show margin, padding, and Grid/Flex layout space. Never part of your page.', onclick: () => {
    boxes = !boxes; boxesToggle.setAttribute('aria-pressed', String(boxes));
    try { localStorage.setItem(BOX_KEY, boxes ? 'on' : 'off'); } catch { /* this visit only */ }
    drawBoxOverlay();
    boxListeners.forEach((fn) => fn(boxes));
  } }, 'Boxes');
  widths = h('div', { class: 'views widths', role: 'group', 'aria-label': 'Width' }, Object.entries(WIDTHS).map(([id, [text]]) => h('button', { 'data-width': id, 'aria-pressed': String(id === 'full'), onclick: () => setWidth(id) }, text)));
  const look = h('button', { 'data-do': 'look', title: 'Style and colours for the whole site', onclick: () => { openSettings('site'); const now = document.querySelector('.props .css-fold summary') || document.querySelector('.props [name=style]:checked'); now?.focus({ preventScroll: true }); now?.closest('fieldset,details')?.scrollIntoView({block:'start'}); } }, 'Style');
  howTo = h('span', { class: 'hint' });
  area.append(pageTabs(), h('div', { class: 'viewbar' }, toggle, boxesToggle, look, widths, howTo), mountValues(), scroller);
  dragFrom(cover, (e) => {
    if (targetPicker || using() || e.target.closest('.plus, ' + OURS)) return null;
    closeMenu();
    const id = e.target.closest('[data-handle]')?.dataset.handle || hit(e.clientX, e.clientY);
    return id && { id };
  });
  addZone(zone);
  addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !cover.contains(e.target)) closeMenu(); });
  onAdded((id) => {
    const n = find(page(), id)?.node; // a list opens at its first item
    if (n?.type === 'list') pick(id = n.children[0].id, state.message); else state.picked = id;
    showPicked(); startEdit(id); if (!edit) focusPicked();
  });
  // Accept only the one Escape request from the currently focused, mounted sandbox.
  // No other key, data or command crosses the iframe boundary.
  addEventListener('message', e => {
    if (!['preview','behaviour'].includes(state.view) || e.origin !== 'null' || e.data !== APP_PREVIEW_ESCAPE) return;
    if (!mountedApps.some(({ player }) => player?.isConnected && player === document.activeElement && player.contentWindow === e.source)) return;
    if (closeFullScreen()) return;
    setView('edit');
    focusPreview();
  });
  frame.addEventListener('load', () => { renderPreview(); showPicked(); });
  new ResizeObserver(() => { fit(); showPicked(false); }).observe(scroller);
}

let width = 'full';
function setWidth(id) {
  width = id;
  for (const b of widths.children) b.setAttribute('aria-pressed', String(b.dataset.width === id));
  sheet.style.width = ['preview','behaviour'].includes(state.view) ? WIDTHS[id][1] : ''; fit();
}
export function renderPreview() {
  if (frame && frameWebMode !== state.webPictures) {
    frameWebMode = state.webPictures;
    frame.srcdoc = previewSrcdoc(frameWebMode);
    return;
  }
  const doc = frame.contentDocument, styles = doc?.head?.querySelectorAll('style');
  if (styles?.length !== 3) return;
  const html = new DOMParser().parseFromString(linesToText(pageHtml(page(), state.project, { preview: true, paused: state.pausedCssKey === state.key }).lines), 'text/html');
  // Replace Site Builder's own <iframe class="app-frame"> with a clean placeholder before stripping any hand-typed iframes
  for (const el of [...html.querySelectorAll('iframe.app-frame[src^="apps/"]')]) {
    const slug = el.getAttribute('src').replace(/^apps\/|\/index\.html(#.*)?$/g, '');
    const app = appBySlug(state.project, slug);
    const ph = html.createElement('div');
    ph.className = el.className + ' app-placeholder';
    if (el.hasAttribute('style')) ph.setAttribute('style', el.getAttribute('style'));
    ph.dataset.appSlug = slug; ph.title = el.title; if(el.id) ph.id=el.id;
    ph.textContent = app ? `${app.name} — App Builder app (press Preview to try it)` : 'App Builder app';
    el.replaceWith(ph);
  }
  html.querySelectorAll('script, iframe, frame, object, embed, link, meta, base').forEach((el) => el.remove()); // typed by hand: they'd do nothing here, or lead the preview elsewhere
  for (const img of [...html.images]) {
    img.removeAttribute('srcset');
    const raw = img.getAttribute('src') || '';
    const named = pictureNamed(raw, state.project.uploads);
    if (named) {
      img.setAttribute('src', pictureSrc(state.project, named, state.webPictures));
    } else if (/^(https?:)?\/\//i.test(raw)) {
      const res = webImageAllowed(raw, state.webPictures);
      if (res.ok) {
        img.setAttribute('src', res.url);
        img.setAttribute('referrerpolicy', 'no-referrer');
        img.dataset.webImg = '1';
      } else {
        const ph = html.createElement('div');
        if (img.hasAttribute('style')) ph.setAttribute('style', img.getAttribute('style'));
        ph.className = img.className + ' web-img-placeholder';
        ph.dataset.webBlocked = '1';
        const alt = (img.getAttribute('alt') || '').trim();
        ph.textContent = alt ? `${alt} — ${res.problem}` : res.problem;
        img.replaceWith(ph);
      }
    } else {
      img.setAttribute('src', '');
    }
  }
  for (const a of html.querySelectorAll('audio')) { // what's drawn in the page can't play: drawLiveSounds puts one that can on top
    a.dataset.sound = soundNamed(a.getAttribute('src') ?? a.querySelector('source')?.getAttribute('src'), state.project.sounds) || '';
    a.removeAttribute('src'); a.removeAttribute('autoplay'); a.querySelectorAll('source').forEach((s) => s.remove());
  }
  styles[1].textContent = html.head.querySelector('style')?.textContent || '';
  styles[0].textContent = linesToText(siteCss(state.project, { preview: true, paused: state.pausedCssKey === state.key }));
  // an empty container has no height to point at, so while outlines show it gets some (here only, never in the code)
  styles[2].textContent = '.app-placeholder, .app-frame-empty { display: grid; place-items: center; padding: 1rem; text-align: center; color: var(--text); opacity: .75; box-sizing: border-box; } .app-placeholder[class*="app-fit-"] { min-height: 0; overflow: hidden; padding: .25rem; } .web-img-placeholder { display: grid; place-items: center; min-height: 6rem; padding: 1rem; text-align: center; border: 1px dashed var(--line); border-radius: var(--radius); background: var(--soft); color: var(--text); opacity: .85; font-size: .9rem; box-sizing: border-box; }';
  styles[2].textContent += ' .app-part-wide .app-frame { max-height: calc(var(--window) - 6rem); } .app-part-whole .app-frame { height: calc(var(--window) - 7rem); } .app-part-keep .app-frame { max-height: calc(var(--window) * .6); }';
  // The frame is as tall as the page and the builder scrolls it, so “the window” is the part of it that shows
  styles[2].textContent += ' .fills-screen { inset: var(--scrolled, 0px) 0 auto !important; height: var(--window) !important; } .fills-screen .app-frame { max-height: calc(var(--window) * .6); }';
  styles[2].textContent += ' [data-off] { display: none !important; }';
  if (outlinesOn() && !using()) styles[2].textContent += '.text-section:has(> .full-screen-button:only-child), .hero:empty, .text-section:empty, .card-row:empty, .card:empty, .gallery:empty, .site-footer:empty, .row:empty, [data-empty-box], .column:empty, ul:empty, ol:empty { min-height: 4rem; }';
  // something with no words would vanish, so it says what it is (here only, too)
  if (!using()) styles[2].textContent += Object.entries({ 'h1:empty, h2:empty, h3': 'heading', p: 'paragraph', li: 'list item', a: 'link', '.custom-html': 'custom HTML' }).map(([sel, what]) => `${sel}:empty { min-height: 1.6em; } :is(${sel}:empty)::before { content: "Empty ${what}"; opacity: .5; }`).join(' ');
  fullScreen?.dispose(); fullScreen = null;
  behaviourRun?.dispose(); behaviourRun = null;
  oneChosen?.dispose(); oneChosen = null;
  doc.body.replaceChildren(...[...html.body.childNodes].map((n) => doc.importNode(n, true)));
  byElement = new Map(); byId = new Map();
  const match = (els, nodes) => nodes.forEach((n, i) => {
    let el = els[i]; if (!el) return;
    // The box round an app with a size is the same part: clicks on it pick the app, and the app itself is what's measured
    if (n.type === 'app' && el.classList.contains('app-part')) { byElement.set(el, n.id); el = el.querySelector(':scope > .app-frame') || el; }
    byElement.set(el, n.id); byId.set(n.id, el);
    if (n.type === 'container' && !n.children.length) el.dataset.emptyBox = ''; // it has no class for the outlines' CSS to find
    if (n.children) match(n.type === 'details' || el.firstElementChild?.matches('.can-fill > .full-screen-button') ? [...el.children].slice(1) : el.children, n.children);
  });
  match(doc.body.children, page().children);
  runValues(doc, ['preview', 'behaviour'].includes(state.view) && !targetPicker, fit); // before the events, which change them
  if (!using()) {
    for (const { node } of walk(page())) if (node.type === 'actionButton') {
      const el = byId.get(node.id); if (el) {el.hidden = false;el.disabled=false;}
    }
  } else if (hasScript(page())) {
    behaviourRun = runPageBehaviour(doc, state.project, page(), result => { fit(); behaviourListeners.forEach((fn) => fn(result)); }, { host:window, ...appHost });
  }
  if (using() && chosenClasses(page()).length) oneChosen = bindOneChosen(doc, chosenClasses(page())); // after the events, which show their own buttons
  const fullButtons = isWritten(page()) ? [] : [...doc.querySelectorAll('.can-fill > .full-screen-button')];
  if (!using()) for (const b of fullButtons) b.hidden = false;
  else if (fullButtons.length) fullScreen = bindFullScreen(doc, { ...appHost, changed: (open) => { scroller.style.overflow = open ? 'hidden' : ''; fit(); } });
  drawWords(edit?.id, true);
  empty.hidden = page().children.some((n) => !isShared(n)) || isWritten(page()) || state.view !== 'edit';
  for (const img of [...doc.images]) {
    if (!img.complete) img.onload = () => { fit(); showPicked(false); };
    if (img.dataset.webImg === '1') {
      const onBroken = () => {
        if (!img.isConnected) return;
        const ph = doc.createElement('div');
        ph.className = 'web-img-placeholder';
        ph.dataset.webBroken = '1';
        const alt = (img.getAttribute('alt') || '').trim();
        ph.textContent = (alt ? `${alt} — ` : '') + 'This web picture couldn’t load — the link may be broken or offline.';
        const mappedId = byElement.get(img);
        img.replaceWith(ph);
        if (mappedId) { byElement.delete(img); byElement.set(ph, mappedId); byId.set(mappedId, ph); }
        fit(); showPicked(false);
      };
      img.onerror = onBroken;
      if (img.complete && img.naturalWidth === 0) onBroken();
    }
  }
  example.hidden = state.project.pages.length > 1; // it's a whole site, so it would take the other pages' place
  const alone = state.view === 'preview', running = alone || state.view === 'behaviour', to = running ? WIDTHS[width][1] : '';
  toggle.hidden = !!targetPicker || using() || !shows(state.set, 'outlines'); boxesToggle.hidden = !!targetPicker || using() || !shows(state.set, 'boxes'); widths.hidden = !running; if (sheet.style.width !== to) sheet.style.width = to; cover.classList.toggle('using', using()); cover.classList.remove('over-link');
  // Only pages containing disclosures need direct pointer and keyboard access to the sandbox.
  // Their native summary handles activation; the builder only refits its own overlays.
  const native = using() && (!!doc.querySelector('details') || fullButtons.length > 0 || hasScript(page()) || !!oneChosen || state.view==='behaviour');
  cover.classList.toggle('native', native);
  frame.tabIndex = native ? 0 : -1;
  doc.onclick = native ? (e) => {
    const target = e.target;
    const a = target.closest('a[href]');
    if (a) { e.preventDefault(); if (using()) follow(a.getAttribute('href')); }
    else if (native && labelAt(target)) e.preventDefault();
  } : null;
  doc.onchange = (e) => filledIn(e.target); // an app filled in a box
  doc.onkeydown = native ? e => { if (!e.defaultPrevented && !e.isComposing) passOn(e); } : null;
  for (const details of doc.querySelectorAll('details')) details.addEventListener('toggle', () => { if (details.isConnected) fit(); });
  howTo.textContent = targetPicker ? 'Pick a part on the page, or use the list.' : state.view === 'behaviour' ? 'Press a button, or use an app, to try it.' : alone ? 'As a visitor sees it: links and forms work. Escape goes back.' : using() ? 'Click a link or fill in a form to try it.' : 'Double-click to type. Drag to move. Shift changes where it lands.';
  howTo.title = howTo.textContent;
  renderTabs();
  if (showingPage !== page().id) { showingPage = page().id; endEdit(false); scroller.scrollTop = 0; }
  hideSlot(true); closeMenu(); hint.hidden = true; fit(); placeEditor();
}
// ---- Trying links ----
// The frame runs nothing and never leaves the page: a click on the cover says which link it was, and the builder goes there
const linkAt = (x, y) => frame.contentDocument.elementFromPoint(...local(x, y))?.closest('a[href]')?.getAttribute('href');
function follow(href) {
  if (href == null) return;
  const to = followLink(state.project, page(), href);
  if (to.why) return say(to.why);
  if (to.web) return say(`Goes to ${to.web.slice(0, 80)} in your finished site.`);
  if (!to.page) return say(`Opens ${to.file} in your finished site.`);
  if (to.page !== page()) goToPage(to.page.id);
  const at = to.id && frame.contentDocument.getElementById(to.id);
  scroller.scrollTop = at ? at.getBoundingClientRect().top : 0;
}
function fit() {
  const body = frame.contentDocument?.body;
  if (!body) return;
  const root = frame.contentDocument.documentElement, full = fullScreen?.isOpen();
  root.style.setProperty('--window', scroller.clientHeight + 'px');
  if (full) root.style.setProperty('--scrolled', scroller.scrollTop + 'px'); else root.style.removeProperty('--scrolled');
  frame.style.height = Math.max(full ? Math.max(frame.offsetHeight, scroller.scrollTop + scroller.clientHeight) : body.offsetHeight, scroller.clientHeight - 2) + 'px';
  fullScreen?.refit();
  drawOutlines();
  drawBoxOverlay();
  keepInView(); drawLiveApps(); drawLiveSounds(); drawForms(frame.contentDocument, using(), page().id);
  placeEditor();
  fitListeners.forEach((fn) => fn());
}

// Keep in view: the exported page uses position: sticky, but here the builder scrolls and the page's own frame never does. So the app is
// moved down by as much as has scrolled past it, stopping at the end of the page as sticky would
function keepInView() {
  let under = 0; // where the lowest kept app ends: a real form box or sound under it mustn't show through
  for (const el of frame.contentDocument?.querySelectorAll('.app-part-keep') || []) {
    const r = el.getBoundingClientRect(), top = r.top - (parseFloat(el.style.top) || 0), on = using() && !fullScreen?.isOpen() && scroller.clientHeight >= 500;
    const by = on ? Math.max(0, Math.min(scroller.scrollTop - top, el.parentElement.getBoundingClientRect().bottom - r.height - top)) : 0;
    if (by) { el.style.position = 'relative'; el.style.top = by + 'px'; under = Math.max(under, top + by + r.height); }
    else { el.style.removeProperty('position'); el.style.removeProperty('top'); if (!el.getAttribute('style')) el.removeAttribute('style'); }
  }
  for (const layer of [liveSounds, forms]) layer.style.clipPath = under ? `inset(${under}px 0 0)` : '';
}

// Computed CSS box-model & Grid/Flex layout measurements for one node (read-only teaching lens)
const px = (v) => Math.round(parseFloat(v) || 0);
export const previewElement = id => byId.get(id);
export const previewId = el => byElement.get(el);
export function boxMetrics(id) {
  const el = id && byId.get(id), win = frame?.contentWindow;
  if (!el || !win) return null;
  const s = win.getComputedStyle(el), r = el.getBoundingClientRect();
  const margin = [px(s.marginTop), px(s.marginRight), px(s.marginBottom), px(s.marginLeft)];
  const border = [px(s.borderTopWidth), px(s.borderRightWidth), px(s.borderBottomWidth), px(s.borderLeftWidth)];
  const padding = [px(s.paddingTop), px(s.paddingRight), px(s.paddingBottom), px(s.paddingLeft)];
  const contentW = Math.max(0, Math.round(r.width - border[1] - border[3] - padding[1] - padding[3]));
  const contentH = Math.max(0, Math.round(r.height - border[0] - border[2] - padding[0] - padding[2]));
  const display = s.display || 'block';
  const rowGap = px(s.rowGap), colGap = px(s.columnGap);
  const gapText = rowGap || colGap ? (rowGap === colGap ? `gap ${rowGap} px` : `gap ${rowGap} px / ${colGap} px`) : '';
  let note = '';
  if (display.includes('grid')) {
    const cols = s.gridTemplateColumns && s.gridTemplateColumns !== 'none' ? s.gridTemplateColumns.trim().split(/\s+/).length : 0;
    note = ['Grid', cols ? `${cols} column${cols === 1 ? '' : 's'}` : '', gapText].filter(Boolean).join(' · ');
  } else if (display.includes('flex')) {
    const wraps = s.flexWrap && s.flexWrap !== 'nowrap' ? 'wraps' : '';
    note = ['Flex', s.flexDirection || 'row', wraps, gapText].filter(Boolean).join(' · ');
  } else {
    const parentDisp = el.parentElement ? win.getComputedStyle(el.parentElement).display : '';
    const role = parentDisp.includes('grid') ? 'Grid item' : parentDisp.includes('flex') ? 'Flex item' : display === 'inline' || display === 'inline-block' ? 'Inline' : 'Block';
    note = `${role} · ${Math.round(r.width)} × ${Math.round(r.height)} px`;
  }
  return { rect: r, width: contentW, height: contentH, margin, border, padding, display, note };
}

function drawBoxOverlay() {
  boxOverlay.replaceChildren();
  if (!boxes || using() || !shows(state.set, 'boxes')) return;
  const id = hoveredId || state.picked;
  const m = boxMetrics(id);
  if (!m) return;
  const { rect: r, margin: [mt, mr, mb, ml], border: [bt, br, bb, bl], padding: [pt, pr, pb, pl], display } = m;
  const pieces = [];
  if (mt || mr || mb || ml) {
    pieces.push(h('div', { class: 'bm-margin', style: place({ left: r.left - ml, top: r.top - mt, width: r.width + ml + mr, height: r.height + mt + mb }) }));
  }
  if (pt || pr || pb || pl) {
    pieces.push(h('div', { class: 'bm-padding', style: place({ left: r.left + bl, top: r.top + bt, width: Math.max(0, r.width - bl - br), height: Math.max(0, r.height - bt - bb) }) }));
  }
  pieces.push(h('div', { class: 'bm-content', style: place({ left: r.left + bl + pl, top: r.top + bt + pt, width: m.width, height: m.height }) }));
  if (display.includes('grid') || display.includes('flex')) {
    const el = byId.get(id);
    for (const child of el.children) {
      const cr = child.getBoundingClientRect();
      pieces.push(h('div', { class: 'bm-track', style: place(cr) }));
    }
  }
  boxOverlay.append(...pieces);
}

// In Preview mode, overlay a real sandboxed App Builder iframe over each .app-placeholder so the app is live and playable
// while keeping the main preview iframe strictly script-free (sandbox="allow-same-origin").
let liveAppToken = 0, cachedPreviewPlayer = null, mountedApps = [];
async function loadPreviewPlayer() {
  if (cachedPreviewPlayer) return cachedPreviewPlayer;
  const r = await fetch(new URL('../app-builder/app-player.js', location.href), { cache: 'no-cache' });
  if (!r.ok) return '';
  cachedPreviewPlayer = await r.text();
  return cachedPreviewPlayer;
}
function placeLiveApps() {
  for (const { el, player } of mountedApps) if (player) { player.style.cssText = place(el.getBoundingClientRect()); player.hidden = covered(el) || !el.getClientRects().length; }
}
function drawLiveApps() {
  const token = ++liveAppToken;
  const holders = using() && ['preview','behaviour'].includes(state.view)
    ? [...frame.contentDocument.querySelectorAll('.app-placeholder[data-app-slug]')] : [];
  if (!holders.length) { mountedApps = []; liveApps.replaceChildren(); return; }
  // Resizing lays out the same placeholders again. Replacing their iframes would restart the apps.
  if (holders.length === mountedApps.length && holders.every((el, i) => el === mountedApps[i].el)) {
    placeLiveApps();
    return;
  }
  loadPreviewPlayer().then((playerJs) => {
    if (token !== liveAppToken || !playerJs) return;
    return Promise.all(holders.map(async (el) => {
      const slug = el.dataset.appSlug, app = appBySlug(state.project, slug);
      const f = app && await uploadBytes(app);
      if (!f) return null;
      const jsonText = new TextDecoder().decode(f.bytes);
      const r = el.getBoundingClientRect();
      return h('iframe', {
        class: 'live-app-frame',
        title: app.name,
        sandbox: 'allow-scripts',
        style: place(r), hidden: covered(el) || !el.getClientRects().length,
        srcdoc: appFrameHtml(app, jsonText, { inlinePlayerJs: playerJs, previewEscape: true, grow: Boolean(el.closest('.app-part-wide, .app-part-whole')) }),
      });
    })).then((frames) => {
      if (token !== liveAppToken) return;
      mountedApps = holders.map((el, i) => ({ el, player: frames[i] }));
      liveApps.replaceChildren(...frames.filter(Boolean));
      if (fullScreen?.isOpen()) fit(); else placeLiveApps(); // the page may have scrolled while they loaded
    });
  }).catch(() => {});
}

// Chrome keeps every key pressed on a player to itself, so after a click the focus comes back out, or Escape, Save and Undo would stop
// working. With Tab it stays, so the player can be used from the keyboard, and those keys are sent on.
let tabbed = 0;
addEventListener('keydown', (e) => { if (e.key === 'Tab') tabbed = Date.now(); }, true);
function letGo() { if (Date.now() - tabbed > 200) setTimeout(() => liveSounds.focus({ preventScroll: true })); }
function passOn(e) {
  if (e.key !== 'Escape' && !e.ctrlKey && !e.metaKey) return;
  e.stopPropagation();
  if (!liveSounds.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey, bubbles: true, cancelable: true }))) e.preventDefault();
}
// A real player over each sound, wherever the page can be tried. One that's playing carries on while the page is typed
function drawLiveSounds() {
  const wanted = using() ? [...frame.contentDocument.querySelectorAll('audio[controls]')] : [], had = [...liveSounds.children], now = [];
  for (const a of wanted) {
    const file = a.dataset.sound, r = a.getBoundingClientRect(), src = file && soundSrc(state.project, file); if (!src || !r.width || covered(a)) continue;
    const at = had.findIndex((x) => x.dataset.sound === file), el = at < 0 ? h('audio', { controls: true, class: 'live-sound', 'data-sound': file, src, preload: 'metadata', onkeydown: passOn, onfocusin: letGo }) : had.splice(at, 1)[0];
    el.style.cssText = place(r); now.push(el);
  }
  for (const el of had) { el.pause(); el.remove(); }
  now.forEach((el, i) => { if (liveSounds.children[i] !== el) liveSounds.insertBefore(el, liveSounds.children[i] || null); });
}

// Outlines round the containers, each with its name, which is also a handle: click it to pick, drag it to move
const GAP = { details: 4, hero: 4, section: 4, cards: 8, card: 0, gallery: 4, footer: 4, list: 2, row: 14, column: 8, container: 6 }, RIGHT = ['cards', 'row']; // (named on the right, clear of the first thing in it)
function drawOutlines() {
  marks.replaceChildren();
  if (!outlinesOn() || using()) return;
  for (const { node } of walk(page())) {
    if (!holds(node.type) || !byId.get(node.id)?.getClientRects().length) continue; // (not drawn yet: the frame is still loading)
    const bare = !node.children.length;
    if (node.type === 'list' && !bare) continue; // a list with things in it already looks like one
    outline(node, bare);
  }
  markParent();
}
function outline(node, bare) {
  const r = rectOf(node.id), g = GAP[node.type];
  marks.append(h('div', { class: 'mark k-' + kindOf(node.type), 'data-mark': node.id, style: place({ left: r.left - g, top: r.top - g, width: r.width + 2 * g, height: r.height + 2 * g }) },
    bare && h('span', { class: 'bare' }, 'Drop something here')),
    h('span', { class: 'handle k-' + kindOf(node.type) + (RIGHT.includes(node.type) ? ' right' : ''), 'data-handle': node.id, title: 'Click to pick, drag to move',
      style: RIGHT.includes(node.type) ? `left:${r.right - 10}px;top:${r.top - g}px` : `left:${r.left + 10}px;top:${r.top - g}px` }, TYPES[node.type].label));
}
// What the picked thing is directly inside: a solid outline and a filled-in name (and a line down its code, in code.js)
function markParent() {
  marks.querySelectorAll('.only-now').forEach((el) => el.remove()); marks.querySelectorAll('.parent').forEach((el) => el.classList.remove('parent'));
  const up = state.picked && outlinesOn() && !using() && find(page(), state.picked)?.parent;
  if (!up || !byId.has(up.id)) return;
  const its = () => marks.querySelectorAll(`[data-mark="${up.id}"], [data-handle="${up.id}"]`);
  if (!its().length) { outline(up); its().forEach((el) => el.classList.add('only-now')); } // a list with things in it
  its().forEach((el) => el.classList.add('parent'));
}
const place = (r) => `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;

export function showPicked(scroll = true) {
  const el = byId.get(state.picked);
  box.hidden = !el || state.view !== 'edit' || !!targetPicker;
  drawBoxOverlay(); markParent();
  if (!el) return;
  if (!using()) {
    let changed = false;
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      if (parent.localName === 'details' && !parent.open) { parent.open = true; changed = true; }
    }
    if (changed) fit();
  }
  const r = el.getBoundingClientRect();
  box.style.cssText = place(r);
  box.classList.toggle('above', find(page(), state.picked)?.node.type === 'navbar'); box.firstChild.textContent = TYPES[find(page(), state.picked).node.type].label;
  if (scroll && (r.top < scroller.scrollTop || r.bottom > scroller.scrollTop + scroller.clientHeight)) scroller.scrollTop = Math.max(0, r.top - 40);
}

// ---- Changing words on the page ----
// A text box laid exactly over the words, in the same type, while the words under it are hidden. Every keystroke changes the
// project, so the page, code and outline follow along; the whole edit is one undo step.
let edit = null; // { id, input, fresh, bar }. Escape and clicking away both keep the words; Undo takes the whole edit back
const SPLITS = ['paragraph', 'item'];
// Typing replaces the words a new thing comes with (STARTING_WORDS); a student's own are kept, with the caret at the end, ready to add to
// caret: 'all' (everything selected), 'start' or 'end'. fresh: made by Enter, so it goes again if nothing is typed
function startEdit(id, { caret = null, fresh = false } = {}) {
  const n = id && find(page(), id)?.node;
  if (typeof n?.props.text !== 'string' || edit) return;
  caret ||= STARTING_WORDS.has(n.props.text) ? 'all' : 'end';
  if (state.picked !== id) pick(id);
  const rich = RICH.includes(n.type), typed = (text) => commit(() => setProp(page(), id, 'text', text.replace(/\s*\n\s*/g, ' ')), { key: id + 'on-page' });
  const input = h('textarea', { class: 'editor', rows: '1', 'aria-label': `Words of this ${TYPES[n.type].label.toLowerCase()}`, value: n.props.text,
    oninput: () => typed(input.value),
    onkeydown: (e) => {
      if (e.isComposing || edit?.bar?.key(e)) return;
      if (e.key === 'Escape' || (e.key === 'Enter' && !split(e.shiftKey))) { endEdit(e.key === 'Escape'); focusPicked(); } else if (e.key === 'Backspace' && !input.value && backInto(id)) { /* joined the one before */ } else if (e.key !== 'Enter') return;
      e.preventDefault(); e.stopPropagation();
    },
    onpaste: (e) => {
      const lines = (e.clipboardData?.getData('text/plain') || '').split(/\r?\n/).map((l) => l.replace(/^\s*[•·▪◦‣●*-]\s+/, '').trim()).filter(Boolean);
      if (lines.length > 1 && breakUp(lines)) e.preventDefault();
    },
    onblur: (e) => { if (!edit?.bar?.has(e.relatedTarget)) endEdit(false); } });
  const note = h('div', { class: 'keys', id: 'keys-note' }); input.setAttribute('aria-describedby', 'keys-note');
  edit = { id, input, fresh, note };
  cover.append(input, note); cover.classList.add('editing');
  if (rich) edit.bar = formatBar(cover, input, { words: () => byId.get(id), leave: () => endEdit(false), change: (r) => { input.value = r.text; typed(r.text); input.setSelectionRange(r.from, r.to); } });
  drawWords(id, true); fit(); showPicked(false); input.focus({ preventScroll: true });
  if (caret === 'all') input.select(); else { const at = caret === 'end' ? input.value.length : 0; input.setSelectionRange(at, at); }
  edit.bar?.place();

  // Enter in a paragraph or a list item starts another below, with whatever was after the caret. On an empty one, it's the end
  function split(shift) {
    if (shift || !SPLITS.includes(n.type) || (!input.value.trim() && fresh)) return false;
    input.setSelectionRange(input.selectionEnd, input.selectionEnd); // new words open with all of them selected, and Enter mustn't wipe that
    const f = find(page(), id), next = n.type === 'item' && f.siblings[f.index + 1]; // a new list's second item is still to write: go there, not between
    if (next && input.selectionEnd === input.value.length && STARTING_WORDS.has(next.props.text)) { endEdit(false, true); startEdit(next.id); return true; }
    return breakUp(['', '']);
  }
  // Put lines in at the caret, each its own paragraph or item, and carry on in the last
  function breakUp(lines) {
    const [before, after] = rich ? splitSentence(input.value, input.selectionStart, input.selectionEnd) : ['', ''], all = [...lines]; // (only sentences split)
    all[0] = (before + all[0]).trim(); all[all.length - 1] = (all.at(-1) + after).trim();
    if (!SPLITS.includes(n.type) || find(page(), id)?.parent?.type === 'row') return false;
    endEdit(false, true);
    commit(() => { state.picked = splitText(page(), id, all).id; });
    startEdit(state.picked, { caret: after.trim() ? 'start' : 'end', fresh: !all.at(-1) });
    return true;
  }
}
function backInto(id) {
  const f = find(page(), id), before = f.siblings[f.index - 1];
  if (!SPLITS.includes(f.node.type) || before?.type !== f.node.type) return false;
  endEdit(false, true); commit(() => { remove(page(), id); state.picked = before.id; });
  startEdit(before.id, { caret: 'end' });
  return true;
}
function endEdit(cancel, goingOn = false) {
  if (!edit) return;
  const { id, input, fresh, bar, note } = edit;
  edit = null; // (first, as taking the box away also blurs it)
  bar?.remove(); note.remove(); input.remove(); cover.classList.remove('editing');
  const el = byId.get(id); if (el) { el.style.visibility = ''; drawWords(id, false); fit(); showPicked(false); }
  const text = () => find(page(), id)?.node.props.text;
  if (!fresh || goingOn) return;
  const tidy = () => { if (text() === '' && edit?.id !== id) commit(() => { const next = find(page(), id), before = next.siblings[next.index - 1]; remove(page(), id); if (state.picked === id) state.picked = before?.id ?? null; }); };
  if (document.activeElement === document.body || cancel) tidy(); else setTimeout(tidy, 300); // (a click elsewhere finishes first)
}
// The sentence being typed shows its symbols; everything else on the page shows how it will look
function drawWords(id, symbols) {
  const el = byId.get(id), n = el && find(page(), id)?.node;
  if (n && RICH.includes(n.type)) if (symbols) el.textContent = n.props.text; else el.innerHTML = valueWords(sentence(n.props.text), state.project);
}
function placeEditor() {
  if (!edit) return;
  const el = byId.get(edit.id), n = find(page(), edit.id)?.node;
  if (!el || !n) return endEdit(false);
  const r = el.getBoundingClientRect(), look = frame.contentWindow.getComputedStyle(el), s = edit.input.style;
  if (edit.input.value.replace(/\s*\n\s*/g, ' ') !== n.props.text) edit.input.value = n.props.text; // undone, or changed in properties
  const line = TYPES[n.type].flow === 'inline'; // as wide as its words, so give it room to grow
  s.left = r.left + 'px'; s.top = r.top + 'px'; s.width = (line ? Math.max(r.width + 3, 40) : r.width) + 'px'; s.height = Math.max(r.height, 24) + 'px';
  for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textAlign', 'color', 'padding', 'backgroundColor', 'borderRadius']) s[k] = look[k];
  s.whiteSpace = line ? 'nowrap' : 'pre-wrap'; s.caretColor = look.color;
  el.style.visibility = 'hidden'; edit.bar?.place();
  tellKeys(n); const { note } = edit, low = r.bottom + 7; // under the words, or over them at the very end of the page
  note.style.left = Math.max(4, Math.min(r.left, cover.clientWidth - note.offsetWidth - 4)) + 'px'; note.style.top = (low + note.offsetHeight > cover.clientHeight ? Math.max(2, r.top - note.offsetHeight - 7) : low) + 'px';
}
// The note by the words being typed: what their symbols do, since a ** can look like a mistake, and what the keys do here
const DOES = { strong: ['**', 'makes words bold.'], em: ['*', 'makes words italic.'], a: ['[words](address)', 'makes a link.'] };
function tellKeys(n) {
  const f = find(page(), n.id), empty = !n.props.text.trim(), splits = SPLITS.includes(n.type) && f.parent?.type !== 'row' && !(empty && edit.fresh), item = n.type === 'item' ? 'new item' : 'new paragraph';
  const keys = [['Enter', splits ? item : 'finish'], empty && SPLITS.includes(n.type) && f.siblings[f.index - 1]?.type === n.type && ['Backspace', 'remove'], splits && ['Esc', 'finish']].filter(Boolean);
  const used = RICH.includes(n.type) ? marksIn(n.props.text) : [], says = JSON.stringify([keys, used]);
  if (edit.note.dataset.says === says) return;
  edit.note.dataset.says = says;
  edit.note.replaceChildren(...used.map((t, i) => h('p', {}, h('b', {}, DOES[t][0]), ' ' + DOES[t][1], i === used.length - 1 && ' You’ll see it when you finish.')), h('p', {}, ...keys.map(([k, what]) => h('span', {}, h('kbd', {}, k), ' ' + what + ' '))));
}

// ---- Where things are ----
const rectOf = (id) => byId.get(id).getBoundingClientRect();
const kidsOf = (id) => (id ? find(page(), id).node : page()).children;
const local = (x, y) => { const r = cover.getBoundingClientRect(); return [x - r.left, y - r.top]; };
// The deepest thing on the page at a point in the window, or null for the page itself
function hit(x, y) {
  let el = frame.contentDocument.elementFromPoint(...local(x, y));
  while (el && !byElement.has(el)) el = el.parentElement;
  return el ? byElement.get(el) : null;
}
const nearest = (list, x, y) => {
  const far = (n) => { const r = rectOf(n.id); return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); };
  return list.reduce((best, n) => (far(n) < far(best) ? n : best));
};
const sameRow = (a, b) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2;
// Do this thing and its neighbours sit side by side? From where they really are, so it follows wrapping and narrow screens
function sideways(id) {
  const { siblings, index, parent } = find(page(), id), r = rectOf(id);
  if ([siblings[index - 1], siblings[index + 1]].some((n) => n && sameRow(r, rectOf(n.id)))) return true;
  return ['cards', 'row'].includes(parent?.type) && siblings.some((n, i) => i && sameRow(rectOf(n.id), rectOf(siblings[i - 1].id)));
}
const sideAt = (id, x, y) => { const r = rectOf(id); return (sideways(id) ? x < (r.left + r.right) / 2 : y < (r.top + r.bottom) / 2) ? 'before' : 'after'; };
// The line for "before" or "after" something: halfway to its neighbour, or just outside it at an end or a wrap
function lineFor(id, where) {
  const { siblings, index } = find(page(), id), r = rectOf(id), after = where === 'after', x = sideways(id);
  const next = siblings[index + (after ? 1 : -1)], n = next && rectOf(next.id), beside = n && sameRow(r, n);
  if (x) {
    const edge = after ? r.right : r.left, at = beside ? (edge + (after ? n.left : n.right)) / 2 : edge + (after ? 8 : -8);
    return { upright: true, left: at - 2, top: r.top, width: 4, height: r.height };
  }
  const edge = after ? r.bottom : r.top, other = n && (after ? n.top : n.bottom), at = n && !beside && Math.abs(other - edge) < 80 ? (edge + other) / 2 : edge + (after ? 8 : -8);
  const up = byId.get(id).parentElement.getBoundingClientRect(), inline = r.width < up.width / 2; // a small button's line is still easy to see
  return { left: r.left, top: at - 2, width: inline ? Math.min(up.right - r.left, Math.max(r.width, 160)) : r.width, height: 4 };
}

// ---- The preview as somewhere to drop (ui/drag.js) ----
const zone = {
  get el() { return cover; },
  get scroller() { return scroller; },
  aim(cx, cy, what, inside) {
    const [x, y] = local(cx, cy), type = what.type || find(page(), what.id).node.type;
    let over = hit(cx, cy);
    const beside = (id) => (id === what.id ? { stay: true } : { id, where: sideAt(id, x, y), over });
    if (!over) { // the page itself: between two sections, or past the last one
      const list = page().children, why = whyNot('page', type);
      if (inside && list.length) return { why: 'Point at something to put it inside.' };
      if (!list.length) return why ? { why } : { id: null, where: 'inside' };
      const n = nearest(list, x, y);
      if (!why) return beside(n.id);
      over = n.id;
    }
    const a = dropAim(page(), what, over, inside);
    if (a.near) return beside(nearest(kidsOf(a.near), x, y).id);
    return a.where === 'beside' ? beside(a.id) : { ...a, over };
  },
  show(a, following = false) {
    if (slot) hideSlot(true);
    dropMark.hidden = !a;
    if (!a) return;
    const inside = a.where === 'inside';
    dropMark.className = 'dropmark' + (inside ? ' inside' : '');
    dropMark.style.cssText = place(inside ? (a.id ? rectOf(a.id) : { left: 0, top: 0, width: cover.clientWidth, height: cover.clientHeight }) : lineFor(a.id, a.where));
    if (following && a.id) { // dragging in the outline: bring the place into view
      const top = dropMark.offsetTop, end = top + Math.min(dropMark.offsetHeight, 80);
      if (top < scroller.scrollTop || end > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = Math.max(0, top - scroller.clientHeight / 3);
    }
  },
  clear() { dropMark.hidden = true; },
};

// ---- + slots: point at a gap to add something exactly there ----
let slot = null, leaving = 0;
function hover(e) {
  if (targetPicker) return;
  if (using()) return cover.classList.toggle('over-link', linkAt(e.clientX, e.clientY) != null);
  if (dragging() || edit || !menu.hidden || e.pointerType === 'touch') return;
  if (e.target === plus) return clearTimeout(leaving);
  const s = (!shows(state.set, 'outlines') || outlines) && !e.target.closest('[data-handle]') ? slotAt(e.clientX, e.clientY) : null;
  if (!s) return hideSlot();
  clearTimeout(leaving); leaving = 0;
  if (slot && slot.parent === s.parent && slot.index === s.index) return;
  slot = s;
  const l = s.line;
  plus.hidden = false;
  plus.style.left = l.left + l.width / 2 + 'px'; plus.style.top = l.top + l.height / 2 + 'px';
  dropMark.hidden = !!s.bare; dropMark.className = 'dropmark thin'; dropMark.style.cssText = place(l);
}
function slotAt(cx, cy) {
  const parent = hit(cx, cy), [x, y] = local(cx, cy);
  if (parent && !holds(find(page(), parent).node.type)) return null; // on a heading or a picture, not in a gap
  const list = kidsOf(parent);
  if (!list.length) { if (!parent) return null; const r = rectOf(parent); return { parent, index: 0, bare: true, line: { left: r.right - 60, top: r.top, width: 60, height: r.height } }; }
  const id = nearest(list, x, y).id, where = sideAt(id, x, y), line = lineFor(id, where);
  const off = line.upright ? Math.abs(x - line.left - 2) : Math.abs(y - line.top - 2);
  if (off > 12) return null;
  return { parent, index: list.findIndex((n) => n.id === id) + (where === 'after' ? 1 : 0), line };
}
function hideSlot(at_once = false) {
  if (!slot || (leaving && !at_once)) return;
  const go = () => { leaving = 0; if (!menu.hidden) return; slot = null; plus.hidden = true; if (!dragging()) dropMark.hidden = true; };
  if (at_once) { clearTimeout(leaving); go(); } else leaving = setTimeout(go, 250); // time to reach the +
}
function openMenu() {
  const parent = slot.parent ? find(page(), slot.parent).node.type : 'page', { index } = slot, into = slot.parent;
  const choices = holds(parent).filter((type) => type !== 'navbar' && !cantHold(page(), slot.parent ? find(page(), slot.parent).node : null, { type })).flatMap((type) => (type === 'row' ? Object.entries(LAYOUTS).map(([k, l]) => [type, l.label, k]) : [[type, TYPES[type].label]])).filter(([type, , layout]) => offers(state.set, type, layout));
  if (!choices.length) return;
  menu.replaceChildren(...choices.map(([type, label, layout]) => h('button', { role: 'menuitem', type: 'button', 'data-slot-add': layout || type, onclick: () => {
    closeMenu();
    commit(() => { state.picked = addAt(page(), type, into, index, layout).id; }, { message: `Added: ${label}.` });
    justAdded(state.picked);
  } }, label)));
  menu.hidden = false;
  const left = Math.min(plus.offsetLeft + 18, cover.clientWidth - menu.offsetWidth - 6), low = scroller.scrollTop + scroller.clientHeight - menu.offsetHeight - 6;
  menu.style.left = Math.max(6, left) + 'px'; menu.style.top = Math.max(scroller.scrollTop + 6, Math.min(plus.offsetTop, low)) + 'px';
  menu.firstChild.focus({ preventScroll: true });
}
function closeMenu() { if (menu.hidden) return; menu.hidden = true; hideSlot(true); }
function menuKeys(e) {
  const all = [...menu.children], at = all.indexOf(document.activeElement);
  if (e.key === 'Escape') { closeMenu(); focusPicked(); } else if (e.key === 'ArrowDown') all[(at + 1) % all.length].focus();
  else if (e.key === 'ArrowUp') all[(at - 1 + all.length) % all.length].focus(); else return;
  e.preventDefault(); e.stopPropagation();
}
