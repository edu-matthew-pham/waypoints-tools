// The Behaviours part of the Properties panel: what's attached to an object, its settings, and + Add behaviour.
// All of it comes from core/behaviours.js, so a new behaviour shows here without a change.
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { BEHAVIOURS, behaviourOf, behavioursFor, newBehaviour } from '../core/behaviours.js';

// obj: the object; places: [[name, label]] it could be dropped on; can: may more be added at this level?; changed(): save it
export function behaviourProps(obj, { places, can, changed }) {
  const suits = behavioursFor(obj.kind), have = obj.behaviours || [];
  if (!have.length && (!can || !suits.length)) return [];
  const add = (id) => { (obj.behaviours ||= []).push(newBehaviour(id)); changed(); };
  const remove = (b) => { obj.behaviours = have.filter((x) => x !== b); if (!obj.behaviours.length) delete obj.behaviours; changed(); };
  const left = suits.filter((b) => !behaviourOf(obj, b.id));
  return [
    h('h4', {}, 'Behaviours'),
    ...have.map((b) => card(b)),
    have.length ? null : h('p', { class: 'muted' }, 'None yet. A behaviour is a ready-made ability, such as being dragged.'),
    can && left.length ? h('button', { class: 'btn', type: 'button', 'data-ab': 'add-behaviour', onclick: () => choose(left) }, '+ Add behaviour') : null,
  ];

  function choose(list) {
    const { close } = modal(`Add a behaviour to ${obj.name}`, h('div', { class: 'es-list' }, list.map((b) =>
      h('button', { class: 'es-entry', type: 'button', 'data-ab': 'behaviour:' + b.id, onclick: () => { close(); add(b.id); } }, b.name, h('small', { class: 'help' }, b.hint)))));
  }

  function card(b) {
    const def = BEHAVIOURS[b.id], many = obj.instances.length > 1;
    return h('div', { class: 'beh', 'data-ab': 'has-behaviour:' + b.id },
      h('div', { class: 'beh-top' }, h('strong', {}, def.name),
        h('button', { class: 'icon danger', type: 'button', title: `Take ${def.name} off ${obj.name}`, 'aria-label': `Take ${def.name} off ${obj.name}`, 'data-ab': 'remove-behaviour:' + b.id, onclick: () => remove(b) }, '×')),
      ...def.settings.filter((s) => !s.when || s.when(b)).map((s) => control(b, s)),
      h('p', { class: 'muted small' }, `${many ? `All ${obj.instances.length} copies have it. ` : ''}${def.help}`));
  }

  function control(b, s) {
    const set = (v) => { b[s.name] = v; changed(); };
    const ab = `behaviour-${b.id}:${s.name}`;
    if (s.type === 'yesno') {
      return h('label', { class: 'f check' }, h('input', { type: 'checkbox', checked: b[s.name], 'data-ab': ab, onchange: (e) => set(e.target.checked) }), h('span', {}, s.label));
    }
    const options = s.type === 'choice' ? s.options : [['', 'Anywhere'], ...places];
    if (!options.some(([v]) => v === b[s.name])) options.push([b[s.name], `${b[s.name]} (not on this screen)`]);
    return h('label', { class: 'f wide' }, h('span', {}, s.label),
      h('select', { class: 'ctl', 'data-ab': ab, 'aria-label': s.label, onchange: (e) => set(e.target.value) },
        options.map(([v, words]) => h('option', { value: v, selected: v === b[s.name] }, words))));
  }
}
