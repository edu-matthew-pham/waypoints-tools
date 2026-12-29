import { pageSandbox } from '../../src/page-sandbox.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { newNode, newProject } from '../../src/core/tree.js';
import { newPageEvent } from '../../src/core/behaviour.js';
import { siteFiles } from '../../src/core/generate.js';
import { encodeSite } from '../../src/core/share-link.js';

const HTML = readFileSync(new URL('../../index.html', import.meta.url),'utf8');
const TOOL = 'http://127.0.0.1:8139/site-builder/';
function fixture() {
  const project = newProject(), page = project.pages[0];
  project.name = 'Clubs';
  const menu = newNode('actionButton'), section = newNode('section'), highlight = newNode('actionButton'), cards = newNode('cards');
  Object.assign(menu.props,{text:'Menu',anchor:'menu'});
  section.props.anchor = 'club-links'; section.children[0].props.text = 'Club links';
  const link = newNode('link'); Object.assign(link.props,{text:'Chess club',href:'#club-links'}); section.children.push(link);
  const other = newNode('link'); Object.assign(other.props,{text:'Sketch club',href:'#club-links'}); section.children.push(other);
  Object.assign(highlight.props,{text:'Highlight beginner clubs',anchor:'highlight'});
  cards.children[0].props.classes = ['beginner']; cards.children[1].props.classes = ['beginner'];
  project.customCss = '.beginner.highlight { outline: 3px solid #087568; }';
  page.children = [menu,section,highlight,cards];
  page.events = [newPageEvent(menu.id,[{type:'disclosure',target:section.id,startOpen:false,name:'Club links'}]),newPageEvent(highlight.id,[{type:'changeClass',target:{kind:'class',value:'beginner'},operation:'toggle',stateClass:'highlight'}])];
  return project;
}
const launch = () => process.env.BEHAVIOUR_WEBKIT ? webkit.launch() : chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
async function exercise(root) {
  const menu = root.locator('#menu'), links = root.locator('#club-links'), highlight = root.locator('#highlight');
  await menu.waitFor({state:'visible'});
  assert.equal(await links.isVisible(),false);
  assert.equal(await menu.getAttribute('aria-controls'),'club-links');
  assert.equal(await menu.getAttribute('aria-expanded'),'false');
  await menu.focus(); await menu.press('Enter');
  assert.equal(await links.isVisible(),true);
  assert.equal(await menu.getAttribute('aria-expanded'),'true');
  assert.equal(await menu.evaluate(el=>el.ownerDocument.activeElement===el),true);
  await root.getByRole('link',{name:'Chess club'}).focus();
  await root.getByRole('link',{name:'Chess club'}).press('Escape');
  assert.equal(await links.isVisible(),false);
  assert.equal(await menu.evaluate(el=>el.ownerDocument.activeElement===el),true);
  await menu.click(); await menu.press('Space');
  assert.equal(await links.isVisible(),false);
  await highlight.click();
  assert.equal(await root.locator('.beginner.highlight').count(),2);
  assert.equal(await highlight.getAttribute('aria-pressed'),'true');
  assert.equal(await root.locator('.beginner').first().evaluate(e=>getComputedStyle(e).outlineWidth),'3px');
  await highlight.click();
  assert.equal(await root.locator('.beginner.highlight').count(),0);
  assert.equal(await highlight.getAttribute('aria-pressed'),'false');
}

test('Behaviour runtime agrees in Preview, both link modes and local exported files', async () => {
  const project = fixture(), browser = await launch();
  const out = mkdtempSync(join(tmpdir(),'sb-behaviour-'));
  try {
    const encoded = await encodeSite(project);
    for (const mode of ['', '#open='+encoded, '#view='+encoded]) {
      const ctx = await browser.newContext({viewport:{width:1366,height:768}});
      await ctx.route(TOOL+'**',r=>r.fulfill({contentType:'text/html',body:HTML}));
      if (!mode) await ctx.addInitScript(p=>{ if(!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project',JSON.stringify(p)); },project);
      const p=await ctx.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message));
      await p.goto(TOOL+mode);
      const viewer=mode.startsWith('#view=');
      if (!viewer) {
        await p.frameLocator('.sheet iframe').locator('#menu').waitFor();
        await p.click('[data-do=preview]');
      }
      const frame = p.frameLocator(viewer?'[data-sb=view-frame]':'.sheet iframe');
      await exercise(frame);
      assert.equal(await p.locator(viewer?'[data-sb=view-frame]':'.sheet iframe').getAttribute('sandbox'),pageSandbox(await p.evaluate(()=>navigator.vendor)));
      if(!viewer) {
        // Resize does not restart the current run.
        await frame.locator('#highlight').click();
        await p.setViewportSize({width:1180,height:820});
        assert.equal(await frame.locator('.beginner.highlight').count(),2);
        await frame.locator('#highlight').press('Escape');
        await p.locator('#app[data-view=edit]').waitFor();
        await p.click('[data-tab=code]');
        await p.click('[data-file=js]');
        const code=await p.$$eval('#code .line .t',lines=>lines.map(l=>l.textContent).join('\n')+'\n');
        assert.equal(code,siteFiles(project).find(f=>f.name==='js/index.js').text);
      }
      assert.deepEqual(errors,[]);
      await ctx.close();
    }
    for(const f of siteFiles(project)){ const path=join(out,f.name); mkdirSync(dirname(path),{recursive:true}); writeFileSync(path,f.text); }
    const p=await browser.newPage(); await p.goto(pathToFileURL(join(out,'index.html')).href);
    await exercise(p);
    rmSync(join(out,'js','index.js'));
    await p.reload();
    assert.equal(await p.locator('#menu').isVisible(),false);
    assert.equal(await p.locator('#club-links').isVisible(),true);
  } finally { await browser.close(); rmSync(out,{recursive:true,force:true}); }
});

test('ordered Add and Remove, initially open disclosure, changed group size and broken row', async () => {
  const project = fixture(), page = project.pages[0];
  page.events[0].actions[0].startOpen = true;
  page.children[3].children[2].props.classes = ['beginner'];
  project.customCss = ''; // class change still works without a CSS rule
  const action = page.events[1].actions[0];
  page.events[1].actions = [{...action, operation:'add'}, {...action, operation:'remove'}, {...action, operation:'add'}];
  const browser = await launch();
  try {
    const ctx = await browser.newContext({viewport:{width:1366,height:768}});
    await ctx.route(TOOL+'**',r=>r.fulfill({contentType:'text/html',body:HTML}));
    await ctx.addInitScript(p=>{ if(!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project',JSON.stringify(p)); },project);
    const p=await ctx.newPage(); await p.goto(TOOL); await p.click('[data-do=preview]');
    const f=p.frameLocator('.sheet iframe');
    await f.locator('#menu').waitFor();
    assert.equal(await f.locator('#club-links').isVisible(),true);
    await f.locator('#menu').click(); assert.equal(await f.locator('#club-links').isVisible(),false);
    for(let i=0;i<2;i++){ await f.locator('#highlight').click(); assert.equal(await f.locator('.beginner.highlight').count(),3); }
    await p.click('[data-do=preview]');
    // Delete the section in Design; the unrelated class row still runs.
    await p.locator('[role=treeitem]').filter({has:p.locator('.what',{hasText:'Text section'})}).click();
    await p.keyboard.press('Delete');
    await p.click('[data-do=preview]');
    assert.equal(await f.locator('#menu').isVisible(),false);
    await f.locator('#highlight').click(); assert.equal(await f.locator('.beginner.highlight').count(),3);
  } finally { await browser.close(); }
});
