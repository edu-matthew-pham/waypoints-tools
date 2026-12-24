// Page-local event rows. Only stable part keys and literal class tokens are saved.
// The runtime and export consume the same checked description; nothing here runs learner code.
import { newEvent, validateSheet } from '../../../event-core/events.js';
import { CLASS_TOKEN, isShared, readClasses, walk } from './tree.js';
import { pageHtml, partTag } from './generate.js';
import { tagsIn } from './check.js';
import { RESERVED_CLASSES } from './components.js';

export const SITE_CATALOG = {
  conditions: {
    pressed: { label: 'Action button pressed', text: '{target} pressed', trigger: 'clicked', object: 'target', params: [{ name: 'target', type: 'object' }] },
  },
  actions: {
    disclosure: { label: 'Show or hide a section', text: 'Show or hide {target}', params: [{ name: 'target', type: 'part' }, { name: 'startOpen', type: 'boolean' }], run: (rt, ctx, item) => rt.applyAction(item) },
    changeClass: { label: 'Change a class', text: '{operation} {stateClass} on {target}', params: [{ name: 'operation', type: 'operation' }, { name: 'stateClass', type: 'class' }, { name: 'target', type: 'partOrClass' }], run: (rt, ctx, item) => rt.applyAction(item) },
  },
};

const key = v => typeof v === 'string' && v.length > 0 && v.length <= 200;
const token = v => key(v) && CLASS_TOKEN.test(v);
const only = (v, fields) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => fields.includes(k));
const targetOK = t => only(t, ['kind','value']) && (t.kind === 'part' ? key(t.value) : t.kind === 'class' && token(t.value));
const actionOK = a => a?.type === 'disclosure'
  ? only(a, ['type','target','startOpen','name']) && key(a.target) && typeof a.startOpen === 'boolean' && (a.name === undefined || key(a.name))
  : a?.type === 'changeClass' && only(a, ['type','target','operation','stateClass','name']) && targetOK(a.target) &&
    ['add','remove','toggle'].includes(a.operation) && token(a.stateClass) && (a.name === undefined || key(a.name));

export function newPageEvent(button, actions, name) {
  return newEvent({ conds: [{ type: 'pressed', target: button, ...(name ? { name } : {}) }], actions: structuredClone(actions) });
}

// Reject unsupported executable structures rather than silently turning them into a different event.
// Missing part references are not structural errors: they must survive for repair.
export function readPageEvents(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new Error('Page Behaviour must be a list of events.');
  const ids = new Set();
  for (const row of value) {
    const c = row?.conds?.[0];
    if (!only(row, ['id','else','conds','actions','children']) || !key(row.id) || ids.has(row.id) ||
        row.else !== false || !Array.isArray(row.children) || row.children.length ||
        !Array.isArray(row.conds) || row.conds.length !== 1 || !only(c, ['type','target','name']) ||
        c.type !== 'pressed' || !key(c.target) || (c.name !== undefined && !key(c.name)) ||
        !Array.isArray(row.actions) || !row.actions.length || !row.actions.every(actionOK)) {
      throw new Error('This page has an unsupported or malformed Behaviour event.');
    }
    ids.add(row.id);
  }
  if (validateSheet(SITE_CATALOG, value).length) throw new Error('This page has an invalid Behaviour sheet.');
  return structuredClone(value);
}

export function eventReferences(row) {
  return [row.conds[0].target, ...row.actions.flatMap(a => a.type === 'disclosure' ? [a.target] : a.target.kind === 'part' ? [a.target.value] : [])];
}
export function copyPageEvents(rows, keys, fresh) {
  return rows.map(row => {
    const next = structuredClone(row);
    // Missing references remain missing, including when another page has a same-named part.
    const remap = id => keys.get(id) || fresh();
    next.id = fresh();
    next.conds[0].target = remap(next.conds[0].target);
    for (const a of next.actions) {
      if (a.type === 'disclosure') a.target = remap(a.target);
      else if (a.target.kind === 'part') a.target.value = remap(a.target.value);
    }
    return next;
  });
}

export function eligibleParts(page) {
  const parts = [];
  const scan = (nodes, ancestors = []) => {
    for (const n of nodes || []) {
      if (isShared(n) || ['html','app','navbar'].includes(n.type)) continue;
      parts.push({ node: n, ancestors });
      scan(n.children, [...ancestors, n.id]);
    }
  };
  if (typeof page.html !== 'string') scan(page.children);
  return parts;
}
const classes = attrs => (attrs.class || '').split(/\s+/).filter(Boolean);
// Raw HTML may contain entity-encoded ids or classes. Decode the relevant ASCII subset
// conservatively; unresolved named entities are rejected for matching via the runtime's DOM check.
const decode = s => String(s ?? '').replace(/&#(x[0-9a-f]+|\d+);?/gi, (_,v) => {
  const n = /^x/i.test(v) ? parseInt(v.slice(1),16) : Number(v);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '\ufffd';
}).replace(/&(?:Tab|NewLine);/g, ' ');
const attrTokens = tag => classes({ class: decode(tag.attrs.class) });

export function resolvePageEvents(project, page) {
  const rows = page.events || [];
  if (!rows.length) return [];
  readPageEvents(rows);
  const eligible = eligibleParts(page), byKey = new Map(eligible.map(p => [p.node.id,p]));
  const all = [...tagsIn(pageHtml(page, project).lines.map(l => l.text).join('\n'))];
  const tagFor = n => [...tagsIn(partTag(n, project))][0];
  const idFor = n => n?.props.anchor && all.filter(t => decode(t.attrs.id) === n.props.anchor).length === 1 ? n.props.anchor : null;
  const targetsFor = target => {
    if (target.kind === 'part') {
      const p = byKey.get(target.value);
      return p && idFor(p.node) ? [p] : [];
    }
    const matches = eligible.filter(p => readClasses(p.node.props.classes).includes(target.value));
    // Every match must be an eligible part's outer tag; raw markup, shared parts,
    // built-in classes and component-only classes cannot accidentally join a group.
    if (all.filter(t => attrTokens(t).includes(target.value)).length !== matches.length) return [];
    return matches;
  };
  const result = rows.map(row => {
    const errors = [], fail = message => errors.push(message);
    const button = byKey.get(row.conds[0].target), buttonId = button && idFor(button.node);
    if (button?.node.type !== 'actionButton' || !buttonId || !button.node.props.text.trim()) fail('Pick an Action button with a unique id and a label.');
    const actions = row.actions.map(a => {
      if (a.type === 'disclosure') {
        const p = byKey.get(a.target), id = p && idFor(p.node);
        if (!p || !['section','hero'].includes(p.node.type) || !id) fail('Pick a section with a unique id.');
        else if (p.ancestors.includes(button?.node.id) || button?.ancestors.includes(p.node.id)) fail('The Action button must be outside its section.');
        return { ...a, htmlId: id || '', keys: p ? [p.node.id] : [] };
      }
      const matches = targetsFor(a.target);
      if (!matches.length) fail('Pick another part or class: no unambiguous matches on this page.');
      if (RESERVED_CLASSES.has(a.stateClass) || project.components?.some(c => c.className === a.stateClass) ||
          rows.some(r => r.actions.some(x => x.type === 'changeClass' && x.target.kind === 'class' && x.target.value === a.stateClass))) fail('A state class must not be a target or built-in class.');
      const starting = matches.map(p => attrTokens(tagFor(p.node)).includes(a.stateClass));
      if (a.operation === 'toggle' && starting.some(v => v !== starting[0])) fail('All toggle targets must start with the same state.');
      return { ...a, htmlId: a.target.kind === 'part' && matches.length ? idFor(matches[0].node) : '', keys: matches.map(p => p.node.id), starting };
    });
    if (actions.filter(a => a.type === 'disclosure').length > 1) fail('One button can control only one section.');
    return { row, buttonId, actions, errors };
  });
  // Conflicting writers are not bound, so neither row silently wins.
  const writers = new Map(), buttons = new Map();
  for (const r of result) {
    const add = (map,k) => { if (!map.has(k)) map.set(k,new Set()); map.get(k).add(r); };
    add(buttons,r.row.conds[0].target);
    for (const a of r.actions) for (const k of a.keys) add(writers, JSON.stringify([k,a.type === 'disclosure' ? 'hidden' : a.stateClass]));
  }
  for (const map of [buttons,writers]) for (const group of map.values()) if (group.size > 1) for (const r of group) r.errors.push('Another event controls the same button or state.');
  return result;
}
export const blockedBehaviour = project => {
  for (const page of project.pages) {
    const bad = resolvePageEvents(project,page).find(r => r.errors.length);
    if (bad) return { page, row: bad.row, message: bad.errors[0] };
  }
  return null;
};
