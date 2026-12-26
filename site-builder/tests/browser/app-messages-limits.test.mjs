// Messages when things go wrong: an app that's slow, never answers or sends too much. Then making the events by hand, and a site saved by 0.51.0.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {readFileSync} from 'node:fs';
import {newProject,newNode,readProject} from '../../src/core/tree.js';
import {newPageEvent} from '../../src/core/behaviour.js';
import {appFrameHtml} from '../../src/core/apps.js';
import {siteFiles} from '../../src/core/generate.js';
import {readEventText} from '../../../app-builder/src/core/event-text-read.js';
const PLAYER=readFileSync(new URL('../../../app-builder/app-player.js',import.meta.url),'utf8');
const TOOL=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const ORIGIN='http://127.0.0.1:8141/';
const browser=await (process.env.BEHAVIOUR_WEBKIT?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined}));
after(()=>browser.close());
const app=readEventText(`# App Messenger
- sends to the page: param picked (C, G)
- gets from the page: param choose (C, G)
# Screen Home
- Label: text; text: "Waiting"
- Pick: button; text: "Pick G"
- Flood: button; text: "Flood"
## Pick is clicked
- Send picked = "G" to WebPage
## Flood is clicked
### Repeat 30 times
- Send picked = "G" to WebPage
## WebPage sends choose
- Set Label text to WebPage.choose
`);
function base(){
 const project=newProject(),page=project.pages[0],a=newNode('app'),c=newNode('actionButton'),g=newNode('actionButton'),ct=newNode('heading'),gt=newNode('heading');
 project.apps=[{slug:'messenger',name:'Messenger',device:'web',data:'data:application/json;base64,'+Buffer.from(JSON.stringify(app.project)).toString('base64'),messages:{sends:['picked'],listens:['choose'],choices:{picked:['C','G'],choose:['C','G']}}}];
 a.props.app='messenger';c.props.text='C';g.props.text='G';c.props.classes=g.props.classes=['letters'];
 ct.props.classes=['c-tip'];gt.props.classes=['g-tip'];page.children=[c,g,ct,gt,a];
 return {project,page,a,c};
}
function joined(){
 const {project,page,a,c}=base();
 const match={type:'changeClass',operation:'match',stateClass:'chosen',choices:[['C',{kind:'class',value:'c-tip'}],['G',{kind:'class',value:'g-tip'}]]};
 const send=newPageEvent(c.id,[{type:'send',target:a.id,message:'choose'},match]);send.conds=[{type:'pressedAny',target:'letters'}];
 const receive=newPageEvent(c.id,[match]);receive.conds=[{type:'appSends',target:a.id,message:'picked'}];
 page.events=[send,receive];
 return project;
}
async function builder(project,player=route=>route.fulfill({contentType:'application/javascript',body:PLAYER})){
 const ctx=await browser.newContext({viewport:{width:1366,height:768}});
 await ctx.route(ORIGIN+'site-builder/**',r=>r.fulfill({contentType:'text/html',body:TOOL}));
 await ctx.route(ORIGIN+'app-builder/app-player.js',player);
 await ctx.addInitScript(p=>{try{if(!localStorage.getItem('site-builder.project'))localStorage.setItem('site-builder.project',JSON.stringify(p));}catch{}},project);
 const p=await ctx.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));
 await p.goto(ORIGIN+'site-builder/');
 await p.getByRole('button',{name:'Options',exact:true}).click();
 await p.getByText('Show Events',{exact:true}).click();
 await p.locator('#app[data-view=behaviour]').waitFor();
 return {ctx,p,root:p.frameLocator('iframe[title="Preview of your page"]'),live:p.frameLocator('.live-app-frame').first()};
}
async function exported(project,appPage){
 const files=Object.fromEntries(siteFiles(project).map(f=>[f.name,f.text]));
 files['apps/app-player.js']=PLAYER;
 for(const a of project.apps||[])files['apps/'+a.slug+'/index.html']=appFrameHtml(a,JSON.stringify(app.project));
 const ctx=await browser.newContext();
 await ctx.route(ORIGIN+'**',async route=>{
  const name=new URL(route.request().url()).pathname.slice(1)||'index.html';
  if(appPage&&name.startsWith('apps/')&&name.endsWith('index.html'))return appPage(route,files[name]);
  return route.fulfill({contentType:name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html',body:files[name]||''});
 });
 const page=await ctx.newPage();page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));
 return {ctx,page};
}

test('the test app reads without problems',()=>assert.deepEqual(app.errors,[]));

test('an app that never says ready: the rest of the event runs, and Events says so',async()=>{
 const {ctx,p,root}=await builder(joined(),r=>r.fulfill({contentType:'application/javascript',body:'/* never answers */'}));
 await root.getByRole('button',{name:'G',exact:true}).click();
 await root.locator('.g-tip.chosen').waitFor();
 assert.match(await p.locator('.behaviour-result').innerText(),/isn’t ready yet/);
 assert.deepEqual(p.errors,[]);
 await ctx.close();
 const site=await exported(joined(),r=>r.fulfill({contentType:'text/html',body:'<p>Something else</p>'}));
 await site.page.goto(ORIGIN);
 await site.page.getByRole('button',{name:'G',exact:true}).click();
 await site.page.locator('.g-tip.chosen').waitFor();
 assert.deepEqual(site.page.errors,[]);
 await site.ctx.close();
});

test('a slow app joins in when it arrives, and nothing is saved up for it',async()=>{
 let release;const held=new Promise(ok=>{release=ok;});
 const {ctx,page}=await exported(joined(),async(r,body)=>{await held;await r.fulfill({contentType:'text/html',body});});
 await page.goto(ORIGIN,{waitUntil:'commit'});
 await page.getByRole('button',{name:'C',exact:true}).click();
 await page.locator('.c-tip.chosen').waitFor();
 release();
 const frame=page.frameLocator('iframe.app-frame');
 await frame.getByText('Waiting',{exact:true}).waitFor();
 // Ready comes just after the app is drawn, so press until it's through
 for(let i=0;i<20&&!await frame.getByText('G',{exact:true}).count();i++){await page.getByRole('button',{name:'G',exact:true}).click();await page.waitForTimeout(100);}
 assert.equal(await frame.getByText('G',{exact:true}).count(),1);
 assert.deepEqual(page.errors,[]);
 await ctx.close();
});

test('more than 20 messages in a second are dropped, both ways, and Events says so',async()=>{
 const {ctx,p,root,live}=await builder(joined());
 await live.getByText('Flood',{exact:true}).click();
 await p.locator('.behaviour-result',{hasText:'Too many messages from this app'}).waitFor();
 await live.getByText('Waiting',{exact:true}).waitFor();
 const g=root.getByRole('button',{name:'G',exact:true});
 await g.evaluate(el=>{for(let i=0;i<30;i++)el.click();});
 await p.locator('.behaviour-result',{hasText:'Too many messages to this app'}).waitFor();
 await p.waitForTimeout(1100);
 await g.click();
 await p.locator('.behaviour-result',{hasText:'Sent to Messenger: param choose, value G'}).waitFor();
 assert.deepEqual(p.errors,[]);
 await ctx.close();
});

test('both events are made from the lists, and the rows read as param and value',async()=>{
 const {project,a}=base();
 const {ctx,p,root,live}=await builder(project);
 await p.locator('[data-do=add-event]').click();
 await p.getByLabel('When this happens',{exact:true}).selectOption('app '+a.id+' picked');
 assert.equal(await p.getByLabel('What to change',{exact:true}).locator('option[value^="app "]').count(),0,'its only app can’t be sent something back');
 await p.getByLabel('What to change',{exact:true}).selectOption('match');
 await p.getByLabel('Class',{exact:true}).fill('chosen');
 await p.getByLabel('If the value is C, add it to',{exact:true}).selectOption('class c-tip');
 await p.getByLabel('If the value is G, add it to',{exact:true}).selectOption('class g-tip');
 await p.locator('[data-do=save-event]').click();
 await live.getByText('Pick G',{exact:true}).click();
 await root.locator('.g-tip.chosen').waitFor();
 await p.locator('[data-do=add-event]').click();
 await p.getByLabel('When this happens',{exact:true}).selectOption('any');
 await p.getByLabel('Buttons with the class',{exact:true}).selectOption('letters');
 await p.getByLabel('What to change',{exact:true}).selectOption({label:'Messenger'});
 await p.getByLabel('Param',{exact:true}).selectOption('choose');
 await p.locator('[data-do=save-event]').click();
 await root.getByRole('button',{name:'C',exact:true}).waitFor();
 for(let i=0;i<20&&!await live.getByText('C',{exact:true}).count();i++){await root.getByRole('button',{name:'C',exact:true}).click();await p.waitForTimeout(100);}
 assert.equal(await live.getByText('C',{exact:true}).count(),1);
 const words=(await p.locator('.behaviour-rows').innerText()).replace(/\s+/g,' ');
 assert.match(words,/Messenger sends param picked/);
 assert.match(words,/Send to Messenger param choose value the button’s words/);
 assert.doesNotMatch(words,/\bnull\b|undefined|\.chosen|picked =/);
 assert.deepEqual(p.errors,[]);
 await ctx.close();
});

test('a site saved by 0.51.0 runs its four actions in Events, Preview and the export',async()=>{
 const old=JSON.parse(readFileSync(new URL('../fixtures/messages-v15/site.json',import.meta.url),'utf8'));
 const project=readProject(old);
 const run=async root=>{
  assert.equal(await root.locator('#details').isVisible(),false);
  await root.locator('#show').click();assert.equal(await root.locator('#details').isVisible(),true);
  const states=()=>root.locator('h2.a, h2.b, h2.c').evaluateAll(els=>els.map(el=>el.className));
  const before=await states();
  for(const id of ['add','remove','toggle'])await root.locator('#'+id).click();
  assert.notDeepEqual(await states(),before);
  return states();
 };
 const {ctx,p,root}=await builder(old);
 const inBehaviour=await run(root);
 await p.getByRole('tab',{name:'Design'}).click();
 await p.click('[data-do=preview]');
 assert.deepEqual(await run(root),inBehaviour);
 assert.deepEqual(p.errors,[]);
 await ctx.close();
 const site=await exported(project);await site.page.goto(ORIGIN);
 assert.deepEqual(await run(site.page),inBehaviour);
 assert.deepEqual(site.page.errors,[]);
 await site.ctx.close();
});
