// Declarative filters for Cards and Tables (plans/filters-plan.md).
// Pure core module (no DOM). Handles:
//   - lists: hires where row.status != "Returned"   (inst.source = "hires", inst.where = 'row.status != "Returned"')
//   - filters: "HiresCards.type" / "HiresCards.dueBack >="   (inst.filters on Tick list, Dropdown, Toggle, Text input)
//   - Converting simple where expressions to/from structured Design conditions, and validating both.
import { parse } from '../../../event-core/expr.js';
import { addObject, deleteInstance, sizeOf } from './project.js';
import { ticksHeight } from './components.js';
import { inputHeight } from './input-kinds.js';

const wordsOf = (name) => {
  const s = String(name ?? '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : '';
};

export const FILTER_CONTROL_KINDS = ['ticklist', 'dropdown', 'toggle', 'input'];
export const FILTER_TARGET_KINDS = ['repeater', 'table', 'pdf'];

const SPEC_RE = /^\s*([A-Za-z_]\w*)\.([A-Za-z_]\w*)(?:\s*(>=|<=|>|<|==|!=|=|contains))?\s*$/i;

export function parseFilterSpec(spec) {
  if (!spec || typeof spec !== 'string') return null;
  const m = SPEC_RE.exec(spec);
  if (!m) return null;
  return { target: m[1], column: m[2], op: m[3] ? m[3].toLowerCase() : '' };
}

export function formatFilterSpec({ target, column, op = '' }) {
  return op ? `${target}.${column} ${op}` : `${target}.${column}`;
}

// Splits `hires where row.status != "Returned"` into { source: 'hires', where: 'row.status != "Returned"' }.
export function splitSourceWhere(raw) {
  const s = String(raw ?? '').trim();
  const m = s.match(/^("[^"]*"|'[^']*'|[^\s]+)\s+where\s+([\s\S]+)$/i);
  if (!m) return { source: s, where: '' };
  return { source: m[1].trim(), where: m[2].trim() };
}

export const HOW_BY_TYPE = {
  text: [['==', 'is'], ['!=', 'is not'], ['contains', 'contains'], ['empty', 'is empty'], ['notEmpty', 'is not empty']],
  date: [['==', 'is'], ['<', 'is before'], ['>', 'is after'], ['>=', 'is on or after'], ['<=', 'is on or before'], ['empty', 'is empty'], ['notEmpty', 'is not empty']],
  number: [['==', 'is'], ['!=', 'is not'], ['>', 'is more than'], ['<', 'is less than'], ['>=', 'is at least'], ['<=', 'is at most']],
  yesno: [['yes', 'is yes'], ['no', 'is no']],
};

export const BARE_OPS = new Set(['empty', 'notEmpty', 'yes', 'no']);

// Infers a column's filter UI type ('text' | 'number' | 'date' | 'yesno') from its field definition and sample rows.
export function columnKind(field, rows = []) {
  if (!field) return 'text';
  if (field.type === 'number') return 'number';
  const filled = (rows || []).map((r) => r?.[field.name]).filter((v) => v !== '' && v != null);
  if (filled.length && filled.every((v) => typeof v === 'boolean')) return 'yesno';
  if (filled.length && filled.every((v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v))) return 'date';
  if (/(date|due|start|end|on|at|day)/i.test(field.name) && !filled.length) return 'date';
  return 'text';
}

export function ruleToExpr(rule, kind = 'text') {
  if (!rule?.column) return '';
  const col = `row.${rule.column}`;
  const h = rule.op || '==';
  if (h === 'yes') return `${col} == true`;
  if (h === 'no') return `${col} == false`;
  if (h === 'empty') return `${col} == ""`;
  if (h === 'notEmpty') return `${col} != ""`;
  if (rule.value === '' || rule.value == null) return '';
  if (h === 'contains') return `contains(${col}, ${JSON.stringify(String(rule.value))})`;
  if (kind === 'number') {
    const n = Number(rule.value);
    if (!Number.isFinite(n)) return '';
    return `${col} ${h} ${n}`;
  }
  return `${col} ${h} ${JSON.stringify(String(rule.value))}`;
}

export function rulesToWhere(rules, join = 'and', fieldKinds = {}) {
  const parts = (rules || []).map((r) => ruleToExpr(r, fieldKinds[r.column] || 'text')).filter(Boolean);
  return parts.join(` ${join === 'or' ? 'or' : 'and'} `);
}

export function parseWhere(where) {
  const src = String(where ?? '').trim();
  if (!src) return null;
  return parse(`if(${src}, true, false)`).cond;
}

// Parses a simple `and` or `or` list of row.col conditions back into { join, rules }.
// Returns null if the expression is too custom (so Design falls back to a formula box instead of losing it).
const CMP_TO_OP = { '=': '==', '≠': '!=', '<': '<', '≤': '<=', '>': '>', '≥': '>=' };
export function whereToRules(where) {
  const src = String(where ?? '').trim();
  if (!src) return { join: 'and', rules: [] };
  let ast;
  try { ast = parseWhere(src); } catch { return null; }
  const flat = [];
  let join = null;
  const collect = (node) => {
    if (node.k === 'logic' && (node.op === 'and' || node.op === 'or')) {
      if (join && join !== node.op) return false;
      join = node.op;
      return collect(node.l) && collect(node.r);
    }
    flat.push(node);
    return true;
  };
  if (!collect(ast)) return null;
  const rules = [];
  for (const node of flat) {
    const inner = node.k === 'truth' ? node.e : node;
    if (inner.k === 'call' && inner.name === 'contains' && inner.args.length === 2) {
      const [a, b] = inner.args;
      if (a.k === 'prop' && a.obj === 'row' && (b.k === 'str' || b.k === 'num')) {
        rules.push({ column: a.prop, op: 'contains', value: String(b.v ?? '') });
        continue;
      }
      return null;
    }
    if (node.k === 'cmp') {
      const { l, r } = node, op = CMP_TO_OP[node.op] || node.op;
      if (l.k === 'prop' && l.obj === 'row' && (r.k === 'str' || r.k === 'num' || r.k === 'bool' || (r.k === 'neg' && r.e.k === 'num'))) {
        const v = r.k === 'neg' ? -r.e.v : r.v;
        if (op === '==' && v === true) rules.push({ column: l.prop, op: 'yes', value: '' });
        else if (op === '==' && v === false) rules.push({ column: l.prop, op: 'no', value: '' });
        else if (op === '==' && v === '') rules.push({ column: l.prop, op: 'empty', value: '' });
        else if (op === '!=' && v === '') rules.push({ column: l.prop, op: 'notEmpty', value: '' });
        else rules.push({ column: l.prop, op, value: String(v ?? '') });
        continue;
      }
      return null;
    }
    return null;
  }
  return { join: join || 'and', rules };
}

// All filter controls on `screen` targeting `targetName`.
export function filterControlsFor(screen, targetName) {
  const out = [];
  for (const o of screen?.objects || []) {
    if (!FILTER_CONTROL_KINDS.includes(o.kind)) continue;
    for (const inst of o.instances || []) {
      const spec = parseFilterSpec(inst.filters);
      if (spec && spec.target === targetName) out.push({ obj: o, inst, spec });
    }
  }
  return out;
}

// What controls are currently filtering `targetName` on `screen`, grouped by column.
export function controlsByColumn(screen, targetName) {
  const map = new Map();
  for (const item of filterControlsFor(screen, targetName)) {
    const list = map.get(item.spec.column) || [];
    list.push(item);
    map.set(item.spec.column, list);
  }
  return map;
}

export const FILTER_CONTROL_CHOICES = {
  text: [['buttons', 'Buttons'], ['dropdown', 'Dropdown']],
  date: [['range', 'From and to']],
  number: [['range', 'From and to']],
  yesno: [['toggle', 'Toggle']],
};

export function defaultControlKind(colType) {
  return FILTER_CONTROL_CHOICES[colType]?.[0]?.[0] || 'dropdown';
}

export function controlStyleOf(items) {
  if (!items?.length) return '';
  if (items.length >= 2 || items.some((x) => x.obj.kind === 'input')) return 'range';
  const first = items[0];
  if (first.obj.kind === 'toggle') return 'toggle';
  if (first.obj.kind === 'ticklist') return 'buttons';
  return 'dropdown';
}

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

// Adds one (or two for a range) filter control(s) for `column` targeting `targetObj`.
export function addFilterControl(project, screen, targetObj, targetInst, column, colType, style = defaultControlKind(colType), label = wordsOf(column)) {
  const size = sizeOf(project);
  const baseName = cap(column);
  const target = targetObj.name;
  const x = targetInst.x ?? 24;
  const w = Math.min(targetInst.w ?? 340, size.w - x - 12);
  const y = Math.max(12, (targetInst.y ?? 80) - 56);
  const parent = targetInst.parent || undefined;

  if (style === 'range') {
    const half = Math.max(110, Math.floor((w - 10) / 2));
    const takes = colType === 'date' ? 'date' : 'number';
    const fromLabel = `${label} from`, toLabel = `${label} to`;
    const h = inputHeight({ label: fromLabel, takes });
    const a = addObject(screen, 'input', size, `${baseName}From`);
    Object.assign(a.inst, { x, y, w: half, h, label: fromLabel, takes, filters: `${target}.${column} >=`, ...(parent ? { parent } : {}) });
    const b = addObject(screen, 'input', size, `${baseName}To`);
    Object.assign(b.inst, { x: x + half + 10, y, w: half, h, label: toLabel, takes, filters: `${target}.${column} <=`, ...(parent ? { parent } : {}) });
    return [a, b];
  }
  if (style === 'toggle') {
    const a = addObject(screen, 'toggle', size, `${baseName}Toggle`);
    Object.assign(a.inst, { x, y, w: Math.min(w, 220), h: 36, text: label, on: false, filters: `${target}.${column}`, ...(parent ? { parent } : {}) });
    return [a];
  }
  if (style === 'buttons') {
    const a = addObject(screen, 'ticklist', size, `${baseName}Buttons`);
    Object.assign(a.inst, { x, y, w, h: ticksHeight(label, 2), label, options: '', chosen: [], look: 'buttons', filters: `${target}.${column}`, ...(parent ? { parent } : {}) });
    return [a];
  }
  const a = addObject(screen, 'dropdown', size, `${baseName}Dropdown`);
  Object.assign(a.inst, { x, y, w: Math.min(w, 260), h: inputHeight({ label }), label, options: '', value: '', filters: `${target}.${column}`, ...(parent ? { parent } : {}) });
  return [a];
}

export function removeFilterControls(screen, targetName, column) {
  const items = filterControlsFor(screen, targetName).filter((x) => x.spec.column === column);
  for (const { inst } of items) deleteInstance(screen, inst.id);
}

// Checks `where` and `filters` across a project (used by look-over.js).
export function filterProblems(project) {
  const out = [];
  const tables = new Map((project.variables || []).filter((v) => v.table).map((v) => [v.name, v]));
  for (const s of project.screens || []) {
    const byName = new Map((s.objects || []).map((o) => [o.name, o]));
    for (const o of s.objects || []) {
      for (const inst of o.instances || []) {
        if (inst.where) {
          try { parseWhere(inst.where); }
          catch (e) { out.push(`${o.name} has a where filter that can’t be read: ${e.message}`); }
        }
        if (inst.filters) {
          const spec = parseFilterSpec(inst.filters);
          if (!spec) { out.push(`${o.name} has filters "${inst.filters}". Write a Cards or Table name and column, such as "HiresCards.type".`); continue; }
          const target = byName.get(spec.target);
          if (!target) { out.push(`${o.name} filters ${spec.target}, which isn’t on ${s.name}.`); continue; }
          if (!FILTER_TARGET_KINDS.includes(target.kind)) { out.push(`${o.name} filters ${spec.target}, which isn’t Cards, a Table or a PDF.`); continue; }
          const src = target.instances?.[0]?.source;
          const tbl = src && tables.get(src);
          if (tbl && !tbl.table.fields.some((f) => f.name === spec.column)) {
            out.push(`${o.name} filters ${spec.target}.${spec.column}, but ${tbl.name} has no column called ${spec.column}.`);
          }
        }
      }
    }
  }
  return out;
}
