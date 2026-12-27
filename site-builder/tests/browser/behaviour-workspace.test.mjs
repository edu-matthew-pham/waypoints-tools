import test from 'node:test';
import { pickTarget, targetNow } from './pick-target.mjs';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {makeZip} from '../../../shared/zip.js';
import {newPageEvent} from '../../src/core/behaviour.js';
import {newNode,newProject} from '../../src/core/tree.js';
const HTML=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const URL_='http://127.0.0.1:8139/site-builder/';
const capture=async(p,name)=>{const dir=process.env.BEHAVIOUR_CAPTURES;if(dir){mkdirSync(dir,{recursive:true});await p.screenshot({path:join(dir,name+'.png')});}};
const launch=()=>process.env.BEHAVIOUR_WEBKIT?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
test('Behaviour workspace creates, tries, cancels and repairs the two events',async()=>{
  const project=newProject(),page=project.pages[0],section=newNode('section'),cards=newNode('cards');
  section.children[0].props.text='Club links';cards.children[0].props.classes=['beginner'];cards.children[1].props.classes=['beginner'];
  project.customCss='.beginner.highlight { outline: 3px solid #087568; }';
  page.children=[section,cards];
  const browser=await launch();
  try{
    const ctx=await browser.newContext({viewport:{width:1366,height:768},hasTouch:true});
    await ctx.route(URL_+'**',r=>r.fulfill({contentType:'text/html',body:HTML}));
    await ctx.addInitScript(p=>{if(!localStorage.getItem('site-builder.project'))localStorage.setItem('site-builder.project',JSON.stringify(p));},project);
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(URL_);
    assert.equal(await p.locator('[role=status]').count(),1,'The hidden Events panel must not replace Design status messages');
    await p.getByRole('button',{name:'Options',exact:true}).click();
    await p.getByText('Show Events',{exact:true}).click();
    await p.locator('#app[data-view=behaviour]').waitFor();
    const f=p.frameLocator('.sheet iframe');
    await p.locator('[data-do=add-event]').click();
    await p.getByLabel('Words on the button',{exact:true}).fill('Menu');
    await p.getByRole('button',{name:'◎ Pick on page'}).click();
    await p.keyboard.press('Escape');
    assert.equal(await p.getByLabel('Words on the button',{exact:true}).inputValue(),'Menu');
    await p.getByRole('button',{name:'◎ Pick on page'}).click();
    await capture(p,'picker-1366');
    const rect=await f.locator('section').boundingBox();
    await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
    await p.getByLabel('Action',{exact:true}).waitFor();
    assert.equal(await targetNow(p,'What to change'),'part '+section.id);
    assert.equal(await p.locator('.behaviour-dialog .behaviour-error').innerText(),'Choose an action.');
    await p.getByLabel('Action',{exact:true}).selectOption({label:'Show or hide'});
    await p.locator('[data-do=save-event]').click();
    await f.locator('#menu-button').waitFor();
    assert.equal(await f.locator('#club-links').isVisible(),false);
    await f.locator('#menu-button').press('Enter');
    assert.equal(await f.locator('#club-links').isVisible(),true);
    await capture(p,'sheet-1366');
    await p.setViewportSize({width:1180,height:820});
    assert.equal(await f.locator('#club-links').isVisible(),true);
    await f.locator('#menu-button').tap();
    assert.equal(await f.locator('#club-links').isVisible(),false);
    await p.locator('[data-do=add-event]').click();
    await p.getByLabel('Words on the button',{exact:true}).fill('Highlight beginner clubs');
    assert.equal(await p.getByLabel('Action',{exact:true}).count(),0,'what to change comes first, as in App Builder');
    await pickTarget(p,'What to change','class beginner');
    await p.getByLabel('Action',{exact:true}).selectOption('toggle');
    await p.getByLabel('Class',{exact:true}).fill('highlight');
    await p.locator('[data-do=save-event]').click();
    const hilite=f.getByRole('button',{name:'Highlight beginner clubs'});
    await hilite.tap();assert.equal(await f.locator('.beginner.highlight').count(),2);
    await capture(p,'sheet-1180');
    await p.locator('[data-width=phone]').click();assert.equal(await f.locator('.beginner.highlight').count(),2);
    await p.locator('[data-width=full]').click();
    await hilite.tap();assert.equal(await f.locator('.beginner.highlight').count(),0);
    await p.getByRole('button',{name:'Menu is clicked (action button)',exact:true}).click();
    assert.doesNotMatch(await p.locator('.behaviour-rows').innerText(),/\bnull\b/);
    assert.doesNotMatch(await p.locator('.behaviour-form').innerText(),/\bnull\b/);
    await p.getByLabel('At the start').selectOption('true');
    await p.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.equal(await f.locator('#club-links').isVisible(),false);
    await p.getByRole('tab',{name:'Design'}).click();
    await p.locator('[role=treeitem]').filter({has:p.locator('.what',{hasText:'Text section'})}).click();
    await p.keyboard.press('Delete');
    assert.match(await p.locator('[role=status]').textContent(),/Deleted: Text section/);
    await p.getByRole('tab',{name:'Events'}).click();
    await p.getByRole('button',{name:'Fix this event'}).waitFor();
    await capture(p,'repair-1180');
    await hilite.tap();assert.equal(await f.locator('.beginner.highlight').count(),2);
    await p.getByRole('button',{name:'Undo',exact:true}).click();
    assert.equal(await p.getByRole('button',{name:'Fix this event'}).count(),0);
    await p.locator('[data-do=set]').selectOption('1');
    assert.equal(await p.locator('[data-do=add-event]').count(),0);
    await p.getByRole('button',{name:'Menu is clicked (action button)',exact:true}).click();
    await p.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});

test('locked sets cannot start Events, and AI keeps existing events before replacing a site',async()=>{
  const browser=await launch();
  try{
    const clean=await browser.newContext();
    await clean.route(URL_+'**',r=>r.fulfill({contentType:'text/html',body:HTML}));
    const locked=await clean.newPage();await locked.goto(URL_+'?level=3&lock=1');
    await locked.getByRole('button',{name:'Options',exact:true}).click();
    assert.equal(await locked.getByText('Show Events',{exact:true}).count(),0);
    await clean.close();
    const project=newProject(),page=project.pages[0],menu=newNode('actionButton'),section=newNode('section');
    menu.props.text='Menu';menu.props.anchor='menu';section.props.anchor='links';
    page.children=[menu,section];page.events=[newPageEvent(menu.id,[{type:'disclosure',target:section.id,startOpen:false}])];
    const ctx=await browser.newContext({viewport:{width:1366,height:768}});
    await ctx.route(URL_+'**',r=>r.fulfill({contentType:'text/html',body:HTML}));
    await ctx.addInitScript(p=>{if(!localStorage.getItem('site-builder.project'))localStorage.setItem('site-builder.project',JSON.stringify(p));},project);
    const p=await ctx.newPage();await p.goto(URL_);
    await p.click('[data-do=create]');await p.click('.menu [data-do=ai]');await p.click('[data-do=ai-next]');
    await p.fill('[name=ai-reply]','# Site Replacement\n# Page Home\n- Heading 1: Replacement');
    await p.click('[data-do=ai-read]');await p.click('[data-do=ai-make]');
    const warning=p.getByRole('dialog',{name:'Keep your events'});
    await warning.getByRole('button',{name:'Cancel',exact:true}).click();
    await p.click('[data-do=ai-make]');
    await warning.getByRole('button',{name:'Keep in Recent and make the site'}).click();
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem('site-builder.project')).name==='Replacement');
    const old=await p.evaluate(()=>JSON.parse(localStorage.getItem('site-builder.project.recent'))[0].project);
    assert.equal(old.pages[0].events.length,1);
  }finally{await browser.close();}
});

test('a disclosure and editable ZIP app keep their state and independent Escape paths in Preview',async()=>{
  const browser=await launch();
  try{
    const project=newProject(),page=project.pages[0],menu=newNode('actionButton'),section=newNode('section'),app=newNode('app'),link=newNode('link');
    menu.props.text='Menu';menu.props.anchor='menu';section.props.anchor='links';link.props.text='Club links';link.props.href='#links';
    section.children.push(link,app);page.children=[menu,section];
    page.events=[newPageEvent(menu.id,[{type:'disclosure',target:section.id,startOpen:true,name:'Club links'}])];
    const appProject={version:2,name:'Counter app',device:'web',variables:[],screens:[{id:'s1',name:'Home',
      objects:[
        {name:'Label',kind:'text',instanceVars:[],instances:[{id:'o1',x:40,y:40,w:240,h:48,text:'Ready',visible:true,vars:{}}]},
        {name:'TapBtn',kind:'button',instanceVars:[],instances:[{id:'o2',x:40,y:110,w:160,h:48,text:'Tap me',visible:true,vars:{}}]}
      ],events:[{id:'e1',conds:[{type:'onClicked',target:'TapBtn'}],actions:[{type:'setText',target:'Label',value:'"Tapped"'}],children:[]}]}]};
    const ZIP=makeZip([{name:'project.json',bytes:new TextEncoder().encode(JSON.stringify(appProject))}]);
    const PLAYER=readFileSync(new URL('../../../app-builder/app-player.js',import.meta.url),'utf8');
    const ctx=await browser.newContext({viewport:{width:1366,height:768},hasTouch:true,reducedMotion:'reduce'});
    await ctx.route(URL_+'**',r=>r.fulfill({contentType:'text/html',body:HTML}));
    await ctx.route('http://127.0.0.1:8139/app-builder/app-player.js',r=>r.fulfill({contentType:'application/javascript',body:PLAYER}));
    await ctx.addInitScript(p=>{if(!localStorage.getItem('site-builder.project'))localStorage.setItem('site-builder.project',JSON.stringify(p));},project);
    const p=await ctx.newPage();p.setDefaultTimeout(8000);await p.goto(URL_);
    // Expand the section and select the actual App part, then upload an editable project ZIP.
    const outline=p.locator('[role=treeitem]').filter({has:p.locator('.what',{hasText:'Text section'})});
    await outline.click();
    if(await outline.getAttribute('aria-expanded')==='false')await p.keyboard.press('ArrowRight');
    const appRow=p.locator('[role=treeitem][data-tag="iframe.app-frame"]');
    await appRow.click();
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-do=upload-app]')]);
    await chooser.setFiles({name:'counter.app.zip',mimeType:'application/zip',buffer:Buffer.from(ZIP)});
    await p.locator('[data-do=replace-app]').waitFor();
    await p.click('[data-do=preview]');
    const frame=p.frameLocator('iframe[title="Preview of your page"]'),player=p.locator('iframe.live-app-frame'),inside=p.frameLocator('iframe.live-app-frame');
    const label=inside.locator('[data-ab="widget:Label"]'),tap=inside.locator('[data-ab="widget:TapBtn"]');
    await tap.waitFor();await tap.tap();await inside.getByText('Tapped',{exact:true}).waitFor();
    const menuButton=frame.locator('#menu');
    await menuButton.press('Enter');assert.equal(await frame.locator('#links').isVisible(),false);await player.waitFor({state:'hidden'});
    await menuButton.press('Space');assert.equal(await frame.locator('#links').isVisible(),true);await player.waitFor({state:'visible'});
    assert.equal(await label.textContent(),'Tapped');
    await frame.getByRole('link',{name:'Club links'}).focus();await frame.getByRole('link',{name:'Club links'}).press('Escape');
    assert.equal(await frame.locator('#links').isVisible(),false);assert.equal(await menuButton.evaluate(el=>el.ownerDocument.activeElement===el),true);
    await menuButton.press('Enter');await player.waitFor({state:'visible'});assert.equal(await label.textContent(),'Tapped');
    await tap.tap();await p.keyboard.press('Escape');
    await player.waitFor({state:'detached'});assert.equal(await p.locator('#app').getAttribute('data-view'),'edit');
    await p.click('[data-do=share]');await p.click('.menu [data-do=share-link]');
    assert.match(await p.locator('dialog[open]').innerText(),/app/i);
  }finally{await browser.close();}
});
