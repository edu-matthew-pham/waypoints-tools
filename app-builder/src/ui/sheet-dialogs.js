// Dialogs for the guided event editor: a chooser ("what kind of condition/action?") and a
// fill-in-the-blanks form for one condition or action. Native <dialog>: focus trap, Esc, backdrop.
import { h } from './dom.js';
import { blockLabel } from './web-page-settings.js';
import { CONDITIONS, ACTIONS, COMPARE_WORDS, objectFits } from '../core/catalog.js';
import { comparisonLabel, comparisonPick } from './comparison.js';
import { check, highlight, FUNCTION_HELP, OPERATOR_HELP, NOT_OFFERED, parse, evaluate, fmt, ExprError, fieldOf } from '../../../event-core/expr.js';
import { BEHAVIOURS } from '../core/behaviours.js';
import { COMPONENTS } from '../core/components.js';
import { ICONS, FALLBACK_ICON, kindLabel, iconOf } from './component-ui.js';
import { PURPOSES, BLOCK_PURPOSE } from '../core/block-purposes.js';
import { sectionIcon } from '../core/section-icons.js';
import { stepsFor } from '../core/function-steps.js';
import { drawEventText, copyText } from './event-text-view.js';

const CATEGORIES = ['Screen', 'Object', 'Keyboard', 'Variables', 'Lists', 'Tables', 'Functions', 'Music', 'Export', 'System'];
const EITHER = { '{visible}': 'Show or hide', '{enabled}': 'Enable or disable' }; // a menu says both choices
const plain = (label) => label.replace(/\{visible\}|\{enabled\}/g, (m) => EITHER[m]).replace(/\{\w+\}/g, '\u2026');

export function modal(title, body, foot) {
  const dlg = h('dialog', { class: 'es-dlg' });
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.append(
    h('div', { class: 'dlg-head' }, h('strong', {}, title), h('button', { class: 'icon', type: 'button', title: 'Close', 'data-ab': 'close', onclick: close }, '\u00d7')),
    h('div', { class: 'dlg-body' }, body));
  if (foot) dlg.append(h('div', { class: 'dlg-foot' }, foot));
  dlg.addEventListener('close', () => { if (!dlg._keep) dlg.remove(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  document.body.append(dlg);
  dlg.showModal();
  return { dlg, close };
}

// Two steps, like Construct: a grid of "what is it about?" (System, Keyboard, Variables, and each object on
// this screen), then a short list of just that thing's conditions or actions. Typing in search skips to one
// flat list. onPick(type, preset) gets the catalog id and any values already chosen (e.g. the object).
const GROUPS = [
  { id: 'Screen', label: 'Screen', icon: 'screen' },
  { id: 'System', label: 'System', icon: 'system' },
  { id: 'Keyboard', label: 'Keyboard', icon: 'keyboard' },
  { id: 'Variables', label: 'Variables', icon: 'variables' },
  { id: 'Lists', label: 'Lists', icon: 'list' },
  { id: 'Tables', label: 'Tables', icon: 'table' },
  { id: 'Functions', label: 'Functions', icon: 'function' },
  { id: 'Music', label: 'Music', icon: 'keys' }, // these two come with an extension
  { id: 'Export', label: 'Export', icon: 'export' },
];
const objParam = (e) => e.params.find((p) => p.type === 'object');
const fitsObject = (e, o) => { const p = objParam(e); return !!p && objectFits(o, p); };

// Purpose chips (issue log 19, 20 Dec 2026): beginners think by purpose ("show my journal"), while the grid groups by
// object, as Construct does and as the dot form reads (journal.show). So the grid stays as it is and a row of chips
// (All, then the guide's sections) dims the tiles and hides the blocks that aren't for that purpose, moving nothing.
// Chips appear only for purposes this menu can use, and only when the menu is big enough to need them (never at
// Level 1). The menu opens at All every time, so a forgotten filter never hides a block, and guided highlights
// always find their target.
export const PURPOSE_CHIPS_FROM = { blocks: 12, purposes: 3 };
export const purposeOf = (type) => BLOCK_PURPOSE[type] || null;

export function openChooser(sheet, kind, ev, depth, onPick) {
  const table = kind === 'cond' ? CONDITIONS : ACTIONS;
  const usable = Object.entries(table).filter(([type]) => sheet._can(kind, type));
  const body = h('div', { class: 'es-list' });
  let m;
  let purpose = null; // null = All
  let view = () => grid();
  const fits = ([type]) => !purpose || purposeOf(type) === purpose;

  const entryBtn = ([type, entry], why, label, preset) => h('button', {
    'data-ab': 'entry:' + type, class: 'es-entry' + (entry.trigger ? ' trig' : ''), type: 'button', disabled: !!why, title: why,
    onclick: () => { m.close(); onPick(type, preset); },
  }, entry.trigger ? '⚡ ' : '', label, why ? h('small', {}, why) : entry.help ? h('small', { class: 'help' }, entry.help) : null);

  // why an entry can't be used for this particular object (or '' if it can)
  const whyFor = (entry, o) => {
    const b = sheet._blocked(kind, { ...entry, params: entry.params.filter((p) => p.type !== 'object' && p.type !== 'instVar') }, ev, depth);
    if (b) return b;
    if (entry.params.some((p) => p.type === 'instVar') && !o.vars.length) return `Give ${o.name} a variable of its own first`;
    const msg = entry.params.find((p) => p.type === 'message');
    if (msg && !o[msg.list]?.length) return `List what ${o.name} ${msg.list === 'sends' ? 'sends' : 'listens for'} first (its Properties)`;
    return '';
  };

  function grid() {
    view = grid;
    title.textContent = kind === 'cond' ? 'Add a condition' : 'Add an action';
    // a tile keeps its place under a filter: dimmed when none of its blocks fit, with a count when some do
    const tile = (label, iconSvg, sub, list, open, abKey) => {
      const shown = list.filter(fits);
      const ic = h('span', { class: 'op-icon' }); ic.innerHTML = iconSvg;
      const off = purpose && !shown.length;
      return h('button', { class: 'op-tile small' + (off ? ' dim' : ''), type: 'button', 'data-ab': abKey, disabled: off,
        title: off ? 'Nothing here for ' + chipName() : null, onclick: () => open(shown) },
      ic, h('strong', {}, label), sub ? h('small', {}, sub) : null,
      purpose && shown.length ? h('span', { class: 'op-count', 'aria-label': shown.length + ' blocks' }, String(shown.length)) : null);
    };
    const general = GROUPS.map((g) => [g, usable.filter(([, e]) => e.category === g.id && !objParam(e))])
      .filter(([, list]) => list.length)
      .map(([g, list]) => tile(g.label, ICONS[g.icon] || FALLBACK_ICON, null, list,
        (shown) => listFor(g.label, shown.map((x) => entryBtn(x, sheet._blocked(kind, x[1], ev, depth), plain(x[1].label)))), 'group:' + g.id));
    const objs = sheet._scope.objects
      .map((o) => [o, usable.filter(([, e]) => fitsObject(e, o))])
      .filter(([, list]) => list.length)
      .map(([o, list]) => tile(o.name, iconOf(o, ICONS[o.kind] || FALLBACK_ICON), o.name === 'WebPage' && o.virtualPage ? 'The page it’s in' : o.kind === 'group' ? `Group (${o.members.length})` : kindLabel(o, COMPONENTS[o.kind]?.label), list,
        (shown) => listFor(o.name, shown.map((x) => {
          const p = objParam(x[1]);
          return entryBtn(x, whyFor(x[1], o), plain(blockLabel(x[1]).replace(`{${p.name}}`, o.name)), { [p.name]: o.name });
        })), 'group:object:' + o.name));
    body.replaceChildren(
      h('div', { class: 'op-grid small' }, general),
      objs.length ? h('div', { class: 'es-cat' }, sheet._where === 'screen' ? 'On this screen' : 'Objects (matched by name on each screen)') : null,
      objs.length ? h('div', { class: 'op-grid small' }, objs) : h('p', { class: 'muted' }, 'Add objects on the Design tab to see what they can do here.'));
    body.querySelector('.op-tile:not(:disabled)')?.focus();
  }

  function listFor(name, buttons) {
    title.textContent = name;
    body.replaceChildren(h('button', { class: 'mini back', type: 'button', 'data-ab': 'back', onclick: () => { search.value = ''; grid(); } }, '← Back'), ...buttons);
    body.querySelector('.es-entry:not(:disabled)')?.focus();
  }

  function flat(q) {
    view = () => flat(q);
    title.textContent = kind === 'cond' ? 'Add a condition' : 'Add an action';
    body.replaceChildren();
    for (const cat of CATEGORIES) {
      const hits = usable.filter((x) => x[1].category === cat && fits(x) && plain(x[1].label).toLowerCase().includes(q.toLowerCase()));
      if (!hits.length) continue;
      body.append(h('div', { class: 'es-cat' }, cat), ...hits.map((x) => entryBtn(x, sheet._blocked(kind, x[1], ev, depth), plain(x[1].label))));
    }
    if (!body.children.length) {
      body.append(h('p', { class: 'muted' }, purpose ? `Nothing in ${chipName()} matches. ` : 'Nothing matches.',
        purpose ? h('button', { class: 'mini', type: 'button', 'data-ab': 'purpose-all', onclick: () => choose(null) }, 'Search all blocks') : null));
    }
  }

  // the chips: only purposes this menu has, and only when the menu is big enough to need them
  const purposes = PURPOSES.filter((pp) => usable.some(([type]) => purposeOf(type) === pp.id));
  const chipName = () => PURPOSES.find((pp) => pp.id === purpose)?.short || 'All';
  const chips = usable.length >= PURPOSE_CHIPS_FROM.blocks && purposes.length >= PURPOSE_CHIPS_FROM.purposes
    ? h('div', { class: 'es-purpose', role: 'group', 'aria-label': 'Show blocks for' }) : null;
  function choose(id) {
    purpose = id;
    for (const b of chips?.children || []) b.setAttribute('aria-pressed', String(b.dataset.purpose === (id || '')));
    if (search.value.trim()) flat(search.value.trim()); else grid();
  }
  if (chips) {
    const chip = (id, label, iconHtml, tip) => {
      const b = h('button', { class: 'es-pchip', type: 'button', 'data-ab': 'purpose:' + (id || 'all'), 'data-purpose': id || '',
        'aria-pressed': String(!id), title: tip, onclick: () => choose(id) });
      if (iconHtml) { const ic = h('span', { class: 'es-pic' }); ic.innerHTML = iconHtml; b.append(ic); }
      b.append(label);
      return b;
    };
    chips.append(chip(null, 'All', '', 'Show every block'), ...purposes.map((pp) => chip(pp.id, pp.short, sectionIcon(pp.id, 16, ''), pp.title)));
  }

  const search = h('input', { class: 'ctl', type: 'search', 'data-ab': 'search', placeholder: kind === 'cond' ? 'Search conditions…' : 'Search actions…', 'aria-label': 'Search',
    oninput: () => (search.value.trim() ? flat(search.value.trim()) : grid()) });
  m = modal(kind === 'cond' ? 'Add a condition' : 'Add an action', [search, chips, body].filter(Boolean));
  const title = m.dlg.querySelector('.dlg-head strong');
  grid();
}

// Edit one condition/action as a sentence with blanks. `draft` is a copy; nothing changes
// until Done. onDone(draft), onDelete() (omit for a new item).
export function openItemDialog(sheet, { kind, entry, draft, isNew, onDone, onDelete, onChangeEntry }) {
  const sentence = h('div', { class: 'es-sentence' });
  const chips = h('div', { class: 'es-chips' });
  const helps = h('div', { class: 'es-helps' });
  const intro = h('p', { class: 'muted' });
  const not = kind === 'cond' && sheet._canNot(entry, draft) ? h('label', { class: 'es-not-tick' }, h('input', { type: 'checkbox', 'data-ab': 'param:not', checked: !!draft.not,
    onchange: (e) => { if (e.target.checked) draft.not = true; else delete draft.not; draw(); } }), h('span', {}, 'Not: run when this isn\u2019t true')) : null;
  const errs = h('div', { class: 'es-errs', 'aria-live': 'polite' });
  const exprs = [], names = []; // names: the box of Name a value
  let lastExpr = null;
  let dlgBody = null;

  const done = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'done' }, isNew ? 'Add' : 'Done');
  const validate = () => {
    const msgs = [];
    for (const input of names) { const msg = input._problem(); if (msg) msgs.push(msg); }
    for (const input of exprs) {
      const msg = input._problem();
      input.classList.toggle('bad', !!msg);
      if (msg) msgs.push(msg);
      showPreview(input, msg);
    }
    errs.replaceChildren(...msgs.map((t) => h('p', {}, '\u26a0 ' + t)));
    done.disabled = msgs.length > 0;
  };
  // "With starting values this gives: ..." under each valid box. A problem that only shows when the app
  // runs (like maths on text) is a warning: values may be different by then, so it doesn't block Done.
  function showPreview(input, msg) {
    const wrap = input.closest('.hl') || input;
    let line = wrap._preview;
    if (!line) { line = wrap._preview = h('p', { class: 'es-preview', 'aria-live': 'polite' }); (helps._last?.isConnected ? helps._last : helps).after(line); helps._last = line; }
    const start = sheet._exprScope.start;
    if (msg || !start || !input.value.trim() || /\b(Loop|Clicked)(Item|Index)\b|\.clicked(Item|Index)\b|\b(item|row|index)\b(?!\s*\()/.test(input.value) || runTimeOnly(input.value, sheet._exprScope)) { line.hidden = true; return; } // those only have values while the app runs
    line.hidden = false;
    try {
      const v = evaluate(parse(input.value), {
        random: () => 0,
        getVar: (n) => start.vars[n],
        getProp: (o, p) => (start.objects[o] ? start.objects[o][p] : o === 'Screen' ? '' : fieldOf(start.vars[o], p, o)),
        owns: (n) => n in start.vars || n in start.objects,
      });
      const uses = /random\(/.test(input.value) ? ' (random picks vary)' : '';
      line.className = 'es-preview';
      const field = input.dataset.ab?.startsWith('value:') ? input.dataset.ab.slice(6) + ': ' : '';
      line.replaceChildren(h('span', { class: 'muted' }, field + 'With starting values this gives: '),
        h('code', {}, typeof v === 'string' ? v || '(empty text)' : fmt(v)), h('span', { class: 'muted' }, uses));
    } catch (e) {
      if (!(e instanceof ExprError)) throw e;
      line.className = 'es-preview warn';
      line.replaceChildren('\u26a0 With starting values: ' + e.message);
    }
  }

  const ctx = {
    interactive: true,
    pickable: sheet._canPick && sheet._ui('pick'),
    changed: () => draw(),
    typed: () => {},
    onName: (input) => { names.push(input); input.addEventListener('input', validate); },
    onExpr: (input) => {
      exprs.push(input);
      input.addEventListener('input', validate);
      input.addEventListener('focus', () => { lastExpr = input; });
    },
    // close while the user clicks an object on the screen, then come back
    pick: (prm, apply) => {
      dlg._keep = true;
      dlg.close();
      const back = () => { dlg._keep = false; dlg.showModal(); draw(); };
      sheet.dispatchEvent(new CustomEvent('pickobject', { bubbles: true, detail: { kinds: prm.kinds, apply: (name) => { apply(name); back(); }, cancel: back } }));
    },
  };

  function draw() {
    exprs.length = names.length = 0;
    dlgBody?.querySelectorAll('.es-preview').forEach((x) => x.remove());
    sentence.replaceChildren();
    if (draft.not) sentence.append(h('span', { class: 'es-not on' }, 'not'));
    intro.textContent = kind !== 'cond' ? 'Do this when the event runs.' : draft.not ? 'The event runs when this is not true.' : 'This must be true for the event to run.';
    for (const part of blockLabel(entry).split(/(\{\w+\})/)) {
      const mt = part.match(/^\{(\w+)\}$/);
      if (!mt) { if (part) sentence.append(h('span', { class: 'lbl' }, part)); continue; }
      const prm = entry.params.find((p) => p.name === mt[1]);
      if (prm) sentence.append(sheet._control(prm, draft, entry, ctx));
    }
    exprs.forEach(colourBox);
    const exprParams = entry.params.filter((p) => p.type === 'expr' || p.type === 'fields' || p.type === 'args');
    helps.replaceChildren(...exprParams.flatMap((p) => (p.names ? p.names.map((n) => ({ name: n, help: p.helps[n], own: true })) : [p])).map((p) => h('p', { class: 'es-help' },
      p.own ? h('strong', {}, `${p.name} (you can leave it empty): `) : exprParams.length > 1 ? h('strong', {}, (p.name === 'left' ? 'First value' : p.name === 'right' ? 'Second value' : 'Value') + ': ') : null, p.help || '')));
    chips.replaceChildren();
    if (exprParams.length) {
      chips.append(h('button', { class: 'btn find-btn', type: 'button', 'data-ab': 'find-expressions', onclick: () => openExpressionBrowser(sheet, insert) }, '\ud83d\udd0d Find expressions'));
    }
    if (exprParams.length) {
      const sc = sheet._scope;
      const names = [
        ...(sheet._exprScope.params || []), // inside a function: its parameters, and the values it names
        ...sc.variables,
        ...sc.objects.flatMap((o) => [...(o.kind === 'input' ? [`${o.name}.${o.number ? 'value' : 'text'}`] : []), ...o.vars.map((v) => `${o.name}.${v}`)]),
      ];
      if (names.length) {
        chips.append(h('span', { class: 'muted' }, 'Names: '),
          ...names.map((n) => h('button', { class: 'chip', type: 'button', 'data-ab': 'name:' + n, title: `Insert ${n}`, onclick: () => insert(n) }, n)));
      }
    }
    if (exprParams.length && sheet._ui('choice')) {
      chips.append(h('button', { class: 'btn choice-btn', type: 'button', title: 'Use one value or another depending on a test',
        'data-ab': 'choose-two', onclick: () => openChoiceBuilder(sheet, (code) => { insert(code); }) }, '\u21c4 Choose between two values'));
    }
    validate();
  }
  function insert(text, back = 0) {
    const input = lastExpr && exprs.includes(lastExpr) ? lastExpr : exprs[exprs.length - 1];
    if (!input) return;
    const s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? s;
    input.setRangeText(text, s, e, 'end');
    if (back) input.setSelectionRange(input.selectionEnd - back, input.selectionEnd - back);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  }

  const cancel = h('button', { class: 'btn', type: 'button', 'data-ab': 'cancel', onclick: () => m.close() }, 'Cancel');
  const del = !isNew && onDelete ? h('button', { class: 'btn danger', type: 'button', 'data-ab': 'delete', onclick: () => { m.close(); onDelete(); } }, 'Delete') : null;
  // pick a different object or a different condition/action for this one, keeping what still fits (nothing changes
  // until Done in the next dialog)
  const swap = !isNew && onChangeEntry ? h('button', { class: 'btn', type: 'button', 'data-ab': 'change-entry', title: kind === 'cond' ? 'Choose another condition or object for this one' : 'Choose another action or object for this one',
    onclick: () => { m.close(); onChangeEntry(draft); } }, kind === 'cond' ? '\u21C4 Another condition\u2026' : '\u21C4 Another action\u2026') : null;
  done.addEventListener('click', () => { m.close(); onDone(draft); });

  const title = (isNew ? 'Add ' : 'Change ') + (kind === 'cond' ? (isNew ? 'a condition' : 'this condition') : (isNew ? 'an action' : 'this action'));
  const m = modal(title, [intro, sentence, not, helps, errs, chips],
    [del, swap, h('span', { class: 'spacer' }), cancel, done]);
  const dlg = m.dlg;
  dlgBody = dlg.querySelector('.dlg-body');
  draw();
  sentence.querySelector('select, input')?.focus();
}

// "Choose between two values": fill-in-the-blanks that writes if(test, yes, no) for the student.
// onInsert(code) is called with the finished text. Opens on top of the item dialog.
export function openChoiceBuilder(sheet, onInsert) {
  const sc = sheet._scope;
  const names = [
    ...sc.variables,
    ...sc.objects.flatMap((o) => [...(o.kind === 'input' ? [`${o.name}.${o.number ? 'value' : 'text'}`] : []), ...o.vars.map((v) => `${o.name}.${v}`)]),
  ];
  const errs = h('div', { class: 'es-errs', 'aria-live': 'polite' });
  const code = h('code', { class: 'cb-code' });
  const add = h('button', { class: 'btn primary', type: 'button', 'data-ab': 'done' }, 'Use this');
  const exprs = [];
  const box = (ph, label) => {
    const input = h('input', { class: 'ctl expr', type: 'text', placeholder: ph, 'aria-label': label, spellcheck: 'false', autocomplete: 'off', size: 14 });
    exprs.push(input);
    input.addEventListener('input', update);
    return input;
  };
  const left = names.length
    ? h('select', { class: 'ctl', 'aria-label': 'Compare this', onchange: () => update() }, names.map((n) => h('option', { value: n }, n)))
    : null;
  const op = h('select', { class: 'ctl', 'aria-label': 'Comparison', onchange: () => update() }, COMPARE_WORDS.map(([o, words]) => h('option', { value: o }, comparisonLabel(o, words))));
  op.value = '≥';
  const right = box('a value, e.g. 10', 'Compare with');
  const yes = box('e.g. "Goal reached!"', 'Use this value');
  const no = box('e.g. "Keep going"', 'Otherwise use');

  function update() {
    const text = left ? `if(${left.value} ${op.value} ${right.value.trim()}, ${yes.value.trim()}, ${no.value.trim()})` : '';
    code.textContent = text;
    const filled = exprs.every((i) => i.value.trim());
    const msgs = [];
    for (const i of exprs) {
      const msg = i.value.trim() ? check(i.value, sheet._exprScope) : null;
      i.classList.toggle('bad', !!msg);
      if (msg) msgs.push(msg);
    }
    if (left && filled && !msgs.length) { const whole = check(text, sheet._exprScope); if (whole) msgs.push(whole); }
    errs.replaceChildren(...msgs.map((t) => h('p', {}, '\u26a0 ' + t)));
    add.disabled = !left || !filled || msgs.length > 0;
  }

  const row = (...kids) => h('div', { class: 'cb-row' }, ...kids);
  const body = left
    ? [h('p', { class: 'muted' }, 'The value will depend on a test. Pick what to test, then what to use each way.'),
       row(h('span', { class: 'lbl' }, 'If'), left, comparisonPick(op, COMPARE_WORDS), right),
       row(h('span', { class: 'lbl' }, 'use'), yes),
       row(h('span', { class: 'lbl' }, 'otherwise use'), no),
       errs, h('div', { class: 'cb-preview' }, h('span', { class: 'muted' }, 'This writes: '), code)]
    : [h('p', { class: 'muted' }, 'Add a variable first (left side of the app), then you can choose between two values based on it.')];
  const cancel = h('button', { class: 'btn', type: 'button', 'data-ab': 'cancel', onclick: () => m.close() }, 'Cancel');
  add.addEventListener('click', () => { m.close(); onInsert(code.textContent); });
  const m = modal('Choose between two values', body, [h('span', { class: 'spacer' }), cancel, add]);
  update();
  (left || m.dlg.querySelector('button')).focus();
}

// A value that uses a parameter or one of the app's functions only has a value while the app runs (no preview).
function runTimeOnly(src, scope) {
  return highlight(src).some(([k, t]) => (k === 'name' && scope.params?.has(t.split('.')[0])) || (k === 'fn' && scope.functions?.has(t)));
}

// Colour an expression box as you type (like Construct): a coloured copy sits behind a see-through input.
function colourBox(input) {
  if (input.parentElement?.classList.contains('hl')) return;
  const mirror = h('span', { class: 'hl-mirror', 'aria-hidden': 'true' });
  const wrap = h('span', { class: 'hl' }, mirror);
  input.replaceWith(wrap);
  wrap.append(input);
  input.removeAttribute('size');
  const paint = () => {
    mirror.replaceChildren(...highlight(input.value).map(([k, t]) => h('span', { class: 'hl-' + k }, t)), '​');
    mirror.scrollLeft = input.scrollLeft;
  };
  input.addEventListener('input', paint);
  input.addEventListener('scroll', () => { mirror.scrollLeft = input.scrollLeft; });
  input.addEventListener('keyup', () => { mirror.scrollLeft = input.scrollLeft; });
  paint();
}

// What a function's steps need to know about the app: its lists' and tables' starting values, and the names already used
function stepsScope(sheet) {
  const { variables = [], lists = [], tables = [], objects = [], functions = [] } = sheet._scope;
  return { start: sheet._exprScope.start?.vars || {}, lists, tables, taken: [...variables, ...lists, ...tables, ...objects.map((o) => o.name), ...functions.map((f) => f.name)] };
}
// A ready-made function opened up: a function of your own that does the same job, to read or copy (as a behaviour's Show the events)
function showSteps(code, { vars, text, notes }) {
  const out = h('div', { class: 'beh-text', 'data-ab': 'function-steps', tabindex: '0', role: 'region', 'aria-label': 'Steps' });
  drawEventText(out, text);
  modal(`${code}: the steps`, h('div', {},
    h('p', { class: 'beh-say' }, `${code} is a shortcut. This function of your own does the same job, so you can see how it works.`),
    vars.length ? h('p', { class: 'beh-say' }, vars.length > 1 ? 'It needs these variables: ' : 'It needs a variable: ', ...vars.flatMap(([name, value], i) => [i ? ', ' : '', h('code', {}, `${name} = ${value}`)]), '.') : null,
    out,
    ...notes.map((n) => h('p', { class: 'muted beh-say' }, n))),
  [h('button', { class: 'btn', type: 'button', 'data-ab': 'copy-steps', onclick: async (e) => { e.target.textContent = await copyText(text) ? 'Copied' : 'Couldn’t copy'; } }, 'Copy')]);
}

// "Find expressions": everything you can use in a value, with a plain description and an example. Click to insert.
export function openExpressionBrowser(sheet, insert) {
  const sc = sheet._scope;
  const PROP_HELP = { text: 'its text', value: 'its number', on: 'true if switched on', min: 'its smallest value', max: 'its largest value', visible: 'true if showing', enabled: 'false if an event turned it off', x: 'distance from the left', y: 'distance from the top', width: 'its width', height: 'its height' };
  const own = sc.locals || [], params = [...(sheet._exprScope.params || [])].filter((n) => !own.includes(n));
  // the app's own functions that give a value back (Set return value)
  const ownFns = (sc.functions || []).filter((f) => f.gives);
  const sections = [
    ['Parameters of this function', params.map((v) => ({ code: v, desc: 'the value the call gave' }))],
    ['Named in this function', own.map((v) => ({ code: v, desc: 'just for these steps' }))],
    ['Variables', sc.variables.map((v) => ({ code: v, desc: 'whole-app variable' }))],
    ['Lists', (sc.lists || []).flatMap((l) => [{ code: `count(${l})`, desc: 'how many items' }, { code: `${l}[0]`, desc: 'the first item (0 is the first)' }, { code: `join(${l}, ", ")`, desc: 'all items as text' }])],
    ['Tables', (sc.tables || []).flatMap((t) => [{ code: `count(${t})`, desc: 'how many rows' },
      ...(sc.tableFields?.[t] || []).map((f) => ({ code: `${t}[0].${f}`, desc: `the ${f} of the first row (0 is the first)` })),
      ...(sc.tableFields?.[t] || []).map((f) => ({ code: `row.${f}`, desc: `the ${f} of this row (inside For each row)` })),
    ])],
    ['Inside loops', [{ code: 'item', desc: 'the item this time round (For each item in a list)' }, { code: 'row', desc: 'the row this time round (For each row in a table): row.title' }, { code: 'index', desc: 'its position, or which time round in Repeat (0, 1, 2 ...)' }]],
    ...sc.objects.map((o) => [o.name + ' (' + kindLabel(o, COMPONENTS[o.kind]?.label || o.kind) + ')', [
      ...['text', ...(COMPONENTS[o.kind]?.exposes || [])].filter((p, i, a) => a.indexOf(p) === i).map((p) => ({ code: `${o.name}.${p}`, desc: PROP_HELP[p] })),
      ...(o.saves ? [{ code: `${o.name}.changed`, desc: 'true if it’s different from the row that was opened' }] : []),
      ...(o.behaviours || []).flatMap((id) => BEHAVIOURS[id].gives.map((g) => ({ code: `${o.name}.${BEHAVIOURS[id].name}.${g}`, desc: { enabled: 'false if an event switched the behaviour off', blanksLeft: 'how many blanks are still to be filled in', secondsRemaining: 'how many seconds are left', chosen: 'true if it’s the chosen one', flipped: 'true if it’s showing the back', back: 'the words on the back', column: 'the column of its square: the first is 0, and off the grid is -1', row: 'the row of its square: the first is 0, and off the grid is -1' }[g] }))),
      ...(o.kind === 'list' || o.kind === 'table' ? [
        { code: `${o.name}.clickedItem`, desc: `the ${o.kind === 'table' ? 'row' : 'item'} clicked (in "An item in ${o.name} is clicked")` },
        { code: `${o.name}.clickedIndex`, desc: 'its position (the first is 0)' },
      ] : []),
      ...o.vars.map((v) => ({ code: `${o.name}.${v}`, desc: 'its own variable' })),
      ...['visible', 'x', 'y', 'width', 'height'].map((p) => ({ code: `${o.name}.${p}`, desc: PROP_HELP[p], extra: true })),
    ]]),
    ...(sc.codes || []).map((c) => [c + ' (Code)', [{ code: `${c}.result`, desc: 'its answer, once it has finished' }, { code: `${c}.problem`, desc: 'what went wrong, if it failed' }, { code: `${c}.printed`, desc: 'what it printed' }]]),
    ['Joining and maths', OPERATOR_HELP.map(([op, desc, ex]) => ({ code: op.split(/\s+/)[0], label: op, desc, ex }))],
    ['Your functions', ownFns.map((f) => ({ code: `${f.name}()`, label: `${f.name}(${f.params.join(', ')})`, desc: 'the value it gives back (Set return value)', fn: true }))],
    ['Functions', Object.entries(FUNCTION_HELP).filter(([name]) => !NOT_OFFERED.has(name)).map(([name, [sig, desc, ex]]) => ({ code: sig.replace(/\(.*\)/, '()'), label: sig, desc, ex, fn: true, steps: stepsFor(name, stepsScope(sheet)) }))],
  ];
  const body = h('div', { class: 'xb' });
  let m;
  const draw = (q = '') => {
    body.replaceChildren();
    const ql = q.toLowerCase();
    for (const [title, items] of sections) {
      const hits = items.filter((it) => !ql ? !it.extra : (it.label || it.code).toLowerCase().includes(ql) || (it.desc || '').toLowerCase().includes(ql));
      if (!hits.length) continue;
      body.append(h('div', { class: 'es-cat' }, title), ...hits.flatMap((it) => [h('button', { 'data-ab': 'expr:' + it.code, class: 'xb-item', type: 'button', title: 'Insert ' + it.code,
        onclick: () => {
          m.close();
          // functions go in with the cursor between the brackets
          insert(it.code, it.fn ? 1 : 0);
        } },
        h('code', {}, it.label || it.code), h('span', { class: 'xb-desc' }, it.desc || ''), it.ex ? h('small', {}, 'e.g. ' + it.ex) : null),
        it.steps ? h('button', { class: 'btn xb-steps', type: 'button', 'data-ab': 'show-steps:' + it.code, 'aria-label': `Show the steps for ${it.code}`, onclick: () => showSteps(it.code, it.steps) }, 'Show the steps') : null].filter(Boolean)));
    }
    if (!body.children.length) body.append(h('p', { class: 'muted' }, 'Nothing matches.'));
  };
  const search = h('input', { class: 'ctl', type: 'search', 'data-ab': 'search', placeholder: 'Search, e.g. round, text, join…', 'aria-label': 'Search expressions', oninput: () => draw(search.value.trim()) });
  m = modal('Find expressions', [h('p', { class: 'muted' }, 'Click one to put it in the value box. Position and size are found by searching (e.g. "x").'), search, body]);
  draw();
  search.focus();
}
