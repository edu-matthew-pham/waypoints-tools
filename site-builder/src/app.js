// Site Builder's page: the top bar, and the outline, preview, properties and code kept in step.
import { mountBehaviour, renderBehaviour, clearBehaviourResult, behaviourAvailable, behaviourHere, cancelBehaviourPick } from './ui/behaviour.js';
import { blockedBehaviour } from './core/behaviour.js';
import { blockedCss } from './core/custom-css.js';
import { expandCss } from './ui/css-editor.js';
import { h } from './ui/dom.js';
import { focusPicked, renderOutline } from './ui/outline.js';
import { mountPictureDrop } from './ui/drop-picture.js';
import { closeFullScreen, focusPreview, mountPreview, onBehaviourResult, renderPreview, showPicked } from './ui/preview.js';
import { showPickedCode } from './ui/code.js';
import { markPicked } from './ui/text-view.js';
import { focusFull, mountPanels, openCode, renderPanels } from './ui/panels.js';
import { renderWrite } from './ui/write.js';
import { mountProps, renderProps } from './ui/props.js';
import { watchForApps } from './ui/app-return.js';
import { openTemplates, templatesButton } from './ui/templates.js';
import { openAi } from './ui/ai-window.js';
import { allowLessonTips, setTipsOn, tipsOffered, tipsOn } from './ui/tips.js';
import { dragging } from './ui/drag.js';
import { fileMenu, open, save, savedNote } from './ui/files.js';
import { openShare } from './ui/share.js';
import { startView } from './view-page.js';
import { reporter, suggester } from '../../shared/report/window.js';
import { canShareByLink, encodeSite, decodeSite } from './core/share-link.js';
import { want, wants } from './ui/end-tags.js';
import { item, menuButton } from './ui/menu.js';
import { allowNewEvents, allowTurnIntoParts, applyLessonLevel, applyLessonWebPictures, beginLesson, bringFrom, canRedo, canUndo, chooseSet, commit, goToPage, hasSaved, inLesson, load, onChange, openShared, page, redo, say, setView, showBehaviour, startAgain, startExample, state, undo, watchTabs } from './state.js';
import { setChoices, shows } from './core/levels.js';
import { isWritten, siteFiles, usedApps, usedSounds, usedUploads, usedWebPictures, zipName, pagesWithFixes } from './core/generate.js';
import { appFrameHtml, appPath } from './core/apps.js';
import { brokenLinks } from './core/pages.js';
import { loadMedia, readySound, setNotify, tidy, uploadBytes } from './media.js';
import { makeZip } from '../../shared/zip.js';
import { VERSION } from './version.js';
import yaml from 'js-yaml';
import { lessonLink } from './lesson-link.js';
import { readExamples, readSteps, starterSite } from './lesson-steps.js';
import { didRun, reportLesson, lessonFor, lessonTrouble, mountLesson, settingsWanted, showLesson } from './ui/lesson-card.js';

let cachedPlayerJs = null;
async function fetchAppPlayerJs() {
  if (cachedPlayerJs) return cachedPlayerJs;
  const r = await fetch(new URL('../app-builder/app-player.js', location.href), { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Could not load app-player.js (${r.status})`);
  cachedPlayerJs = await r.text();
  return cachedPlayerJs;
}

function allowCssDistribution() {
  const eventIssue = blockedBehaviour(state.project);
  if (eventIssue) { if(page().id!==eventIssue.page.id)goToPage(eventIssue.page.id); showBehaviour(true); say(eventIssue.page.name + ': ' + eventIssue.message + ' Fix Events before sharing or exporting.'); document.querySelector('.behaviour-row[data-row="'+CSS.escape(eventIssue.row.id)+'"] .behaviour-error button')?.focus(); return false; }
  const issue = blockedCss(state.project);
  if (!issue) return true;
  say('Your CSS, line ' + issue.line + ': ' + issue.message + ' Fix it before sharing or exporting.');
  expandCss(issue);
  return false;
}
async function exportSite() {
  if (!allowCssDistribution()) return;
  const files = siteFiles(state.project).map((f) => ({ name: f.name, bytes: new TextEncoder().encode(f.text) }));
  let missing = 0;
  for (const u of usedUploads(state.project)) {
    const f = await uploadBytes(u);
    if (f) files.push({ name: `images/${u.file}`, bytes: f.bytes });
    else missing++;
  }
  const sounds = usedSounds(state.project); let missingSounds = 0;
  for (const s of sounds.own) { const f = await uploadBytes(s); if (f) files.push({ name: `sounds/${s.file}`, bytes: f.bytes }); else missingSounds++; }
  for (const file of sounds.ready) {
    try { const r = await fetch(readySound(file)); if (!r.ok) throw new Error(r.status); files.push({ name: `sounds/${file}`, bytes: new Uint8Array(await r.arrayBuffer()) }); } catch { missingSounds++; }
  }
  const apps = usedApps(state.project);
  let missingApps = 0, playerFailed = false;
  if (apps.length) {
    try {
      const playerJs = await fetchAppPlayerJs();
      files.push({ name: 'apps/app-player.js', bytes: new TextEncoder().encode(playerJs) });
    } catch { playerFailed = true; }
    for (const a of apps) {
      const f = await uploadBytes(a);
      if (f) {
        const jsonText = new TextDecoder().decode(f.bytes);
        files.push({ name: appPath(a.slug), bytes: new TextEncoder().encode(appFrameHtml(a, jsonText)) });
      } else missingApps++;
    }
  }
  const url = URL.createObjectURL(new Blob([makeZip(files)], { type: 'application/zip' }));
  const a = h('a', { href: url, download: zipName(state.project) });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  const bad = brokenLinks(state.project);
  const fixed = pagesWithFixes(state.project).map((p) => p.name);
  const webCount = usedWebPictures(state.project).length;
  const miss = [
    fixed.length ? `A Custom HTML block on ${fixed.join(' and ')} has a mistake. Site Builder kept it from breaking the page, but check it.` : '',
    missing ? `${missing === 1 ? 'One uploaded picture was' : missing + ' uploaded pictures were'} missing from this browser.` : '',
    missingSounds ? `${missingSounds === 1 ? 'One sound' : missingSounds + ' sounds'} couldn’t be put in, so ${missingSounds === 1 ? 'it won’t' : 'they won’t'} play.` : '',
    missingApps ? `${missingApps === 1 ? 'One embedded app was' : missingApps + ' embedded apps were'} missing from this browser.` : '',
    playerFailed ? 'Could not fetch app-player.js, so embedded apps may not run.' : '',
    webCount ? `This site links to ${webCount === 1 ? 'one picture' : webCount + ' pictures'} on the web, so ${webCount === 1 ? 'it needs' : 'they need'} the internet to show.` : '',
  ].filter(Boolean).join(' ');
  say('Downloaded the finished website. Unzip it, then open index.html. To keep editing here, use Save.' + (miss ? ' ' + miss : '') + (bad.length ? ` ${bad.length === 1 ? 'One link won’t' : bad.length + ' links won’t'} work: look on ${[...new Set(bad.map((l) => l.page.name))].slice(0, 3).join(', ')}.` : ''));
}

// A shared link pasted into this same tab only changes the # part, which doesn't reload the page: start again
addEventListener('hashchange', () => { if (/^#(view|open)=/.test(location.hash)) location.reload(); });

const app = document.getElementById('app');
const viewHash = location.hash.startsWith('#view=') ? location.hash.slice(6) : null;
const openHash = location.hash.startsWith('#open=') ? location.hash.slice(6) : null;

// #open= always opens in the viewer's own workspace, never inside a lesson's saved slot
if (openHash && lessonLink) {
  const u = new URL(location.href);
  u.searchParams.delete('lesson'); u.searchParams.delete('tutorial');
  location.replace(u.href);
} else if (viewHash !== null) {
  // #view=…: read-only finished site, no editor and no localStorage writes
  startView(viewHash, { root: app });
} else {
const undoB = h('button', { 'data-do': 'undo', title: 'Undo (Ctrl + Z)', onclick: undo }, 'Undo');
const redoB = h('button', { 'data-do': 'redo', title: 'Redo (Ctrl + Y)', onclick: redo }, 'Redo');
const saveB = h('button', { 'data-do': 'save', title: 'Save an editable file, to carry on later or on another computer (Ctrl + S)', onclick: () => save() }, 'Save');
const saved = h('span', { class: 'saved' });
// The site's name, in the top bar as in App Builder
const siteName = h('input', { type: 'text', class: 'site-name', name: 'site-name', 'aria-label': 'Site name', title: 'Your site’s name. It names your files, and shows in the navbar.', autocomplete: 'off', spellcheck: 'false',
  oninput: () => commit(() => { state.project.name = siteName.value; }, { key: 'name' }), onkeydown: (e) => { if (e.key === 'Enter') siteName.blur(); } });
// How the builder itself looks, never the student's page. Named for what it does, so nobody has to label themselves to use it.
const LOOK = 'site-builder.reading';
const LOOKS = [['', 'Standard'], ['large', 'Easier reading'], ['large cream', 'Easier reading, on cream']];
const look = (v) => { document.documentElement.className = LOOKS.some(([k]) => k === v) ? v : ''; };
const reportProblem = reporter({ tool: 'Site Builder', version: VERSION, attribute: 'data-do', lesson: reportLesson,
  share: async () => !blockedCss(state.project) && !blockedBehaviour(state.project) && canShareByLink(state.project) && 'https://tools.learningwaypoints.com/site-builder/#open=' + await encodeSite(state.project) });
const suggestIdea = suggester({ tool: 'Site Builder', version: VERSION });
const options = menuButton('options', 'Options', 'How Site Builder looks. It never changes your page.', () => [h('h2', {}, 'Text in Site Builder'),
  ...LOOKS.map(([v, t]) => item({ role: 'menuitemradio', 'data-reading': v, 'aria-checked': String(document.documentElement.className === v), onclick: () => { look(v); try { localStorage.setItem(LOOK, v); } catch { /* this visit only */ } } }, t)), h('hr'), h('h2', {}, 'Typing HTML'), item({ role: 'menuitemcheckbox', 'data-do': 'end-tags', 'aria-checked': String(wants()), onclick: () => want(!wants()) }, 'Add end tags for me'),
  ...(tipsOffered() ? [h('hr'), h('h2', {}, 'Tips'),
    item({ role: 'menuitemcheckbox', 'data-do': 'toggle-tips', 'aria-checked': String(tipsOn()), onclick: () => setTipsOn(!tipsOn(), { quiet: true }) }, 'Show accessibility tips')] : []),
  ...(behaviourAvailable() ? [h('hr'), item({role:'menuitemcheckbox','data-do':'toggle-behaviour','aria-checked':String(state.behaviourShown),onclick:()=>showBehaviour(!state.behaviourShown && behaviourHere())},'Show Events')] : []),
  ...(reportProblem ? [h('hr'), item({ 'data-do': 'report-problem', onclick: reportProblem }, 'Report a problem')] : []),
  ...(suggestIdea && !inLesson && !state.locked ? [item({ 'data-do': 'suggest-idea', onclick: suggestIdea }, 'Suggest an idea')] : [])], { atEnd: true });
// Which parts and tools are offered (core/levels.js). It stays for a typed page, so nothing in the bar jumps
const parts = h('select', { 'data-do': 'set', 'aria-label': 'Parts shown', title: 'How many parts and tools to show. Nothing on your page is ever removed.', onchange: (e) => chooseSet(e.target.value) }, setChoices().map((c) => h('option', { value: String(c.set) }, c.name)));
const partsWrap = h('label', { class: 'level-pick' }, 'Parts: ', parts);
try { look(localStorage.getItem(LOOK) || ''); } catch { /* standard */ }
const words = h('span', { role: 'status' }), see = h('button', { type: 'button', 'data-do': 'see-css', onclick: () => { if (state.view === 'preview') setView('edit'); openCode('css'); clear(); } }, 'See them');
const toLesson = h('a', { 'data-do': 'to-lesson', hidden: true }), message = h('div', { class: 'message', hidden: true }, words, see, toLesson);
const left = h('section', { class: 'left', 'aria-label': 'Outline and code' }), middle = h('section', { class: 'middle', 'aria-label': 'The page' });
const behaviourPanel=h('section',{class:'behaviour-panel','aria-label':'Event sheet',hidden:true});
const workspaceTabs=h('div',{class:'workspace-tabs',role:'tablist','aria-label':'Workspace',hidden:true,onkeydown:e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();const b=workspaceTabs.querySelector('[aria-selected=false]:not(:disabled)');b?.click();b?.focus();
}},h('button',{role:'tab','data-workspace':'design',onclick:()=>setView('edit')},'Design'),h('button',{role:'tab','data-workspace':'behaviour',onclick:()=>setView('behaviour')},'Events'));
const props = h('div', { class: 'props' }), right = h('section', { class: 'right', 'aria-label': 'Settings' }, props);
// Create has Templates and AI. Where AI isn't offered (core/levels.js: not in a lesson or on a locked link) it's only a Templates button
const templates = templatesButton(), aiSlot = h('span', { class: 'ai-slot', 'data-slot': 'ai', hidden: true });
const create = menuButton('create', 'Create', 'Ways to start a site', () => [
  item({ 'data-do': 'templates', onclick: openTemplates }, h('span', {}, 'Templates'), h('small', {}, 'Finished sites to explore or change')),
  item({ 'data-do': 'ai', onclick: openAi }, h('span', {}, 'Create with text / AI'), h('small', {}, 'Describe a site, then paste the reply'))], { atEnd: true });
const PUBLISH_GUIDE = 'https://tools.learningwaypoints.com/site-builder/publish.html';
const share = menuButton('share', 'Share', 'Share a link or export the finished website', () => [
  item({ 'data-do': 'share-link', title: 'One link to view, or open a copy', onclick: () => { if (allowCssDistribution()) openShare({ onExport: exportSite, onSave: () => save() }); } }, 'Share by link…'),
  item({ 'data-do': 'export', title: 'The finished website: HTML, CSS and pictures, as a zip. It can’t be opened here again; use Save for that.', onclick: exportSite }, 'Export website'),
  // The guide is for adults, as web hosts have age limits, so it isn't in lessons
  ...(inLesson ? [] : [item({ 'data-do': 'put-online', title: 'How to give your exported website a web address. Opens in a new tab.', onclick: () => window.open(PUBLISH_GUIDE, '_blank', 'noopener') }, 'Put your site online ↗')])], { atEnd: true });
share.querySelector('button').classList.add('main-button');
app.append(
  h('header', { class: 'top' }, h('h1', {}, 'Site Builder'), h('span', { class: 'tag' }, 'prototype'), h('span', { class: 'version' }, VERSION), siteName,
    fileMenu(), saveB, saved, undoB, redoB, partsWrap, h('span', { class: 'gap' }), options, aiSlot, templates, share),
  workspaceTabs, left, behaviourPanel, middle, right, message);
mountBehaviour(behaviourPanel); onBehaviourResult(didRun);

mountPanels(left); mountPreview(middle, { onExample: () => { startExample(); focusPicked(); } }); mountProps(props); mountPictureDrop();

let fade, waiting = false; // in a lesson a message waits for the next click or key, as they may be reading the step
for (const what of ['pointerdown', 'keydown']) addEventListener(what, (e) => { if (waiting && !message.contains(e.target)) clear(); }, true);
function clear() { waiting = false; state.message = state.css = ''; words.textContent = state.notice; message.hidden = !state.notice; }
function render(what) {
  words.textContent = [state.notice, state.message, state.css].filter(Boolean).join(' '); message.hidden = !words.textContent;
  see.hidden = !/^(Added|No new|Only)/.test(state.css);
  clearTimeout(fade); waiting = false; fade = setTimeout(() => { if (app.classList.contains('lesson')) waiting = true; else clear(); }, state.css ? 7000 : 5000);
  const go = /from a lesson/.test(state.message) && lessonFor(); toLesson.hidden = !go; toLesson.textContent = go ? 'Open the lesson' : ''; if (go) toLesson.href = go;
  if (siteName.value !== state.project.name) siteName.value = state.project.name;
  const kept = savedNote();
  saved.textContent = kept || (!state.saved ? 'Not kept: this browser is blocking storage. Use Save.' : state.project.pages.some((p) => p.children.length || isWritten(p)) ? 'Kept in this browser' : '');
  saved.title = saved.textContent; // the whole of it, if there’s no room
  saved.classList.toggle('loud', !kept && !state.saved);
  parts.value = String(state.set); partsWrap.hidden = state.locked;
  const ai = shows(state.set, 'ai', { locked: state.locked, lesson: inLesson });
  if (aiSlot.hidden === ai || !aiSlot.isConnected) { aiSlot.hidden = !ai; aiSlot.replaceChildren(...(ai ? [create] : [])); if (ai) templates.remove(); else aiSlot.after(templates); }
  if (what === 'message' || what === 'saved') return;
  if(state.view==='behaviour' && (!state.behaviourShown || !behaviourHere())) state.view='edit';
  app.dataset.view=state.view;
  workspaceTabs.hidden=!state.behaviourShown || !behaviourAvailable() || ['preview','code'].includes(state.view);
  app.classList.toggle('with-workspace',!workspaceTabs.hidden);
  behaviourPanel.hidden=state.view!=='behaviour';
  for(const b of workspaceTabs.children){const active=b.dataset.workspace===(state.view==='behaviour'?'behaviour':'design');b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;if(b.dataset.workspace==='behaviour')b.disabled=!behaviourHere();}
  if(['project','page','view','set'].includes(what)){clearBehaviourResult();renderBehaviour();}
  if (what === 'set') { renderOutline(); renderPreview(); renderProps(true); renderPanels(); return; }
  app.dataset.view = state.view; // everything, only the code, or only the page
  if (what === 'view') { renderPreview(); renderPanels(); showPicked(); return; }
  if (what === 'project' || what === 'page') { app.classList.toggle('by-hand', isWritten(page())); renderWrite(); renderPreview(); renderPanels(); }
  if (what === 'picked') settingsWanted();
  renderOutline(); renderProps(); showPicked(!dragging()); showPickedCode(); markPicked(); // (the preview mustn't scroll away from what's just been lifted)
  undoB.disabled = !canUndo(); redoB.disabled = !canRedo();
}
onChange(render);

// Escape goes back from Preview and from full screen. In the typing box the first one only leaves the box, as that's what
// Escape means there; the next leaves full screen. (Caught on the way down, so the box doesn't also wait for a Tab.)
addEventListener('keydown', (e) => {
  if(e.key==='Escape' && !e.isComposing && cancelBehaviourPick()){e.preventDefault();e.stopPropagation();return;}
  if (e.key !== 'Escape' || e.isComposing || state.view === 'edit' || e.target.closest?.('.step') || document.querySelector('.menu:not([hidden]), dialog[open]')) return;
  e.stopPropagation();
  if (closeFullScreen()) return e.preventDefault();
  if (e.target.matches?.('.typing, .text-typing')) return focusFull();
  const from = state.view;
  setView('edit');
  if (from === 'code') focusFull(); else focusPreview();
}, true);
addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 's' || (k === 'o' && !e.shiftKey)) { e.preventDefault(); if (k === 'o') open(); else save({ as: e.shiftKey }); return; }
  const back = k === 'z' && !e.shiftKey, forward = k === 'y' || (k === 'z' && e.shiftKey);
  if (!back && !forward) return;
  e.preventDefault();
  if (back) undo(); else redo();
  renderProps(true); // a box being typed in shows the undone text
});

setNotify(say);
load(); watchTabs(); watchForApps(() => renderProps(true));
render('project');
if (openHash !== null) {
  history.replaceState(null, '', location.pathname + location.search);
  decodeSite(openHash)
    .then((p) => { if (!canShareByLink(p)) throw new Error('bad'); openShared(p); })
    .catch(() => say('That link couldn’t be opened: it may have been cut short.'));
} else if (lessonLink?.error) say(lessonLink.error); else if (lessonLink) { mountLesson(app, lessonLink.id); openLesson(); }
loadMedia(state.project).then((missing) => {
  if (state.project.uploads?.length || state.project.sounds?.length) { renderPreview(); renderOutline(); renderProps(true); }
  if (missing) say(`${missing === 1 ? 'One uploaded file' : missing + ' uploaded files'} couldn’t be found in this browser.`);
  tidy(state.project);
});

// A lesson from the tutorials site: its steps go on the card, and its starter opens unless there's work on it here already
async function openLesson() {
  const { url } = lessonLink, get = async (u) => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status === 404 ? 'It isn’t there: check the link.' : 'The lessons site didn’t answer.'); return r.text(); };
  const site = async (lesson) => {
    const first = await starterSite(lesson, (file) => get(new URL(file, url).href)); 
    const theirs = lesson.from && bringFrom(lesson.from); lesson.brought = Boolean(theirs); return theirs ? Object.assign(theirs, { name: first.name }) : first;
  };
  try {
    const lesson = readSteps(await get(url), yaml), first = await site(lesson); await readExamples(lesson, (file) => get(new URL(file, url).href));
    applyLessonLevel(lesson.level);
    allowLessonTips(lesson.tips);
    allowTurnIntoParts(lesson.turnIntoParts);
    allowNewEvents(lesson.events);
    applyLessonWebPictures(lesson.webPictures);
    const fresh = !hasSaved(); if (fresh) beginLesson(first);
    showLesson(lesson, first, async () => startAgain(await site(lesson)), fresh);
  } catch (e) {
    lessonTrouble(`This lesson couldn’t be opened. ${e instanceof TypeError ? 'Check the internet connection.' : e.message}${hasSaved() ? ' Your work on it is still here.' : ''}`, () => { lessonTrouble(''); openLesson(); });
  }
}
}
