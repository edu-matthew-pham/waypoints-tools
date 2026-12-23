// node tools/lesson-audit.mjs [--content ../path/content] [--out /tmp/report] [--lesson slug]
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, mkdtempSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { load } from 'js-yaml';
import { actions } from './lesson-actions.mjs';
import { PLACES } from '../src/core/lesson-guide.js';

const here = dirname(fileURLToPath(import.meta.url));
const arg = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k)+1] : null;
const root = resolve(arg('--content') || join(here,'../../../waypoints-tutorials/content'),'code/site-builder');
const out = resolve(arg('--out') || mkdtempSync(join(tmpdir(),'lesson-audit-')));
mkdirSync(out,{recursive:true});
const read = path => readFileSync(path,'utf8');
const rev = cwd => execFileSync('git',['rev-parse','HEAD'],{cwd,encoding:'utf8'}).trim();
const site = 'http://127.0.0.1:8127/site-builder/';
const repo = 'https://raw.githubusercontent.com/edu-matthew-pham/waypoints-tutorials/main/content/code/site-builder/';
const lessons = readdirSync(root).filter(s=>existsSync(join(root,s,'lesson.md'))).map(slug=>{
  const md = read(join(root,slug,'lesson.md'));
  const steps = md.split(/^## /m).slice(1).map(s=>{
    const title = s.split('\n')[0].trim();
    const tool = load(s.match(/```step\s*([\s\S]*?)```/)[1]).tool;
    return {title,tool,words:s.replace(/```step[\s\S]*?```/,'').trim()};
  });
  return {slug,steps,order:Number(md.match(/^order: (\d+)/m)[1])};
}).sort((a,b)=>a.order-b.order);
const report = {builder:rev(here),tutorials:rev(root),lessons:[],issues:[]};
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
console.log(out);
async function open(slug,ctx) {
  if (!ctx) {
    ctx = await browser.newContext({viewport:{width:1366,height:650}});
    await ctx.addInitScript(()=>{ delete window.showSaveFilePicker; delete window.showOpenFilePicker; });
    await ctx.route('**/*',route=>{
      const url=route.request().url();
      if(url.startsWith(site)) return route.fulfill({contentType:'text/html',body:read(join(here,'../index.html'))});
      const file=resolve(root,url.slice(repo.length));
      if(url.startsWith(repo) && file.startsWith(root+'/') && existsSync(file))
        return route.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'text/plain',body:read(file)});
      return route.abort();
    });
  }
  const p=await ctx.newPage();
  p.setDefaultTimeout(4000);
  p.errors=[];
  p.on('pageerror',e=>p.errors.push(e.message));
  await p.goto(site+'?tutorial='+repo+slug+'/lesson.md');
  await p.waitForSelector('.step .dots');
  return p;
}
const active = '.step .dots [aria-current=step]';
const done = p=>p.locator(active+'.ok').isVisible();
const delay = p=>p.waitForTimeout(1650);
const clean = s=>s.replace(/\s+/g,' ').trim();
async function inspect(p,row,issue) {
  const guides=row.tool.guide||[];
  const shot=await p.evaluate(()=>{
    const q=s=>document.querySelector(s);
    const box=q('.step main');
    const overflow=box.scrollHeight-box.clientHeight;
    const marks=[...document.querySelectorAll('.guide-ring:not([hidden]),.guide-line:not([hidden])')];
    const label=q('.guide-says:not([hidden])');
    const outside=e=>{ const r=e.getBoundingClientRect(); return r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1; };
    const r=marks[0]?.getBoundingClientRect();
    const x=r?.x+r?.width/2,y=r?.y+r?.height/2;
    const hit=r&&document.elementFromPoint(x,y);
    return {overflow,label:label?.innerText,marks:marks.length,off:marks.some(outside)||(label&&outside(label)),x,y,hit:hit?.outerHTML.slice(0,100)};
  });
  if(shot.overflow>2) await issue('layout','Instructions scroll',shot.overflow+'px');
  if(!shot.marks && !shot.label) return;
  row.guides.push(shot);
  const choices=guides.filter(g=>g.label===shot.label);
  if(shot.off||shot.marks!==1||!shot.hit) await issue('guide','Guide missing or outside screen',shot.label);
  if(!choices.length) return; // The editor may also point to a typing mistake.
  const targets=choices.flatMap(g=>[].concat(g.at).map(n=>PLACES[n]));
  const matches=await p.evaluate(({targets,x,y})=>{
    const hit=document.elementFromPoint(x,y);
    return targets.some(t=>{
      if(typeof t==='string') return !!hit?.closest(t);
      if(t?.code) return !!hit?.closest('.yours,.typing');
      if(hit?.closest('.editor')) return true;
      if(hit?.tagName!=='IFRAME') return false;
      const b=hit.getBoundingClientRect();
      return !!hit.contentDocument.elementFromPoint(x-b.left,y-b.top)?.closest(t.first||t.tags);
    });
  },{targets,x:shot.x,y:shot.y});
  if(!matches) await issue('guide','Guide points elsewhere: '+shot.label,shot.hit);
}
function learner(p,row,issue,session) {
  const loc=s=>p.locator(s).first();
  const frame=p.frameLocator('.sheet iframe');
  async function click(name,s) {
    const el=typeof s==='string'?loc(s):s;
    row.moves.push(name||String(s));
    if(name) {
      await el.waitFor({state:'visible'});
      const label=await el.evaluate(e=>[e.innerText,e.title,e.getAttribute('aria-label')].filter(Boolean).join(' '));
      if(!clean(label).toLowerCase().includes(name.toLowerCase())) await issue('control','Expected '+name,clean(label));
    }
    await el.click();
  }
  async function pause(){ await delay(p); await inspect(p,row,issue); }
  async function type(text){ row.moves.push(text); await p.keyboard.type(text); }
  async function key(...keys){ for(const k of keys) await p.keyboard.press(k); }
  const code=()=>click('','.typing');
  async function pick(s,name=''){ await click(name,loc(s).locator('xpath=ancestor::label[1]')); }
  async function save(){
    const [d]=await Promise.all([p.waitForEvent('download'),click('Save','[data-do=save]')]);
    session.saved={name:d.suggestedFilename(),mimeType:'application/json',buffer:await readFileSync(await d.path())};
  }
  return {pause,click,type,key,code,pick,save,
    async incomplete(){await pause(); if(await done(p)) await issue('tick','Incomplete work marked done');},
    async see(s,text){
      let target=frame.locator(s);
      if(text) target=target.filter({hasText:text});
      await target.first().waitFor({state:'attached'});
    },
    async append(text){await code(); await key('Control+End'); await type(text);},
    async replace(old,value){
      await code();
      const raw=await p.inputValue('.typing'),at=raw.indexOf(old);
      if(at<0) throw Error('Missing '+old);
      await key('Control+Home');
      for(let i=0;i<at;i++) await key('ArrowRight');
      for(let i=0;i<old.length;i++) await key('Shift+ArrowRight');
      if(value) await type(value); else await key('Backspace');
    },
    async answer(i){await pause(); await click('', '[data-do=ask-'+i+']');},
    async preview(){await click('Preview','[data-do=preview]'); await pause();},
    async newPage(name){await click('+ Page','[data-do=add-page]'); await pause(); await type(name); await key('Enter'); await pause();},
    async add(name,text){await click(name,'.tile[data-add='+name.toLowerCase()+']'); await pause(); if(text){await type(text);await pause();}},
    panel:name=>click(name,'#panel-'+name.toLowerCase()),
    async home(){await click('Home','.pages [data-page]');await pause();},
    last:()=>click('',p.locator('.pages [data-page]').last()),
    async style(){await click('Style','[data-do=look]');await pause();},
    async edit(sel,text){
      const e=frame.locator(sel).first();
      await e.scrollIntoViewIfNeeded(); await pause();
      const r=await e.boundingBox();
      await p.mouse.dblclick(r.x+20,r.y+r.height/2);
      await key('Control+a'); await type(text); await key('Escape'); await pause();
    },
    async linkHome(){
      const select=loc('.props select');
      await select.selectOption({label:await select.locator('option',{hasText:'Home'}).first().textContent()});
    },
    async changeColour(){
      const before=await p.textContent('#code');
      await this.style(); await pick('.looks.colours input'); await pause();
      if(!before.includes('--primary:')||before===await p.textContent('#code')) await issue('result','CSS did not change');
    },
    async copyCard(){
      const card=loc('.tree [data-tag="article.card"]');
      if(!await card.isVisible()) await click('','.tree [data-tag^="div.card-row"] .twist');
      await click('Card',card); await pause(); await click('Copy','[data-tool=copy]');
    },
    async exportSite(){
      await click('Share','[data-do=share]');
      await Promise.all([p.waitForEvent('download'),click('Export website','.menu [data-do=export]')]);
    }
  };
}
async function walk(lesson) {
  const {slug,steps}=lesson;
  const rows=steps.filter(s=>s.tool);
  report.lessons.push(lesson);
  let row=rows[0],p;
  async function issue(kind,message,detail=''){
    if(report.issues.some(i=>i.slug===slug&&i.title===row.title&&i.message===message)) return;
    const file=slug+'-'+(report.issues.length+1)+'.png';
    report.issues.push({kind,slug,title:row.title,message,detail,file});
    console.log(slug,row.title,kind,message,detail);
    if(p) await p.screenshot({path:join(out,file)}).catch(()=>{});
  }
  const session={};
  try {
    p=await open(slug);
    const titles=await p.locator('.dots button').evaluateAll(els=>els.map(e=>e.title));
    for(const s of rows) if(!titles.includes(s.title)||!actions[slug]?.[s.title]) {
      row=s;await issue('coverage','Unmapped step',titles);
    }
    for(const title of Object.keys(actions[slug]||{})) if(!titles.includes(title)) await issue('coverage','Missing '+title);
    if(slug==='improve-your-own-site'){
      const before=await open('whats-inside-a-component',p.context());
      const a=learner(before,{moves:[],guides:[],tool:{}},issue,session);
      await actions['whats-inside-a-component']['Add a hero'](a);
      await a.home(); await p.reload(); await p.waitForSelector('.dots');
    }
    for(const [i,s] of rows.entries()){
      row=s; row.moves=[];row.guides=[];
      const a=learner(p,row,issue,session);
      try {
        if(await p.getAttribute(active,'title')!==row.title) await p.locator('.dots button').nth(i).click();
        await a.pause();
        if(i<rows.length-1){
          await a.click('Next','[data-do=step-next]');
          await p.waitForSelector('.dots button:nth-child('+(i+2)+')[aria-current]');
          await p.waitForTimeout(900);
          const back=await p.isVisible('[data-do=uses-step]')?'uses-step':'step-back';
          await a.click('','[data-do='+back+']');
          await p.waitForSelector('.dots button:nth-child('+(i+1)+')[aria-current]');
          row.returned=back;
          await a.pause();
        }
        await actions[slug][row.title](a);
        await delay(p);
        row.done=await done(p);
        if(!row.done) await issue('completion','No tick',await p.innerText('.step'));
        if(i<rows.length-1) await a.click('Next','[data-do=step-next]');
      } catch(e){await issue('blocked',e.message.slice(0,320),await p.innerText('.step').catch(()=>''));}
      console.log(slug,i+1,row.done,row.guides.map(g=>g.label).join('|'));
    }
    if(p.errors.length) await issue('error','Page error',p.errors);
  } catch(e){await issue('blocked',e.message.slice(0,350));}
}
try {
  const selected=lessons.filter(l=>!arg('--lesson')||l.slug.includes(arg('--lesson')));
  if(!selected.length) throw Error('No matching lessons');
  await Promise.all(selected.map(walk));
} finally {
  await browser.close();
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
}
if(report.issues.length) process.exitCode=1;
