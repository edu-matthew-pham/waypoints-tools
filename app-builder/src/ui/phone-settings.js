// "Rearrange on phones": the setting in Properties. What it does is in ../core/phone-layout.js and ui/stage.js
import { h } from './dom.js';
import { S, hooks } from '../state.js';
import { keepsItsPlace } from '../core/phone-layout.js';

export function phoneSettings() {
  const p = S.project;
  if (p.device === 'phone') return null; // it's made for one already
  const on = !!p.phones, stay = on ? p.screens.map((s) => ({ name: s.name, why: keepsItsPlace(p, s) })).filter((s) => s.why) : [];
  const tick = h('input', { type: 'checkbox', checked: on, 'data-ab': 'prop:phones', onchange: () => { if (on) delete p.phones; else p.phones = true; hooks.commit(); document.querySelector('[data-ab="prop:phones"]')?.focus(); } });
  return h('div', { class: 'phone-box' },
    h('label', { class: 'fit-tick' }, tick, h('span', {}, 'Rearrange on phones')),
    h('p', { class: 'muted small' }, on
      ? 'On a phone, things go one under another at a size people can read. On a laptop it looks the same as here. To see it, press Run, then Phone.'
      : 'Without this, a phone shows the whole screen, only smaller.'),
    stay.map((s) => h('p', { class: 'muted small', 'data-ab': 'phones-stay' }, `${s.name} stays as it is, only smaller, because ${s.why}.`)));
}
