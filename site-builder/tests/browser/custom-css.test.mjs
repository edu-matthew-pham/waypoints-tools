import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { exampleProject, packed } from '../../src/core/tree.js';
import { encodeSite, stripShareIds } from '../../src/core/share-link.js';
import { fromShare } from './top-bar.mjs';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const TOOL = 'http://127.0.0.1:8151/site-builder/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
after(() => browser.close());
async function open(project, hash = '', viewport = { width: 1366, height: 650 }, level = 3) {
  const context = await browser.newContext({viewport, acceptDownloads:true});
  const hits = [];
  await context.route('**', r => {
    if (r.request().url().startsWith(TOOL)) return r.fulfill({contentType:'text/html',body:HTML});
    if (/^https?:/.test(r.request().url())) hits.push(r.request().url());
    return r.abort();
  });
  const p = await context.newPage(), errors=[];
  p.on('pageerror', e=>errors.push(e.message));
  if (!hash) await p.addInitScript(data => { if(!localStorage.getItem('site-builder.project'))localStorage.setItem('site-builder.project', data); }, JSON.stringify(packed(project)));
  await p.goto(TOOL + '?level=' + level + '&web-pictures=any' + hash);
  return {p,context,hits,errors};
}
const editFrame = p => p.frameLocator('iframe[title="Preview of your page"]');
const viewFrame = p => p.frameLocator('[data-sb=view-frame]');
const colour = async (frame, selector) => frame.locator(selector).first().evaluate(e=>getComputedStyle(e).color);
const rawLink = project => 'j.'+Buffer.from(JSON.stringify(stripShareIds(project))).toString('base64url');

test('incomplete Your CSS still affects its own rules, not generated styles, in Preview and shared links', async () => {
  const p = exampleProject();
  p.customCss = 'h1 { color: purple; }\n.featured { colour: teal; /* unfinished';
  let a = await open(p);
  try {
    assert.equal(await colour(editFrame(a.p),'h1'),'rgb(128, 0, 128)');
    const display = await editFrame(a.p).locator('.card-row').evaluate(e=>getComputedStyle(e).display);
    assert.equal(display, 'grid');
    await a.p.click('[data-do=preview]');
    assert.equal(await colour(editFrame(a.p),'h1'),'rgb(128, 0, 128)');
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
  a = await open(p,'#view='+await encodeSite(p));
  try {
    assert.equal(await colour(viewFrame(a.p),'h1'),'rgb(128, 0, 128)');
    assert.equal(await viewFrame(a.p).locator('.card-row').evaluate(e=>getComputedStyle(e).display),'grid');
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
});

test('resource-loading Your CSS does not request anything in editing or a crafted shared link, even with web pictures enabled', async () => {
  const p = exampleProject();
  p.customCss = String.raw`h1 { color: purple; background: u\72l("https://example.test/css-pixel.png"); } .hero { cursor: url(https://example.test/cursor.png), auto; }`;
  // A separate chosen web picture permits the viewer to enable its HTTPS img-src policy.
  p.pages[0].html = '<h1>Club</h1><img src="https://example.test/chosen.png" alt="Chosen picture">';
  p.pages[0].children=[];
  let a = await open(p);
  try {
    assert.notEqual(await colour(editFrame(a.p),'h1'),'rgb(128, 0, 128)');
    await a.p.click('[data-do=preview]');
    await a.p.waitForTimeout(200);
    assert.ok(!a.hits.some(u => /css-pixel|cursor\.png/.test(u)), a.hits.join(', '));
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
  a = await open(p,'#view='+rawLink(p));
  try {
    await a.p.locator('[data-do=view-show-web]').click();
    assert.notEqual(await colour(viewFrame(a.p),'h1'),'rgb(128, 0, 128)');
    await a.p.waitForTimeout(200);
    assert.ok(a.hits.some(u=>u.includes('chosen.png')));
    assert.ok(!a.hits.some(u => /css-pixel|cursor\.png/.test(u)),a.hits.join(', '));
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
});

test('Layout editor adds a rule and a class, finds the use, pauses and expands, and survives reload', async () => {
  const a=await open(exampleProject());
  const {p}=a;
  try {
    await p.click('[data-do=look]');
    await p.locator('.css-fold summary').click();
    const box=p.locator('.css-fold [name=custom-css]');
    await box.fill('h1 { col');
    await box.press('ArrowDown'); await box.press('Enter');
    assert.equal(await box.inputValue(),'h1 { color: ');
    await box.fill('h1 { color: purple; }');
    assert.equal(await colour(editFrame(p),'h1'),'rgb(128, 0, 128)');
    await p.locator('.css-fold').getByRole('button',{name:'Pause my CSS'}).click();
    assert.notEqual(await colour(editFrame(p),'h1'),'rgb(128, 0, 128)');
    await p.locator('.css-fold').getByRole('button',{name:'Resume my CSS'}).click();
    await p.locator('.css-fold').getByRole('button',{name:'Expand'}).click();
    assert.equal(await p.locator('.css-wide textarea').inputValue(),'h1 { color: purple; }');
    await p.locator('.css-wide').getByRole('button',{name:'Done'}).click();
    await p.click('[data-do=fold-all]'); await p.locator('[role=treeitem][data-text*="Come outside"]').click();
    await p.fill('[name=css-class]','featured');
    await p.locator('.css-classes').getByRole('button',{name:'Add class'}).click();
    assert.equal(await editFrame(p).locator('h1').getAttribute('class'),'featured');
    await p.locator('.css-class-row').filter({hasText:'.featured'}).getByRole('button',{name:'Write a rule'}).click();
    const wide=p.locator('.css-wide textarea');
    assert.match(await wide.inputValue(),/\.featured \{/);
    await wide.fill('h1 { color: purple; }\n.featured { color: teal; }');
    assert.equal(await colour(editFrame(p),'h1'),'rgb(0, 128, 128)');
    await p.locator('.css-wide').getByRole('button',{name:'Find a class'}).click();
    await p.locator('.css-find').getByRole('button',{name:'.featured (1)',exact:true}).click();
    assert.match(await p.locator('.css-use-list').innerText(),/1 on this page · 1 across the site/);
    assert.match(await p.locator('.css-use-list').innerText(),/Your CSS · line 2/);
    await p.locator('.css-find').getByRole('button',{name:'Close'}).click();
    await p.locator('.css-wide').getByRole('button',{name:'Find a class'}).click();
    assert.match(await p.locator('.css-use-list').innerText(),/Your CSS · line 2/);
    await p.locator('.css-find').getByRole('button',{name:'.hero (1)',exact:true}).click();
    assert.match(await p.locator('.css-use-list').innerText(),/Generated CSS · line/);
    await p.locator('.css-find').getByRole('button',{name:'Close'}).click();
    if(process.env.CSS_SHOTS) await p.screenshot({path:process.env.CSS_SHOTS+'/custom-css-expanded.png'});
    await p.locator('.css-wide').getByRole('button',{name:'Done'}).click();
    await p.click('[data-do=look]');
    if(!await p.locator('.css-fold').evaluate(e=>e.open)) await p.locator('.css-fold summary').click();
    if(process.env.CSS_SHOTS) await p.screenshot({path:process.env.CSS_SHOTS+'/custom-css-layout.png'});
    await p.locator('[role=treeitem][data-text*="We walk, draw"]').click();
    await p.fill('[name=css-class]','intro');
    await p.locator('.css-classes').getByRole('button',{name:'Add class'}).click();
    await p.click('[data-tab=code]'); await p.click('[data-file=html]');
    assert.ok(await p.locator('#code').innerText().then(t=>t.includes('<p class="intro">')));
    await p.reload();
    assert.equal(await colour(editFrame(p),'h1'),'rgb(0, 128, 128)');
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
});

test('export and sharing select the offending line; incomplete CSS still exports and shares', async () => {
  const a=await open(exampleProject()), {p}=a;
  try {
    await p.click('[data-do=look]');
    await p.locator('.css-fold summary').click();
    await p.fill('.css-fold textarea','h1 { color: purple; }\n.hero { background: url(https://example.test/blocked.png); }');
    await fromShare(p,'export');
    const box=p.locator('.css-wide textarea');
    assert.match(await p.locator('.css-wide .css-checks').innerText(),/Line 2/);
    assert.equal(await box.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),'url(https://example.test/blocked.png)');
    await p.locator('.css-wide').getByRole('button',{name:'Done'}).click();
    await fromShare(p,'share-link');
    assert.equal(await box.isVisible(),true);
    await box.fill('h1 { color: purple; }\n.hero {');
    await p.locator('.css-wide').getByRole('button',{name:'Done'}).click();
    await fromShare(p,'share-link');
    await p.locator('[data-do=share-url]').waitFor({state:'visible'});
    await p.click('[data-do=share-close]');
    const [download]=await Promise.all([p.waitForEvent('download'),fromShare(p,'export')]);
    assert.match(readFileSync(await download.path(),'latin1'),/h1 \{ color: purple; \}\n\.hero \{/);
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
});

test('page and inline styles work across Preview and both links, with unsafe drafts omitted independently', async () => {
  const site = exampleProject(), home = site.pages[0], hero = home.children[0];
  home.customCss = 'h1 {color: green} .hero {border: 3px solid blue}';
  hero.props.inlineCss = 'border-color: purple';
  const link = await encodeSite(site);
  for (const hash of ['', '#view='+link, '#open='+link]) {
    const a = await open(site, hash);
    try {
      const frame = hash.startsWith('#view') ? viewFrame(a.p) : editFrame(a.p);
      assert.equal(await colour(frame,'h1'),'rgb(0, 128, 0)');
      assert.equal(await frame.locator('.hero').evaluate(e=>getComputedStyle(e).borderTopColor),'rgb(128, 0, 128)');
      assert.deepEqual(a.errors,[]);
    } finally { await a.context.close(); }
  }
  home.customCss = 'h1{background:url(https://example.test/css-page)}';
  hero.props.inlineCss = 'background:image-set("https://example.test/css-part" 1x)';
  for (const hash of ['', '#view='+rawLink(site)]) {
    const a = await open(site, hash);
    try {
      const frame = hash ? viewFrame(a.p) : editFrame(a.p);
      assert.equal(await frame.locator('.hero').getAttribute('style'),null);
      assert.doesNotMatch(await frame.locator('head').innerText(), /css-page/);
      assert.deepEqual(a.hits,[]);
      assert.deepEqual(a.errors,[]);
    } finally { await a.context.close(); }
  }
});

test('Everything has one removable page block and distinct inline undo, pause and line links', async () => {
  const a = await open(exampleProject(), '', undefined, 4), {p} = a;
  p.setDefaultTimeout(3500);
  try {
    await p.click('[data-do=add-page-css]');
    await p.fill('.css-wide textarea','.hero { color: green; }');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('[data-do=page-css-row]:visible').count(),1);
    await p.click('[data-tag="section.hero"]');
    await p.click('.css-inline summary');
    await p.fill('[name=inline-css]','color: purple;');
    assert.equal(await colour(editFrame(p),'.hero'),'rgb(128, 0, 128)');
    await p.click('.css-inline [data-do=pause-css]');
    assert.notEqual(await colour(editFrame(p),'.hero'),'rgb(128, 0, 128)');
    await p.click('.css-inline [data-do=pause-css]');
    await p.fill('[name=inline-css]','color: red;\nbackground: url(bad)');
    await fromShare(p,'export');
    const box = p.locator('.css-wide textarea');
    assert.equal(await box.evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),'url(bad)');
    await box.fill('color: purple;');
    await p.keyboard.press('Escape');
    await p.click('[data-do=page-css-row]');
    await p.click('.css-wide [data-do=remove-css]');
    assert.equal(await p.locator('[data-do=page-css-row]:visible').count(),0);
    await p.click('[data-do=undo]');
    assert.equal(await p.locator('[data-do=page-css-row]:visible').count(),1);
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
});

test('typed page keeps its source and copies page rules and equivalent inline styles into parts', async () => {
  const site = exampleProject(), home = site.pages[0];
  home.html = '<h1 class="club" style="color: purple">Join us</h1>\n<p style="background:url(pic)">Hi</p>';
  home.children = [];
  const a = await open(site,'',undefined,4), {p} = a;
  p.setDefaultTimeout(4000);
  try {
    await p.click('[data-do=write-page-css]');
    await p.fill('.css-wide textarea','.club {padding: 1rem}');
    await p.keyboard.press('Escape');
    assert.equal(await p.inputValue('.typing'),home.html);
    await p.click('[data-do=turn-into-parts]');
    const [before,after] = await p.evaluate(()=>JSON.parse(localStorage.getItem('site-builder.project')).pages);
    assert.equal(before.html,home.html);
    assert.equal(after.customCss,'.club {padding: 1rem}');
    assert.deepEqual(after.children[0].props.classes,['club']);
    assert.equal(after.children[0].props.inlineCss,'color: purple');
    assert.equal(after.children[1].type,'html');
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
});

test('Why purple verifies shorthand, source order, inheritance and unsupported layers in the frame', async () => {
  const site = exampleProject(), home = site.pages[0], hero = home.children[0];
  site.customCss = '.hero { border: 4px solid blue; }\n.hero { color: purple; }';
  home.customCss = '.hero {\n  border-color: green;\n  color: purple;\n}';
  hero.props.inlineCss = 'border-color: purple;';
  const a = await open(site,'',undefined,4), {p} = a;
  p.setDefaultTimeout(3500);
  try {
    await p.click('[data-tag="section.hero"]');
    await p.click('.css-why summary');
    const panel = p.locator('.css-why');
    await panel.locator('select').selectOption('border-top-color');
    assert.match(await panel.innerText(),/4px solid blue/);
    assert.match(await panel.innerText(),/green/);
    assert.match(await panel.locator('[data-winner]').innerText(),/Just this part/);
    assert.equal(await editFrame(p).locator('.hero').getAttribute('style'),hero.props.inlineCss);
    await panel.locator('select').selectOption('color');
    assert.match(await panel.locator('[data-winner]').innerText(),/Home · line 3/);
    await panel.locator('[data-winner] button').click();
    assert.equal(await p.locator('.css-wide textarea').evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),'color: purple');
    await p.keyboard.press('Escape');
    await p.click('[data-do=fold-all]');
    await p.click('[data-tag=h1]');
    await p.click('.css-why summary');
    assert.match(await panel.locator('[data-winner]').innerText(),/Inherited/);
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
  home.customCss = '@layer example { .hero { color: green; } }';
  const b = await open(site,'',undefined,4);
  try {
    await b.p.click('[data-tag="section.hero"]');
    await b.p.click('.css-why summary',{timeout:3000});
    await b.p.locator('.css-computed').waitFor({timeout:3000});
    assert.match(await b.p.locator('.css-why').innerText(),/We can’t tell which rule set this/);
    assert.equal(await b.p.locator('[data-winner]').count(),0);
  } finally { await b.context.close(); }
});

test('Why purple follows variables and an active media query, and handles importance and transitions', async () => {
  const site = exampleProject(), home = site.pages[0], hero = home.children[0];
  hero.props.inlineCss = 'color: purple';
  site.customCss = ':root { --club: teal; }\n@media (min-width: 200px) { .hero { color: var(--club) !important } }';
  home.customCss = '@media (max-width: 100px) { .hero { color: red !important } }';
  const a = await open(site,'',undefined,4), {p} = a;
  p.setDefaultTimeout(4000);
  try {
    await p.click('[data-tag="section.hero"]');
    await p.click('.css-why summary');
    await p.locator('.css-computed').waitFor();
    const winners = await p.locator('[data-winner]').allInnerTexts();
    assert.equal(winners.length,2);
    assert.match(winners[0],/Whole site · line 2/);
    assert.match(winners[1],/--club: .*teal/);
    assert.equal(await colour(editFrame(p),'.hero'),'rgb(0, 128, 128)');
    await p.click('.css-inline summary');
    await p.fill('[name=inline-css]','color: purple; transition: color 1s;');
    await p.getByText(/We can’t tell which rule set this/).first().waitFor();
    assert.deepEqual(a.errors,[]);
  } finally { await a.context.close(); }
});

test('fresh CSS AI reply keeps computed colours in both links and actual exported files', async () => {
  const {readSiteText} = await import('../../src/core/site-text-read.js');
  const {readZip} = await import('../../../shared/zip.js');
  const raw = readFileSync(new URL('../../../tests/evals/site-css-ai/css-reply.txt',import.meta.url),'utf8');
  const {project,errors}=readSiteText(raw);
  assert.deepEqual(errors,[]);
  const link = await encodeSite(project);
  const assertEvents = async frame => {
    assert.equal(await colour(frame,'h1'),'rgb(0, 128, 0)');
    assert.equal(await colour(frame,'#tournaments'),'rgb(0, 128, 128)');
  };
  for (const mode of ['view','open']) {
    const a=await open(project,'#'+mode+'='+link,undefined,4);
    try {
      const f=mode==='view'?viewFrame(a.p):editFrame(a.p);
      assert.equal(await colour(f,'h1'),'rgb(128, 0, 128)');
      if (mode==='view') await f.locator('nav').getByRole('link',{name:'Events'}).click();
      else await a.p.locator('.pages [data-page]').nth(1).click();
      await assertEvents(f);
      assert.deepEqual(a.errors,[]);
    } finally { await a.context.close(); }
  }
  const a=await open(project,'',undefined,4);
  try {
    const [dl]=await Promise.all([a.p.waitForEvent('download'),fromShare(a.p,'export')]);
    const files=await readZip(new Uint8Array(readFileSync(await dl.path())));
    const decoder=new TextDecoder();
    const offline=await a.context.newPage(), base='http://offline.test/';
    await offline.route(base+'**', r=>{
      const path = r.request().url().slice(base.length), body=files.get(path);
      return body ? r.fulfill({contentType:path.endsWith('.css')?'text/css':'text/html',body:decoder.decode(body)}) : r.abort();
    });
    await offline.goto(base+'index.html'); assert.equal(await colour(offline,'h1'),'rgb(128, 0, 128)');
    await offline.locator('nav').getByRole('link',{name:'Events'}).click(); await assertEvents(offline);
    await offline.close();
  } finally { await a.context.close(); }
});
