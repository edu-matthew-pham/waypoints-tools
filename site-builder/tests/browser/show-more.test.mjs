import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { newProject, addAt, packed } from '../../src/core/tree.js';
import { encodeSite } from '../../src/core/share-link.js';
import { siteFiles } from '../../src/core/generate.js';
const HTML=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const TOOL='http://127.0.0.1:8154/site-builder/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
after(()=>browser.close());
const project=newProject(), page=project.pages[0];
const heading=addAt(page,'heading',null,0); heading.props.text='Team challenge';
const hint=addAt(page,'details',null,1); hint.props.label='Need a hint?'; hint.props.classes=['hint-box']; hint.children[0].props.text='Start by doubling the number of teams.';
const second=addAt(page,'details',null,2); second.props.label='Check your answer'; second.props.open='yes'; second.children[0].props.text='There are eight teams.';
project.customCss='details.hint-box { padding: 12px; border: 1px solid #bbc9d4; }\nsummary { color: purple; }';
async function open(hash='',touch=false, data=project){
  const ctx=await browser.newContext({viewport:{width:1366,height:650},hasTouch:touch});
  const p=await ctx.newPage(); const errors=[]; p.on('pageerror', e=>errors.push(e.message));
  await ctx.route('**',r=>r.request().url().startsWith(TOOL)?r.fulfill({contentType:'text/html',body:HTML}):r.abort());
  if(!hash) await p.addInitScript(data=>{if(!localStorage.getItem('site-builder.project'))localStorage.setItem('site-builder.project',data)},JSON.stringify(packed(data)));
  await p.goto(TOOL+'?level=3'+hash);
  return {p,ctx,errors};
}
async function toggle(p, frame, touch=false, shots=false){
  const a=frame.locator('details').first(), b=frame.locator('details').nth(1), s=a.locator('summary');
  await s.waitFor(); assert.equal(await a.getAttribute('open'),null);
  assert.notEqual(await b.getAttribute('open'),null);
  assert.equal(await s.evaluate(e=>getComputedStyle(e).color),'rgb(128, 0, 128)');
  if(process.env.SHOW_MORE_SHOTS&&shots&&!touch) await p.screenshot({path:process.env.SHOW_MORE_SHOTS+'/closed.png'});
  await (touch?s.tap():s.click()); assert.notEqual(await a.getAttribute('open'),null);
  assert.notEqual(await b.getAttribute('open'),null);
  if(process.env.SHOW_MORE_SHOTS&&shots&&!touch) await p.screenshot({path:process.env.SHOW_MORE_SHOTS+'/open.png'});
  await (touch?s.tap():s.click()); assert.equal(await a.getAttribute('open'),null);
  await s.focus(); await p.keyboard.press('Tab');
  assert.equal(await b.locator('summary').evaluate(e=>e.ownerDocument.activeElement===e),true);
  await p.keyboard.press('Shift+Tab');
  assert.equal(await s.evaluate(e=>e.ownerDocument.activeElement===e),true);
  await p.keyboard.press('Enter'); assert.notEqual(await a.getAttribute('open'),null);
  await p.keyboard.press('Space'); assert.equal(await a.getAttribute('open'),null);
}
test('Preview and both link modes use native mouse, touch and keyboard activation without saving the toggle', async()=>{
  const code=await encodeSite(project);
  for(const touch of [false,true]) for(const hash of ['', '#view='+code, '#open='+code]){
    const {p,ctx,errors}=await open(hash,touch);
    try {
      const shared=hash.startsWith('#view');
      if(!shared) await p.click('[data-do=preview]');
      await toggle(p,p.frameLocator(shared?'[data-sb=view-frame]':'iframe[title="Preview of your page"]'),touch,!hash);
      if(!shared) {
        await p.click('[data-do=preview]');
        await p.locator('[role=treeitem][data-text*="Start by doubling"]').click();
        const f=p.frameLocator('iframe[title="Preview of your page"]');
        assert.notEqual(await f.locator('details').first().getAttribute('open'),null);
        await p.click('[data-do=preview]');
        assert.equal(await f.locator('details').first().getAttribute('open'),null);
      }
      assert.deepEqual(errors,[]);
    } finally {await ctx.close();}
  }
});
test('Basics Add, label and open setting, class finder, undo and reload work',async()=>{
  const {p,ctx,errors}=await open('',false,newProject());
  try {
    await p.selectOption('[data-do=set]','1');
    await p.click('.tile[data-add=details]');
    await p.fill('[name=label]','Read the answer');
    await p.check('[name=open]');
    await p.click('[data-do=undo]');
    assert.equal(await p.frameLocator('iframe[title="Preview of your page"]').locator('details').getAttribute('open'),null);
    await p.click('[data-do=redo]');
    const f=p.frameLocator('iframe[title="Preview of your page"]');
    assert.notEqual(await f.locator('details').getAttribute('open'),null);
    await p.selectOption('[data-do=set]','3');
    await p.fill('[name=css-class]','hint-box');
    await p.locator('.css-classes').getByRole('button',{name:'Add class'}).click();
    await p.locator('.css-class-row').filter({hasText:'.hint-box'}).getByRole('button',{name:'Write a rule'}).click();
    await p.locator('.css-wide textarea').fill('details.hint-box { color: purple; }');
    await p.locator('.css-wide').getByRole('button',{name:'Find a class'}).click();
    await p.locator('.css-find').getByRole('button',{name:'.hint-box (1)',exact:true}).click();
    assert.match(await p.locator('.css-use-list').innerText(),/details/);
    await p.locator('.css-find').getByRole('button',{name:'Close'}).click();
    await p.locator('.css-wide').getByRole('button',{name:'Done'}).click();
    await p.reload();
    assert.equal(await f.locator('summary').textContent(),'Read the answer');
    assert.notEqual(await f.locator('details').getAttribute('open'),null);
    assert.deepEqual(errors,[]);
  } finally {await ctx.close();}
});
test('offline exported disclosure works with JavaScript disabled',async()=>{
  const ctx=await browser.newContext({javaScriptEnabled:false});
  try {
    const p=await ctx.newPage();
    await p.setContent(siteFiles(project)[0].text);
    const d=p.locator('details').first();
    await d.locator('summary').click(); assert.notEqual(await d.getAttribute('open'),null);
    await d.locator('summary').click(); assert.equal(await d.getAttribute('open'),null);
  } finally{await ctx.close();}
});

test('typed pages keep their markup and native disclosures work in the editing preview',async()=>{
  const original=newProject(), html='<details><summary>Typed hint</summary><p>Typed answer</p></details>';
  original.pages[0].html=html;
  const {p,ctx,errors}=await open('',false,original);
  try{
    const f=p.frameLocator('iframe[title="Preview of your page"]'), d=f.locator('details');
    await d.locator('summary').click(); assert.notEqual(await d.getAttribute('open'),null);
    await d.locator('summary').click(); assert.equal(await d.getAttribute('open'),null);
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('site-builder.project')).pages[0].html),html);
    assert.deepEqual(errors,[]);
  }finally{await ctx.close();}
});

test('long disclosure refits the preview when opened and closed', async()=>{
  const long=newProject(), d=addAt(long.pages[0],'details',null,0);
  for(let i=0;i<40;i++) addAt(long.pages[0],'paragraph',d.id,i+1);
  const {p,ctx}=await open('',false,long);
  try{
    await p.click('[data-do=preview]');
    const frame=p.locator('iframe[title="Preview of your page"]'), summary=p.frameLocator('iframe[title="Preview of your page"]').locator('summary');
    const closed=await frame.evaluate(e=>e.clientHeight);
    await summary.click(); await p.waitForFunction(h=>document.querySelector('iframe[title="Preview of your page"]').clientHeight>h,closed);
    await summary.click(); await p.waitForFunction(h=>document.querySelector('iframe[title="Preview of your page"]').clientHeight===h,closed);
  }finally{await ctx.close();}
});
