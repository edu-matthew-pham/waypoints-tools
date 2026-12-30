// Runner: the editor's player. Wraps Player (player.js: core plus the stage only) and adds what the editor shows
// while an app runs: live values beside each variable in the sidebar, and the Problems panel.
// Used by the Events tab (compact preview) and the Run tab (full size).
import { rulesProblem } from './core/supabase.js';
import * as google from './drive/google-picker.js';
import { Player, localStore } from './player.js';
import { h } from './ui/dom.js';
import { isPictureValue, isSoundValue, mediaSrc } from './core/media.js';
import { S } from './state.js';
import { keepNow, forget as forgetMedia } from './media-store.js';
import { collectRefs } from './core/media.js';
import { itemText } from './core/sheet-text.js';
import { forgetCopies } from './online-loader.js';

// "Remember between visits": values kept in this browser, one entry per variable, under this App Builder's own key
// (so each lesson step keeps its own).
export const rememberStore = (base = S.storeKey) => localStore(base);

export class Runner extends Player {
  constructor(stageHost, { problems, flash, falseAt, onScreen, history } = {}) {
    super(stageHost, {
      store: () => rememberStore(), // the key is read at each start
      google, signIn: true, checkRules: rulesProblem, // the maker tries it here, on App Builder's own address
      keepMedia: keepNow, // drawings and photos go to the media store; a reference straight away
      onEventRan: (id) => { this.#didRun(id); flash?.(id); },
      // the condition that stopped an event, marked on the sheet; for a click, said in words too
      // (in a loop it can be false for one row and true for the next, so it waits to see whether the event ran at all)
      onCondFalse: (id, i, c, occ) => this.#ifNotRun(id, () => {
        falseAt?.(id, i);
        if (occ?.name === 'clicked' && occ.object) this.#note(`${occ.object} was clicked, but \u201c${itemText('cond', c, S.project?.screens || [])}\u201d was false, so that event\u2019s actions didn\u2019t run.`);
      }),
      onUnheard: (occ) => this.#note(`Nothing happens when ${occ.object} is clicked: no event starts with "${occ.object} is clicked".`),
      onScreen, history,
      onDraw: (rt) => this.#show(rt),
      onStop: () => showNow(null),
    });
    this.problemsEl = problems;
    this.noteEl = h('div', { class: 'ab-runnote', role: 'status', hidden: true });
  }
  // What ran and what was false in this go. Everything a click leads to finishes before the look is taken.
  ran = null;
  falseNow = [];
  #go() {
    if (this.ran) return;
    this.ran = new Set();
    queueMicrotask(() => {
      const { ran, falseNow } = this;
      this.ran = null; this.falseNow = [];
      for (const x of falseNow) if (!ran.has(x.id)) x.tell();
    });
  }
  #didRun(id) { this.#go(); this.ran.add(id); }
  #ifNotRun(id, tell) { this.#go(); this.falseNow.push({ id, tell }); }
  // a short note above the Problems while the app runs (it fades after a few seconds)
  #note(text) {
    if (!this.problemsEl) return;
    if (!this.noteEl.isConnected) this.problemsEl.before(this.noteEl);
    this.noteEl.textContent = text; this.noteEl.hidden = false;
    clearTimeout(this.noteTimer);
    this.noteTimer = setTimeout(() => { this.noteEl.hidden = true; }, 8000);
  }

  // Forget the remembered values, so the next start is like a first visit.
  // Pictures and recordings only those values used are deleted too (privacy: Forget means forget).
  forget(project) {
    const st = this.storeFor(project), refs = new Set();
    for (const v of project.variables) if (v.remember) { collectRefs(st.load(v.name), refs); st.save(v.name, undefined); }
    forgetCopies(project, rememberStore());
    forgetMedia(refs, project).catch(() => {});
  }

  #show(rt) {
    showNow(rt.watch());
    if (this.problemsEl) {
      const online = this.online.problems(); // a sheet that can't be read, in the maker's words
      this.problemsEl.replaceChildren(...(rt.errors.length || online.length ? [
        h('h3', {}, 'Problems'),
        ...online.map((m) => h('div', { class: 'problem', 'data-ab': 'online-problem' }, '⚠ ' + m)),
        ...rt.errors.map((e) => h('div', { class: 'problem' }, '⚠ ' + e.message, e.count > 1 ? h('small', {}, ` (×${e.count})`) : null)),
      ] : []));
    }
  }
}

// Live values sit beside each variable in the sidebar (one place for a variable: what it starts at, and what it is now).
const isRec = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const fmt = (v) => (typeof v === 'string' ? `"${v}"` : isRec(v) ? '{ ' + Object.entries(v).map(([k, x]) => `${k}: ${fmt(x)}`).join(', ') + ' }' : v === null ? '(blank)' : String(v));
let lastNow = null;
const isTableNow = (v) => Array.isArray(v) && v.length > 0 && v.every(isRec);
export const nowText = (name, w = lastNow) => {
  const v = w?.vars[name];
  if (!w || v === undefined) return '';
  if (!Array.isArray(v)) return fmt(v);
  const tbl = w.tables?.includes(name);
  return `${v.length} ${tbl ? 'row' : 'item'}${v.length === 1 ? '' : 's'}`;
};
// The live rows of a table while the app runs (empty when it isn't running). Cells that changed since the last
// drawing flash, so a For each or a Sort can be seen working. Collapsed by default while identical to starting rows,
// auto-expands when rows change, and respects manual collapse/expand.
const lastRows = new Map();
const livePref = new Map(); // tableName -> true (user opened) | false (user closed)
export function liveTable(name, w = lastNow) {
  const rows = w?.vars[name];
  if (!w || !Array.isArray(rows)) { lastRows.delete(name); livePref.delete(name); return null; }
  const fields = w.fields?.[name] || [...new Set(rows.flatMap((r) => (isRec(r) ? Object.keys(r) : [])))];
  const before = lastRows.get(name);
  lastRows.set(name, rows);
  const startRows = S.project?.variables?.find((v) => v.name === name && v.table)?.value;
  const sameAsStart = Array.isArray(startRows) && JSON.stringify(rows) === JSON.stringify(startRows);
  const open = livePref.has(name) ? livePref.get(name) : !sameAsStart;
  const countLabel = `${rows.length} row${rows.length === 1 ? '' : 's'}`;
  const det = h('details', { class: 'live-wrap' + (sameAsStart ? ' same' : ' changed'), open: open ? '' : null, 'data-ab': 'live-table:' + name },
    h('summary', { class: 'live-head' },
      h('span', { class: 'live-badge' }, '● LIVE'),
      h('span', { class: 'live-meta' }, sameAsStart ? `same as start (${countLabel})` : `${countLabel} · changed`),
      h('span', { class: 'live-ro' }, 'read-only')),
    h('table', { class: 'live' },
      h('thead', {}, h('tr', {}, h('th', { class: 'rn' }, '#'), fields.map((f) => h('th', {}, f)))),
      h('tbody', {}, rows.length ? rows.map((r, i) => h('tr', {}, h('td', { class: 'rn' }, String(i)),
        fields.map((f) => h('td', { class: before && before[i]?.[f] !== r?.[f] ? 'chg' : null },
        isSoundValue(r?.[f]) ? '🔊 Recording' : isPictureValue(r?.[f]) ? h('img', { class: 'cell-pic', src: mediaSrc(r[f]), alt: '' }) : r?.[f] == null ? '' : Array.isArray(r[f]) ? r[f].join(', ') : String(r[f])))))
        : [h('tr', {}, h('td', { colspan: String(fields.length + 1), class: 'muted' }, 'No rows'))])));
  det.addEventListener('toggle', () => livePref.set(name, det.open));
  return det;
}
export function showNow(w) {
  lastNow = w;
  document.documentElement.classList.toggle('ab-running', !!w);
  for (const el of document.querySelectorAll('[data-now]')) {
    const v = w?.vars[el.dataset.now];
    el.dataset.value = w ? JSON.stringify(v ?? null) : ''; // the real value (the tutorial's Watch ring: sorted rows change it too)
    const text = nowText(el.dataset.now, w);
    if (el.textContent !== text) {
      if (w && el.textContent !== '') { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      el.textContent = text;
      el.title = Array.isArray(v) ? (isTableNow(v) ? `${v.length} rows` : v.map(fmt).join(', ') || 'empty') : '';
    }
  }
  for (const el of document.querySelectorAll('[data-now-screen]')) el.textContent = w?.screen ? `Running: ${w.screen}` : '';
  for (const el of document.querySelectorAll('[data-now-table]')) {
    const key = w ? JSON.stringify(w.vars[el.dataset.nowTable]) : '';
    if (el._key === key) continue;
    el._key = key;
    el.replaceChildren(...[liveTable(el.dataset.nowTable, w)].filter(Boolean));
  }
}
