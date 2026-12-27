import { h } from './dom.js';
import { say } from '../../../event-core/dictionary.js';
import { eligibleParts, resolvePageEvents, eventReferences } from '../core/behaviour.js';
import { classGroups, partName, prepareEvent } from '../core/behaviour-draft.js';
import { find, isShared } from '../core/tree.js';
import { OPERATIONS, actionAbout, actionFull, actionSays, clearFields, isClicked, styleFields, matchFields, sendFields, sendTo, showAction, showTrigger, startAction, triggerAbout, triggerSays, valuesFor, whenTargets } from './behaviour-messages.js';
import { isMatch, stateClasses } from '../core/behaviour-messages.js';
import { EVERYTHING, shows } from '../core/levels.js';
import { checkLook, cssNow, drawLook } from './look-table.js';
import { classArea, clearOutlines, drawClasses, pointing } from './class-view.js';
import { TYPES } from '../core/types.js';
import { analyzeCss } from '../core/custom-css.js';
import { commit, page, state, setView, undo, undoRestoresPart } from '../state.js';
import { renderPreview, onBehaviourResult, focusActionButton, pickBehaviourTarget } from './preview.js';
import { expandCss } from './css-editor.js';
import { isSiteAction } from '../core/site-values.js';
import { siteActionFields, siteTargets, startSiteAction } from './site-values.js';
import { targetField } from './target-picker.js';

const button = (text, onclick, attrs={}) => h('button',{type:'button',onclick,...attrs},text);
const hasRows = () => state.project.pages.some(p=>p.events?.length);
export const canCreateBehaviour = () => shows(state.set,'behaviour') && !state.locked && state.newEvents;
export const behaviourAvailable = () => canCreateBehaviour() || hasRows();
export const behaviourHere = () => typeof page().html !== 'string' && (canCreateBehaviour() || !!page().events?.length);
let area, selected, result, flash, timer, editor, picking, focusBack, sheetStatus, rowsArea;
const name = id => find(page(),id)?.node && partName(find(page(),id).node);
const onWords = a => a.target.kind==='class' ? 'class '+a.target.value : name(a.target.value)||a.name||(a.target.value?'missing part':'…');
const unchosen = a => a?.type==='changeClass' && !a.operation;
const actionWords = a => unchosen(a) ? (a.target.value?onWords(a)+': …':'New action') : actionSays(a) || (a.type === 'disclosure' ? say('toggle',{target:name(a.target)||a.name||(a.target?'missing section':'…')}) :
  say({add:'addClass',remove:'removeClass',toggle:'toggleClass',clear:'clearClasses'}[a.operation],{classes:a.stateClass||'…',target:onWords(a)}).replace(/^(\w+) class /,stateClasses(a).length>1?'$1 classes ':'$1 class '));
const rowName = r => name(r.conds[0].target)||r.conds[0].name||'Missing button';
const restart = () => { result = null; renderPreview(); renderBehaviour(); };
export function mountBehaviour(panel) {
  area=panel;
  rowsArea=h('div',{class:'behaviour-rows'});
  sheetStatus=h('p',{'aria-live':'polite','aria-atomic':'true',class:'behaviour-status'},'Ready to try');
  area.append(h('header',{class:'behaviour-head'},h('h2',{},'Events'),button('↻ Restart',restart,{'data-do':'behaviour-restart'})),rowsArea,sheetStatus);
  area.insertBefore(classArea(),rowsArea);
  onBehaviourResult(r=>{
    if(state.view!=='behaviour') return;
    result=r; flash=r.id; renderBehaviour();
    clearTimeout(timer); timer=setTimeout(()=>{flash=null; rowsArea.querySelectorAll('.behaviour-flash').forEach(el=>el.classList.remove('behaviour-flash'));},450);
  });
}
export function clearBehaviourResult() { result=null; flash=null; }
export function renderBehaviour() {
  if(!area || state.view!=='behaviour'){clearOutlines();return;}
  const rows=page().events||[], checked=resolvePageEvents(state.project,page());
  if(!rows.some(r=>r.id===selected))selected=null;
  const entries=checked.map(({row,errors},i)=>{
    const menu=h('div',{class:'behaviour-row-menu',hidden:true,onkeydown:e=>{if(e.key==='Escape'){e.stopPropagation();menu.hidden=true;more.setAttribute('aria-expanded','false');more.focus();}}});
    const choose=()=>{selected=row.id; rowsArea.querySelectorAll('[data-row]').forEach(el=>el.classList.toggle('behaviour-selected',el.dataset.row===selected));};
    const edit=(index=-1)=>{choose(); openEditor(row,index);};
    const more=button('⋯',()=>{choose();menu.hidden=!menu.hidden; more.setAttribute('aria-expanded',String(!menu.hidden)); if(!menu.hidden)menu.querySelector('button')?.focus();},{'aria-label':'Event '+(i+1)+' options','aria-expanded':'false'});
    menu.append(button('Change this event',()=>edit()),button('Delete this event',()=>removeRow(row)));
    const acts=row.actions.map((a,j)=>button(showAction(a,row),()=>edit(j),{...pointing(a),class:'behaviour-action','aria-label':'Change action '+(j+1)+': '+(actionFull(a,row)||actionWords(a))+actionAbout(a)}));
    return h('article',{class:'behaviour-row'+(selected===row.id?' behaviour-selected':'')+(flash===row.id?' behaviour-flash':''),'data-row':row.id,onfocusin:choose},
      h('div',{class:'behaviour-number'},String(i+1),more),h('div',{class:'behaviour-trigger-cell'},button(showTrigger(row,rowName(row)),()=>edit(),{class:'behaviour-trigger','aria-label':(triggerSays(row)||isClicked(rowName(row)))+triggerAbout(row)}),menu),
      h('div',{class:'behaviour-actions'},acts,button('+ Action',()=>openEditor(row,row.actions.length),{class:'behaviour-add-action'})),
      errors.length?h('div',{class:'behaviour-error'},errors.join(' '),' ',button('Fix this event',()=>edit()),eventReferences(row).some(undoRestoresPart)?button('Undo deletion',undo):null):null,
      result?.id===row.id?h('div',{class:'behaviour-result'},'Ran '+result.times+' '+(result.times===1?'time':'times')+' · '+result.results.join(' · ')):null);
  });
  rowsArea.replaceChildren(...[...entries,
    !rows.length?h('p',{class:'hint'},'No events on this page yet. An event says: when this happens, do that.'):null,
    canCreateBehaviour()?button('+ Add event',()=>openEditor(null),{class:'main-button','data-do':'add-event'}):null].filter(Boolean));
  drawClasses(rowsArea);
  sheetStatus.textContent=result?'Ran '+result.times+' '+(result.times===1?'time':'times')+' · '+result.results.join(' · '):'Ready to try';
}
function removeRow(row) {
  if(!window.confirm('Delete this event? Its button will stay in Design, but visitors will not see it until it has an event.'))return;
  commit(()=>{page().events=page().events.filter(r=>r.id!==row.id);});
  rowsArea.querySelector('[data-do=add-event], button')?.focus();
}
const initialAction = type => startAction(type) || (type==='disclosure'?{type,target:'',startOpen:false}:{type:'changeClass',target:{kind:'part',value:''},operation:'',stateClass:''});
function openEditor(row,index=-1) {
  if(editor)return;
  const origin=page().id, before=state.key, draft={id:row?.id,button:row?.conds[0].target||'new',label:'',actions:structuredClone(row?.actions||[]), ...(row?.conds[0].type==='pressedAny' ? {when:'any',any:row.conds[0].target,button:'new'} : row?.conds[0].type==='appSends' ? {when:'app',app:row.conds[0].target,message:row.conds[0].message,appName:row.conds[0].name,button:'new'} : {when:'button'})};
  if(index===draft.actions.length || !draft.actions.length)draft.actions.push(initialAction());
  let active=index>=0?index:0;
  focusBack=document.activeElement;
  const dlg=editor=h('dialog',{class:'window behaviour-dialog','aria-label':row?'Change this event':'Add an event'});
  const body=h('div',{class:'window-in'}), form=h('div',{class:'behaviour-form'}), cssHints=h('div',{class:'hint'}), problem=h('p',{class:'behaviour-error','aria-live':'polite','aria-atomic':'true'}), note=h('p',{class:'hint'});
  const cancel=()=>finish(false);
  const save=button(row?'Done':'Add',()=>{
    try {
      if(page().id!==origin||state.key!==before)throw new Error('The page changed. Cancel and open the event again.');
      const prepared=prepare();
      finish(true); selected=prepared.row.id;
      commit(()=>{if(prepared.customCss!==state.project.customCss&&prepared.customCss!==undefined)state.project.customCss=prepared.customCss;const original=page().children;page().children=prepared.page.children.map(n=>isShared(n)?original.find(x=>x.id===n.id)||n:n);page().events=prepared.page.events;},{message:row?'Changed the event.':'Added the event.'});
      if(prepared.button)focusActionButton(prepared.button);
    }catch(e){problem.textContent=e.message;}
  },{class:'main-button','data-do':'save-event'});
  body.append(h('header',{},h('h2',{},row?'Change this event':'Add an event'),button('Close',cancel)),form,note,problem,h('footer',{class:'behaviour-dialog-footer'},button('Cancel',cancel),save));
  dlg.append(body); document.body.append(dlg);
  dlg.addEventListener('cancel',e=>{e.preventDefault();cancel();});
  function finish(saved) {
    if(picking){stopPick(false);}
    dlg.close();dlg.remove();editor=null;
    if(!saved && focusBack?.isConnected)focusBack.focus();
  }
  const look=h('div',{class:'look'});
  const actionClasses=a=>a?.type==='classStyle'?[a.target.value.trim()].filter(Boolean):a?.type==='changeClass'&&a.operation&&a.operation!=='clear'?String(a.stateClass||'').split(/\s+/).filter(Boolean):null;
  let shownLook;
  // Several classes at once is for Everything. An event that already has them stays as it is
  function prepare() {
    for(const a of draft.actions) if(state.set<EVERYTHING && a.type==='changeClass' && /\S\s+\S/.test(a.stateClass||'') && !row?.actions.some(x=>x.stateClass===a.stateClass)) throw new Error('Type one class. Choose Everything to add or remove several at once.');
    checkLook(draft);
    const wait=draft.when==='button'&&draft.button==='new'&&!draft.label.trim(), missing=draft.actions.find(unchosen);
    if(missing&&!wait)throw new Error(missing.target.value?'Choose an action.':'Choose what to change.');
    return prepareEvent({...state.project,customCss:cssNow(draft)},origin,draft);
  }
  // The table is redrawn only when the class changes, so typing in it keeps the focus
  function refreshLook(a) {
    const names=actionClasses(a);
    if(!names){shownLook=null;look.replaceChildren();return;}
    const is=active+' '+names.join(' ');
    if(is!==shownLook){shownLook=is;drawLook(look,draft,names,a.type==='classStyle'?draw:refreshNote);}
  }
  function refreshCssHints() {
    const a=draft.actions[active], names=actionClasses(a);
    refreshLook(a);
    if(!names){cssHints.replaceChildren();return;}
    const has=r=>names.some(c=>r.classes.includes(c));
    const related=names.length?[
      ...analyzeCss(state.project.customCss||'').rules.filter(has).map(r=>['Your CSS · line '+r.line,r,{}]),
      ...analyzeCss(page().customCss||'').rules.filter(has).map(r=>['Page CSS · line '+r.line,r,{pageId:origin}])
    ]:[];
    cssHints.replaceChildren(...(related.length?related.map(([label,r,t])=>button(label,()=>{finish(false);setView('edit');expandCss(r,t);})):names.length&&!analyzeCss(cssNow(draft)).rules.some(has)?['No CSS for this class yet, so nothing on the page will look different.']:[]));
  }
  function refreshNote() {
    const step=form.querySelector('.behaviour-order [aria-pressed=true]');
    if(step)step.textContent=(active+1)+'. '+actionWords(draft.actions[active]);
    refreshCssHints();
    try {
      const prepared=prepare();
      note.textContent=[prepared.insertion&&'New button: '+prepared.insertion+'.',prepared.names.length?'New ids: '+prepared.names.join(', ')+'.':''].filter(Boolean).join(' ');
      problem.textContent='';
    }catch(e){note.textContent='';problem.textContent=e.message;}
  }
  function chooseField(label,value,options,change) {
    const select=h('select',{'aria-label':label,onchange:e=>{change(e.target.value);form.querySelector('select[aria-label="'+CSS.escape(label)+'"]')?.focus();}},...options.map(([v,t])=>Array.isArray(t)?h('optgroup',{label:v},...t.map(([v,t])=>h('option',{value:v},t))):h('option',{value:v},t)));
    select.value=value;
    return h('label',{class:'behaviour-field'},label,select);
  }
  function inputField(label,value,change) {
    return h('label',{class:'behaviour-field'},label,h('input',{value,'aria-label':label,oninput:e=>{change(e.target.value);refreshNote();}}));
  }
  const parts=()=>eligibleParts(page());
  const availableButtons=()=>parts().filter(({node:n})=>n.type==='actionButton' && !(page().events||[]).some(r=>r.id!==draft.id&&r.conds[0].target===n.id)).map(({node:n})=>[n.id,partName(n)]);
  function targetChoices() {return parts().filter(({node:n})=>TYPES[n.type].fields.some(f=>f.name==='anchor')).map(({node:n})=>[n.id,partName(n)+' ('+TYPES[n.type].label.toLowerCase()+')']);}
  let pickBanner;
  function stopPick(accept,id) {
    if(!picking)return;
    const cb=picking;picking=null;pickBanner?.remove();
    pickBehaviourTarget(null);dlg.showModal();
    if(accept)cb(id); draw();
    form.querySelector('[data-do=pick-target]')?.focus();
  }
  function beginPick(accept) {
    picking=accept;dlg.close();
    const options=targetChoices();
    pickBanner=h('div',{class:'behaviour-picker',role:'region','aria-label':'Pick a part'},
      h('strong',{},'Pick a part on the page'),chooseField('Or choose a part','',[['','Choose a part'],...options],v=>{if(v)stopPick(true,v);}),
      button('Cancel picking',()=>stopPick(false)));
    area.prepend(pickBanner);
    pickBehaviourTarget(id=>{
      let f=id&&find(page(),id);
      while(f&&!options.some(([v])=>v===f.node.id))f=f.parent&&find(page(),f.parent.id);
      if(f)stopPick(true,f.node.id);
    });
    pickBanner.querySelector('select').focus();
  }
  function draw() {
    const buttons=availableButtons();
    if(draft.button!=='new'&&!buttons.some(([v])=>v===draft.button))buttons.push([draft.button,'Missing button']);
    const a=draft.actions[active];
    const all=parts(),named=({node:n})=>({value:'part '+n.id,type:n.type,name:partName(n)});
    const groups=classGroups(page());
    const partTiles=all.filter(({node:n})=>TYPES[n.type].fields.some(f=>f.name==='anchor')).map(named);
    const classTiles=[...groups].map(([c,ns])=>({value:'class '+c,type:'class',name:c,kind:'Class, '+ns.length+(ns.length===1?' part':' parts')}));
    const matches=a?.target?.kind==='class'&&a.type==='changeClass'&&groups.get(a.target.value)||[];
    // As in App Builder: first what to change, then what to do to it, then the details. `subject` is the first of these
    const partId=a?.type==='disclosure'?a.target:a?.type==='changeClass'&&a.target?.kind==='part'?a.target.value:'';
    const subject=!a?'':a.type==='resetSite'?'reset':isSiteAction(a)?'site '+a.name:a.type==='send'?'app '+a.target:isMatch(a)?'match':a.type==='classStyle'?'look':a.type==='disclosure'?(a.target?'part '+a.target:''):a.target.value?a.target.kind+' '+a.target.value:'';
    // One that's gone from the page still says what it was
    const saved=subject.startsWith('class ')?{type:'class',name:a.target.value,kind:'Class, no matches'}:subject.startsWith('site ')?{type:'siteValue',name:'Site.'+a.name,kind:'Missing site value'}:subject.startsWith('app ')?{type:'app',name:a.name||'Missing app',kind:'Missing app'}:{name:a?.name||'Missing part',kind:'Missing part'};
    const appTiles=sendTo(draft).map(x=>({value:'app '+x.node.id,type:'app',name:x.name}));
    const subjects=[['On this page',partTiles],['Every part with a class',classTiles],
      ['Classes',[{value:'match',type:'class',name:'The part that matches a value',kind:''},{value:'look',type:'class',name:'How a class looks',kind:''}]],['Apps',appTiles],['Site values',siteTargets()]];
    const canToggle=id=>draft.when==='button'&&['section','hero'].includes(find(page(),id)?.node.type);
    const setSubject=v=>{
      const now=draft.actions[active],kind=v.split(' ')[0],value=v.slice(kind.length+1),worn=stateClasses(now)[0]||(now.type==='classStyle'?now.target.value:'');
      let next=initialAction();
      if(kind==='part'||kind==='class'){
        const target={kind,value};
        if(now.type==='disclosure'&&kind==='part'&&canToggle(value))next={type:'disclosure',target:value,startOpen:now.startOpen};
        else if(now.type==='changeClass'&&!isMatch(now)){next={...now,target};delete next.name;}
        else next={...next,target,stateClass:worn};
      }
      else if(kind==='app')next={...initialAction('send'),target:value,name:appTiles.find(t=>t.value===v)?.name};
      else if(kind==='match')next={...initialAction('match'),...(worn?{stateClass:worn}:{})};
      else if(kind==='look'){next=initialAction('classStyle');if(worn)next.target.value=worn;}
      else if(kind==='site')next=now.type==='siteValue'&&now.name===value?now:startSiteAction('siteValue',value);
      else if(kind==='reset')next=startSiteAction('resetSite');
      draft.actions[active]=next;draw();
    };
    const setAction=v=>{
      const now=draft.actions[active],target=now.type==='disclosure'?{kind:'part',value:now.target}:now.target;
      if(v==='disclosure')draft.actions[active]={type:v,target:target.value,startOpen:false};
      else draft.actions[active]={type:'changeClass',operation:v,target,...(v==='clear'?{}:{stateClass:now.stateClass||''})};
      draw();
    };
    const actionChoices=!a?[]:isSiteAction(a)?[a.type==='resetSite'?['resetSite','Reset']:['siteValue','Change it']]:a.type==='send'?[['send','Send a param']]:isMatch(a)?[['match','Match class']]:a.type==='classStyle'?[['classStyle','Set class style']]:
      [['','Choose an action'],...(a.type==='disclosure'||canToggle(partId)?[['disclosure','Show or hide']]:[]),...OPERATIONS.filter(([o])=>o!=='match'),...(state.set>=EVERYTHING||a.operation==='clear'?[['clear','Clear classes']]:[])];
    const pickPart=()=>beginPick(id=>setSubject('part '+id));
    const reorder=dir=>{const to=active+dir;[draft.actions[active],draft.actions[to]]=[draft.actions[to],draft.actions[active]];active=to;draw();};
    const groupsHere=[...groups], starts=whenTargets(buttons,groupsHere);
    const current=draft.when==='app'?'app '+draft.app+' '+draft.message:draft.when==='any'?'any '+draft.any:draft.button==='new'?'new':'button '+draft.button;
    const setWhen=v=>{
      const [when,to,message]=v.split(' ');
      if(when==='new'||when==='button'){draft.when='button';draft.button=to||'new';}
      else {draft.when=when;if(when==='any')draft.any=to;else {draft.app=to;draft.message=message;}}
      if(draft.when!=='button'&&draft.actions.length===1&&draft.actions[0].type==='disclosure')draft.actions[0]=initialAction();
      draw();
    };
    shownLook=null; // the form is new, so the table is drawn again
    form.replaceChildren(...[
      targetField('When this happens',current,starts,setWhen,{saved:draft.when==='any'?{type:'class',name:draft.any,kind:'Class, no matches'}:draft.when==='app'?{type:'app',name:draft.appName||'Missing app',kind:'Missing app or param'}:null}),
      draft.when==='button'&&draft.button==='new'?h('p',{class:'hint'},'This makes a new button on the page.'):null,
      draft.when==='button'&&draft.button==='new'?inputField('Words on the button',draft.label,v=>draft.label=v):null,
      h('h3',{},'Do this'),
      h('div',{class:'behaviour-order'},...draft.actions.map((act,i)=>button((i+1)+'. '+actionWords(act),()=>{active=i;draw();},{'aria-pressed':String(i===active)}))),
      a?h('div',{class:'behaviour-edit-action'},
        h('div',{class:'behaviour-target'},targetField('What to change',subject,subjects,setSubject,{saved,onPage:pickPart}),button('◎ Pick on page',pickPart,{'data-do':'pick-target'})),
        matches.length?h('p',{class:'hint'},matches.map(partName).join(', ')):null,
        subject?chooseField('Action',a.type==='changeClass'?a.operation:a.type,actionChoices,setAction):null,
        !subject||unchosen(a)?null:isSiteAction(a)?siteActionFields(a,chooseField,draw,refreshNote):a.type==='send'?sendFields(a,draft,chooseField,inputField,draw):isMatch(a)?matchFields(a,valuesFor(draft,groupsHere),[['Every part with a class',classTiles],['On this page',partTiles]],inputField,draw,cssHints,look):
        a.type==='classStyle'?styleFields(a,draft,valuesFor(draft,groupsHere),chooseField,inputField,draw,look,cssHints):
        a.operation==='clear'?clearFields():a.type==='disclosure'?chooseField('At the start',String(a.startOpen),[['false','Hidden'],['true','Shown']],v=>{a.startOpen=v==='true';refreshNote();}):
          h('div',{},
            inputField('Class',a.stateClass,v=>a.stateClass=v),
            state.set>=EVERYTHING&&['add','remove'].includes(a.operation)?h('p',{class:'hint'},'Separate several classes with spaces.'):null,
            look,cssHints),
        h('div',{class:'behaviour-edit-tools'},button('Move up',()=>reorder(-1),{disabled:active===0}),button('Move down',()=>reorder(1),{disabled:active===draft.actions.length-1}),
          button('Delete this action',()=>{if(draft.actions.length===1){if(row&&window.confirm('Delete the whole event?')){finish(true);commit(()=>page().events=page().events.filter(r=>r.id!==row.id));rowsArea.querySelector('[data-do=add-event],button')?.focus();}else if(!row&&window.confirm('Discard this new event?'))finish(false);return;}draft.actions.splice(active,1);active=Math.max(0,active-1);draw();})))
      :null,
      button('+ Action',()=>{draft.actions.push(initialAction());active=draft.actions.length-1;draw();})
    ].filter(Boolean));
    refreshNote();
  }
  draw();dlg.showModal();form.querySelector('.target-now')?.focus();
}
export function cancelBehaviourPick() {
  if(!picking)return false;
  area.querySelector('.behaviour-picker button')?.click();return true;
}
