// Run tab: the app at full size, with a read-only event sheet that flashes as rows run, and What just happened above it.
import { h } from '../ui/dom.js';
import { pageTester } from '../ui/web-page-settings.js';
import { notePast } from '../ui/fit-settings.js';
import { scopeFor, exprScopeFor } from '../core/project.js';
import { allObjectsScreen, sharedEventsFor } from '../core/shared.js';
import { S, hooks } from '../state.js';
import { pointAt } from '../ui/history-view.js';
import { isOnline } from '../core/online-source.js';
import { hasExtension } from '../core/extensions.js';

// With Online data or Supabase on, a table that isn't connected looks just like one that is, so say where its rows go (only the maker sees this)
function whereKept(project) {
  const supabase = hasExtension(project, 'supabase');
  if (!supabase && !hasExtension(project, 'online')) return '';
  const here = project.variables.filter((v) => v.table && !isOnline(v));
  const names = (list) => list.map((v) => v.name).join(' and '), kept = here.filter((v) => v.remember), gone = here.filter((v) => !v.remember);
  return [
    gone.length ? `${names(gone)}: rows you add here aren’t saved anywhere. They go when the app restarts.` : '',
    kept.length ? `${names(kept)}: rows are saved in this browser only.` : '',
    here.length ? supabase ? 'To save them online, stop the app and choose Supabase in the Project list.' : 'To show rows from a Google Sheet, stop the app and change “Rows come from” under Tables.' : '',
  ].filter(Boolean).join(' ');
}

export function initRun(root, live) {
  const stageArea = h('div', { class: 'run-area' });
  const sheet = document.createElement('event-sheet');
  const shared = document.createElement('event-sheet'); // the All screens events that apply here
  const sharedHead = h('h3', { hidden: true }, 'Events on all screens');
  const sheetHead = h('h3', {}, 'Events on this screen');
  // What just happened (ui/history-view.js). A line shows its event in the sheet beside the app, which carries on.
  // An event of another screen, or in a function, takes the sheet's place until the app is used again.
  let at = null, away = false, showing = null;
  const editBtn = h('button', { class: 'btn', type: 'button', 'data-ab': 'run-edit-event', hidden: true, title: 'Open this event in the Events tab. The app carries on beside it', onclick: () => {
    const to = at;
    if (to.screen) S.screenId = to.screen;
    S.sheet = to.sheet; S.sheetView = 'blocks';
    live.looked();
    hooks.setTab('events');
    pointAt(document.querySelector('.view-events event-sheet'), to.id);
  } }, 'Edit this event');
  const back = () => { at = null; editBtn.hidden = true; if (away) { away = false; showing?.(); } };
  const showEvent = (place) => {
    back();
    at = place;
    editBtn.hidden = false;
    root.style.setProperty('--past', `${pastBox.offsetHeight + 10}px`);
    // the app stays in sight while the events scroll: all of it, or its lower end if it's taller than the window
    const app = root.querySelector('.stage-col');
    app.style.setProperty('--app-top', `${Math.min(0, root.clientHeight - app.offsetHeight - 36)}px`); app.classList.add('stays');
    if (!pointAt(sheet, at.id, 'start') && !pointAt(shared, at.id, 'start')) {
      const p = S.project, fn = at.sheet.startsWith('fn:') ? p.functions.find((f) => 'fn:' + f.id === at.sheet) : null;
      const scr = p.screens.find((s) => s.id === at.screen), from = fn || at.sheet === 'all' ? allObjectsScreen(p) : scr;
      sheetHead.textContent = fn ? `Function: ${fn.name}` : at.sheet === 'all' ? 'Events on all screens' : `Events on ${scr.name}`;
      sharedHead.hidden = shared.hidden = true;
      sheet.setData({ events: fn ? fn.events : at.sheet === 'all' ? p.allScreens.events : scr.events, scope: scopeFor(p, from, fn), exprScope: exprScopeFor(p, from, fn), mode: 'readonly' });
      away = true;
      pointAt(sheet, at.id, 'start');
    }
  };
  for (const type of ['pointerdown', 'keydown']) stageArea.addEventListener(type, back, true);
  const { runner } = live, stageSlot = h('div', {}), notesSlot = h('div', {}), pastSlot = h('div', {}); // shared with Events (live-app.js)
  stageArea.append(stageSlot);
  const pastBox = h('div', { class: 'run-past' }, pastSlot, editBtn); // it stays in sight, so the events scroll under it
  const restartBtn = h('button', { class: 'btn', 'data-ab': 'restart' }, '↻ Restart');
  const fullBtn = h('button', { class: 'btn', 'data-ab': 'run-fullscreen', 'aria-pressed': 'false', title: 'Fill the window with the running app (Esc to exit)' }, '⛶ Full screen');
  const phoneBtn = h('button', { class: 'btn', 'data-ab': 'run-phone', 'aria-pressed': 'false', hidden: true, title: 'See the app at the width of a phone' }, 'Phone');
  const forgetBtn = h('button', { class: 'btn', 'data-ab': 'forget-saved', title: 'Forget what the app remembered between visits, and start again as if for the first time' }, 'Forget saved data');
  const runHint = h('span', { class: 'muted run-hint' }, 'The same app as beside your events, at full size. Click things like a user would. Values now show beside each variable on the left.');
  const keptEl = h('p', { class: 'muted small', 'data-ab': 'rows-kept', hidden: true });
  root.append(
    h('div', { class: 'stage-col' },
      h('div', { class: 'run-bar' }, restartBtn, fullBtn, phoneBtn, forgetBtn, runHint, h('span', { class: 'run-screen', 'data-now-screen': '' })),
      stageArea, keptEl),
    h('div', { class: 'run-side' }, pastBox, notesSlot, sharedHead, shared, sheetHead, sheet));

  const view = { stage: stageSlot, notes: notesSlot, past: pastSlot, onOpen: showEvent,
    flash: (id) => { sheet.flash(id); shared.flash(id); },
    falseAt: (id, i) => { sheet.falseAt(id, i); shared.falseAt(id); },
    onScreen: (scr, project) => {
      away = false; at = null; editBtn.hidden = true; showing = () => {
        sheetHead.textContent = 'Events on this screen';
        const scope = scopeFor(project, scr), exprScope = exprScopeFor(project, scr);
        sheet.setData({ events: scr.events, scope, exprScope, mode: 'readonly' });
        const evs = sharedEventsFor(project, scr);
        sharedHead.hidden = shared.hidden = !evs.length;
        shared.setData({ events: evs, scope, exprScope, mode: 'readonly' });
      }; showing();
    },
    onDraw: (rt) => notePast(live.stageHost, rt, S.project),
    started: () => { keptEl.textContent = whereKept(S.project); keptEl.hidden = !keptEl.textContent; pageTester(root.querySelector('.stage-col'), runner); } };
  let full = false;
  const setFull = (on) => {
    full = !!on;
    document.documentElement.classList.toggle('ab-run-full', full);
    fullBtn.textContent = full ? '✕ Exit full screen' : '⛶ Full screen';
    fullBtn.setAttribute('aria-pressed', String(full));
    dispatchEvent(new Event('resize'));
    runner.focus();
  };
  fullBtn.addEventListener('click', () => setFull(!full));
  const setPhone = (on) => { stageArea.classList.toggle('as-phone', on); phoneBtn.setAttribute('aria-pressed', String(on)); };
  phoneBtn.addEventListener('click', () => { setPhone(!stageArea.classList.contains('as-phone')); runner.focus(); });
  document.addEventListener('keydown', (e) => { if (full && e.key === 'Escape') setFull(false); });
  view.fit = [stageArea, () => innerHeight - (full ? 72 : 170), () => (full ? 2 : 1)];
  const start = () => { live.start(); runner.focus(); }; // so keys work straight away
  restartBtn.addEventListener('click', start);
  forgetBtn.addEventListener('click', () => { runner.stop(); runner.forget(S.project); start(); });
  return {
    getRunner: () => runner,
    activate: (how) => { phoneBtn.hidden = !S.project.phones || S.project.device === 'phone'; if (phoneBtn.hidden) setPhone(false); document.documentElement.classList.add('ab-runtab'); forgetBtn.hidden = !S.project.variables.some((v) => v.remember || isOnline(v)); live.show(view, how); runner.focus(); },
    deactivate: (next, stop) => { if (full) setFull(false); document.documentElement.classList.remove('ab-runtab'); live.leave(next, stop); live.stageHost.querySelector('.fit-past')?.remove(); runner.toPage = null; },
  };
}
