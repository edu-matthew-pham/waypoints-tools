// Objects: the open screen as a list to fill in, a line for each thing, beside the screen itself (2.88.0; rules: core/screen-lines.js).
// It starts with the few settings people change most. The rest of a line is under More, and All settings has every line's in columns.
import { h } from './dom.js';
import { S, hooks, screen } from '../state.js';
import { findInstance, isTable } from '../core/project.js';
import { BOX_KINDS, NOT_SAVED } from '../core/form-row.js';
import { matchFor, missedBoxes } from '../core/form-match.js';
import { FIELDS, LABELLED, SHARED, WORDED, addBox, boxKind, boxKinds, canChangeKind, canSet, kindName, linesOf, optionsNeeded, ownFields, read, saysOf, setBoxKind, suits, tablesFor, write } from '../core/screen-lines.js';
import { INPUT_KINDS } from '../core/input-kinds.js';
import { offer } from './form-match.js';
import { viewNow } from './screen-text.js';

export function createObjectsView({ remove }) {
  const pane = h('section', { class: 'objects-view', 'aria-label': 'Objects on this screen' });
  let full = false, kind = '', open = null, drawn = '', syncs = [], pending = null, timer = 0;
  const at = (id) => findInstance(screen(), id), lines = () => linesOf(screen()), tabled = () => !S.rf || S.rf.tables;

  // ---- changing something ----
  function flush() { clearTimeout(timer); const go = pending; pending = null; if (go) { go(); hooks.commit('objects'); } }
  const typed = (go) => { pending = go; clearTimeout(timer); timer = setTimeout(flush, 300); }; // the screen follows as people type
  const now = (go) => { flush(); go(); hooks.commit('objects'); };
  // a press anywhere (Run, another line) finds what was just typed already in the app
  document.addEventListener('click', () => flush(), true);
  document.addEventListener('keydown', (e) => { if (pending && (e.ctrlKey || e.metaKey) && /^[soz]$/i.test(e.key)) flush(); }, true);

  // One control, for one line (id) or for all of the lines showing. It keeps itself right: nothing is redrawn while people type
  function control(f, id) {
    const all = id === null, rows = () => (all ? shown() : [at(id)].filter(Boolean).map((x) => ({ o: x.obj, i: x.inst }))).filter(({ o, i }) => canSet(screen(), o, i, f.key));
    const values = () => rows().map(({ o, i }) => read(o, i, f.key)), set = (v) => () => { for (const { o, i } of rows()) write(S.project, screen(), o, i, f.key, v); };
    const who = all ? ' for all of these' : ` for ${saysOf(at(id).obj, at(id).inst)}`, base = { 'aria-label': f.label + who, 'data-ab': `ol:${all ? 'all' : lineName(id)}:${f.key}` };
    let el, put;
    if (f.type === 'tick') {
      el = h('input', { type: 'checkbox', ...base, onchange: () => now(set(el.checked)) });
      put = (v, mixed) => { el.checked = !!v && !mixed; el.indeterminate = mixed; };
    } else if (f.type === 'pick') {
      const tables = S.project.variables.filter(isTable), cols = tables.flatMap((t) => t.table.fields.filter((c) => !c.computed).map((c) => [`${t.name}.${c.name}`, `${t.name}.${c.name}`]));
      const list = f.key === 'takes' ? INPUT_KINDS.map((k) => [k.id, k.label]) : f.key === 'shows' ? [['', 'Choose a table'], ...tablesFor(S.project).map((n) => [n, n])] : [['', 'Nothing'], [NOT_SAVED, 'Don’t save this box'], ...cols];
      const mixedOne = h('option', { value: '\0', disabled: true, hidden: true }, 'Mixed'), lost = h('option', { hidden: true }, '');
      el = h('select', { class: 'ctl', ...base, onchange: () => now(set(el.value)) }, mixedOne, list.map(([v, w]) => h('option', { value: v }, w)), lost);
      put = (v, mixed) => { if (mixed) { el.value = '\0'; return; } if (!list.some(([x]) => x === v)) { lost.value = v; lost.textContent = `${v} (not there now)`; } el.value = v; };
    } else if (f.type === 'colour') {
      el = h('input', { type: 'color', class: 'ctl', ...base, oninput: () => typed(set(el.value)) });
      put = (v) => { el.value = /^#[0-9a-f]{6}$/i.test(v || '') ? v : rows()[0]?.o.kind === 'text' ? '#1c2333' : '#2f6fdd'; };
    } else {
      const number = f.type === 'num';
      el = h('input', { class: 'ctl', ...(number ? { type: 'number' } : {}), ...base, oninput: () => { if (!number || (el.value !== '' && !all)) typed(set(el.value)); }, onchange: () => { if (all && el.value !== '') typed(set(el.value)); else if (!pending) sync(true); }, // not at once: a redraw now would lose the press that left this box
        onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (all) { if (el.value !== '') now(set(el.value)); } else enter(id, f.key, el.value); } } });
      put = (v, mixed) => { const next = mixed || v === undefined ? '' : String(v); if (el.value !== next) el.value = next; el.placeholder = mixed ? 'Mixed' : ''; };
    }
    syncs.push((even) => {
      if (!all && !at(id)) return;
      const vs = values(); el.disabled = !vs.length;
      if (f.key === 'options' && !all) { const { obj, inst } = at(id); el.classList.toggle('ol-need', !inst.source && optionsNeeded(obj, inst)); if (inst.source) { el.value = `The rows of ${inst.source}`; return; } }
      if (even || (el !== document.activeElement && !pending) || f.type === 'tick' || f.type === 'pick') put(vs[0], vs.some((v) => v !== vs[0]));
    });
    return h('label', { class: 'ol-f' + (f.type === 'tick' ? ' tick' : ''), 'data-f': f.key }, h('span', {}, f.label), el);
  }
  const sync = (even = false) => { for (const s of syncs) s(even); };
  const lineName = (id) => { const { obj, inst } = at(id), n = obj.instances.indexOf(inst); return obj.name + (n > 0 ? `:${n + 1}` : ''); };
  const shown = () => lines().filter(({ o }) => !kind || o.kind === kind);
  const focus = (id, key) => { const el = pane.querySelector(`[data-ab="ol:${CSS.escape(lineName(id))}:${key}"]`); el?.focus(); el?.select?.(); };

  // Enter goes down: from a box to the next box's label, and from the last to a new one
  function enter(id, key, v) {
    flush();
    if (key !== 'label' && key !== 'words') { const list = shown(), next = list[list.findIndex((l) => l.i.id === id) + 1]; if (next) focus(next.i.id, key); return; }
    const box = (l) => LABELLED.includes(l.o.kind), list = shown(), n = list.findIndex((l) => l.i.id === id), isBox = box(list[n]), next = list.slice(n + 1).find((l) => (isBox ? box(l) : box(l) || WORDED.includes(l.o.kind)));
    if (next) focus(next.i.id, box(next) ? 'label' : 'words'); else if (isBox && String(v).trim()) add(id);
  }
  function add(under) {
    flush(); const id = addBox(S.project, screen(), under);
    if (!id) { hooks.notify('Couldn’t add a box here. Use + Add object, on the left.'); return; }
    if (kind && kind !== 'input') kind = '';
    S.selId = id; hooks.commit('objects'); focus(id, 'label');
  }

  // ---- a line ----
  function kindCell(o, i) {
    if (!canChangeKind(o)) return h('span', { class: 'ol-kind' }, kindName(o.kind));
    const id = i.id, groups = Map.groupBy ? Map.groupBy(boxKinds(), (k) => k.group) : boxKinds().reduce((m, k) => m.set(k.group, [...(m.get(k.group) || []), k]), new Map());
    const el = h('select', { class: 'ctl', 'aria-label': `Kind for ${saysOf(o, i)}`, 'data-ab': `ol:${o.name}:kind`, onchange: () => now(() => { const hit = at(id); setBoxKind(S.project, screen(), hit.obj, hit.inst, el.value); }) },
      [...groups].map(([g, ks]) => h('optgroup', { label: g }, ks.map((k) => h('option', { value: k.id }, k.label)))));
    syncs.push(() => { const hit = at(id); if (hit) el.value = boxKind(hit.obj, hit.inst); });
    return h('label', { class: 'ol-f', 'data-f': 'kind' }, h('span', {}, 'Kind'), el);
  }
  // a box on a form that isn't saved yet: which column it could go in
  function offerCell(id) {
    const el = h('div', { class: 'ol-offer' }); let was = null;
    syncs.push(() => {
      const hit = at(id); if (!hit || !tabled() || S.locked || S.rf?.custom || !BOX_KINDS.includes(hit.obj.kind)) return;
      const match = matchFor(S.project, screen(), hit.obj, hit.inst), missed = missedBoxes(S.project, screen()).some(({ i }) => i.id === id), key = JSON.stringify([match, missed, saysOf(hit.obj, hit.inst)]);
      if (key === was) return;
      was = key; el.replaceChildren(...(match || missed ? [offer(hit.obj, hit.inst, match, hooks.commit, S.project, missed && !match?.add)] : []));
    });
    return el;
  }
  const fieldsFor = (o) => ownFields(o.kind).filter((f) => f.key !== 'savesTo' || tabled());
  function more(o, i, fields) {
    const id = i.id, one = h('div', { class: 'ol-more', 'data-ab': 'ol-more' }, h('p', { class: 'muted small' }, 'Its name in events is ', h('strong', {}, o.name), '.'), h('div', { class: 'ol-fields' }, fields.map((f) => control(f, id))),
      h('div', { class: 'btn-row' }, h('button', { class: 'btn', type: 'button', 'data-ab': 'ol-design', onclick: () => { S.designView = 'design'; S.selId = id; hooks.refresh(); } }, 'All of its settings, in Design'),
        h('button', { class: 'btn danger', type: 'button', 'data-ab': 'ol-delete', onclick: () => { const hit = at(id); if (hit) remove(screen(), hit.obj, hit.inst); } }, 'Delete')));
    return one;
  }
  const moreButton = (o, i) => h('button', { class: 'ol-open', type: 'button', 'data-ab': `ol-open:${lineName(i.id)}`, 'aria-expanded': String(open === i.id), 'aria-label': `More for ${saysOf(o, i)}`, title: 'More', onclick: () => { open = open === i.id ? null : i.id; if (S.selId !== i.id) hooks.select(i.id); draw(); } }, open === i.id ? '▴' : '▾');
  const wrap = ({ i, deep }, ...inside) => h('div', { class: 'ol-line' + (deep ? ' deep' : ''), 'data-id': i.id, style: deep ? `--deep:${Math.min(deep, 3)}` : null, onfocusin: () => { if (S.selId !== i.id) hooks.select(i.id); }, onclick: () => { if (S.selId !== i.id) hooks.select(i.id); } }, ...inside);

  function simple() {
    const first = (o) => (LABELLED.includes(o.kind) ? FIELDS.label : WORDED.includes(o.kind) ? FIELDS.words : null);
    return [h('div', { class: 'ol-row ol-top', 'aria-hidden': 'true' }, h('span', {}, 'Label or text'), h('span', {}, 'Kind'), h('span', {}, 'Must be filled in'), h('span', {})),
      ...lines().map((l) => {
        const { o, i } = l, f = first(o), here = ['label', 'words', 'takes', 'must', 'options'], sub = ['dropdown', 'ticklist'].includes(o.kind);
        return wrap(l, h('div', { class: 'ol-row' }, f ? control(f, i.id) : h('strong', { class: 'ol-name' }, lineName(i.id)), kindCell(o, i), suits(o.kind) ? control(FIELDS.must, i.id) : h('span', {}), moreButton(o, i)),
          sub ? h('div', { class: 'ol-sub' }, control(FIELDS.options, i.id)) : null, offerCell(i.id), open === i.id ? more(o, i, [...fieldsFor(o).filter((x) => !here.includes(x.key)), ...SHARED]) : null);
      })];
  }
  function everything() {
    const every = lines(), kinds = [...new Set(every.map((l) => l.o.kind))], fields = kind ? fieldsFor({ kind }) : SHARED, rows = shown();
    const chip = (k, label) => h('button', { type: 'button', class: 'st-pick', 'aria-pressed': String(kind === k), 'data-ab': 'ol-kind:' + (k || 'all'), onclick: () => { flush(); kind = k; open = null; draw(); pane.querySelector(`[data-ab="ol-kind:${k || 'all'}"]`)?.focus(); } }, label);
    const cells = (id) => fields.map((f) => (id === null && !f.all ? h('span', { class: 'ol-gap' }) : control(f, id)));
    return [h('div', { class: 'ol-chips', role: 'group', 'aria-label': 'Which objects' }, chip('', `All ${every.length}`), kinds.map((k) => chip(k, `${kindName(k)} ${every.filter((l) => l.o.kind === k).length}`))),
      fields.length ? null : h('p', { class: 'muted' }, `A ${kindName(kind)}’s own settings are in Design.`),
      h('div', { class: 'ol-table', style: `--cols: minmax(110px, 1.2fr) ${fields.map((f) => (f.type === 'tick' ? '72px' : f.type === 'colour' ? '56px' : f.type === 'num' ? 'minmax(64px, .7fr)' : 'minmax(90px, 1.2fr)')).join(' ')} 36px` },
        h('div', { class: 'ol-row ol-top', 'aria-hidden': 'true' }, h('span', {}, 'Name'), fields.map((f) => h('span', {}, f.label)), h('span', {})),
        rows.length > 1 && fields.some((f) => f.all) ? h('div', { class: 'ol-row ol-all' }, h('strong', { class: 'ol-name' }, `Change all ${rows.length}`), cells(null), h('span', { class: 'ol-gap' })) : null,
        rows.map((l) => wrap(l, h('div', { class: 'ol-row' }, h('strong', { class: 'ol-name' }, lineName(l.i.id), h('small', {}, kindName(l.o.kind))), cells(l.i.id), moreButton(l.o, l.i)), offerCell(l.i.id), open === l.i.id ? more(l.o, l.i, kind ? SHARED : fieldsFor(l.o)) : null)))];
  }

  // drawn again only when there's something different to draw; otherwise each control puts itself right
  const shape = () => JSON.stringify([screen().id, screen().name, full, kind, open, tabled(), S.project.variables.filter(isTable).map((v) => [v.name, v.table.fields.map((f) => f.name + !!f.computed)]), lines().map(({ o, i, deep }) => [i.id, o.name, o.kind, deep, !!i.source, canSet(screen(), o, i, 'x')])]);
  function draw() {
    if (kind && !lines().some((l) => l.o.kind === kind)) kind = '';
    if (open && !at(open)) open = null;
    const was = pane.contains(document.activeElement) ? document.activeElement : null, ab = was?.dataset.ab, spot = was && /^(text|)$/.test(was.type || '') ? was.selectionStart : null;
    syncs = []; drawn = shape();
    pane.replaceChildren(h('div', { class: 'ol-head' }, h('h3', {}, `On the ${screen().name} screen`), h('button', { class: 'btn', type: 'button', 'data-ab': 'ol-full', onclick: () => { flush(); full = !full; open = null; draw(); } }, full ? 'Fewer settings' : 'All settings')),
      ...(lines().length ? (full ? everything() : simple()) : [h('p', { class: 'muted' }, 'Nothing on this screen yet.')]).filter(Boolean),
      h('div', { class: 'btn-row' }, h('button', { class: 'btn primary', type: 'button', 'data-ab': 'ol-add', onclick: () => add(S.selId) }, '+ Add a box')));
    sync(true); mark();
    const back = ab && [...pane.querySelectorAll('[data-ab]')].find((e) => e.dataset.ab === ab);
    if (back) { back.focus({ preventScroll: true }); if (spot != null) try { back.setSelectionRange(spot, spot); } catch { /* not that kind of box */ } }
  }
  function mark() { for (const e of pane.querySelectorAll('.ol-line')) e.classList.toggle('on', e.dataset.id === S.selId); }

  return {
    pane,
    render() {
      const hide = viewNow() !== 'objects';
      if (hide) { if (!pane.hidden) { clearTimeout(timer); pending = null; drawn = ''; pane.replaceChildren(); syncs = []; } pane.hidden = true; return; }
      pane.hidden = false;
      if (shape() !== drawn) draw(); else { sync(); mark(); }
    },
    select() {
      if (pane.hidden) return;
      mark();
      if (!pane.contains(document.activeElement)) pane.querySelector('.ol-line.on')?.scrollIntoView({ block: 'nearest' });
    },
  };
}
