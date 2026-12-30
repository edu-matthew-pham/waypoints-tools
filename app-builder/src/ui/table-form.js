// The offer at the top of Design to make a form for a table, and the questions about what it had to guess (rules: core/table-form.js)
import { h } from './dom.js';
import { S, hooks, screen } from '../state.js';
import { canHaveForm, formlessTable, makeForm, nextAsk, plainBox } from '../core/table-form.js';

// suggestions are for people making their own app: a lesson says what to make itself
const offers = () => !S.locked && !S.rf?.custom && (!S.rf || (S.rf.tables && !!S.rf.behaviours));
let asks = []; // what's still to ask. Not saved: a guess nobody answered is an ordinary setting
const HIDDEN = 'appbuilder.noForm', idOf = (table) => `${S.storeKey}:${table}`;
const hidden = () => { try { return JSON.parse(localStorage.getItem(HIDDEN)) || []; } catch { return []; } };
const hide = (table) => { try { localStorage.setItem(HIDDEN, JSON.stringify([...hidden().filter((x) => x !== idOf(table)), idOf(table)].slice(-100))); } catch { /* it's offered again next time */ } };
const bold = (w) => h('strong', {}, w);

export const canOfferForm = (table) => offers() && canHaveForm(S.project, table);
export function formFor(name) {
  const made = makeForm(S.project, name, screen());
  if (!made) return;
  asks = made.asks; S.screenId = made.screen.id; S.selId = nextAsk(made.screen, asks)?.i.id || null;
  hooks.commit();
  document.querySelector('[data-ab="form-ask"] button, [data-ab="tab:run"]')?.focus({ preventScroll: true });
}

function question(at) {
  const { o, i, why, label } = at, done = (change) => () => {
    asks = asks.filter((a) => a.id !== i.id); if (change) plainBox(screen(), o, i);
    const next = nextAsk(screen(), asks); S.selId = next?.i.id || i.id;
    if (change) hooks.commit(); else hooks.refresh();
    document.querySelector('[data-ab="form-ask"] button, [data-ab="tab:run"]')?.focus({ preventScroll: true });
  };
  const [ask, yes, no] = why === 'date' ? [['Is ', bold(label), ' always a date?'], 'Yes, a date', 'No, it can be any text'] : [['Is ', bold(label), ' always one of these: ', i.options, '?'], 'Yes, choose from a list', 'No, people type it'];
  return h('section', { class: 'match-note', 'data-ab': 'form-ask' }, h('p', {}, ...ask), h('div', { class: 'btn-row' },
    h('button', { class: 'btn primary', type: 'button', 'data-ab': 'form-yes', onclick: done(false) }, yes), h('button', { class: 'btn', type: 'button', 'data-ab': 'form-no', onclick: done(true) }, no)));
}

// What goes at the top, or null
export function tableFormNote() {
  if (!offers()) return null;
  const at = nextAsk(screen(), asks);
  if (at) return question(at);
  const table = formlessTable(S.project, screen());
  if (!table || hidden().includes(idOf(table.name))) return null;
  return h('section', { class: 'match-note form-offer', 'data-ab': 'form-offer' }, h('p', {}, 'The ', bold(table.name), ' table has no form yet.'),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn primary', type: 'button', 'data-ab': 'make-form', onclick: () => formFor(table.name) }, 'Make a form for this table'),
      h('button', { class: 'btn', type: 'button', 'data-ab': 'no-form', title: 'It stays under Tables', onclick: () => { hide(table.name); hooks.refresh(); } }, 'Not now')));
}
// the box a question is about says so
export function tagAsk(stage) {
  const at = offers() && nextAsk(screen(), asks), wrap = at && stage.nodes.get(at.i.id)?.wrap;
  if (wrap) wrap.dataset.saves = '?';
}
