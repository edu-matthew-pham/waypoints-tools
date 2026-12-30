// Whole-site CSS in Layout, page and part CSS in Everything. The raw source is the only editable record.
import { h } from './dom.js';
import { analyzeCss, safePreviewCss } from '../core/custom-css.js';
import { RESERVED_CLASSES } from '../core/components.js';
import { hasHandWrittenCss } from '../core/component-looks.js';
import { pageHtml, partTag, isWritten, writtenAt, siteCss } from '../core/generate.js';
import { tagsIn } from '../core/check.js';
import { CLASS_TOKEN, find, isShared, readClasses } from '../core/tree.js';
import { shows } from '../core/levels.js';
import { commit, cssPaused, goToPage, onChange, page, pauseCss, pick, setView, state } from '../state.js';
import { openCode } from './panels.js';
import { renderProps } from './props.js';
import { selectWords } from './write.js';

export const cssOffered = () => shows(state.set, 'custom-css') || hasHandWrittenCss(state.project);
export const pageCssOffered = () => shows(state.set, 'local-css') || page().customCss !== undefined;
const pageTarget = () => ({ pageId: page().id });
const partTarget = nodeId => ({ ...pageTarget(), nodeId });
const owner = t => t.nodeId ? find(page(), t.nodeId)?.node.props : t.pageId ? page() : state.project;
const field = t => t.nodeId ? 'inlineCss' : 'customCss';
const source = (t = {}) => owner(t)?.[field(t)] || '';
const label = t => t.nodeId ? 'Just this part' : t.pageId ? 'This page only' : 'Your CSS';
const codeSelector = t => t.nodeId ? '[data-inline-css="' + CSS.escape(t.nodeId) + '"]' : t.pageId ? '[data-page-css]' : '[data-custom-line]';
let expanded, previous, openFold = null, activeClass = '';
const save = (value, key = null, t = {}) => commit(() => { owner(t)[field(t)] = value; }, { key });
export function openPageCss(range = { start: 0 }) {
  if (!pageCssOffered()) return;
  if (page().customCss === undefined) save('', null, pageTarget());
  expandCss(range, pageTarget());
}
export function pageCssSettings() {
  if (!pageCssOffered()) return '';
  return button('CSS · This page only', () => openPageCss());
}
export function inlineSettings(node) {
  if (!shows(state.set,'local-css') && node.props.inlineCss === undefined) return '';
  const target = partTarget(node.id);
  const details = h('details', { class: 'field css-inline' }, h('summary', {}, label(target)),
    h('code', { class: 'css-tag' }, partTag(node,state.project)),
    isShared(node) && h('p', { class: 'hint' }, 'This part appears on several pages. ',
      pageCssOffered() && button('Style this page only', () => openPageCss())),
    node.type === 'app' && h('p', { class: 'hint' }, 'This styles the frame. The app inside has its own styles.'));
  // Keep the folded editor out of the form until someone wants to use it.
  details.addEventListener('toggle', () => {
    if (details.open && !expanded && !details.querySelector('textarea')) details.append(editor(false, target));
  });
  return details;
}
const button = (label, fn, attrs={}) => h('button',{type:'button',onclick:fn,...attrs},label);
const classList = tag => / class="([^"]*)"/.exec(tag)?.[1].split(/\s+/).filter(Boolean) || [];
// Decode attribute entities in an inert text-only element. No page markup is inserted.
const decode = v => { const t=h('textarea'); t.innerHTML=v.replace(/</g,'&lt;'); return t.value; };
function classUses() {
  const map = new Map();
  const add = (name, usage) => { if (!map.has(name)) map.set(name, []); if (usage) map.get(name).push(usage); };
  for (const c of state.project.components || []) add(c.className);
  for (const rule of analyzeCss(source()).rules) for (const c of rule.classes) add(c);
  for (const p of state.project.pages) {
    for (const rule of analyzeCss(p.customCss).rules) for (const c of rule.classes) add(c);
    const { lines } = pageHtml(p,state.project), text = lines.map(l=>l.text).join('\n');
    for (const t of tagsIn(text)) {
      if (!t.attrs.class) continue;
      const line = text.slice(0,t.at).split('\n').length;
      for(const c of new Set(decode(t.attrs.class).split(/\s+/).filter(Boolean))) add(c,{p,line,node:lines[line-1]?.node,tag:t.name});
    }
  }
  return map;
}
function jumpUse(u) {
  if (expanded) finish();
  goToPage(u.p.id);
  if (u.node) { pick(u.node); document.querySelector('[role=treeitem][aria-selected=true]')?.scrollIntoView({block:'nearest'}); }
  else if (isWritten(u.p)) {
    openCode('html');
    const line = Math.max(0,u.line-1-writtenAt(u.p)[0]), rows=u.p.html.split('\n');
    const start=rows.slice(0,line).reduce((n,r)=>n+r.length+1,0);
    selectWords(start,start+(rows[line]?.length||0));
  }
}
export function findClass(name) {
  if(typeof name==='string')activeClass=name;
  const dlg=h('dialog',{class:'window css-find','aria-label':'Find a class'});
  const generated=analyzeCss(siteCss({...state.project,customCss:''}).map(l=>l.text).join('\n')).rules;
  const all=classUses(), result=h('div',{class:'css-use-list'}), search=h('input',{type:'search','aria-label':'Filter classes',placeholder:'Filter classes'});
  const list=h('div',{class:'css-class-list'});
  const show=name=>{
    activeClass=name;
    const uses=all.get(name)||[], here=uses.filter(u=>u.p.id===page().id).length;
    const rules=analyzeCss(source()).rules.filter(r=>r.classes.includes(name));
    const local = state.project.pages.flatMap(p => analyzeCss(p.customCss).rules
      .filter(r => r.classes.includes(name)).map(r => button(p.name+' · line '+r.line, () => {
        dlg.close(); expandCss(r, { pageId: p.id });
      })));
    const built=generated.filter(r=>r.classes.includes(name));
    result.replaceChildren(h('h3',{},'.'+name),h('p',{class:'hint'},here+' on this page · '+uses.length+' across the site'),
      ...uses.map(u=>button(u.p.name+' · '+u.tag+' · line '+u.line,()=>{dlg.close();jumpUse(u);})),
      h('h3',{},'Rules mentioning this class'),
      ...built.map(r=>button('Generated CSS · line '+r.line,()=>{dlg.close();if(expanded)finish();openCode('css');document.querySelector('[data-line=\"'+(r.line-1)+'\"]')?.scrollIntoView({block:'center'});})),
      ...local,
      ...(rules.length?rules.map(r=>button('Your CSS · line '+r.line,()=>{dlg.close();expandCss(r);})) : local.length ? [] : [h('p',{class:'hint'},'No rules in Your CSS yet.')]),
      button(rules.length?'Open rule':'Write a rule',()=>{dlg.close();writeRule(name);}));
  };
  function draw(){
    const query=search.value.trim().replace(/^\./,'').toLowerCase();
    const names=[...all.keys()].filter(c=>c.toLowerCase().includes(query)).sort();
    list.replaceChildren(...[
      ['My components',c=>(state.project.components||[]).some(x=>x.className===c)],
      ['Classes you added',c=>!RESERVED_CLASSES.has(c)&&!(state.project.components||[]).some(x=>x.className===c)],
      ['Built-in classes',c=>RESERVED_CLASSES.has(c)]
    ].flatMap(([label,test])=>{const group=names.filter(test);return group.length?[h('h3',{},label),...group.map(c=>button('.'+c+' ('+all.get(c).length+')',()=>show(c)))]:[];}));
    if(names.length)show(names.includes(activeClass)?activeClass:names[0]);
    if(!names.length)result.replaceChildren(h('p',{class:'hint'},'No matching class.'));
  }
  search.addEventListener('input',draw);
  dlg.append(h('div',{class:'window-in'},h('header',{},h('h2',{},'Find a class'),button('Close',()=>dlg.close())),search,h('div',{class:'css-find-grid'},list,result)));
  dlg.addEventListener('close',()=>dlg.remove()); document.body.append(dlg);draw();dlg.showModal();search.focus();
}
function writeRule(name) {
  const rule=analyzeCss(source()).rules.find(r=>r.classes.includes(name));
  if(rule) return expandCss(rule);
  const prefix=source()+(source().trim()?'\n\n':'');
  const text=prefix+'.'+CSS.escape(name)+' {\n'+' '.repeat(2)+'\n}';
  save(text); expandCss({start:text.length-2,end:text.length-2});
}
export function classSettings(node, redraw) {
  const extra=readClasses(node.props.classes);
  if (!shows(state.set,'custom-css') && !extra.length) return '';
  const opening=partTag(node,state.project,page());
  const used=classList(opening), input=h('input',{type:'text',placeholder:'featured','aria-label':'Class name',name:'css-class',list:'css-class-options'});
  const suggestions=h('datalist',{id:'css-class-options'},...[...classUses().keys()].filter(c=>CLASS_TOKEN.test(c)&&!used.includes(c)&&!RESERVED_CLASSES.has(c)&&!(state.project.components||[]).some(x=>x.className===c)).map(c=>h('option',{value:c})));
  const error=h('p',{class:'hint css-advice'});
  const add=()=>{
    const c=input.value.trim();
    if(!CLASS_TOKEN.test(c)) { error.textContent='Use one class name, without a dot or spaces.';return; }
    if(used.includes(c)||RESERVED_CLASSES.has(c)||(state.project.components||[]).some(x=>x.className===c)){error.textContent='That class is already used or reserved.';return;}
    commit(()=>{find(page(),node.id).node.props.classes=[...extra,c];}); redraw();
  };
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add();}});
  return h('fieldset',{class:'field css-classes'},h('legend',{},'Classes'),h('code',{class:'css-tag'},opening),
    ...used.map(c=>h('div',{class:'css-class-row'},h('code',{},'.'+c),button('Write a rule',()=>writeRule(c)),
      extra.includes(c)&&button('Remove',()=>{commit(()=>{const n=find(page(),node.id).node; n.props.classes=extra.filter(x=>x!==c);if(!n.props.classes.length)delete n.props.classes;});redraw();},{'aria-label':'Remove class '+c}))),
    h('div',{class:'css-class-row'},input,button('Add class',add)),suggestions,error);
}

const props=['color','background','background-color','font-size','font-family','font-weight','padding','margin','border','border-radius','display','gap','width','max-width','height','text-align','justify-content','align-items','grid-template-columns','flex-direction','transition','opacity','box-shadow'];
const values={color:['purple','teal','blue','red','black','white'], 'background-color':['purple','teal','white','transparent'],display:['block','flex','grid','none','inline-block'],'text-align':['left','center','right'],'justify-content':['center','space-between','flex-start','flex-end'],'align-items':['center','start','end','stretch'],'flex-direction':['row','column']};
const colourNames={purple:'#800080',teal:'#008080',blue:'#0000ff',red:'#ff0000',black:'#000000',white:'#ffffff',green:'#008000',orange:'#ffa500'};
function editor(big=false, target={}) {
  const inline = !!target.nodeId, local = !!target.pageId;
  const current = () => source(target);
  const remove = button(inline ? 'Remove inline CSS' : 'Remove page CSS', () => {
    if (expanded) finish();
    commit(() => { delete owner(target)[field(target)]; });
    renderProps(true);
  }, {'data-do':'remove-css'});
  let burst=0,last=0,selected=-1,options=[],dismissed=false;
  const box=h('textarea',{rows:8,name:inline?'inline-css':local?'page-css':'custom-css','aria-label':label(target),spellcheck:'false',autocapitalize:'off',autocomplete:'off',wrap:'off',value:current()});
  const gutter=h('div',{class:'css-gutter','aria-hidden':'true'});
  const advice=h('div',{class:'css-checks','aria-live':'polite'});
  const suggestions=h('div',{class:'css-suggestions',hidden:true,'aria-label':'CSS suggestions'});
  const swatch=h('div',{class:'css-swatch',hidden:true});
  const pause=button(cssPaused()?'Resume my CSS':'Pause my CSS',()=>{pauseCss(!cssPaused());refresh();},{'data-do':'pause-css'});
  const panel=h('div',{class:'css-editor'+(big?' css-wide':'')},big?h('h2',{},local ? label(target)+' · '+page().name : 'Your CSS · Whole site'):null,h('div',{class:'css-actions'},!inline && cssOffered() && button('Find a class',findClass),pause,
    button(big?'Done':'Expand',()=>big?finish():expandCss({start:box.selectionStart,end:box.selectionEnd},target)),button('See in Code',()=>{
      if(expanded)finish();
      openCode(local?'html':'css');
      document.querySelector(codeSelector(target))?.scrollIntoView({block:'center'});
    }), local && remove),
    h('p',{class:'hint'},inline ? 'Type a property and a value. Leave out the selector and braces.' :
      local ? 'These rules go in the head of this page, after the site stylesheet.' : 'Applies to every page. Written last in css/style.css.'),
    h('div',{class:'css-source'},gutter,box),suggestions,swatch,advice);
  const focusRange=r=>{box.focus();box.setSelectionRange(r.start,r.end??r.start);const line=box.value.slice(0,r.start).split('\n').length;box.scrollTop=Math.max(0,(line-3)*parseFloat(getComputedStyle(box).lineHeight));};
  function change(e,explicit=false){
    const now=Date.now();if(explicit||now-last>1200||e?.inputType==='insertLineBreak')burst++;last=now;
    save(box.value,explicit?null:['css',state.key,target.pageId,target.nodeId,burst].join(' '),target); if(explicit)burst++;dismissed=false;refresh();
  }
  function choose(o){box.setRangeText(o.value,o.start,o.end,'end');change(null,true);box.focus();suggestions.hidden=true;}
  function hint(){
    if(dismissed||document.activeElement!==box||box.selectionStart!==box.selectionEnd){suggestions.hidden=true;return;}
    const a=box.selectionStart,before=box.value.slice(0,a),tail=before.slice(Math.max(before.lastIndexOf('{'),before.lastIndexOf(';'))+1);
    // Don't offer completions in comments or quoted strings.
    if(before.lastIndexOf('/*')>before.lastIndexOf('*/')||/["']/.test(tail)||(!inline && before.lastIndexOf('{')<=before.lastIndexOf('}'))){suggestions.hidden=true;return;}
    const m=/([a-z-]+)$/i.exec(tail); if(!m){suggestions.hidden=true;return;}
    const token=m[1],colon=tail.indexOf(':'),property=tail.slice(0,colon).trim();
    const matches=(colon<0?props:values[property]||[]).filter(x=>x.startsWith(token)&&x!==token).slice(0,6);
    options=matches.map(x=>({label:x,start:a-token.length,end:a,value:x+(colon<0&&!/^\s*:/.test(box.value.slice(a))?': ':'')}));
    selected=-1;suggestions.hidden=!options.length;suggestions.replaceChildren(...options.map(o=>button(o.label,()=>choose(o))));
  }
  function colorHint(){
    const a=box.selectionStart, before=box.value.slice(0,a);
    const start=Math.max(before.lastIndexOf('{'),before.lastIndexOf(';'))+1;
    const tail=before.slice(start);
    if(before.lastIndexOf('/*')>before.lastIndexOf('*/')||(!inline && before.lastIndexOf('{')<=before.lastIndexOf('}'))||!tail.includes(':')) {swatch.hidden=true;return;}
    const colon=start+tail.indexOf(':')+1, rest=box.value.slice(colon).split(/[;}]/,1)[0];
    const m=/^\s*(#[0-9a-f]{3}(?:[0-9a-f]{3})?|[a-z]+)\s*(?:!important)?\s*$/i.exec(rest);
    const token=m?.[1], at=token?colon+rest.indexOf(token):0;
    if(!token||a<at||a>at+token.length||!(token.startsWith('#')||colourNames[token.toLowerCase()])){swatch.hidden=true;return;}
    swatch.hidden=false;
    const hex=colourNames[token.toLowerCase()]||(token.length===4?'#'+[...token.slice(1)].map(c=>c+c).join(''):token);
    const input=h('input',{type:'color',value:hex,'aria-label':'Change colour '+token});
    input.addEventListener('change',()=>{box.setRangeText(input.value,at,at+token.length,'end');change(null,true);box.focus();});
    swatch.replaceChildren(h('span',{},token),input);
  }
  function refresh(){
    if(box.value!==current())box.value=current();
    gutter.textContent=box.value.split('\n').map((_,i)=>i+1).join('\n');
    if (inline && !big && panel.isConnected) {
      const tag = partTag(find(page(),target.nodeId).node, state.project);
      for (const el of document.querySelectorAll('.props .css-tag')) el.textContent = tag;
    }
    remove.hidden = inline && owner(target)?.inlineCss === undefined;
    const r=analyzeCss(current(),inline), blocked=r.issues.find(i=>i.unsafe);
    const hasCompCss=!inline&&!target.pageId&&(state.project.components||[]).length&&!!current().trim();
    pause.textContent=cssPaused()?'Resume my CSS':'Pause my CSS';
    pause.title=hasCompCss?'Pauses Your CSS and My components’ looks in Preview':'';
    const partial=blocked&&!inline&&!!safePreviewCss(current(),false);
    advice.replaceChildren(...[blocked?h('p',{class:'css-advice danger'},partial?'The unsafe rule is left out of Preview. Fix it before sharing or exporting.':'Your CSS is left out of Preview. Fix the resource-loading rule before sharing or exporting.'):cssPaused()?h('p',{class:'hint'},hasCompCss?'Your CSS (including My components’ looks) is paused in Preview.':'Your CSS is paused in Preview.'):null,
      ...r.issues.slice(0,5).map(i=>button('Line '+i.line+': '+i.message,()=>focusRange(i),{class:'css-line-link'})),
      r.issues.length>5?h('p',{class:'hint'},(r.issues.length-5)+' more checks'):null,
      !r.issues.length&&current().trim()?h('p',{class:'hint'},'No CSS issues spotted.'):null,
      !current().trim()?h('p',{class:'hint'},inline?'Try ':'Try changing a heading’s colour: ',h('code',{},inline?'color: purple;':'h1 { color: purple; }')):null].filter(Boolean));
    hint();colorHint();
  }
  box.addEventListener('input',e=>change(e));box.addEventListener('scroll',()=>gutter.scrollTop=box.scrollTop);
  for(const ev of ['click','keyup','select'])box.addEventListener(ev,e=>{if(!['ArrowDown','ArrowUp','Escape','Enter'].includes(e.key))hint();colorHint();});
  box.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'&&!suggestions.hidden){e.preventDefault();e.stopPropagation();dismissed=true;suggestions.hidden=true;return;}
    if(e.key==='Escape'&&big){e.preventDefault();e.stopPropagation();finish();return;}
    if(!suggestions.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();selected=selected<0?(e.key==='ArrowDown'?0:options.length-1):(selected+(e.key==='ArrowDown'?1:options.length-1))%options.length;[...suggestions.children].forEach((b,i)=>b.classList.toggle('selected',i===selected));return;}
    if(e.key==='Enter'&&selected>=0&&!suggestions.hidden){e.preventDefault();choose(options[selected]);}
  });
  panel.target=target;panel.refresh=refresh;panel.focusRange=focusRange;refresh();return panel;
}

export function cssSettings() {
  if(!cssOffered())return '';
  const details=h('details',{class:'field css-fold',open:openFold??!!source()},h('summary',{},'Your CSS'));
  details.addEventListener('toggle',()=>openFold=details.open);
  if(expanded) details.append(button('Editing beside the page',()=>expanded.querySelector('textarea').focus()));
  else details.append(editor());
  return details;
}
export function expandCss(range={start:0,end:0}, target=range) {
  if(expanded) finish();
  if(target.pageId && target.pageId !== page().id) goToPage(target.pageId);
  if(target.nodeId) pick(target.nodeId);
  previous={view:state.view,focus:document.activeElement,scroll:document.querySelector('.css-fold textarea')?.scrollTop||0};
  if(state.view!=='edit')setView('edit');
  expanded=editor(true,target);
  document.querySelector('.left').append(expanded);document.getElementById('app').classList.add('css-expanded');
  renderProps(true);
  expanded.focusRange(range);
}
function finish(){
  if(!expanded)return;
  const target=expanded.target, box=expanded.querySelector('textarea'), range=[box.selectionStart,box.selectionEnd];
  expanded.remove();expanded=null;document.getElementById('app').classList.remove('css-expanded');
  if(previous.view!==state.view)setView(previous.view);
  renderProps(true);
  if (target.nodeId && target.nodeId === state.picked) {
    const details = document.querySelector('.css-inline');
    if (details) {
      details.append(editor(false, target));
      details.open = true;
    }
  }
  const rightBox=target.nodeId ? document.querySelector('.css-inline textarea') :
    target.pageId ? null : document.querySelector('.css-fold textarea');
  if(rightBox&&previous.view==='edit'&&(!target.nodeId||target.nodeId===state.picked)){rightBox.focus();rightBox.setSelectionRange(...range);rightBox.scrollTop=previous.scroll;}
  else if(previous.focus?.isConnected)previous.focus.focus();
}
onChange(what=>{
  const t=expanded?.target;
  if(t?.pageId && (page().id !== t.pageId || !owner(t) || (!t.nodeId && page().customCss === undefined))) {
    finish(); return;
  }
  if(expanded&&what==='view'&&state.view!=='edit'){expanded.remove();expanded=null;document.getElementById('app').classList.remove('css-expanded');}
  if(expanded&&['project','page','set'].includes(what))expanded.refresh();
});
