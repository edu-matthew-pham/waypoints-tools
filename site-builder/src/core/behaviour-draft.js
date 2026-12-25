// Prepare an entire edit without touching the current project or its Undo history.
import { eligibleParts, newPageEvent, resolvePageEvents, readPageEvents } from './behaviour.js';
import { addAt, find, slug, cantHold, readClasses } from './tree.js';
import { pageHtml } from './generate.js';
import { tagsIn } from './check.js';
import { isMatch } from './behaviour-messages.js';
import { TYPES, titleOf } from './types.js';

export const partName = n => n?.props.text || (n?.children && titleOf(n)) || n?.props.anchor || TYPES[n?.type]?.label || 'Missing part';
export function classGroups(page) {
  const groups = new Map();
  for (const {node} of eligibleParts(page)) for (const c of readClasses(node.props.classes)) {
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(node);
  }
  return groups;
}
export function prepareEvent(project, pageId, draft) {
  const next = structuredClone(project), page = next.pages.find(p => p.id === pageId);
  if (!page || typeof page.html === 'string') throw new Error('Choose a built page.');
  if (!draft.actions.length) throw new Error('Add at least one action.');
  const parts = eligibleParts(page), node = id => parts.find(p => p.node.id === id)?.node;
  const tags = [...tagsIn(pageHtml(page,next).lines.map(l=>l.text).join('\n'))];
  const used = new Set(tags.map(t => t.attrs.id).filter(Boolean));
  const names = [];
  const anchor = n => {
    if (!n) throw new Error('Pick an existing part.');
    if (!TYPES[n.type].fields.some(f=>f.name==='anchor')) throw new Error('Pick a part that can have an id.');
    if (n.props.anchor) return n.props.anchor;
    const base = slug(partName(n)).replace(/^[\d-]+/, '') || 'part';
    let id = base, i = 2;
    while (used.has(id)) id = base + '-' + i++;
    used.add(id); n.props.anchor = id; names.push(id); return id;
  };
  const byButton=!draft.when||draft.when==="button";
  let button=byButton?node(draft.button):null;
  let insertion = '';
  if (byButton && draft.button === 'new') {
    const label = draft.label.trim();
    if (!label || label.length > 200) throw new Error('Give the Action button a label (up to 200 characters).');
    const first = draft.actions[0], target = first.type==='send'||isMatch(first)?null:first.type === 'disclosure' ? node(first.target) :
      first.target.kind === 'part' ? node(first.target.value) : classGroups(page).get(first.target.value)?.[0];
    const top = target && page.children.find(n => n.id === target.id || parts.find(p=>p.node.id===target.id)?.ancestors.includes(n.id));
    let index = top ? page.children.indexOf(top) : page.children.length;
    if (!top && page.children.at(-1)?.type === 'footer') index--;
    if (cantHold(page,null,{type:'actionButton'})) throw new Error('An Action button cannot go here.');
    button = addAt(page,'actionButton',null,index);
    button.props.text = label;
    insertion = top ? 'Before ' + partName(top) : 'At the end of the page';
  }
  if(byButton && button?.type!=='actionButton')throw new Error('Pick an Action button.');
  if(button)anchor(button);
  if(draft.when==='any'&&!draft.any)throw new Error('Pick the class your buttons have.');
  const actions = draft.actions.map(a => {
    if(a.type==='send'){
      if(!a.target||!a.message)throw new Error('Pick the app and the param to send.');
      return a;
    }
    if(isMatch(a)){
      if(!a.stateClass)throw new Error('Give the class to add to the one that matches.');
      const choices=a.choices.filter(([v,t])=>v&&t.value);
      if(!choices.length)throw new Error('Pick the part to mark for at least one value.');
      for(const [,t] of choices)if(t.kind==='part')anchor(node(t.value));
      return {...a,choices};
    }
    if (a.type === 'disclosure') {
      const n = node(a.target); anchor(n); return {...a, name: partName(n).slice(0,200)};
    }
    if (a.target.kind === 'part') { const n = node(a.target.value); anchor(n); return {...a,name:partName(n).slice(0,200)}; }
    const group = classGroups(page).get(a.target.value) || [];
    return {...a,name:('.'+a.target.value).slice(0,200)};
  });
  const row=newPageEvent(button?.id||'x',actions,partName(button).slice(0,200));
  if(draft.when==='any')row.conds=[{type:'pressedAny',target:draft.any}];
  if(draft.when==='app')row.conds=[{type:'appSends',target:draft.app,message:draft.message,...(draft.appName?{name:draft.appName}:{})}];
  if (draft.id) row.id = draft.id;
  const rows = page.events ||= [], at = rows.findIndex(r => r.id === row.id);
  if (at < 0) rows.push(row); else rows[at] = row;
  readPageEvents(rows);
  const checked = resolvePageEvents(next,page).find(r => r.row.id === row.id);
  if (checked.errors.length) throw new Error(checked.errors.join(' '));
  return {page,row,button:button?.id,insertion,names};
}
