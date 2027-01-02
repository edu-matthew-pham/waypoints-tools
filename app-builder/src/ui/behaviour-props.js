// The Behaviours part of the Properties panel: what's attached to an object, its settings, and + Add behaviour.
// All of it comes from core/behaviours.js, so a new behaviour shows here without a change.
import { h } from './dom.js';
import { modal } from './sheet-dialogs.js';
import { drawEventText, copyText } from './event-text-view.js';
import { isContainerKind } from '../core/components.js';
import { changeKind } from '../core/input-kinds.js';
import { neededWhen } from './needed-when.js';
import { eventsFor } from '../core/behaviour-events.js';
import { formTables, inPanel, panelNamed } from '../core/form-row.js';
import { hasExtension } from '../core/extensions.js';
import { leave, onThePage } from '../core/printed-page.js';
import { imageNames } from '../core/assets.js';
import { showPrintPreview } from './print-preview.js';
import { BEHAVIOURS, behaviourOf, behavioursFor, copyValues, helpFor, newBehaviour } from '../core/behaviours.js';

// obj: the object; inst: the copy that's selected; places: [[name, label, 'object' or 'group', kind]] a setting could name; can: may more be added at this level? tables: may the app have tables at this level?
// turned: { is, flip() } for a card that shows one side at a time in Design. changed(): save it; project, screen: for Show the events
export function behaviourProps(obj, { inst, turned, places, can, tables, changed, project, screen }) {
  const suits = behavioursFor(obj.kind).filter((b) => b.needs !== 'tables' || tables), have = obj.behaviours || [];
  if (!have.length && (!can || !suits.length)) return [];
  const add = (id) => { (obj.behaviours ||= []).push({ ...newBehaviour(id), ...onlyTable(id) }); if (id === 'hasBlanks') for (const i of obj.instances) if (i.takes !== 'long') changeKind(i, 'long'); if (id === 'printedPage' && !hasExtension(project, 'export')) (project.extensions ||= []).push('export'); changed(); }; // blanks need the room
  // the app's only table, or the one this screen's form is for
  const onlyTable = (id) => { const all = project.variables.filter((v) => v.table).map((v) => v.name), here = [...formTables(screen)], pick = here.length === 1 ? here : all; return BEHAVIOURS[id].settings.some((s) => s.type === 'table') && pick.length === 1 ? { table: pick[0] } : {}; };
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
      h('button', { class: 'es-entry', type: 'button', 'data-ab': 'behaviour:' + b.id, onclick: () => { close(); add(b.id); } }, b.title, h('small', { class: 'help' }, b.hint)))));
  }

  function card(b) {
    const def = BEHAVIOURS[b.id], many = obj.instances.length > 1;
    return h('div', { class: 'beh', 'data-ab': 'has-behaviour:' + b.id },
      h('div', { class: 'beh-top' }, h('strong', {}, def.title),
        h('button', { class: 'icon danger', type: 'button', title: `Take ${def.title} off ${obj.name}`, 'aria-label': `Take ${def.title} off ${obj.name}`, 'data-ab': 'remove-behaviour:' + b.id, onclick: () => remove(b) }, '×')),
      ...def.settings.filter((s) => !s.when || s.when(b)).map((s) => control(b, s)),
      ...copyValues({ kind: obj.kind, behaviours: [b] }).map((v) => words(b, v)),
      b.id === 'flips' && turned && obj.kind === 'container' ? h('button', { class: 'btn', type: 'button', 'data-ab': 'see-side', onclick: turned.flip }, turned.is ? 'See the front' : 'See the back') : null,
      b.id === 'printedPage' ? h('button', { class: 'btn primary', type: 'button', 'data-ab': 'preview-page', onclick: () => showPrintPreview(project, screen, obj.name) }, 'Preview the page') : null,
      h('p', { class: 'muted small' }, `${many ? `All ${obj.instances.length} copies have it. ` : ''}${helpFor(b, obj.kind)}`),
      eventsFor(project, screen, obj, b) ? h('button', { class: 'btn', type: 'button', 'data-ab': 'show-events:' + b.id, onclick: () => showEvents(b) }, 'Show the events') : null);
  }

  // What this copy has for its own, such as the words on its back
  function words(b, { name, label }) {
    const key = `${BEHAVIOURS[b.id].name}.${name}`;
    return h('label', { class: 'f wide' }, h('span', {}, label), h('textarea', { class: 'ctl', rows: 2, value: inst[key] ?? '', 'data-ab': `behaviour-${b.id}:${name}`,
      onchange: (e) => { if (e.target.value) inst[key] = e.target.value; else delete inst[key]; changed(); } }));
  }

  // The behaviour opened up: the events that do the same job, to read or copy
  function showEvents(b) {
    const { title } = BEHAVIOURS[b.id], made = eventsFor(project, screen, obj, b);
    const who = b.among ? `Everything in ${b.among}` : `Each ${obj.name}`;
    const all = [made.fn && `# Function ${made.fn.name}()\n${made.fn.text}\n`, made.text].filter(Boolean).join('\n');
    const out = h('div', { class: 'beh-text', 'data-ab': 'behaviour-events', tabindex: '0', role: 'region', 'aria-label': 'Events' });
    drawEventText(out, all);
    modal(`${title}: the events`, h('div', {},
      h('p', { class: 'beh-say' }, `${title} is a shortcut. These events do the same job, so you can see how it works.`),
      made.vars.length ? h('p', { class: 'beh-say' }, `${who} remembers: `, ...made.vars.flatMap(([name, value], i) => [i ? ', ' : '', h('code', {}, `${name} = ${JSON.stringify(value)}`)]), '.') : null,
      made.appVars?.length ? h('p', { class: 'beh-say' }, 'The app remembers: ', ...made.appVars.flatMap(([name, value], i) => [i ? ', ' : '', h('code', {}, `${name} = ${JSON.stringify(value)}`)]), '.') : null,
      out,
      ...made.notes.map((n) => h('p', { class: 'muted beh-say' }, n))),
    [h('button', { class: 'btn', type: 'button', 'data-ab': 'copy-events', onclick: async (e) => { e.target.textContent = await copyText(all) ? 'Copied' : 'Couldn’t copy'; } }, 'Copy')]);
  }

  function control(b, s) {
    const set = (v) => { b[s.name] = v; changed(); };
    const ab = `behaviour-${b.id}:${s.name}`;
    if (s.type === 'formula') return neededWhen(b, { project, screen, obj, changed });
    if (s.type === 'yesno') {
      return h('label', { class: 'f check' }, h('input', { type: 'checkbox', checked: b[s.name], 'data-ab': ab, onchange: (e) => set(e.target.checked) }), h('span', {}, s.label));
    }
    if (s.type === 'number') {
      const keep = (e) => { const n = Math.round(Number(e.target.value)); set(e.target.value.trim() && Number.isFinite(n) ? Math.max(s.min, Math.min(s.max, n)) : s.default); };
      return h('label', { class: 'f wide' }, h('span', {}, s.label), h('input', { class: 'ctl', type: 'number', min: s.min, max: s.max, step: 1, value: b[s.name], 'data-ab': ab, onchange: keep }));
    }
    if (s.type === 'leaves') {
      const all = onThePage(screen, obj);
      return h('fieldset', { class: 'leaves', 'data-ab': ab }, h('legend', {}, s.label),
        all.length ? all.map((x) => h('label', { class: 'f check', style: `margin-left:${x.depth * 18}px` },
          h('input', { type: 'checkbox', checked: x.on, 'data-ab': `on-page:${x.name}`, onchange: (e) => set(leave(screen, b[s.name], x.name, e.target.checked)) }), h('span', {}, x.name, h('small', {}, ` ${x.label}`))))
          : h('p', { class: 'muted small' }, 'Put things in this Container to print them.'));
    }
    if (s.type === 'picture') {
      const names = imageNames(project);
      return h('label', { class: 'f wide' }, h('span', {}, s.label), h('select', { class: 'ctl', 'data-ab': ab, onchange: (e) => set(e.target.value) },
        [['', s.empty[1]], ...names.map((n) => [n, n]), ...(b[s.name] && !names.includes(b[s.name]) ? [[b[s.name], `${b[s.name]} (there’s no picture called that)`]] : [])].map(([v, words]) => h('option', { value: v, selected: v === b[s.name] }, words))));
    }
    if (s.type === 'words' && s.rows) {
      return h('label', { class: 'f wide' }, h('span', {}, s.label), h('textarea', { class: 'ctl', rows: s.rows, value: b[s.name], placeholder: s.empty, 'data-ab': ab, onchange: (e) => set(e.target.value.trim()) }));
    }
    if (s.type === 'words') {
      return h('label', { class: 'f wide' }, h('span', {}, s.label), h('input', { class: 'ctl', type: 'text', value: b[s.name], placeholder: s.empty, 'data-ab': ab, onchange: (e) => set(e.target.value.trim()) }));
    }
    const named = { table: project.variables.filter((v) => v.table), screen: project.screens }[s.type];
    const options = named ? [['', s.name === 'then' && inPanel(screen, inst) ? 'Stay on this screen, and close the panel' : s.empty[1]], ...(s.also || []), ...named.map((x) => [x.name, x.name]), ...(b.id === 'opensForm' ? places.filter(([v, , is, kind]) => kind === 'container' && is === 'object' && panelNamed(screen, v)).map(([v]) => [v, `${v}, a pop-up panel`]) : [])] : s.type === 'choice' ? [...s.options] : [['', s.empty[1]], ...places.filter(([, , is, kind]) => !s.takes || is === s.takes || (s.takes === 'container' && isContainerKind(kind)))];
    if (!options.some(([v]) => v === b[s.name])) options.push([b[s.name], `${b[s.name]} (${named ? `there’s no ${s.type} called that` : 'not on this screen'})`]);
    return h('label', { class: 'f wide' }, h('span', {}, s.label),
      h('select', { class: 'ctl', 'data-ab': ab, 'aria-label': s.label, onchange: (e) => set(e.target.value) },
        options.map(([v, words]) => h('option', { value: v, selected: v === b[s.name] }, words))));
  }
}
