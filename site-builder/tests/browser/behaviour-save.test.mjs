// Stage 1 checks the real editor's project history before adding the runtime and workspace.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { readFileSync } from 'node:fs';
import { newProject, newNode } from '../../src/core/tree.js';
import { newPageEvent } from '../../src/core/behaviour.js';
import { fromFile } from './top-bar.mjs';
const HTML = readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const TOOL = 'http://127.0.0.1:8124/site-builder/';
test('Behaviour rows survive actual Undo, reload and Recent', async () => {
  const browser = process.env.BEHAVIOUR_WEBKIT ? await webkit.launch() : await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    const project = newProject(); project.name = 'Clubs';
    const page = project.pages[0], button = newNode('actionButton'), section = newNode('section');
    button.props.anchor='menu'; section.props.anchor='links';
    page.children=[button,section];
    page.events=[newPageEvent(button.id,[{type:'disclosure',target:section.id,startOpen:false}])];
    const ctx = await browser.newContext({viewport:{width:1366,height:768}});
    await ctx.route(TOOL+'**',r=>r.fulfill({contentType:'text/html',body:HTML}));
    await ctx.addInitScript(p=>{ if(!localStorage.getItem('site-builder.project')) localStorage.setItem('site-builder.project',JSON.stringify(p)); },project);
    const p = await ctx.newPage(); const errors=[]; p.on('pageerror',e=>errors.push(e.message));
    await p.goto(TOOL);
    const saved = () => p.evaluate(()=>JSON.parse(localStorage.getItem('site-builder.project')));
    await p.locator('[role=treeitem]').filter({has:p.locator('.what',{hasText:'Action button'})}).click();
    await p.fill('.props [name=text]','Menu');
    assert.deepEqual((await saved()).pages[0].events,page.events);
    await p.click('[data-do=undo]');
    assert.deepEqual((await saved()).pages[0].events,page.events);
    await p.reload();
    assert.deepEqual((await saved()).pages[0].events,page.events);
    await fromFile(p,'new');
    await p.click('[data-do=file]');
    await p.click('[data-recent="0"]');
    assert.equal((await saved()).name,'Clubs');
    assert.deepEqual((await saved()).pages[0].events,page.events);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});
