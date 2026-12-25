import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {newProject,newNode} from '../../src/core/tree.js';
import {newPageEvent} from '../../src/core/behaviour.js';
import {appFrameHtml} from '../../src/core/apps.js';
import {siteFiles} from '../../src/core/generate.js';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readEventText} from '../../../app-builder/src/core/event-text-read.js';
const PLAYER=readFileSync(new URL('../../../app-builder/app-player.js',import.meta.url),'utf8');
const TOOL=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const result=readEventText(`# App Messenger
- sends to the page: param picked (C, G)
- gets from the page: param choose (C, G)
# Screen Home
- Label: text; text: "Waiting"
- Pick: button; text: "Pick G"
## Pick is clicked
- Send picked = "G" to WebPage
## WebPage sends choose
- Set Label text to WebPage.choose
`);
assert.deepEqual(result.errors,[]);
const app=result.project;
function fixture(){
 const project=newProject(),page=project.pages[0],a=newNode('app'),b=newNode('app'),c=newNode('actionButton'),g=newNode('actionButton'),ct=newNode('heading'),gt=newNode('heading');
 project.apps=[{slug:'messenger',name:'Messenger',device:'web',data:'data:application/json;base64,'+Buffer.from(JSON.stringify(app)).toString('base64'),messages:{sends:['picked'],listens:['choose'],choices:{picked:['C','G'],choose:['C','G']}}}];
 a.props.app=b.props.app='messenger';c.props.text='C';g.props.text='G';c.props.classes=g.props.classes=['letters'];
 ct.props.classes=['c-tip','keep','chosen'];gt.props.classes=['g-tip','keep'];
 page.children=[c,g,ct,gt,a,b];
 const match={type:'changeClass',operation:'match',stateClass:'chosen',choices:[['C',{kind:'class',value:'c-tip'}],['G',{kind:'class',value:'g-tip'}]]};
 const send=newPageEvent(c.id,[{type:'send',target:a.id,message:'choose'},match]);send.conds=[{type:'pressedAny',target:'letters'}];
 const receive=newPageEvent(c.id,[match]);receive.conds=[{type:'appSends',target:a.id,message:'picked'}];
 page.events=[send,receive];
 return project;
}
const launch=()=>process.env.BEHAVIOUR_WEBKIT?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
async function exercise(page,root,frames) {
 await frames[0].getByText('Pick G',{exact:true}).waitFor();
 await frames[1].getByText('Pick G',{exact:true}).waitFor();
 // Page and app readiness may arrive just after the app rendered.
 await root.getByRole('button',{name:'C',exact:true}).press('Enter');
 await frames[0].getByText('C',{exact:true}).waitFor();
 assert.equal(await frames[1].getByText('Waiting',{exact:true}).count(),1);
 await frames[0].getByText('Pick G',{exact:true}).click();
 await root.locator('.g-tip.chosen.keep').waitFor();
 assert.equal(await root.locator('.c-tip.chosen').count(),0);
 await root.getByRole('button',{name:'C',exact:true}).tap();
 await root.locator('.c-tip.chosen').waitFor();
 await frames[1].getByText('Pick G',{exact:true}).click();
 assert.equal(await root.locator('.c-tip.chosen').count(),1);
 assert.equal(await root.locator('.g-tip.chosen').count(),0);
}
test('messages both ways, independent copies, in Behaviour, Preview and exported files',async()=>{
 const project=fixture(),browser=await launch(),dir=mkdtempSync(join(tmpdir(),'page-app-'));
 try {
  const context=await browser.newContext({hasTouch:true,viewport:{width:1366,height:768}});
  await context.route('http://127.0.0.1:8139/site-builder/**',r=>r.fulfill({contentType:'text/html',body:TOOL}));
  await context.route('http://127.0.0.1:8139/app-builder/app-player.js',r=>r.fulfill({contentType:'application/javascript',body:PLAYER}));
  await context.addInitScript(p=>{try{if(!localStorage.getItem('site-builder.project'))localStorage.setItem('site-builder.project',JSON.stringify(p));}catch{}},project);
  const editor=await context.newPage();await editor.goto('http://127.0.0.1:8139/site-builder/');
  await editor.getByRole('button',{name:'Options',exact:true}).click();
  await editor.getByText('Show Behaviour',{exact:true}).click();
  const root=editor.frameLocator('iframe[title="Preview of your page"]');
  await exercise(editor,root,[editor.frameLocator('.live-app-frame').nth(0),editor.frameLocator('.live-app-frame').nth(1)]);
  await editor.getByRole('tab',{name:'Design'}).click();
  await editor.click('[data-do=preview]');
  await exercise(editor,root,[editor.frameLocator('.live-app-frame').nth(0),editor.frameLocator('.live-app-frame').nth(1)]);
  await context.close();
  const files=Object.fromEntries(siteFiles(project).map(f=>[f.name,f.text]));
  files['apps/app-player.js']=PLAYER;
  files['apps/messenger/index.html']=appFrameHtml(project.apps[0],JSON.stringify(app));
  for(const [name,body] of Object.entries(files)){const path=join(dir,name);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,body);}
  const local=await browser.newContext({hasTouch:true,viewport:{width:1366,height:768}});
  const page=await local.newPage();await page.goto(pathToFileURL(join(dir,'index.html')).href);
  await exercise(page,page,[page.frameLocator('iframe.app-frame').nth(0),page.frameLocator('iframe.app-frame').nth(1)]);
  // A normal window message cannot spoof a private-channel app message.
  await page.evaluate(()=>window.postMessage({name:'picked',value:'G'},'*'));
  assert.equal(await page.locator('.c-tip.chosen').count(),1);
  await page.locator('iframe.app-frame').first().evaluate(el=>el.src=el.src);
  await page.frameLocator('iframe.app-frame').first().getByText('Waiting',{exact:true}).waitFor();
  await page.getByRole('button',{name:'G',exact:true}).click();
  await page.frameLocator('iframe.app-frame').first().getByText('G',{exact:true}).waitFor();
  await local.close();
  const http=await browser.newContext({hasTouch:true});
  await http.route('http://127.0.0.1:8140/**',route=>{
    const name=new URL(route.request().url()).pathname.slice(1)||'index.html';
    return route.fulfill({contentType:name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'text/html',body:files[name]||''});
  });
  const web=await http.newPage();await web.goto('http://127.0.0.1:8140/');
  await exercise(web,web,[web.frameLocator('iframe.app-frame').nth(0),web.frameLocator('iframe.app-frame').nth(1)]);
  await http.close();
  const noJs=await browser.newContext({javaScriptEnabled:false});const view=await noJs.newPage();
  await view.goto(pathToFileURL(join(dir,'index.html')).href);
  assert.equal(await view.getByRole('button',{name:'C',exact:true}).isDisabled(),true);
  await noJs.close();
 }finally{await browser.close();rmSync(dir,{recursive:true,force:true});}
});
