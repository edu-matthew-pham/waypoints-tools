// "Undo after removing": the setting in Properties. What it does is in ../core/undo-removing.js
import { h } from './dom.js';
import { S, hooks } from '../state.js';

export function undoSettings() {
  const p = S.project, on = !!p.undo;
  if (!on && ((S.rf && !S.rf.tables) || !p.variables.some((v) => Array.isArray(v.value)))) return null; // nothing to remove
  const tick = h('input', { type: 'checkbox', checked: on, 'data-ab': 'prop:undo', onchange: () => { if (on) delete p.undo; else p.undo = true; hooks.commit(); document.querySelector('[data-ab="prop:undo"]')?.focus(); } });
  return h('div', { class: 'phone-box' },
    h('label', { class: 'fit-tick' }, tick, h('span', {}, 'Undo after removing')),
    h('p', { class: 'muted small' }, on ? 'When someone removes something, an Undo button shows for 8 seconds. It puts back everything that tap changed.' : 'Tick this, and people can take back a slip after removing something from a list or table.'));
}
