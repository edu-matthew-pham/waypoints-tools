import { CLASS_TOKEN, readClasses, walk } from './tree.js';
import { tagsIn } from './check.js';
import { plainValue } from '../../../shared/app-messages.js';
import { STYLES, changesStyle, plainCss, readable, styleVar } from './class-style.js';

export const isMatch = a => a?.type === 'changeClass' && a.operation === 'match';
// The classes one action names. Add and Remove can take several, separated by spaces; Clear names none
export const stateClasses = a => a?.type === 'changeClass' && typeof a.stateClass === 'string' ? a.stateClass.split(' ').filter(Boolean) : [];
// Every class this page's events can add: what Clear classes takes off
export const addedClasses = page => [...new Set((page.events || []).flatMap(r => r.actions).filter(a => ['add','toggle','match'].includes(a.operation)).flatMap(stateClasses))];
const appNodes = page => typeof page.html === 'string' ? [] : [...walk(page)].map(f=>f.node).filter(n=>n.type==='app' && n.props.app);
export const talkingApps = (project,page) => appNodes(page).map(node=>{
  const app=(project.apps || []).find(a=>a.slug===node.props.app);
  return { node, app, name:node.props.title || app?.name || 'App', messages:app?.messages };
}).filter(a=>a.messages);
export const appById = (project,page,id) => talkingApps(project,page).find(a=>a.node.id===id);
// The boxes on this page's forms that an app here fills in (field.from). A form that's only a button has no boxes to fill
export const filledBoxes = page => {
  const here=new Set(appNodes(page).map(n=>n.props.app));
  return typeof page.html === 'string' ? [] : [...walk(page)].flatMap(({node:n})=>n.type==='form'&&!n.props.google?.page ? (n.props.fields||[]).filter(f=>f.from&&here.has(f.from.app)) : []);
};
// Whether the page has a script of its own: its events, or an app that fills in a form
export const hasScript = page => !!page.events?.length || filledBoxes(page).length>0;
export const boxFrom = from => from.app+'.'+from.message;
// One for each app and message that fills in a box: { app: its id on the page, name, message, from, count }
export const fillRows = (project,page) => {
  const boxes=filledBoxes(page), froms=[...new Map(boxes.map(f=>[boxFrom(f.from),f.from]))];
  return froms.flatMap(([from,{app:slug,message}])=>talkingApps(project,page).filter(a=>a.app.slug===slug&&a.messages.sends.includes(message))
    .map(a=>({app:appHtmlId(page,a.node),name:a.name,message,from,choices:Object.hasOwn(a.messages.choices,message)?a.messages.choices[message]:[],count:boxes.filter(f=>boxFrom(f.from)===from).length})));
};
export const usesApp = (page,node) => filledBoxes(page).some(f=>f.from.app===node.props.app) || (page.events || []).some(r=>r.conds[0].type==='appSends' && r.conds[0].target===node.id || r.actions.some(a=>a.type==='send' && a.target===node.id));
export const keepsWords = (page,node) => node.type==='actionButton' && (page.events || []).some(r=>r.conds[0].type==='pressedAny' && readClasses(node.props.classes).includes(r.conds[0].target));
export function appHtmlId(page,node) {
  const used=new Set();
  for(const {node:n} of walk(page)) {
    if(n.props.anchor) used.add(n.props.anchor);
    if(n.type==='html') for(const t of tagsIn(n.props.html || '')) if(t.attrs.id) used.add(t.attrs.id);
  }
  for(const n of appNodes(page)) {
    if(!usesApp(page,n)) continue;
    const base='app-'+n.props.app;let id=base,i=2;
    while(used.has(id))id=base+'-'+i++;
    if(n===node || n.id===node.id)return id;
    used.add(id);
  }
  return '';
}
const text=(v,max=200)=>typeof v==='string' && v.length>0 && v.length<=max;
const token=v=>text(v)&&CLASS_TOKEN.test(v);
const only=(v,fields)=>v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).every(k=>fields.includes(k));
const targetOK=t=>only(t,['kind','value'])&&(t.kind==='part'?text(t.value):t.kind==='class'&&token(t.value));
export const condOK=c=>c?.type==='pressed' ? only(c,['type','target','name']) && text(c.target) && (c.name===undefined||text(c.name))
  : c?.type==='pressedAny' ? only(c,['type','target'])&&token(c.target)
  : c?.type==='appSends'&&only(c,['type','target','message','name'])&&text(c.target)&&text(c.message)&&(c.name===undefined||text(c.name));
export const messageActionOK=a=>a?.type==='send' ? only(a,['type','target','message','value','name'])&&text(a.target)&&text(a.message)&&(a.value===undefined||plainValue(a.value)!==undefined)&&(a.name===undefined||text(a.name))
  : isMatch(a) ? only(a,['type','operation','stateClass','choices'])&&token(a.stateClass)&&Array.isArray(a.choices)&&a.choices.length>0&&a.choices.every(c=>Array.isArray(c)&&c.length===2&&text(c[0],1000)&&targetOK(c[1]))&&new Set(a.choices.map(c=>c[0])).size===a.choices.length
  : a?.type==='classStyle' ? styleOK(a) : null;
const styleOK=a=>only(a,['type','target','property','value','choices'])&&targetOK(a.target)&&a.target.kind==='class'&&Object.hasOwn(STYLES,a.property)
  &&(a.value===undefined||plainCss(a.value))&&(a.choices===undefined||a.value===undefined&&Array.isArray(a.choices)&&a.choices.length>0&&a.choices.every(c=>Array.isArray(c)&&c.length===2&&text(c[0],1000)&&plainCss(c[1]))&&new Set(a.choices.map(c=>c[0])).size===a.choices.length);
export function readStyle(project,a,fail) {
  const name=a.target.value;
  if(!readable(project.customCss))fail('Your CSS has something to fix before an event can change a look.');
  else if(!changesStyle(project.customCss,name,a.property))fail('Class '+name+' needs a '+a.property+' line in Your CSS that this event can change.');
  return {...a,variable:styleVar(name,a.property),keys:[]};
}
export function readTrigger(project,page,c,eligible,targetsFor,fail) {
  if(c.type==='pressedAny') {
    const found=targetsFor({kind:'class',value:c.target});
    if(!found.length||found.some(p=>p.node.type!=='actionButton'||!p.node.props.text.trim())) fail('Every part with class '+c.target+' must be an Action button with a label.');
    return {buttonClass:c.target,count:found.length,keys:found.map(p=>p.node.id)};
  }
  const a=appById(project,page,c.target);
  if(!a||!a.messages.sends.includes(c.message)) {fail((a?.name||c.name||'That app')+' no longer sends param '+c.message+'. Pick another.');return {keys:[]};}
  return {app:appHtmlId(page,a.node),appName:a.name,message:c.message,choices:Object.hasOwn(a.messages.choices,c.message)?a.messages.choices[c.message]:[],keys:[c.target+' '+c.message]};
}
// Would a message to this app, because of one from that app, come back to where it started? Straight away or through other apps
function sendsBack(page,from,to) {
  const seen=new Set(), next=[to];
  while(next.length) {
    const at=next.pop();
    if(at===from)return true;
    if(seen.has(at))continue;
    seen.add(at);
    for(const r of page.events)if(r.conds[0].type==='appSends'&&r.conds[0].target===at)for(const x of r.actions)if(x.type==='send')next.push(x.target);
  }
  return false;
}
export function readSend(project,page,a,c,fail) {
  const to=appById(project,page,a.target);
  if(!to||!to.messages.listens.includes(a.message))fail((to?.name||a.name||'That app')+' no longer gets param '+a.message+'. Pick another.');
  if(c.type==='appSends'&&sendsBack(page,c.target,a.target))fail('An app can’t be sent something because of its own message: it could go round for ever.');
  const allowed=to && Object.hasOwn(to.messages.choices,a.message)?to.messages.choices[a.message]:[];
  if(a.value!==undefined&&allowed.length&&!allowed.includes(String(a.value)))fail('Param '+a.message+' can have the values '+allowed.join(', ')+'.');
  return {...a,app:to?appHtmlId(page,to.node):'',appName:to?.name||'',allowed,keys:[]};
}
export function readMatch(a,targetsFor,idFor,reserved,fail) {
  const choices=a.choices.map(([value,t])=>{
    const found=targetsFor(t);
    if(!found.length)fail('Pick the part to mark for value '+value+'.');
    return {value,target:t,htmlId:t.kind==='part'&&found.length?idFor(found[0].node):'',keys:found.map(p=>p.node.id)};
  });
  if(reserved(a.stateClass))fail('That class is already a target, or one of Site Builder’s own. Type another name.');
  return {...a,choices,keys:[...new Set(choices.flatMap(c=>c.keys))]};
}
