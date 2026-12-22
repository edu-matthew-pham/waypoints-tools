// The open project, what's picked, undo, and autosave. Views listen with onChange; only commit() changes the project.
import { cssInUse, cssNews } from './core/generate.js';
import { exampleProject, find, newProject, readProject, uid } from './core/tree.js';

const KEY = 'site-builder.project';
const listeners = [];
export const onChange = (fn) => listeners.push(fn);
const tell = (what) => listeners.forEach((fn) => fn(what));

export const state = { project: newProject(), picked: null, pageId: null, key: uid(), message: '', css: '', saved: true }; // key: which site this is, for this visit; css: what the last change did to style.css
export const page = () => state.project.pages.find((p) => p.id === state.pageId) || state.project.pages[0]; // the one being worked on
export const pickedNode = () => (state.picked && find(page(), state.picked)?.node) || null;

let past = [], future = [], typing = null;
const snap = () => JSON.stringify({ project: state.project, picked: state.picked, pageId: page().id, key: state.key }); // Undo goes to the page it changes
const restore = (s) => Object.assign(state, JSON.parse(s));

// Change the project in fn. `key` joins typing in one box into one undo step.
export function commit(fn, { key = null, message = '', css = '' } = {}) {
  const before = snap(), rules = cssInUse(state.project);
  fn();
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
export function pick(id, message = '') {
  typing = null;
  state.message = message; state.css = '';
  if (state.picked === id) return tell('message');
  state.picked = id; tell('picked');
}
// The outline row under the pointer: the preview shows which thing it is
let overRow = () => {};
export const onHoverRow = (fn) => { overRow = fn; };
export const hoverRow = (id) => overRow(id);
export function say(message) { state.message = message; state.css = ''; tell('message'); }

export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;
function step(from, to, message) {
  if (!from.length) return;
  const rules = cssInUse(state.project);
  to.push(snap()); restore(from.pop());
  typing = null; state.message = message; state.css = cssNews(rules, cssInUse(state.project));
  save(); tell('project');
}
export const undo = () => step(past, future, 'Undone.');
export const redo = () => step(future, past, 'Redone.');

// Another site in place of this one: the one you had goes into Recent, and Undo brings it back
const RECENT = KEY + '.recent', KEEP = 5;
export function recentSites() {
  try { return JSON.parse(localStorage.getItem(RECENT) || '[]').filter((r) => typeof r?.name === 'string' && r.project); } catch { return []; }
}
function setRecent(list) {
  for (list = list.slice(0, KEEP); ; list.pop()) try { localStorage.setItem(RECENT, JSON.stringify(list)); return list.length > 0; } catch { if (!list.length) return false; } // full: drop the oldest
}
function swap(project, message, { key = uid(), without = null } = {}) {
  const had = state.project, same = JSON.stringify(had), rest = recentSites().filter((r) => r.at !== without && JSON.stringify(r.project) !== same);
  const kept = had.pages.some((p) => p.children.length || p.html?.trim()) ? setRecent([{ name: had.name, at: Date.now(), key: state.key, project: had }, ...rest]) : (setRecent(rest), false);
  commit(() => { state.project = project; state.picked = null; state.pageId = null; state.key = key; }, { message: message + (kept ? ' The site you had is in Recent.' : '') });
}
export const startNew = () => swap(newProject(), 'New site.');
export const openSite = (project) => swap(project, `Opened ${project.name}.`);
export function openRecent(i) {
  const r = recentSites()[i];
  try { swap(readProject(r.project), `Opened ${r.name}.`, { key: r.key, without: r.at }); } catch { say('That site couldn’t be opened.'); }
}
// Saved to a file: nothing in the project changed, only what the top bar says
export function tellSaved(message) { state.message = message; state.css = ''; tell('saved'); }
export const startExample = () => commit(() => { state.project = exampleProject(); state.picked = null; }, { message: 'An example to change however you like.' });

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state.project)); localStorage.setItem(KEY + '.page', page().id); state.saved = true; } catch { state.saved = false; }
}
export function load() {
  try {
    const text = localStorage.getItem(KEY);
    if (!text) return;
    try { state.project = readProject(JSON.parse(text)); state.pageId = localStorage.getItem(KEY + '.page'); } catch (e) {
      localStorage.setItem(KEY + '.unreadable', text); // kept, in case it can be rescued
      state.message = 'Your last site couldn’t be opened, so this is a new one. ' + e.message;
    }
  } catch { state.saved = false; }
}
