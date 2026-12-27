// Page-local event rows. Only stable part keys and literal class tokens are saved.
// The runtime and export consume the same checked description; nothing here runs learner code.
import { newEvent, validateSheet } from '../../../event-core/events.js';
import { wordsFor } from '../../../event-core/dictionary.js';
import { CLASS_TOKEN, isShared, readClasses, walk } from './tree.js';
import { pageHtml, partTag } from './generate.js';
import { tagsIn } from './check.js';
import { RESERVED_CLASSES } from './components.js';

import { isMatch, condOK, messageActionOK, readTrigger, readSend, readMatch, readStyle, stateClasses, addedClasses } from './behaviour-messages.js';
import { SITE_WORDS, isSiteAction, readSiteAction, siteActionOK } from './site-values.js';

// The words come from the dictionary both builders share; the rules for them are in event-core/LANGUAGE.md. Events shows these,
// so there's one place to change them. The saved names (pressed, disclosure …) stay as they are, so older sites still open.
// `strict`: an item without something it needs is an error, not a draft (event-core/events.js)
const run = (rt, ctx, item) => rt.applyAction(item);
const optional = true;
export const SITE_CATALOG = {
  strict: true,
  conditions: {
    pressed: { ...wordsFor('clicked'), label: 'A button is clicked', trigger: 'clicked', object: 'target', params: [{ name: 'target', type: 'object' }] },
    pressedAny: { ...wordsFor('clicked'), label: 'Any button with a class is clicked', trigger: 'clicked', params: [{ name: 'target', type: 'class' }] },
    appSends: { ...wordsFor('sends', { param: 'message' }), trigger: 'clicked', params: [{ name: 'target', type: 'app' }, { name: 'message', type: 'message' }] },
  },
  actions: {
    disclosure: { ...wordsFor('toggle'), params: [{ name: 'target', type: 'part' }, { name: 'startOpen', type: 'yes/no' }], run },
    // One saved type for five commands: `words` has each one's
    changeClass: {
      label: 'Change a class', words: { add: wordsFor('addClass'), remove: wordsFor('removeClass'), toggle: wordsFor('toggleClass'), clear: wordsFor('clearClasses'), match: wordsFor('match') },
      params: [{ name: 'operation', type: 'operation' }, { name: 'stateClass', type: 'class', optional }, { name: 'target', type: 'partOrClass', optional }, { name: 'choices', type: 'choices', optional }], run,
    },
    classStyle: { ...wordsFor('setStyle'), params: [{ name: 'target', type: 'class' }, { name: 'property', type: 'style' }, { name: 'value', type: 'value', optional }, { name: 'choices', type: 'choices', optional }], run },
    // Site Builder's own, until apps share site values too (plans/site-values-plan.md, step 2)
    siteValue: { label: 'Change a site value', words: { set: SITE_WORDS['='], add: SITE_WORDS['+='], subtract: SITE_WORDS['-='] }, params: [{ name: 'name', type: 'text' }, { name: 'op', type: 'text' }, { name: 'value', type: 'value', optional }], run },
    resetSite: { ...SITE_WORDS.reset, params: [], run },
    send: { ...wordsFor('send', { param: 'message' }), params: [{ name: 'target', type: 'app' }, { name: 'message', type: 'message' }, { name: 'value', type: 'value', optional }], run },
  },
};

// What Show or hide works on
export const CAN_HIDE = ['container', 'section', 'hero'];
const key = v => typeof v === 'string' && v.length > 0 && v.length <= 200;
const token = v => key(v) && CLASS_TOKEN.test(v);
const only = (v, fields) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => fields.includes(k));
const targetOK = t => only(t, ['kind','value']) && (t.kind === 'part' ? key(t.value) : t.kind === 'class' && token(t.value));
const severalOK = v => key(v) && v.split(' ').every(token) && new Set(v.split(' ')).size === v.split(' ').length;
const actionOK = a => siteActionOK(a) ?? messageActionOK(a) ?? (a?.type === 'disclosure'
  ? only(a, ['type','target','startOpen','name']) && key(a.target) && typeof a.startOpen === 'boolean' && (a.name === undefined || key(a.name))
  : a?.type === 'changeClass' && only(a, ['type','target','operation','stateClass','name']) && targetOK(a.target) &&
    (a.operation === 'clear' ? a.stateClass === undefined : ['add','remove'].includes(a.operation) ? severalOK(a.stateClass) : a.operation === 'toggle' && token(a.stateClass)) &&
    (a.name === undefined || key(a.name)));

export function newPageEvent(button, actions, name) {
  return newEvent({ conds: [{ type: 'pressed', target: button, ...(name ? { name } : {}) }], actions: structuredClone(actions) });
}

// Reject unsupported executable structures rather than silently turning them into a different event.
// Missing part references are not structural errors: they must survive for repair.
export function readPageEvents(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new Error('Page events must be a list of events.');
  const ids = new Set();
  for (const row of value) {
    const c = row?.conds?.[0];
    if (!only(row, ['id','else','conds','actions','children']) || !key(row.id) || ids.has(row.id) ||
        row.else !== false || !Array.isArray(row.children) || row.children.length ||
        !Array.isArray(row.conds) || row.conds.length !== 1 || !condOK(c) ||
        !Array.isArray(row.actions) || !row.actions.length || !row.actions.every(actionOK)) {
      throw new Error('This page has an unsupported or malformed event.');
    }
    ids.add(row.id);
  }
  if (validateSheet(SITE_CATALOG, value).length) throw new Error('This page has an invalid event sheet.');
  return structuredClone(value);
}

export function eventReferences(row) {
  return [...(row.conds[0].type==='pressedAny'?[]:[row.conds[0].target]), ...row.actions.flatMap(a => isSiteAction(a)?[]:isMatch(a)?a.choices.filter(([,t])=>t.kind==='part').map(([,t])=>t.value):['disclosure','send'].includes(a.type)?[a.target]:a.target.kind==='part'?[a.target.value]:[])];
}
export function copyPageEvents(rows, keys, fresh) {
  return rows.map(row => {
    const next = structuredClone(row);
    // Missing references remain missing, including when another page has a same-named part.
    const remap = id => keys.get(id) || fresh();
    next.id = fresh();
    if(next.conds[0].type!=='pressedAny') next.conds[0].target = remap(next.conds[0].target);
    for (const a of next.actions) {
      if(isSiteAction(a))continue;
      if(isMatch(a)){for(const [,t] of a.choices)if(t.kind==='part')t.value=remap(t.value);continue;}
      if (['disclosure','send'].includes(a.type)) a.target = remap(a.target);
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
    const c=row.conds[0],start=c.type==='pressed'?null:readTrigger(project,page,c,eligible,targetsFor,fail);
    const button = start?null:byKey.get(c.target), buttonId = button && idFor(button.node);
    if (!start && (button?.node.type !== 'actionButton' || !buttonId || !button.node.props.text.trim())) fail('Pick an Action button with a unique id and a label.');
    const reserved=name=>RESERVED_CLASSES.has(name)||project.components?.some(c=>c.className===name)||
      rows.some(r=>r.conds[0].type==='pressedAny'&&r.conds[0].target===name||r.actions.some(x=>(isMatch(x)?x.choices.map(([,t])=>t):x.type==='changeClass'?[x.target]:[]).some(t=>t.kind==='class'&&t.value===name)));
    const actions = row.actions.map(a => {
      if(isSiteAction(a))return readSiteAction(project,a,fail);
      if(a.type==='send')return readSend(project,page,a,c,fail);
      if(isMatch(a))return readMatch(a,targetsFor,idFor,reserved,fail);
      if(a.type==='classStyle')return readStyle(project,a,fail);
      if(a.type==='disclosure'&&start)fail('Show or hide needs one Action button to start it.');
      if (a.type === 'disclosure') {
        const p = byKey.get(a.target), id = p && idFor(p.node);
        if (!p || !CAN_HIDE.includes(p.node.type) || !id) fail('Pick a Container, Text section or Hero with a unique id.');
        else if (p.ancestors.includes(button?.node.id) || button?.ancestors.includes(p.node.id)) fail('The Action button must be outside what it shows and hides.');
        return { ...a, htmlId: id || '', keys: p ? [p.node.id] : [] };
      }
      const matches = targetsFor(a.target);
      if (!matches.length) fail('Pick another part or class: no unambiguous matches on this page.');
      if (stateClasses(a).some(reserved)) fail('That class is already a target, or one of Site Builder’s own. Type another name.');
      const htmlId = a.target.kind === 'part' && matches.length ? idFor(matches[0].node) : '';
      if (a.operation === 'clear') return { ...a, htmlId, keys: matches.map(p => p.node.id), classes: addedClasses(page) };
      const starting = matches.map(p => attrTokens(tagFor(p.node)).includes(a.stateClass));
      if (a.operation === 'toggle' && starting.some(v => v !== starting[0])) fail('All toggle targets must start with the same state.');
      return { ...a, htmlId, keys: matches.map(p => p.node.id), starting };
    });
    if (actions.filter(a => a.type === 'disclosure').length > 1) fail('One button can show or hide only one thing.');
    return { row, buttonId, start, actions, errors };
  });
  // Conflicting writers are not bound, so neither row silently wins.
  const writers = new Map(), buttons = new Map();
  for (const r of result) {
    const add = (map,k) => { if (!map.has(k)) map.set(k,new Set()); map.get(k).add(r); };
    for(const k of r.start?.keys||[r.row.conds[0].target])add(buttons,k);
    // Clear classes can sit beside other events, as clearing up after them is its job
    for (const a of r.actions) if (a.operation !== 'clear') for (const k of a.keys) for (const c of a.type === 'disclosure' ? ['hidden'] : stateClasses(a)) add(writers, JSON.stringify([k,c]));
  }
  for (const map of [buttons,writers]) for (const group of map.values()) if (group.size > 1 && !(map===writers && [...group].every(r=>r.actions.every(a=>a.type==='send'||a.type==='classStyle'||isMatch(a))) &&
    new Set([...group].map(r=>JSON.stringify(r.actions.filter(isMatch).map(a=>[a.stateClass,a.choices.map(c=>[c.value,c.target]).sort((x,y)=>x[0].localeCompare(y[0]))])))).size===1)) for (const r of group) r.errors.push('Another event controls the same button or state.');
  return result;
}
export const blockedBehaviour = project => {
  for (const page of project.pages) {
    const bad = resolvePageEvents(project,page).find(r => r.errors.length);
    if (bad) return { page, row: bad.row, message: bad.errors[0] };
  }
  return null;
};
