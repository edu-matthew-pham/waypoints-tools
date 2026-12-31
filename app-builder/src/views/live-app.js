// The one running app the Events and Run tabs share: beside your events, or big on its own. Going from one to the other
// moves it, so it carries on where it was, with the same What just happened. It starts again when it has to: the app was
// edited, another screen was picked to edit, or a guided tutorial is open (its steps count on a fresh start in Run).
import { h } from '../ui/dom.js';
import { Runner } from '../run-engine.js';
import { S, hooks } from '../state.js';
import { History } from '../edu/history.js';
import { historyView } from '../ui/history-view.js';
import { openAiCreateDialog } from '../ui/ai-create-dialog.js';

export const sharesApp = (tab) => tab === 'events' || tab === 'run';

export function createLiveApp() {
  // the tab it's in: { stage, notes, past (where its parts go), fit: [box, maxHeight, maxScale], flash, falseAt, onScreen, onOpen, onDraw, started }
  let view = null, made = '', at = null;
  const stageHost = h('div', { class: 'stage-host' }), problems = h('div', { class: 'problems' }), notes = h('div', {}, problems);
  const history = new History({ onChange: () => past.draw() });
  const past = historyView(history, { notify: hooks.notify,
    canAsk: () => !S.locked && (S.rf?.level ?? 4) >= 4, // as Edit with AI
    onPaste: () => openAiCreateDialog({ project: S.project, mode: 'edit', tab: 'paste', notify: hooks.notify, onMake: (p, opts, how) => hooks.madeApp(p, opts, how, 'Loaded the changed app. The app you had is in Recent.') }),
    onOpen: (place) => view?.onOpen(place) });
  const runner = new Runner(stageHost, { history, problems,
    flash: (id) => view?.flash(id), falseAt: (id, i) => view?.falseAt(id, i), onScreen: (scr, project) => view?.onScreen?.(scr, project) });
  runner.afterDraw = (rt) => view?.onDraw?.(rt);

  // moveBefore keeps a page inside the app (an Embed) as it is. Without it that page would load again, so the app starts again too
  const move = (el, to) => {
    if (el.parentNode === to) return true;
    if (to.moveBefore && el.isConnected && to.isConnected) { to.moveBefore(el, null); return true; }
    const whole = !el.querySelector('iframe, video, audio');
    to.append(el);
    return whole;
  };
  const start = () => { made = JSON.stringify(S.project); at = S.screenId; view.started?.(); runner.start(S.project, S.screenId); };
  return {
    runner, stageHost, past, start,
    // the sheet went to another screen only to show an event, so the app needn't follow
    looked: () => { at = S.screenId; },
    show(next, { fresh = false } = {}) {
      view = next;
      const going = runner.rt || runner.signInEl, whole = move(stageHost, view.stage);
      move(notes, view.notes); move(past.el, view.past);
      runner.stage.fitTo(...view.fit);
      if (fresh || hooks.guided() || !going || !whole || at !== S.screenId || made !== JSON.stringify(S.project)) { start(); return; }
      view.started?.();
      if (runner.rt) { view.onScreen?.(runner.rt.screen, runner.rt.project); runner.dirty = true; }
      past.draw(true);
    },
    // next: the tab being opened. The other one takes the app over, unless it's being stopped
    leave(next, stop) { if (stop || !sharesApp(next)) runner.stop(); },
  };
}
