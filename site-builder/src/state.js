// The open project, what's picked, undo, and autosave. Views listen with onChange; only commit() changes the project.
import { cssInUse, cssNews } from './core/generate.js';
import { exampleProject, find, newProject, readProject } from './core/tree.js';

const KEY = 'site-builder.project';
const listeners = [];
export const onChange = (fn) => listeners.push(fn);
const tell = (what) => listeners.forEach((fn) => fn(what));

export const state = { project: newProject(), picked: null, message: '', css: '', saved: true }; // css: what the last change did to style.css
export const page = () => state.project.pages[0]; // one page for now; the project already holds a list
export const pickedNode = () => (state.picked && find(page(), state.picked)?.node) || null;

let past = [], future = [], typing = null;
const snap = () => JSON.stringify({ project: state.project, picked: state.picked });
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

export const startNew = () => commit(() => { state.project = newProject(); state.picked = null; }, { message: 'New site. Undo brings the last one back.' });
export const startExample = () => commit(() => { state.project = exampleProject(); state.picked = null; }, { message: 'An example to change however you like.' });

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state.project)); state.saved = true; } catch { state.saved = false; }
}
export function load() {
  try {
    const text = localStorage.getItem(KEY);
    if (!text) return;
    try { state.project = readProject(JSON.parse(text)); } catch (e) {
      localStorage.setItem(KEY + '.unreadable', text); // kept, in case it can be rescued
      state.message = 'Your last site couldn’t be opened, so this is a new one. ' + e.message;
    }
  } catch { state.saved = false; }
}
