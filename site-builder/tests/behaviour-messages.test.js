import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,newNode,newProject,readProject,packed} from '../src/core/tree.js';
import {newPageEvent,resolvePageEvents,readPageEvents} from '../src/core/behaviour.js';
import {behaviourDescription} from '../src/core/behaviour-script.js';
import {pageHtml} from '../src/core/generate.js';
import {copyPage} from '../src/core/pages.js';
import {replaceApp} from '../src/core/apps.js';
function fixture(){
 const project=newProject(),page=project.pages[0],app=newNode('app'),other=newNode('app'),c=newNode('actionButton'),g=newNode('actionButton'),t=newNode('heading'),u=newNode('heading');
 project.apps=[{slug:'piano',name:'Piano',device:'web',data:'media:abcdef12',messages:{sends:['picked'],listens:['choose'],choices:{picked:['C','G'],choose:['C','G']}}}];
 app.props.app=other.props.app='piano'; c.props.text='C';g.props.text='G';
 c.props.classes=g.props.classes=['letter'];t.props.classes=['c','keep'];u.props.classes=['g','keep'];t.props.anchor='c-tip';
 page.children=[app,other,c,g,t,u];
 const match={type:'changeClass',operation:'match',stateClass:'chosen',choices:[['C',{kind:'part',value:t.id}],['G',{kind:'class',value:'g'}]]};
 const row=newPageEvent(c.id,[match,{type:'send',target:app.id,message:'choose'}]);row.conds=[{type:'pressedAny',target:'letter'}];
 const back=newPageEvent(c.id,[match]);back.conds=[{type:'appSends',target:app.id,message:'picked'}];
 page.events=[row,back];
 return {project,page,app,other,c,g,t,u};
}
test('matching and sending resolve, save and copy to the correct app',()=>{
 const {project,page,app,other}=fixture();
 assert.deepEqual(resolvePageEvents(project,page).map(r=>r.errors),[[],[]]);
 const rows=behaviourDescription(project,page);
 assert.equal(rows[0].actions[1].app,rows[1].app);
 assert.equal(rows[0].actions[0].type,'match');
 assert.match(pageHtml(page,project).lines.map(l=>l.text).join('\n'),/disabled>/);
 assert.deepEqual(readProject(packed(project)).pages[0].events,page.events);
 const copy=copyPage(project,page.id);
 assert.deepEqual(resolvePageEvents(project,copy).map(r=>r.errors),[[],[]]);
 assert.notEqual(copy.events[0].actions[1].target,app.id);
 assert.notEqual(copy.events[0].actions[1].target,other.id);
});
test('conflicting writers and missing params fail; replacement removes old messages',()=>{
 const {project,page,app,c}=fixture();
 page.events[1].actions[0].choices.reverse();
 // Different order does not change the mapping, but conflicting targets do.
 page.events[1].actions[0].choices[0][1]={kind:'class',value:'c'};
 assert.ok(resolvePageEvents(project,page).every(r=>r.errors.length));
 page.events[1].actions[0]={type:'changeClass',operation:'toggle',stateClass:'chosen',target:{kind:'class',value:'g'}};
 assert.ok(resolvePageEvents(project,page).every(r=>r.errors.length));
 replaceApp(project,'piano',{name:'Other',device:'web',data:'media:abcdef12'});
 assert.equal(project.apps[0].messages,undefined);
 assert.ok(resolvePageEvents(project,page).every(r=>r.errors.length));
 const bad=structuredClone(page.events);bad[0].actions[0].stateClass='not valid';
 assert.throws(()=>readPageEvents(bad),/malformed/);
});

test('a real v15 project retains its HTML, CSS and four saved actions',async()=>{
 const {readFileSync}=await import('node:fs');
 const {siteFiles}=await import('../src/core/generate.js');
 const load=name=>readFileSync(new URL('fixtures/messages-v15/'+name,import.meta.url),'utf8');
 const old=JSON.parse(load('site.json')),project=readProject(old);
 assert.equal(old.version,15);assert.equal(project.version,VERSION);
 assert.deepEqual(project.pages[0].events,old.pages[0].events);
 for(const f of siteFiles(project).filter(f=>f.name==='index.html'||f.name.endsWith('.css')))assert.equal(f.text,load(f.name.endsWith('.css')?'style.css':f.name));
});

test('an app message can go to another app, but never back round to the first',()=>{
 const {project,page,app,other}=fixture();
 const relay=page.events[1];
 relay.actions.push({type:'send',target:other.id,message:'choose'});
 assert.deepEqual(resolvePageEvents(project,page).map(r=>r.errors),[[],[]]);
 relay.actions[1].target=app.id;
 assert.match(resolvePageEvents(project,page)[1].errors.join(),/round for ever/);
 relay.actions[1].target=other.id;
 const back=newPageEvent('x',[{type:'send',target:app.id,message:'choose'}]);back.conds=[{type:'appSends',target:other.id,message:'picked'}];
 page.events.push(back);
 const rows=resolvePageEvents(project,page);
 assert.match(rows[1].errors.join(),/round for ever/);assert.match(rows[2].errors.join(),/round for ever/);
});

test('a typed page keeps an app with the id Behaviour gives it, and leaves other ids alone',async()=>{
 const {generatedAppId}=await import('../src/core/html-to-parts.js');
 for(const id of ['app-piano','app-piano-2'])assert.equal(generatedAppId(id,'piano'),true,id);
 for(const id of ['','piano','app-pianos','app-piano-x','app-piano-2-3','my-app'])assert.equal(generatedAppId(id,'piano'),false,id);
});

test('clashing ids, capitals and a value with no target',()=>{
 const {project,page,t}=fixture();
 t.props.anchor='app-piano';
 const html=pageHtml(page,project).lines.map(l=>l.text).join('\n');
 assert.match(html,/<iframe id="app-piano-2"/);
 assert.equal(html.match(/id="app-piano"/g).length,1);
 page.events[0].actions[0].choices.push(['c',{kind:'class',value:'g'}]);
 readPageEvents(page.events); // c isn't C, so both can be there
 page.events[0].actions[0].choices.push(['C',{kind:'class',value:'g'}]);
 assert.throws(()=>readPageEvents(page.events),/malformed/);
});
