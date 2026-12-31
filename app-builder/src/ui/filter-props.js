// Design panel sections for Cards and Tables filters (plans/filters-plan.md).
//   1. Filter: maker-set `where` filter (All of them / Only some + condition rows + live row count)
//   2. People can filter by: Search the rows (on Cards) + tick columns to add/remove filter controls
import { h } from './dom.js';
import { startRows } from '../core/computed.js';
import {
  BARE_OPS, FILTER_CONTROL_CHOICES, HOW_BY_TYPE,
  addFilterControl, columnKind, controlStyleOf, controlsByColumn,
  defaultControlKind, removeFilterControls, rulesToWhere, whereToRules,
} from '../core/row-filters.js';
import { parse, evaluate } from '../../../event-core/expr.js';
import { wordsOf } from '../core/show-rows.js';

function countMatching(rows, where) {
  if (!where) return rows.length;
  let ast;
  try { ast = parse(`if(${where}, true, false)`); } catch { return rows.length; }
  return rows.filter((row, index) => {
    try {
      return Boolean(evaluate(ast, {
        getVar: (n) => (n === 'row' || n === 'item' ? row : n === 'index' ? index : ''),
        getProp: (o, p) => (o === 'row' || o === 'item' ? row?.[p] : ''),
        owns: (n) => n === 'row' || n === 'item' || n === 'index',
        random: () => 0, now: () => new Date(), call: () => '', hasFunction: () => false,
      }));
    } catch { return true; }
  }).length;
}

export function filterProps(project, screen, obj, inst, tbl, { commit }) {
  if (!tbl?.table?.fields?.length) return [];
  const fields = tbl.table.fields.filter((f) => f.type !== 'picture' && f.type !== 'sound');
  if (!fields.length) return [];
  const rows = startRows(project, tbl.name) || [];
  const fieldKinds = Object.fromEntries(fields.map((f) => [f.name, columnKind(f, rows)]));
  const parsed = whereToRules(inst.where);
  const hasWhere = !!inst.where;
  const out = [];

  // ---- 1. Maker's `where` filter ----
  const filterSec = h('fieldset', { class: 'f wide flt-sec', 'data-ab': 'maker-filter' },
    h('legend', {}, 'Filter'),
    h('p', { class: 'muted small' }, 'Which rows belong here? Always on, and people don’t see it.'));

  if (hasWhere && !parsed) {
    // Custom formula written in Text view or by AI — keep it editable without losing it
    filterSec.append(
      h('label', { class: 'f wide' }, h('span', {}, 'Show rows where'),
        h('input', { class: 'ctl', value: inst.where, 'data-ab': 'prop:where', onchange: (e) => { inst.where = e.target.value.trim(); if (!inst.where) delete inst.where; commit(); } })),
      h('button', { class: 'btn small', type: 'button', onclick: () => { delete inst.where; commit(); } }, 'Clear filter'),
    );
  } else {
    const state = parsed || { join: 'and', rules: [] };
    const only = hasWhere || state.rules.length > 0;
    const applyRules = (nextRules, nextJoin = state.join) => {
      const expr = rulesToWhere(nextRules, nextJoin, fieldKinds);
      if (expr) inst.where = expr; else delete inst.where;
      commit();
    };
    filterSec.append(
      h('div', { class: 'flt-seg' },
        h('button', { type: 'button', class: 'btn small', 'aria-pressed': String(!only), 'data-ab': 'filter:all', onclick: () => { delete inst.where; commit(); } }, 'All of them'),
        h('button', { type: 'button', class: 'btn small', 'aria-pressed': String(only), 'data-ab': 'filter:some', onclick: () => {
          if (only) return;
          const first = fields[0], kind = fieldKinds[first.name];
          const sample = rows.map((r) => r?.[first.name]).find((v) => v !== '' && v != null);
          applyRules([{ column: first.name, op: HOW_BY_TYPE[kind][0][0], value: sample != null ? String(sample) : '' }]);
        } }, 'Only some')),
    );

    if (only) {
      const rules = state.rules.length ? state.rules : [{ column: fields[0].name, op: HOW_BY_TYPE[fieldKinds[fields[0].name]][0][0], value: '' }];
      rules.forEach((r, idx) => {
        if (idx === 1) {
          filterSec.append(h('select', { class: 'ctl small flt-join', 'aria-label': 'Match all or any', 'data-ab': 'filter:join', onchange: (e) => applyRules(rules, e.target.value) },
            h('option', { value: 'and', selected: state.join !== 'or' }, 'and'),
            h('option', { value: 'or', selected: state.join === 'or' }, 'or')));
        } else if (idx > 1) {
          filterSec.append(h('span', { class: 'muted small' }, state.join === 'or' ? 'or' : 'and'));
        }
        const kind = fieldKinds[r.column] || 'text';
        const ops = HOW_BY_TYPE[kind] || HOW_BY_TYPE.text;
        const colSel = h('select', { class: 'ctl', 'aria-label': 'Column', 'data-ab': `filter:col:${idx}`, onchange: (e) => {
          const nextCol = e.target.value, nextKind = fieldKinds[nextCol] || 'text';
          const next = rules.map((x, j) => (j === idx ? { column: nextCol, op: HOW_BY_TYPE[nextKind][0][0], value: '' } : x));
          applyRules(next);
        } }, fields.map((f) => h('option', { value: f.name, selected: f.name === r.column }, f.name)));
        const opSel = h('select', { class: 'ctl', 'aria-label': 'Condition', 'data-ab': `filter:op:${idx}`, onchange: (e) => {
          const next = rules.map((x, j) => (j === idx ? { ...x, op: e.target.value } : x));
          applyRules(next);
        } }, ops.map(([op, label]) => h('option', { value: op, selected: op === r.op }, label)));
        const delBtn = h('button', { type: 'button', class: 'icon', 'aria-label': 'Remove condition', 'data-ab': `filter:del:${idx}`, onclick: () => {
          const next = rules.filter((_, j) => j !== idx);
          applyRules(next);
        } }, '×');

        let valEl = null;
        if (!BARE_OPS.has(r.op)) {
          const vals = [...new Set(rows.map((x) => x?.[r.column]).filter((v) => v !== '' && v != null).map(String))].sort();
          if (kind === 'text' && r.op !== 'contains' && vals.length) {
            const list = r.value && !vals.includes(r.value) ? [r.value, ...vals] : vals;
            valEl = h('select', { class: 'ctl flt-val', 'aria-label': 'Value', 'data-ab': `filter:val:${idx}`, onchange: (e) => {
              const next = rules.map((x, j) => (j === idx ? { ...x, value: e.target.value } : x));
              applyRules(next);
            } }, [h('option', { value: '', selected: !r.value }, '— choose —'), ...list.map((v) => h('option', { value: v, selected: v === r.value }, v))]);
          } else {
            valEl = h('input', {
              class: 'ctl flt-val', 'aria-label': 'Value', 'data-ab': `filter:val:${idx}`,
              type: kind === 'date' ? 'date' : kind === 'number' ? 'number' : 'text',
              value: r.value || '', placeholder: 'Type a value',
              onchange: (e) => {
                const next = rules.map((x, j) => (j === idx ? { ...x, value: e.target.value } : x));
                applyRules(next);
              },
            });
          }
        }
        filterSec.append(h('div', { class: 'flt-cond' }, colSel, opSel, delBtn, valEl));
      });
      filterSec.append(h('button', { type: 'button', class: 'btn small', 'data-ab': 'filter:add', onclick: () => {
        const unused = fields.find((f) => !rules.some((r) => r.column === f.name)) || fields[0];
        const kind = fieldKinds[unused.name];
        const sample = rows.map((r) => r?.[unused.name]).find((v) => v !== '' && v != null);
        applyRules([...rules, { column: unused.name, op: HOW_BY_TYPE[kind][0][0], value: sample != null ? String(sample) : '' }]);
      } }, '+ Add a condition'));
    }
    const matched = countMatching(rows, inst.where);
    filterSec.append(h('p', { class: 'muted small flt-now', role: 'status' },
      matched === rows.length ? `All ${rows.length} rows belong here.` : `${matched} of ${rows.length} rows belong here now.`));
  }
  out.push(filterSec);

  // ---- 2. People can filter by ----
  const byCol = controlsByColumn(screen, obj.name);
  const peopleSec = h('fieldset', { class: 'f wide cols flt-sec', 'data-ab': 'people-filter' },
    h('legend', {}, 'People can filter by'),
    h('p', { class: 'muted small' }, 'Tick a column to put a filter control on the screen.'));

  if (obj.kind === 'repeater') {
    peopleSec.append(h('label', { class: 'check' },
      h('input', { type: 'checkbox', checked: !!inst.search, 'data-ab': 'prop:search', onchange: (e) => { inst.search = e.target.checked; commit(); } }),
      h('span', {}, 'Search the rows')));
  }

  for (const f of fields) {
    const items = byCol.get(f.name) || [];
    const on = items.length > 0;
    const colType = fieldKinds[f.name] || 'text';
    const style = on ? controlStyleOf(items) : defaultControlKind(colType);
    const choices = FILTER_CONTROL_CHOICES[colType] || FILTER_CONTROL_CHOICES.text;
    const row = h('div', { class: 'flt-col' + (on ? ' on' : '') },
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: on, 'data-ab': `filter-by:${f.name}`, onchange: (e) => {
          if (e.target.checked) addFilterControl(project, screen, obj, inst, f.name, colType, defaultControlKind(colType), wordsOf(f.name));
          else removeFilterControls(screen, obj.name, f.name);
          commit();
        } }),
        h('span', {}, f.name)));
    if (on && choices.length > 1) {
      row.append(h('label', { class: 'f' }, h('span', {}, 'Shown as'),
        h('select', { class: 'ctl small', 'data-ab': `filter-style:${f.name}`, onchange: (e) => {
          const curLabel = items[0]?.inst.label || items[0]?.inst.text || wordsOf(f.name);
          removeFilterControls(screen, obj.name, f.name);
          addFilterControl(project, screen, obj, inst, f.name, colType, e.target.value, curLabel);
          commit();
        } }, choices.map(([v, w]) => h('option', { value: v, selected: v === style }, w)))));
    }
    peopleSec.append(row);
  }
  out.push(peopleSec);
  return out;
}
