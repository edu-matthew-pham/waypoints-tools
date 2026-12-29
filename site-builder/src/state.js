// The open project, what's picked, undo, and autosave. Views listen with onChange; only commit() changes the project.
import { cssInUse, cssNews } from './core/generate.js';
import { settle, sharedBefore } from './core/shared.js';
import { exampleProject, find, linkShared, newProject, packed, readProject, uid, walk } from './core/tree.js';
import { connectedForms } from './core/google-form.js';
import { EVERYTHING, fromAddress, homeSet, readSet } from './core/levels.js';
import { DEFAULT_FREE_WEB_MODE, DEFAULT_LESSON_WEB_MODE, readWebMode, webModeFromAddress } from './core/web-pictures.js';
import { lessonLink } from './lesson-link.js';

const OWN = 'site-builder.project', KEY = lessonLink?.id ? 'site-builder.lesson.' + lessonLink.id : OWN; // a lesson keeps its own site
const SET_KEY = KEY + '.set', address = fromAddress(location.search), addressWebMode = webModeFromAddress(location.search);
const kept = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const keepText = (key, text) => { try { localStorage.setItem(key, text); } catch { /* this visit only */ } };
let lessonLevel = null;
const listeners = [];
export const onChange = (fn) => listeners.push(fn);
const tell = (what) => listeners.forEach((fn) => fn(what));

export const state = { project: newProject(), picked: null, pageId: null, key: uid(), view: 'edit', notice: '', message: '', css: '', saved: true, settings: 'page',
  set: address.locked ? homeSet(address) : (address.set ?? readSet(kept(SET_KEY)) ?? EVERYTHING), locked: address.locked,
  turnIntoParts: KEY === OWN, newEvents: KEY === OWN, convertReport: null, behaviourShown: kept(KEY + '.behaviour') === 'on',
  webPictures: addressWebMode ?? (KEY === OWN ? DEFAULT_FREE_WEB_MODE : DEFAULT_LESSON_WEB_MODE) }; // settings: with nothing picked, whose are on the right, this 'page' or the whole 'site'; key: which site this is, for this visit; css: what the last change did to style.css; set: which parts are offered (1-4)
export function allowTurnIntoParts(on) { state.turnIntoParts = !!on; tell('set'); }
// A lesson says so with events: true, and its Design and Events tabs are there from the start
export function allowNewEvents(on) { state.newEvents = !!on; if (on && kept(KEY + '.behaviour') === null) state.behaviourShown = true; tell('set'); }
export function applyLessonWebPictures(mode) {
  const m = readWebMode(mode);
  if (!addressWebMode && m && state.webPictures !== m) { state.webPictures = m; tell('set'); }
}
export function setConvertReport(report) { state.convertReport = report; }
export function clearConvertReport() { state.convertReport = null; }
export function chooseSet(n) {
  if (state.locked) return;
  const next = readSet(n) ?? EVERYTHING;
  if (next === state.set) return;
  state.set = next;
  if (!address.set) keepText(SET_KEY, String(next));
  tell('set');
}
export function applyLessonLevel(level) {
  lessonLevel = readSet(level);
  const wanted = homeSet(address, lessonLevel);
  if (state.locked || (!address.set && !readSet(kept(SET_KEY)))) {
    if (state.set !== wanted) { state.set = wanted; tell('set'); }
  }
}
function resetSet() {
  if (!address.set) try { localStorage.removeItem(SET_KEY); } catch { /* this visit only */ }
  state.set = homeSet(address, lessonLevel);
}
export const page = () => state.project.pages.find((p) => p.id === state.pageId) || state.project.pages[0]; // the one being worked on
export const pickedNode = () => (state.picked && find(page(), state.picked)?.node) || null;

let past = [], future = [], typing = null;
const snap = () => JSON.stringify({ project: packed(state.project), picked: state.picked, pageId: page().id, key: state.key }); // Undo goes to the page it changes
const restore = (s) => { Object.assign(state, JSON.parse(s)); linkShared(state.project); };

// Change the project in fn. `key` joins typing in one box into one undo step.
export function commit(fn, { key = null, message = '', css = '' } = {}) {
  const before = snap(), rules = cssInUse(state.project), shared = sharedBefore(page());
  fn(); settle(state.project, shared);
  if (snap() === before) return;
  if (!key || key !== typing) { past.push(before); if (past.length > 100) past.shift(); }
  future = []; typing = key; state.message = message; state.css = cssNews(rules, cssInUse(state.project)) || css;
  save(); tell('project');
}
export function goToPage(id, message = '') {
  typing = null; state.pageId = id; state.picked = null; state.message = message; state.css = '';
  try { localStorage.setItem(KEY + '.page', id); } catch { /* opens on the home page */ }
  tell('page');
}
// Everything, only the code, or only the page as a visitor would use it
// Pause belongs to this visit, not the saved project.
export const cssPaused = () => state.pausedCssKey === state.key;
export function pauseCss(on) { state.pausedCssKey = on ? state.key : null; tell('project'); }
export function showBehaviour(on) { state.behaviourShown = on; keepText(KEY + '.behaviour', on ? 'on' : 'off'); setView(on ? 'behaviour' : 'edit'); }
export function setView(view) { state.view = view; typing = null; tell('view'); }
export function pick(id, message = '') {
  typing = null;
  state.message = message; state.css = '';
  if (state.picked === id && (id || state.settings === 'page')) return tell('message');
  state.picked = id; state.settings = 'page'; tell('picked');
}
// The settings of this 'page' or the whole 'site', in place of what's picked
export function openSettings(which) {
  if (which === 'page') return pick(null);
  typing = null; state.message = state.css = ''; state.picked = null; state.settings = 'site'; tell('picked');
}
// The outline row under the pointer: the preview shows which thing it is
// Something was just added from a button: it opens for typing on the page
let added = () => {};
export const onAdded = (fn) => { added = fn; };
export const justAdded = (id) => added(id);
let overRow = () => {};
export const onHoverRow = (fn) => { overRow = fn; };
export const hoverRow = (id) => overRow(id);
export function say(message) { state.message = message; state.css = ''; tell('message'); }

export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;
export function undoRestoresPart(id) {
  if(!past.length || find(page(),id))return false;
  const prior=JSON.parse(past.at(-1)).project.pages.find(p=>p.id===page().id);
  return !!prior && !!find(prior,id);
}
function step(from, to, message) {
  if (!from.length) return;
  const rules = cssInUse(state.project);
  to.push(snap()); restore(from.pop());
  typing = null; state.message = message; state.css = cssNews(rules, cssInUse(state.project));
  save(); tell('project');
}
export const undo = () => step(past, future, 'Undone.');
export const redo = () => step(future, past, 'Redone.');

// Another site in place of this one: the one you had goes into Recent, and Undo brings it back.
// A lesson has a Recent of its own, as in App Builder, so opening one of your own sites never moves it into a lesson
const RECENT = KEY + '.recent', KEEP = 5;
export const inLesson = KEY !== OWN;
// A template, the example or a lesson's start isn't theirs until they change it, so it takes no place in Recent. What it was like when
// it opened is kept, for after a refresh
const START = KEY + '.start', LESSON = KEY + '.lesson';
let start = kept(START), lesson = null; try { lesson = JSON.parse(kept(LESSON)); } catch { /* as if it's new */ } // lesson: { name, page: does it open with a page made for it? }
const startsAs = (project) => { start = JSON.stringify(packed(project)); keepText(START, start); };
export const theirs = (project) => hasWork(project) && JSON.stringify(packed(project)) !== start;
export function recentSites() {
  try { return JSON.parse(localStorage.getItem(RECENT) || '[]').filter((r) => typeof r?.name === 'string' && r.project); } catch { return []; }
}
function setRecent(list) {
  for (list = list.slice(0, KEEP); ; list.pop()) try { localStorage.setItem(RECENT, JSON.stringify(list)); return list.length > 0; } catch { if (!list.length) return false; } // full: drop the oldest
}
// Replacing a site that has events, with AI, has to keep the whole current project, or stop.
export function keepCurrentInRecent() {
  const packedSite=packed(state.project), same=JSON.stringify(packedSite);
  const rest=recentSites().filter(r=>r.key!==state.key && JSON.stringify(r.project)!==same);
  return setRecent([{name:state.project.name,at:Date.now(),key:state.key,project:packedSite},...rest]) && recentSites().some(r=>r.key===state.key && JSON.stringify(r.project)===same);
}
function swap(project, message, { key = uid(), without = null, after = '' } = {}) {
  state.convertReport = null;
  const had = state.project, same = JSON.stringify(packed(had)), rest = recentSites().filter((r) => r.at !== without && r.key !== state.key && JSON.stringify(r.project) !== same);
  const inRecent = theirs(had) ? setRecent([{ name: had.name, at: Date.now(), key: state.key, project: packed(had) }, ...rest]) : (setRecent(rest), false);
  commit(() => { state.project = project; state.picked = null; state.pageId = null; state.key = key; }, { message: message + (inRecent ? ' The site you had is in Recent, in the File menu.' : '') + after });
}
export function startNew() {
  resetSet();
  const project = newProject(); if (lesson) project.name = lesson.name;
  swap(project, 'New site.', { after: lesson?.page ? ' To get the lesson’s page back, press Undo or choose Start the lesson again.' : '' });
}
export const openTemplate = (project, label) => { swap(project, `Opened the ${label} template.`); startsAs(project); };
export const openMade = (project) => swap(project, `Made ${project.name}.`); // from text (ui/ai-window.js)
export const openSite = (project) => swap(project, `Opened ${project.name}.`);
export const openShared = (project) => swap(project, `This is your own copy of ${project.name || 'the shared site'}.${connectedForms(project, walk).length ? ' Its form still sends to the first maker’s Google Form. To change that, pick the form and look at Where answers go.' : ''}`);
export function openRecent(i) {
  const r = recentSites()[i];
  try { swap(readProject(r.project), `Opened ${r.name}.`, { key: r.key, without: r.at }); } catch { say('That site couldn’t be opened.'); }
}
// A lesson's own start. Nothing to undo or keep until they change something. startAgain: their work goes into Recent first
export const hasSaved = () => { try { return localStorage.getItem(KEY) !== null; } catch { return false; } };
const lessonStarts = (project) => { lesson = { name: project.name, page: hasWork(project) }; keepText(LESSON, JSON.stringify(lesson)); startsAs(project); };
export function beginLesson(project) { if (hasWork(state.project)) return; lessonStarts(project); state.project = project; state.pageId = state.picked = null; past = []; future = []; tell('project'); }
// Their page from the lesson before this one, in this browser: a copy of its site, or null. name: that lesson's, in the same course
export function bringFrom(name) {
  try {
    const project = readProject(JSON.parse(localStorage.getItem('site-builder.lesson.' + lessonLink.id.replace(/[^/]+$/, name))));
    return project.pages[0].html?.trim() ? project : null;
  } catch { return null; }
}
export const startAgain = (project) => { resetSet(); swap(project, 'Started again.'); lessonStarts(project); };
// Saved to a file: nothing in the project changed, only what the top bar says
export function tellSaved(message) { state.message = message; state.css = ''; tell('saved'); }
export const startExample = () => commit(() => { state.project = exampleProject(); state.picked = null; startsAs(state.project); }, { message: 'An example to change however you like.' });

// Two tabs share one place to keep a site. Before saving over a site that came from the other tab, it goes into Recent
// (a notice stays up while they carry on typing, which clears ordinary messages)
function notice(text) { told = true; state.notice = text; setTimeout(() => { state.notice = ''; tell('message'); }, 15000); }
let last = null, told = false; // last: the text this tab saved or opened
const hasWork = (project) => !!project.customCss?.trim() || project.pages.some((p) => p.children.length || p.html?.trim() || p.customCss?.trim());
function keepOther(text) {
  let project;
  try { project = readProject(JSON.parse(text)); } catch { return; }
  if (!hasWork(project)) return;
  const key = localStorage.getItem(KEY + '.key');
  if (setRecent([{ name: project.name, at: Date.now(), key, project: packed(project) }, ...recentSites().filter((r) => r.key !== key)]) && !told) notice('Site Builder is open in another tab too. That tab’s site is in Recent, in the File menu.');
}
export const watchTabs = () => addEventListener('storage', (e) => {
  if (e.key !== KEY || e.newValue === last || told || !hasWork(state.project)) return;
  notice('Site Builder is open in another tab too. If you refresh this one, look for this site in Recent, in the File menu.'); tell('message');
});
function save() {
  try {
    const text = JSON.stringify(packed(state.project)), there = localStorage.getItem(KEY);
    if (there && there !== last && there !== text) keepOther(there);
    localStorage.setItem(KEY, text); last = text; localStorage.setItem(KEY + '.key', state.key);
    localStorage.setItem(KEY + '.page', page().id); state.saved = true; } catch { state.saved = false; }
}
export function load() {
  try {
    const text = localStorage.getItem(KEY);
    if (!text) return;
    last = text; state.loadedAs = state.key; state.keyBefore = localStorage.getItem(KEY + '.key'); // what this site was called last visit (core/app-tickets.js)
    try { state.project = readProject(JSON.parse(text)); state.pageId = localStorage.getItem(KEY + '.page'); } catch (e) {
      localStorage.setItem(KEY + '.unreadable', text); // kept, in case it can be rescued
      state.message = 'Your last site couldn’t be opened, so this is a new one. ' + e.message;
    }
  } catch { state.saved = false; }
}
