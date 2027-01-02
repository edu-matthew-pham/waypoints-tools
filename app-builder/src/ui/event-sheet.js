// <event-sheet>: the reusable event editor / viewer.
//
//   const el = document.createElement('event-sheet');
//   el.setData({ events, scope, exprScope, mode, canPick, features, where, sequence, notes });
//       mode: 'guided'   clean read view; click a condition/action to edit it in a dialog (beginners)
//             'edit'     quick edit: dropdowns and boxes inline (confident users)
//             'readonly' static (lesson pages, Run tab)
//       features: resolved feature list (edu/features.js), or null for everything
//       where: 'screen' | 'all' | 'function' (a function's body: no triggers; Set return value is offered)
//       sequence: show a function as one list of actions ("When called, do ..."), with no conditions or sub-events
//       notes: extra warnings [{ id, message }] shown on events (e.g. a function using an object a calling screen lacks)
//   el.addEventListener('sheetchange', ...)   // the events array was edited in place
//   el.addEventListener('pickobject', e => e.detail.apply(name) / e.detail.cancel())
//        // the host lets the user click an object on screen; only offered when canPick is true
//   el.flash(eventId)                          // highlight a row (tracing a running app)
//   el.falseAt(eventId, index)                 // mark a condition that was false just now
//
// It only knows the catalog and plain JSON. Nothing here depends on the stage or runtime,
// so the same element can sit in a lesson page or in the editor.
import { objectFits, canBeNot, defaultParams, tablesFor, variablesFor, columnsFor, validateSheet, entryFor, CATALOG, CONDITIONS, KEYS, SORT_DIRS, FILTER_OPS, COMPARE_WORDS } from '../core/catalog.js';
import { check } from '../../../event-core/expr.js';
import { newEvent } from '../core/project.js';
import { BEHAVIOURS } from '../core/behaviours.js';
import { allEvents, NAME_IT, RETURN, underOnce } from '../../../event-core/events.js';
import { positionChecks, clearPositionChecks } from '../core/count-from-0.js';
import { COMPONENTS } from '../core/components.js';
import { canUse } from '../edu/features.js';
import { h } from './dom.js';
import { blockCells } from '../core/block-cells.js';
import { localNames } from '../../../event-core/functions.js';
import { highlight } from '../../../event-core/expr.js';
import { localNameProblem, localNotes, renameLocal } from '../core/rename.js';
import { comparison, comparisonLabel, comparisonPick } from './comparison.js';
import { elseChain, noElse } from '../core/else-chain.js';
import { modal, openChooser, openItemDialog } from './sheet-dialogs.js';
import { openMenu } from './menu.js';
import { targetIcon } from './target-icon.js';
import { alwaysHint, nestHint, printHint } from '../core/sheet-hints.js';

// Does the event start with a trigger or a loop? The conditions after it are the ones ALL or ANY is about
const leads = (ev) => { const first = CONDITIONS[ev.conds?.[0]?.type]; return !!(first?.trigger || first?.loop); };

// The ids from the top of a sheet down to an event, or null if it isn't there
const pathTo = (events, id) => {
  for (const ev of events || []) {
    if (ev.id === id) return [id];
    const inside = pathTo(ev.children, id);
    if (inside) return [ev.id, ...inside];
  }
  return null;
};

// the choices, and the one it has now even if it couldn't be picked again (a variable that's now computed): it's marked as a problem
const keep = (names, now, all) => (now && !names.includes(now) && all?.includes(now) ? [...names, now] : names);

export class EventSheet extends HTMLElement {
  constructor() {
    super();
    this._events = [];
    this._scope = { objects: [], variables: [], screens: [] };
    this._exprScope = { vars: new Set(), objects: new Map() };
    this._mode = 'edit';
    this._canPick = false;
    this._features = null;
    this._where = 'screen';
    this._sequence = false;
    this._outline = false;
    this._sel = null;
    this._timers = new Map();
  }

  setData({ events, scope, exprScope, mode = 'edit', canPick = false, features = null, where = 'screen', sequence = false, notes = [], drawn = [] }) {
    this._drawn = drawn; // the screen's own objects, for what a printed Container leaves out
    this._notes = notes;
    this._where = where;
    this._sequence = sequence;
    if (this._events !== events) {
      this._outline = false;
      // the chosen event has gone (Undo took back the sub-event just added): choose the event it was in, so the next
      // move still has one to work on, and a guided tutorial still has something to point at
      if (this._sel && !pathTo(events, this._sel)) this._sel = pathTo(this._events, this._sel)?.reverse().find((id) => pathTo(events, id)) ?? null;
    }
    this._events = events;
    this._scope = scope;
    this._exprScope = exprScope;
    this._mode = mode;
    this._canPick = canPick;
    this._features = features;
    this.render();
  }
  get events() { return this._events; }
  get edit() { return this._mode === 'edit'; }
  get guided() { return this._mode === 'guided'; }
  connectedCallback() { this.render(); }

  _ui(flag) { return this._features ? !!this._features[flag] : true; }
  _can(kind, type) {
    if (['setReturn', 'nameValue'].includes(type) && this._where !== 'function') return false;
    if (type === 'callFunction' && !this._ui('functions')) return false;
    return canUse(this._features, kind, type);
  }

  render() { this.replaceChildren(this._build()); }
  _changed() { this.render(); this._emit(); }
  _emit() { this.dispatchEvent(new CustomEvent('sheetchange', { bubbles: true })); }
  _select(id, focus) {
    this._sel = id;
    this.render();
    if (focus) this.querySelector(`.ev[data-id="${CSS.escape(id)}"]`)?.focus();
  }

  flash(id) {
    const el = this.querySelector(`.ev[data-id="${CSS.escape(id)}"]`);
    if (!el) return;
    el.classList.add('ran');
    clearTimeout(this._timers.get(id));
    this._timers.set(id, setTimeout(() => el.classList.remove('ran'), 450));
  }

  // A condition that was false when its event was checked (the running app): marked for a moment, so "why didn't my
  // event run?" has an answer on the sheet. index: its place in the event's conditions.
  falseAt(id, index) {
    const ev = this.querySelector(`.ev[data-id="${CSS.escape(id)}"]`);
    const el = ev?.querySelector('.ev-conds')?.querySelectorAll(':scope > .item.cond')[index];
    if (!el) return;
    el.classList.add('false');
    if (!el.dataset.title) el.dataset.title = el.title || '';
    el.title = 'False just now, so this event\u2019s actions didn\u2019t run.';
    const key = id + '#' + index;
    clearTimeout(this._timers.get(key));
    this._timers.set(key, setTimeout(() => { el.classList.remove('false'); el.title = el.dataset.title; }, 4000));
  }

  // ---------- building ----------
  // The values this function names, read again from its blocks before each drawing: they come and go as it's edited
  _ownNames() {
    if (this._where !== 'function' || !this._scope.locals) return [];
    const { vars, params } = this._exprScope, now = localNames({ events: this._events });
    for (const n of this._scope.locals) if (!this._scope.params.includes(n) && !this._scope.variables.includes(n)) { vars.delete(n); params.delete(n); }
    for (const n of now) { vars.add(n); params.add(n); }
    this._scope.locals = [...now];
    return localNotes(this._scope, this._events);
  }
  // a value just for these steps, by its first line: only that one says so in words
  _firstNaming(item) { for (const ev of allEvents(this._events)) for (const a of ev.actions || []) if (a.type === NAME_IT && a.name === item.name) return a === item; return true; }

  _build() {
    const issues = new Map();
    for (const i of [...this._ownNames(), ...validateSheet(this._events, 0, [], false, this._where === 'function'), ...(this._notes || [])]) issues.set(i.id, [...(issues.get(i.id) || []), i.message]);
    const root = h('div', { class: 'es' + (this.guided ? ' guided' : this.edit ? '' : ' ro') });
    const editable = this.edit || this.guided;
    const hasComments = this._events.some((row) => row.comment != null);
    if (editable && hasComments) {
      root.append(h('button', {
        class: 'seg es-outline', type: 'button', 'data-ab': 'comments-only', 'aria-pressed': String(this._outline),
        onclick: () => { this._outline = !this._outline; this.render(); this.querySelector('[data-ab="comments-only"]')?.focus(); },
      }, 'Comments only'));
      if (this._outline) { root.append(...this._outlineRows(issues)); return root; }
    }
    if (this._sequence) {
      root.append(this._sequenceRow(issues));
      if (editable) root.append(this._addCommentButton());
      return root;
    }
    if (!this._events.length) {
      root.append(h('p', { class: 'es-empty' }, this._where === 'function' ? 'Nothing in this function yet.' : this.edit || this.guided ? 'No events on this screen yet. An event says: when this happens, do that.' : 'No events on this screen.'));
    }
    root.append(...this._rows(this._events, 0, issues));
    if (this.edit || this.guided) {
      root.append(h('button', { class: 'btn es-addev', type: 'button', onclick: () => {
        const ev = newEvent();
        this._events.push(ev);
        this._sel = ev.id;
        this._changed();
      }, 'data-ab': 'add-event' }, '+ Add event'), this._addCommentButton());
    }
    return root;
  }

  _addCommentButton() {
    return h('button', { class: 'btn es-addev', type: 'button', 'data-ab': 'add-comment',
      onclick: () => this._editComment() }, '+ Add comment');
  }

  _editComment(row) {
    const input = h('input', { class: 'ctl', type: 'text', required: true, value: row?.comment ?? '', 'aria-label': 'Comment', 'data-ab': 'comment-text' });
    const save = h('button', { class: 'btn primary', type: 'submit', 'data-ab': 'save-comment' }, 'Save comment');
    const form = h('form', { onsubmit: (e) => {
      e.preventDefault();
      const comment = input.value.trim();
      if (!comment) { input.focus(); return; }
      if (row) row.comment = comment;
      else {
        const added = newEvent({ comment });
        if (this._sequence) this._events.unshift(added);
        else this._events.push(added);
        this._sequence = false;
      }
      close();
      this._changed();
    } }, h('label', {}, 'What is this part of the sheet for?', input), save);
    const { close } = modal(row ? 'Edit comment' : 'Add comment', form);
    input.focus();
  }

  _commentRow(list, i, row) {
    const editable = this.edit || this.guided;
    const el = h('div', { class: 'es-comment', 'data-ab': 'comment', 'data-id': row.id },
      h('span', {}, row.comment),
      editable ? h('div', { class: 'ev-tools' },
        h('button', { class: 'mini', type: 'button', onclick: () => this._editComment(row) }, 'Edit'),
        h('button', { class: 'icon', type: 'button', 'aria-label': 'Move comment up', disabled: i === 0,
          onclick: () => this._moveBy(list, i, -1) }, '↑'),
        h('button', { class: 'icon', type: 'button', 'aria-label': 'Move comment down', disabled: i === list.length - 1,
          onclick: () => this._moveBy(list, i, 1) }, '↓'),
        h('button', { class: 'icon danger', type: 'button', 'aria-label': 'Delete comment',
          onclick: () => { list.splice(i, 1); this._changed(); } }, '×'),
      ) : null);
    this._chain(el, list, i);
    return el;
  }

  _outlineRows(issues) {
    const groups = [];
    let group = { title: 'Events before the first comment', indexes: [] };
    for (const [i, row] of this._events.entries()) {
      if (row.comment != null) {
        if (group.indexes.length || group.isComment) groups.push(group);
        group = { title: row.comment, indexes: [], isComment: true };
      } else group.indexes.push(i);
    }
    groups.push(group);
    return groups.map(({ title, indexes }) => indexes.length
      ? h('details', { class: 'es-comment-section' }, h('summary', { class: 'es-comment' }, title),
          ...indexes.map((i) => this._row(this._events, i, 0, issues)))
      : h('div', { class: 'es-comment' }, title));
  }

  // A function shown as a plain list of actions: "When called, do this, then this". Its one event has no conditions.
  _sequenceRow(issues) {
    if (!this._events.length) this._events.push(newEvent());
    const ev = this._events[0];
    const msgs = issues.get(ev.id);
    const acts = h('div', { class: 'ev-acts' });
    ev.actions.forEach((a, ai) => acts.append(this._item('act', ev, ev.actions, a, ai)));
    if (this.edit || this.guided) acts.append(this._addBtn('act', ev, 0));
    else if (!ev.actions.length) acts.append(h('span', { class: 'muted' }, '(no actions yet)'));
    const row = h('div', { class: 'ev seq' + (msgs ? ' bad' : ''), 'data-id': ev.id, 'data-ab': 'event' },
      h('div', { class: 'ev-main' }, h('div', { class: 'ev-conds' }, h('div', { class: 'badge when-called', title: 'A function runs when an event calls it' }, 'When called')), acts));
    if (msgs) row.append(h('div', { class: 'ev-warn' }, '⚠ ' + msgs.join(' ')));
    this._positionNote(row, ev);
    return row;
  }

  // Apps made when positions started at 1 (core/count-from-0.js): an amber note on an event with a block to check,
  // until the student says it's right
  _positionNote(row, ev) {
    if (!positionChecks(ev).length) return;
    row.append(h('div', { class: 'ev-note', 'data-ab': 'position-check' },
      h('span', {}, '⚑ This app was made when positions started at 1. Now the first is 0 (index and clickedIndex too): check the marked block' + (positionChecks(ev).length > 1 ? 's' : '') + '.'),
      this.edit || this.guided ? h('button', { class: 'mini', type: 'button', 'data-ab': 'position-checked', onclick: () => { clearPositionChecks(ev); this._changed(); } }, 'It’s right') : null));
  }

  _addBtn(kind, ev, depth) {
    return h('button', { class: 'mini', type: 'button', 'data-ab': kind === 'cond' ? 'add-condition' : 'add-action', onclick: () => this._add(kind, ev, depth) }, kind === 'cond' ? '+ Condition' : '+ Action');
  }

  _rows(list, depth, issues) {
    return list.map((_ev, i) => this._row(list, i, depth, issues));
  }

  _row(list, i, depth, issues) {
    const ev = list[i];
    if (ev.comment != null) return this._commentRow(list, i, ev);
    const msgs = issues.get(ev.id);
    const sel = this.guided && this._sel === ev.id;
    const row = h('div', {
      class: 'ev' + (ev.else ? ' else' : '') + (msgs ? ' bad' : '') + (sel ? ' sel' : ''),
      'data-id': ev.id, 'data-ab': 'event', tabindex: this.guided ? '0' : null,
    });
    if (this.guided) {
      row.addEventListener('click', (e) => { if (e.target.closest('.ev') === row && !e.target.closest('button')) this._select(ev.id); });
      row.addEventListener('keydown', (e) => { if (e.target === row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this._select(ev.id, true); } });
    }
    const showAdd = this.edit || this.guided;

    const conds = h('div', { class: 'ev-conds' });
    ev.conds.forEach((c, ci) => {
      const swap = this._canSwap(ev), own = leads(ev) ? 1 : 0; // own: where the conditions that are joined start
      if (swap && ci === own) conds.append(this._allOrAny(ev, own));
      const word = ci === 0 || CONDITIONS[c.type]?.once ? '' : ci > own ? (ev.or ? 'or' : 'and') : swap ? '' : CONDITIONS[ev.conds[0].type]?.trigger ? 'and' : own ? 'where' : '';
      if (word) conds.append(h('span', { class: 'es-word' }, word));
      const item = this._item('cond', ev, ev.conds, c, ci);
      if (word || (swap && ci >= own)) item.classList.add('joined');
      conds.append(item);
    });
    if (showAdd) conds.append(this._addBtn('cond', ev, depth));
    else if (!ev.conds.length && !ev.else) conds.append(h('span', { class: 'muted' }, '(always)'));

    const acts = h('div', { class: 'ev-acts' });
    ev.actions.forEach((a, ai) => acts.append(this._item('act', ev, ev.actions, a, ai)));
    if (showAdd) acts.append(this._addBtn('act', ev, depth));
    else if (!ev.actions.length && this.guided && !ev.children.length) acts.append(h('span', { class: 'muted' }, '(no actions yet)'));

    const main = h('div', { class: 'ev-main' }, conds, acts);
    if (this.edit) main.append(this._tools(list, i, ev));
    else if (this.guided) main.append(h('div', { class: 'ev-tools' },
      h('button', { class: 'icon', type: 'button', title: 'More', 'data-ab': 'event-menu', 'aria-label': 'More actions for this event', 'aria-haspopup': 'menu',
        onclick: (e) => {
          let btn = e.currentTarget;
          if (!sel) {
            this._select(ev.id);
            btn = this.querySelector(`.ev[data-id="${CSS.escape(ev.id)}"] > .ev-main [data-ab='event-menu']`);
          }
          this._eventMenu(btn, list, i, ev);
        } }, '⋯')));
    row.append(main);
    if (msgs) row.append(h('div', { class: 'ev-warn' }, '⚠ ' + msgs.join(' ')));
    this._positionNote(row, ev);
    if (showAdd) for (const tip of [alwaysHint(ev, depth, this._where, this._scope.screens), nestHint(list, i, depth), printHint(ev, this._drawn)]) {
      if (tip) row.append(h('div', { class: 'ev-tip', 'data-ab': 'hint' }, h('span', { 'aria-hidden': 'true' }, '💡 '), tip));
    }
    this._chain(row, list, i);
    if (ev.children.length) row.append(h('div', { class: 'ev-children' }, ...this._rows(ev.children, depth + 1, issues)));
    return row;
  }

  // An event and its Elses read as one decision: a line down the side, and If, Else if or Else on it, level with that
  // event's first condition. If shows only when there's an Else after it. An Else with nothing to follow has no line.
  _chain(row, list, i) {
    const ev = list[i], chain = elseChain(list, i, this._outline);
    if (!chain.length && !ev.else) return;
    if (chain.length) {
      row.classList.add('chain');
      if (i === chain[0]) row.classList.add('first');
      if (i === chain[chain.length - 1]) row.classList.add('last');
      row.prepend(h('span', { class: 'chain-line', 'aria-hidden': 'true' }));
    } else row.classList.add('chain', 'loose');
    if (ev.comment != null) return;
    const checks = ev.conds.some((c) => canBeNot(CONDITIONS[c.type]));
    row.prepend(h('span', { class: 'chain-label', 'data-ab': 'chain-label' }, !ev.else ? 'If' : checks ? 'Else if' : 'Else'));
  }

  // An event's conditions are joined all one way, so one menu above them says which: ALL of these, or ANY of these. The
  // word and / or is beside each condition, not in the gap, where it would look as if the two could be mixed. A loop's own
  // conditions come after where, as in event text. A trigger's come after and:
  // it always has to happen, and the menu is only about the ones below it. There's no menu where or can't go, such as with
  // Trigger once.
  _allOrAny(ev, own) {
    const words = { all: 'ALL of these', any: 'ANY of these' }, now = ev.or ? 'any' : 'all';
    const where = own ? h('span', { class: 'lbl' }, CONDITIONS[ev.conds[0].type].trigger ? 'and ' : 'where ') : null;
    if (!this.edit && !this.guided) return h('div', { class: 'es-all' }, where, h('strong', {}, words[now]));
    const sel = h('select', { class: 'ctl', 'data-ab': 'all-or-any', 'aria-label': 'How many of these conditions have to be true' },
      Object.entries(words).map(([v, label]) => h('option', { value: v, selected: v === now }, label)));
    sel.addEventListener('click', (e) => e.stopPropagation()); // selecting the event would redraw it and shut the menu
    sel.addEventListener('change', () => { this._swapAndOr(ev); this.querySelector(`.ev[data-id="${CSS.escape(ev.id)}"] [data-ab="all-or-any"]`)?.focus(); });
    return h('div', { class: 'es-all' }, where, sel);
  }
  _canSwap(ev) {
    const conds = ev.conds || [], own = leads(ev) ? 1 : 0;
    return conds.length > own && (ev.or || (conds.length >= own + 2 && !conds.some((c, ci) => CONDITIONS[c.type]?.once || (ci > 0 && (CONDITIONS[c.type]?.trigger || CONDITIONS[c.type]?.loop)))));
  }
  _swapAndOr(ev) { if (ev.or) delete ev.or; else ev.or = true; this._changed(); }

  _moveBy(list, i, d) {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    this._changed();
  }
  _addSub(ev) { const sub = newEvent(); ev.children.push(sub); this._sel = sub.id; this._changed(); }
  // an Else, then its condition straight away. Without one it stays a plain Else
  _addElseIf(list, i) { this._addElse(list, i); const el = list[i + 1]; this._add('cond', el, this._depthOf(el)); }
  _addElse(list, i) { const el = newEvent({ else: true }); list.splice(i + 1, 0, el); this._sel = el.id; this._changed(); }

  // quick-edit toolbar
  _tools(list, i, ev) {
    return h('div', { class: 'ev-tools' },
      h('button', { class: 'icon', type: 'button', title: 'Move up', disabled: i === 0, onclick: () => this._moveBy(list, i, -1) }, '↑'),
      h('button', { class: 'icon', type: 'button', title: 'Move down', disabled: i === list.length - 1, onclick: () => this._moveBy(list, i, 1) }, '↓'),
      this._ui('sub') ? h('button', { class: 'icon', type: 'button', title: 'Add a sub-event inside this event', onclick: () => this._addSub(ev) }, '↳') : null,
      this._ui('else') ? h('button', { class: 'icon', type: 'button', title: noElse(list, i) || 'Add an Else event below', disabled: !!noElse(list, i), onclick: () => this._addElse(list, i) }, 'Else') : null,
      h('button', { class: 'icon danger', type: 'button', title: 'Delete this event', onclick: () => { list.splice(i, 1); this._changed(); } }, '×'),
    );
  }

  // guided "..." menu, opened from the button
  _eventMenu(btn, list, i, ev, at) {
    const r = btn?.getBoundingClientRect();
    const canOr = this._canSwap(ev);
    openMenu({
      x: at ? at.x : r.right - 200, y: at ? at.y : r.bottom + 4, returnFocus: btn,
      items: [
        { label: 'Move up', fn: () => this._moveBy(list, i, -1), disabled: i === 0 },
        { label: 'Move down', fn: () => this._moveBy(list, i, 1), disabled: i === list.length - 1 },
        canOr ? { label: ev.or ? 'Match all conditions (AND)' : 'Match any condition (OR)', fn: () => this._swapAndOr(ev) } : null,
        this._ui('sub') ? { label: 'Add a sub-event', fn: () => this._addSub(ev) } : null,
        this._ui('else') ? { label: 'Add an Else below', disabled: !!noElse(list, i), title: noElse(list, i), fn: () => this._addElse(list, i) } : null,
        this._ui('else') ? { label: 'Add an Else if below', disabled: !!noElse(list, i), title: noElse(list, i), fn: () => this._addElseIf(list, i) } : null,
        { label: 'Delete this event', danger: true, fn: () => { list.splice(i, 1); this._sel = null; this._changed(); } },
      ],
    });
  }

  // ---------- items (one condition or action) ----------
  // Two cells, as Construct does (core/block-cells.js): the name of what it's about, then what happens to it.
  _item(kind, ev, list, item, idx) {
    const entry = entryFor(kind, item.type);
    const guided = this.guided;
    const el = h(guided ? 'button' : 'div', { 'data-ab': 'item:' + item.type, 'data-ab-target': item.target ?? null, class: 'item ' + kind + (entry?.trigger ? ' trig' : '') + (guided ? ' guided' : '') + (item.positionCheck ? ' pos-check' : ''), type: guided ? 'button' : null });
    if (!entry) {
      el.classList.add('bad');
      el.append(h('span', {}, `Unknown ${kind === 'cond' ? 'condition' : 'action'}: ${item.type}`));
    } else {
      el.classList.add('cells');
      const [name, words] = blockCells(item.type, entry);
      const doCell = h('span', { class: 'it-do' });
      if (kind === 'cond' && this.edit && this._canNot(entry, item)) {
        doCell.append(h('button', { class: 'es-not', type: 'button', 'data-ab': 'param:not', 'aria-pressed': String(!!item.not), title: 'Run when this is not true',
          onclick: () => { if (item.not) delete item.not; else item.not = true; this._changed(); } }, 'not'), ' ');
      } else if (kind === 'cond' && item.not) doCell.append(h('span', { class: 'es-not on' }, 'not'), ' ');
      if (entry.trigger) doCell.append(h('span', { class: 'bolt', title: 'Trigger: runs the moment this happens' }, '⚡'), ' ');
      const on = this._fill(h('span', { class: 'it-on' }), name, entry, item), pic = targetIcon(name, entry, item, this._scope);
      if (pic) on.replaceChildren(pic, h('span', { class: 'it-name' }, [...on.childNodes], item.type === NAME_IT && this._firstNaming(item) ? h('small', { class: 'own-note' }, 'Just for these steps') : null));
      if (item.type === NAME_IT) el.classList.add('own');
      el.append(on, ' ', this._fill(doCell, words, entry, item));
    }
    if (guided && entry) {
      el.title = 'Click to change';
      el.addEventListener('click', (e) => { e.stopPropagation(); this._editItem(kind, ev, list, idx, entry); });
    }
    if (this.edit) el.append(h('button', { class: 'x', type: 'button', title: 'Remove', onclick: () => { list.splice(idx, 1); this._changed(); } }, '×'));
    return el;
  }

  // Put a cell's words in it, with a control (or the value) for each {param}
  _fill(cell, label, entry, item) {
    for (const part of label.split(/(\{\w+\})/)) {
      const m = part.match(/^\{(\w+)\}$/);
      if (!m) { if (part) cell.append(h('span', { class: 'lbl' }, part)); continue; }
      const prm = entry.params.find((p) => p.name === m[1]);
      cell.append(prm ? this._control(prm, item, entry) : h('span', {}, part));
    }
    return cell;
  }

  _editItem(kind, ev, list, idx, entry, draft = structuredClone(list[idx])) {
    if (this._sel !== ev.id) { this._sel = ev.id; this.render(); } // changing a condition or action selects its event too
    openItemDialog(this, {
      kind, entry, draft, isNew: false,
      onDone: (d) => { list[idx] = d; this._changed(); },
      onDelete: () => { list.splice(idx, 1); this._changed(); },
      // Change to… (8 Dec 2026, Matthew: Construct lets you go back and pick another object or action; here it was
      // delete and add again): the chooser again, then this item becomes the new one, keeping values that still fit
      onChangeEntry: (old) => openChooser(this, kind, ev, this._depthOf(ev), (type, preset = {}) => {
        const next = entryFor(kind, type);
        const d = { type, ...defaultParams(next, this._scope, preset) };
        for (const prm of next.params) {
          const was = entryFor(kind, old.type)?.params.find((p) => p.name === prm.name && p.type === prm.type);
          if (was && old[prm.name] !== undefined) d[prm.name] = structuredClone(old[prm.name]);
        }
        Object.assign(d, preset);
        if (kind === 'cond' && old.not && canBeNot(next)) d.not = true;
        for (const prm of next.params.filter((p) => p.type === 'instVar')) {
          const o = this._scope.objects.find((x) => x.name === d[next.params.find((p) => p.type === 'object')?.name]);
          if (o && !o.vars.includes(d[prm.name])) d[prm.name] = o.vars[0] ?? '';
        }
        this._editItem(kind, ev, list, idx, next, d);
      }),
    });
  }
  // Offer not on this condition? It arrives with Else (Level 2), and one that has it can always lose it
  _canNot(entry, item) { return !!item.not || (canBeNot(entry) && this._ui('else')); }
  // how deep an event sits (0: top level), for what the chooser allows there (Else, sub-event-only items)
  _depthOf(target, events = this._events, depth = 0) {
    for (const e of events || []) {
      if (e === target) return depth;
      const d = this._depthOf(target, e.children, depth + 1);
      if (d >= 0) return d;
    }
    return -1;
  }

  _add(kind, ev, depth) {
    if (this.guided && this._sel !== ev.id) this._select(ev.id);
    openChooser(this, kind, ev, depth, (type, preset = {}) => {
      const entry = entryFor(kind, type);
      const draft = { type, ...defaultParams(entry, this._scope, preset) };
      // the object was chosen first: point any "its variable" blank at one of that object's variables
      for (const prm of entry.params.filter((p) => p.type === 'instVar')) {
        const o = this._scope.objects.find((x) => x.name === draft[entry.params.find((p) => p.type === 'object')?.name]);
        if (o && !o.vars.includes(draft[prm.name])) draft[prm.name] = o.vars[0] ?? '';
      }
      const insert = (item) => {
        const target = kind === 'cond' ? ev.conds : ev.actions;
        const onceAt = target.findIndex((c) => c.type === 'triggerOnce');
        if (kind === 'cond' && entry.trigger) target.unshift(item);
        else if (kind === 'cond' && !entry.once && onceAt >= 0) target.splice(onceAt, 0, item); // keep Trigger once last
        else if (kind === 'act' && item.type !== RETURN && target.at(-1)?.type === RETURN) target.splice(-1, 0, item); // nothing after a Return runs
        else target.push(item);
        this._sel = ev.id;
        this._changed();
      };
      if (this.guided && entry.params.length) openItemDialog(this, { kind, entry, draft, isNew: true, onDone: insert });
      else insert(draft);
    });
  }

  // ---------- controls ----------
  _options(prm, item, entry) {
    const sc = this._scope;
    switch (prm.type) {
      case 'object': return sc.objects.filter((o) => objectFits(o, prm)).map((o) => [o.name, o.kind === 'group' ? `${o.name} (group)` : o.name]);
      case 'variable': return keep(variablesFor(entry, sc), item[prm.name], sc.variables).map((v) => [v, v]);
      case 'instVar': {
        const t = entry.params.find((p) => p.type === 'object');
        const o = sc.objects.find((x) => x.name === item[t?.name]);
        return (o?.vars || []).map((v) => [v, v]);
      }
      case 'operator': return COMPARE_WORDS;
      case 'screen': return sc.screens.map((s) => [s.id, s.name]);
      case 'showhide': return [['show', 'Show'], ['hide', 'Hide']];
      case 'enable': return [['enable', 'Enable'], ['disable', 'Disable']];
      case 'onoff': return ['on', 'off'].map((v) => [v, prm.words?.[v] ?? v]);
      case 'key': return KEYS;
      case 'list': return (sc.lists || []).map((n) => [n, n]);
      case 'table': return tablesFor(entry, prm, sc).map((n) => [n, n]);
      case 'field': {
        const t = entry.params.find((p) => p.type === 'table');
        return keep(columnsFor(entry, item[t?.name], sc), item[prm.name], sc.tableFields?.[item[t?.name]]).map((f) => [f, f]);
      }
      case 'sortdir': return SORT_DIRS;
      case 'filterOp': return FILTER_OPS;
      case 'picture': return (sc.pictures || []).map((n) => [n, n]);
      case 'sound': return (sc.sounds || []).map((n) => [n, n]);
      case 'posSize': return [['w', 'width'], ['h', 'height'], ['x', 'x position'], ['y', 'y position']];
      case 'function': return (sc.functions || []).map((f) => [f.name, f.name]);
      case 'code': return (sc.codes || []).map((n) => [n, n]);
      case 'message': { // the names the chosen Embed sends (or listens for), from its Properties
        const t = entry.params.find((p) => p.type === 'object');
        const o = sc.objects.find((x) => x.name === item[t?.name]);
        return (o?.[prm.list] || []).map((n) => [n, n]);
      }
    }
    return [];
  }

  // ctx (optional): { interactive, pickable, changed(), typed(), onExpr(input), pick(prm, apply) }
  // Defaults give inline quick-edit behaviour; the dialogs pass their own.
  _control(prm, item, entry, ctx = {}) {
    const interactive = ctx.interactive ?? this.edit;
    const changed = ctx.changed ?? (() => this._changed());
    const cur = item[prm.name] ?? '';
    if (prm.type === 'expr') return this._exprControl(prm, item, interactive, ctx);
    if (prm.type === 'fields') return this._fieldsControl(prm, item, entry, interactive, ctx);
    if (prm.type === 'args') return this._argsControl(prm, item, entry, interactive, ctx);
    if (prm.type === 'newName') return this._nameControl(prm, item, interactive, ctx, changed);
    const compares = prm.type === 'operator' || prm.type === 'filterOp';
    const options = this._options(prm, item, entry);
    const known = options.some(([v]) => v === cur);
    if (!interactive) {
      const label = options.find(([v]) => v === cur)?.[1] ?? cur;
      if (compares && known) return h('span', { class: 'op-said' }, comparison(cur, label));
      return h('span', { class: 'val' + (known || cur === '' ? '' : ' bad') }, label || '…');
    }
    const apply = (value) => {
      item[prm.name] = value;
      if (prm.type === 'function') {
        // a value box for each parameter of the newly chosen function (values for the same names are kept)
        const a = entry.params.find((p) => p.type === 'args');
        const f = (this._scope.functions || []).find((x) => x.name === value);
        if (a) item[a.name] = Object.fromEntries((f?.params || []).map((p) => [p, item[a.name]?.[p] ?? '']));
      }
      if (prm.type === 'object' || prm.type === 'table') {
        // keep any variable or field picker of the same item pointing at something that exists
        for (const other of entry.params.filter((p) => p.type === 'instVar' || p.type === 'field' || p.type === 'message')) {
          const opts = this._options(other, item, entry).map(([v]) => v);
          if (!opts.includes(item[other.name])) item[other.name] = opts[0] ?? '';
        }
      }
      changed();
    };
    const sel = h('select', { 'data-ab': 'param:' + prm.name, class: 'ctl' + (known ? '' : ' bad'), title: known ? '' : `"${cur}" doesn't exist on this screen` },
      !known ? h('option', { value: cur, selected: true }, cur ? `${cur} ⚠` : '— choose —') : null,
      options.map(([v, label]) => h('option', { value: v, selected: v === cur }, compares ? comparisonLabel(v, label) : label)));
    sel.addEventListener('change', () => apply(sel.value));
    const pickable = ctx.pickable ?? (this.edit && this._canPick && this._ui('pick'));
    if (prm.type === 'object' && pickable) {
      const pick = h('button', { 'data-ab': 'pick-on-screen', class: 'icon pick', type: 'button', title: 'Pick it on the screen', 'aria-label': 'Pick on screen',
        onclick: () => (ctx.pick
          ? ctx.pick(prm, apply)
          : this.dispatchEvent(new CustomEvent('pickobject', { bubbles: true, detail: { kinds: prm.kinds, apply } }))) }, '◎');
      return h('span', { class: 'pickwrap' }, sel, pick);
    }
    return compares ? comparisonPick(sel, options) : sel;
  }

  // Name a value: a box for the name. A new name on the sheet goes everywhere the old one was used in this function
  _nameControl(prm, item, interactive, ctx, changed) {
    const cur = item[prm.name] ?? '';
    if (!interactive) return h('span', { class: 'val own-name' + (cur ? '' : ' bad') }, cur || '…');
    const input = h('input', { 'data-ab': 'param:' + prm.name, class: 'ctl step-name', type: 'text', value: cur, placeholder: 'name', 'aria-label': 'Name for this value', spellcheck: 'false', autocomplete: 'off', size: Math.max(6, cur.length + 1) });
    const problem = () => localNameProblem(this._scope, input.value.trim());
    const mark = () => { const msg = problem(); input.classList.toggle('bad', !!msg); input.title = msg; };
    input._problem = problem;
    mark();
    if (ctx.onName) { input.addEventListener('input', () => { item[prm.name] = input.value.trim(); mark(); }); ctx.onName(input); return input; }
    input.addEventListener('input', mark);
    input.addEventListener('change', () => {
      const to = input.value.trim();
      if (cur && to !== cur && !problem() && !this._scope.locals.includes(to)) renameLocal(this._events, cur, to);
      else item[prm.name] = to;
      changed();
    });
    return input;
  }

  // "Add a row": one value box per field of the chosen table, labelled with the field's name.
  // The values live in item[prm.name] = { field: expression }.
  _fieldsControl(prm, item, entry, interactive, ctx) {
    if (prm.names) return this._optionsControl(prm, item, interactive, ctx);
    const t = entry.params.find((p) => p.type === 'table');
    const fields = columnsFor(entry, item[t?.name], this._scope);
    const vals = (item[prm.name] && typeof item[prm.name] === 'object') ? item[prm.name] : (item[prm.name] = {});
    if (!fields.length) return h('span', { class: 'val muted' }, item[t?.name] ? 'this table has no fields yet' : '…');
    return h('span', { class: 'fields' }, fields.map((f) => h('span', { class: 'field-box' },
      h('span', { class: 'lbl field-name' }, f + ' '),
      this._exprControl({ ...prm, name: f, type: 'expr' }, vals, interactive, { ...ctx, dataAb: 'value:' + f }))));
  }

  // "Call SaveEntry with text = …": one value box per parameter of the chosen function, in its order.
  // The values live in item[prm.name] = { param: expression }.
  _argsControl(prm, item, entry, interactive, ctx) {
    const fp = entry.params.find((p) => p.type === 'function');
    const f = (this._scope.functions || []).find((x) => x.name === item[fp?.name]);
    const vals = (item[prm.name] && typeof item[prm.name] === 'object') ? item[prm.name] : (item[prm.name] = {});
    const params = f ? f.params : Object.keys(vals);
    if (!params.length) return h('span', { class: 'args' });
    if (interactive && f) item[prm.name] = Object.fromEntries(params.map((p) => [p, vals[p] ?? '']));
    const live = item[prm.name];
    return h('span', { class: 'fields args' }, h('span', { class: 'lbl' }, 'with '), params.map((p, i) => h('span', { class: 'field-box' },
      h('span', { class: 'lbl field-name' }, p + (interactive ? ' ' : ' = ')),
      this._exprControl({ ...prm, name: p, type: 'expr' }, live, interactive, { ...ctx, dataAb: 'arg:' + p, optional: !!f?.optional?.includes(p) }),
      i < params.length - 1 ? h('span', { class: 'lbl' }, ', ') : null)));
  }

  // Settings a line can leave out: a box for each, or only the ones that are set when it's just being read
  _optionsControl(prm, item, interactive, ctx) {
    const vals = (item[prm.name] && typeof item[prm.name] === 'object') ? item[prm.name] : (item[prm.name] = {});
    const shown = interactive ? prm.names : prm.names.filter((n) => String(vals[n] ?? '').trim() !== '');
    return h('span', { class: 'fields args' }, shown.length && !interactive ? h('span', { class: 'lbl' }, 'with ') : null, shown.map((n, i) => h('span', { class: interactive ? 'field-box' : 'field-box said' },
      h('span', { class: 'lbl field-name' }, n + (interactive ? ' ' : ' = ')),
      this._exprControl({ ...prm, name: n, type: 'expr' }, vals, interactive, { ...ctx, dataAb: 'value:' + n, choices: prm.pick[n]?.(), optional: true }),
      !interactive && i < shown.length - 1 ? h('span', { class: 'lbl' }, ', ') : null)));
  }

  // a formula with this function's own names in their colour
  _ownColour(val) {
    const own = new Set(this._where === 'function' ? this._scope.locals : []);
    return own.size ? highlight(val).map(([k, t]) => (k === 'name' && own.has(t.split('.')[0]) ? h('span', { class: 'own-name' }, t) : t)) : val;
  }

  _exprControl(prm, item, interactive, ctx) {
    const val = String(item[prm.name] ?? '');
    if (!interactive) return h('span', { class: 'val expr' }, val ? this._ownColour(val) : '…');
    const input = h('input', { 'data-ab': ctx.dataAb || 'param:' + prm.name, class: 'ctl expr', type: 'text', value: val, placeholder: ctx.optional ? 'optional' : 'value', spellcheck: 'false', autocomplete: 'off', size: Math.max(5, val.length + 1) });
    const problem = () => (ctx.optional && !input.value.trim() ? '' : check(input.value, this._exprScope));
    input._problem = problem;
    if (ctx.choices) { // names to choose from, as well as typing any value
      const id = `pick-${prm.name}`;
      if (!document.getElementById(id)) document.body.append(h('datalist', { id }, ctx.choices.map((n) => h('option', { value: `"${n}"` }))));
      input.setAttribute('list', id);
    }
    const validate = () => {
      const msg = problem();
      input.classList.toggle('bad', !!msg);
      input.title = msg || '';
    };
    validate();
    input.addEventListener('input', () => {
      item[prm.name] = input.value;
      input.size = Math.max(5, input.value.length + 1);
      validate();
    });
    input.addEventListener('change', () => (ctx.typed ?? (() => this._emit()))());
    ctx.onExpr?.(input);
    return input;
  }

  // ---------- helpers used by the dialogs ----------
  _missing(entry) {
    const sc = this._scope;
    for (const prm of entry.params) {
      if (prm.type === 'object' && !sc.objects.some((o) => objectFits(o, prm))) return prm.behaviour ? `Give an object the ${BEHAVIOURS[prm.behaviour].title} behaviour first (Design tab)` : prm.kinds ? `Add a ${(COMPONENTS[prm.kinds[0]]?.label || 'matching object').toLowerCase()} first` : 'Add an object first';
      if (prm.type === 'variable' && !variablesFor(entry, sc).length) return 'Add a variable first';
      if (prm.type === 'list' && !(sc.lists || []).length) return 'Add a list first (left side, under Lists)';
      if (prm.type === 'table' && !tablesFor(entry, prm, sc).length) {
        if (prm.own) return 'Keep a table’s rows in Supabase first (left side, under Tables)';
        if (prm.online || prm.sheet) return 'Make a table read a Google Sheet first (left side, under Tables)';
        return (sc.tables || []).length ? 'Not for a table that reads a Google Sheet: change its rows in the sheet' : 'Add a table first (left side, under Tables)';
      }
      if (prm.type === 'instVar' && !sc.objects.some((o) => o.vars.length)) return 'Needs an object with a variable of its own';
      if (prm.type === 'function' && !(sc.functions || []).length) return 'Make a function first (left side, under Functions)';
      if (prm.type === 'code' && !(sc.codes || []).length) return 'Write some code first (left side, under Code)';
      if (prm.type === 'message' && !sc.objects.some((o) => o[prm.list]?.length)) return prm.list === 'sends' ? 'List what an Embed sends first (its Properties)' : 'List what an Embed listens for first (its Properties)';
    }
    return '';
  }

  _blocked(kind, entry, ev, depth) {
    if (kind === 'cond' && entry.trigger) {
      if (this._where === 'function') return "Triggers can't go in a function: calling it is what starts it";
      if (depth > 0 && entry.timer !== 'after') return entry.timer ? "Every can't go in a sub-event: use After" : "Triggers can't go in sub-events. Only After can";
      if (depth > 0 && !underOnce(CATALOG, this._events, ev)) return 'It would start a new wait many times a second: put it under a ⚡ event, or one with Trigger once while true';
      if (ev.else) return "An Else event can't have a trigger";
      if (ev.conds.some((c) => CONDITIONS[c.type]?.trigger)) return 'This event already has a trigger';
    }
    return this._missing(entry);
  }
}

if (!customElements.get('event-sheet')) customElements.define('event-sheet', EventSheet);
