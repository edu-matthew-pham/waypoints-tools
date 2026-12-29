// Follows each plan's "How people use it" in a real browser, by what's on the screen, so an app made in App Builder and a plain web page
// from the same plan are tested the same way. Nothing here calls an AI, and it isn't part of `npm test`.
//
//   node tests/evals/plans/browser.mjs <replies folder> [part of a name]
//
// The folder has <case>.plan.md, and beside it <case>.app.md (App Builder text) or <case>.html.md (one web page), or both.
// Look by hand at everything marked ✗: a step marked (only elsewhere) passes, as the words are on the page, just not beside that name.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { readPlan } from '../../../src/core/app-plan.js';
import { readEventText } from '../../../src/core/event-text-read.js';
import { extractEmbedBlocks } from '../../../src/core/ai-prompt.js';
import { buildStandaloneHtml } from '../../../src/standalone-export.js';
const [folder,only='']=process.argv.slice(2);
if(!folder){console.log('node tests/evals/plans/browser.mjs <replies folder> [part of a name]');process.exit(1)}
const shell=fs.readFileSync(new URL('../../../player-shell.html',import.meta.url),'utf8'),out=fs.mkdtempSync(path.join(os.tmpdir(),'plan-browser-'));
const page=(f)=>{const t=fs.readFileSync(path.join(folder,f),'utf8');if(f.endsWith('.html.md'))return/```html\s*\n([\s\S]*?)\n```/.exec(t)?.[1]||'';const r=readEventText(extractEmbedBlocks(t).text);if(r.errors.length)throw new Error(r.errors.map(e=>e.message||e.text||JSON.stringify(e)).join('; '));return buildStandaloneHtml(r.project,shell)};
const MON='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const iso=(v,yr)=>{let m;if(m=/^(\d{1,2}) (\w{3})\w*(?: (\d{4}))?$/.exec(v))return `${m[3]||yr}-${String(MON.indexOf(m[2].toLowerCase())+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`;return v};
// every way a date in a step may be written on screen
const forms=(w)=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(w);if(!m)return[w];const[,y,mo,d]=m,M=MON[mo-1],D=String(+d);const full={jan:'january',feb:'february',mar:'march',apr:'april',may:'may',jun:'june',jul:'july',aug:'august',sep:'september',oct:'october',nov:'november',dec:'december'}[M];return[w,`${D} ${M}`,`${D} ${full}`,`${d}/${mo}/${y}`,`${D}/${+mo}/${y}`,`${M} ${D}`,`${full} ${D}`]};
function helpers(){
 const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05};
 const norm=s=>String(s??'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase();
 const texts=()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),o=[];for(let n;n=w.nextNode();){const p=n.parentElement;if(!n.data.trim()||/^(script|style|option|title)$/i.test(p.tagName)||!vis(p))continue;const g=document.createRange();g.selectNodeContents(n);const r=g.getBoundingClientRect();if(r.width)o.push({t:norm(n.data),el:p,r})}return o};
 const clean=s=>norm(s).replace(/[:*?]+$/,'').replace(/\s*\([^)]*\)$/,'');
 const boxes=()=>[...document.querySelectorAll('input,select,textarea,[role=combobox]')].filter(e=>vis(e)&&!/^(button|submit|hidden|checkbox|radio)$/.test(e.type));
 window.__find=(kind,label)=>{const L=norm(label);
  document.querySelectorAll('[data-walk]').forEach(e=>e.removeAttribute('data-walk'));const mark=(e,how)=>{if(!e)return null;e.setAttribute('data-walk','1');e.scrollIntoView({block:'center'});return how||'ok'};
  if(kind==='box'){const all=boxes();const names=e=>[...(e.labels||[])].map(x=>x.textContent).concat(e.getAttribute('aria-label')||'',e.placeholder||'',(e.getAttribute('aria-labelledby')||'').split(' ').map(i=>i&&document.getElementById(i)?.textContent||'').join(' ')).map(clean);
   let hit=all.find(e=>names(e).includes(L))||all.find(e=>names(e).some(n=>n.startsWith(L)))||all.find(e=>names(e).some(n=>n&&n.includes(L)));if(hit)return mark(hit,'named');
   for(const t of texts().filter(x=>clean(x.t)===L||clean(x.t).startsWith(L))){const near=all.map(e=>{const r=e.getBoundingClientRect(),dy=r.top-t.r.bottom,dx=r.left-t.r.right;const below=dy>-6&&dy<50&&Math.abs(r.left-t.r.left)<60?Math.max(0,dy):1e9,beside=Math.abs((r.top+r.bottom)/2-(t.r.top+t.r.bottom)/2)<24&&dx>-6?dx:1e9;return{e,d:Math.min(below,beside)}}).sort((a,b)=>a.d-b.d)[0];if(near&&near.d<400)return mark(near.e,'near')}
   return null}
  if(kind==='button'){const all=[...document.querySelectorAll('button,a,[role=button],[role=tab],input[type=button],input[type=submit]')].filter(vis);const n=e=>clean(e.value&&/input/i.test(e.tagName)?e.value:e.innerText||e.getAttribute('aria-label')).replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,'');
   return mark(all.find(e=>n(e)===L)||all.find(e=>n(e).startsWith(L))||all.find(e=>n(e).includes(L)))}
 };
 // the smallest visible thing with every word group in it
 window.__tap=(groups)=>{document.querySelectorAll('[data-walk]').forEach(e=>e.removeAttribute('data-walk'));const has=e=>{const t=norm(e.innerText);return groups.every(g=>g.some(f=>t.includes(f)))};
  const all=[...document.body.querySelectorAll('*')].filter(e=>!/^(select|option|script|style)$/i.test(e.tagName)&&vis(e)&&has(e));const inner=all.filter(e=>![...e.children].some(c=>all.includes(c)));
  const e=inner.sort((a,b)=>{const p=x=>(getComputedStyle(x).cursor==='pointer'?0:1);return p(a)-p(b)||a.innerText.length-b.innerText.length})[0];if(!e)return null;
  let t=e;if(getComputedStyle(e).cursor!=='pointer'){const b=[...((e.closest('tr,li')||e).querySelectorAll('button,a'))].filter(vis).find(x=>!/remove|delete|×/i.test(x.innerText));if(b)t=b}
  t.setAttribute('data-walk','1');t.scrollIntoView({block:'center'});return norm(e.innerText).slice(0,120)};
 // what's shown beside a name: the same line of text, the same small part of the page, or right next to it
 window.__beside=(label)=>{const L=norm(label),T=texts(),o=[];for(const t of T){const c=clean(t.t);if(!(c===L||t.t.startsWith(L)||t.t.includes(L)))continue;
   o.push(t.t);let e=t.el;for(let i=0;i<3&&e.parentElement&&e.parentElement!==document.body&&norm(e.innerText).length<=t.t.length+2;i++)e=e.parentElement;const x=norm(e.innerText);if(x.length<160)o.push(x);
   for(const u of T)if(u!==t){const row=Math.abs((u.r.top+u.r.bottom)/2-(t.r.top+t.r.bottom)/2)<16&&u.r.left>=t.r.right-4&&u.r.left-t.r.right<400,under=u.r.top>=t.r.bottom-4&&u.r.top-t.r.bottom<40&&Math.abs(u.r.left-t.r.left)<80;if(row||under)o.push(u.t)}}
  return[...new Set(o)]};
 window.__all=()=>texts().map(x=>x.t).join(' | ');
}
const has=(hay,v)=>{const V=v.toLowerCase(),e=V.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return new RegExp(`(^|[^\\d.a-z])${e}(?![\\d]|\\.\\d*[1-9])`,'i').test(hay.replace(/(\d),(?=\d{3})/g,'$1'))};
const b=await chromium.launch();const report=[];
for(const f of fs.readdirSync(folder).filter(x=>/\.(app|html)\.md$/.test(x)&&x.includes(only))){const[c,k]=f.split('.');const plan=readPlan(fs.readFileSync(path.join(folder,c+'.plan.md'),'utf8'));
 const file=path.join(out,`${c}.${k}.html`);try{fs.writeFileSync(file,page(f))}catch(e){console.log(`✗ ${f} · doesn't open: ${e.message}`);continue}
 for(const use of plan.uses){let best=null;for(const yr of [2027,2026]){
  const cx=await b.newContext({viewport:{width:1280,height:900}});const p=await cx.newPage(),log=[],errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{log.push('   (dialog: '+d.message().slice(0,80)+')');d.accept()});
  await p.addInitScript(helpers);await p.goto('file://'+file);await p.waitForTimeout(500);let bad=0,stop='';
  for(const s of use.steps){const t=s.text;let x,ok=true,note='';await p.waitForTimeout(k==='app'?250:80);
   if(x=/^Press (.+)$/i.exec(t)){if(!await p.evaluate(l=>__find('button',l),x[1])){ok=false;note='no button'}else await p.locator('[data-walk]').click({timeout:3000}).catch(e=>{ok=false;note=e.message.slice(0,90)})}
   else if(x=/^Type (.+) in (.+)$/i.exec(t)){const h=await p.evaluate(l=>__find('box',l),x[2]);if(!h){ok=false;note='no box'}else{const l=p.locator('[data-walk]'),ty=await l.getAttribute('type');const v=ty==='date'||/^\d{1,2} \w{3}/.test(x[1])?iso(x[1],yr):x[1];if(await l.evaluate(e=>e.readOnly||e.disabled)){ok=false;note='box is locked'}else{await l.fill(v,{timeout:3000}).catch(e=>{ok=false;note=e.message.slice(0,90)});await l.press('Tab').catch(()=>{})}note+=' '+h}}
   else if(x=/^Choose (.+) in (.+)$/i.exec(t)){const h=await p.evaluate(l=>__find('box',l),x[2]);if(!h){ok=false;note='no choice'}else{const l=p.locator('[data-walk]');const o=await l.evaluate((e,v)=>e.options?[...e.options].filter(q=>q.text.toLowerCase().includes(v)).map(q=>q.index)[0]??null:null,x[1].toLowerCase());if(o==null){ok=false;note='not offered: '+await l.evaluate(e=>[...(e.options||[])].map(q=>q.text).join(','))}else await l.selectOption({index:o})}}
   else if(x=/^Tap (.+)$/i.exec(t)){const words=x[1].match(/\d{4}-\d\d-\d\d|.+?(?=\s\d{4}-)|.+/g).map(q=>q.trim()).filter(Boolean);note=await p.evaluate(g=>__tap(g),words.map(w=>forms(w).map(q=>q.toLowerCase())));if(!note){ok=false;note='not there'}else await p.locator('[data-walk]').click({timeout:3000}).catch(e=>{ok=false;note=e.message.slice(0,90)})}
   else if(x=/^See (.+) in (.+)$/i.exec(t)){const bs=await p.evaluate(l=>__beside(l),x[2]);const hit=bs.find(q=>has(q,x[1]));if(hit)note='“'+hit.slice(0,70)+'”';else if(!/^\d{1,2}$/.test(x[1])&&has(await p.evaluate(()=>__all()),x[1]))note='(only elsewhere)';else{ok=false;note='beside it: '+bs.slice(0,4).join(' ¦ ').slice(0,200)}}
   else {ok=false;note='UNKNOWN STEP'}
   log.push(`${ok?'  ok':'  ✗ '} ${t}   ${note||''}`);if(!ok){bad++;if(!/^See/i.test(t)){stop=t;break}}}
  if(bad)await p.screenshot({path:path.join(out,`${c}.${k}.${plan.uses.indexOf(use)+1}.png`)});
  const r={f,use:use.name||use.title,bad,stop,log,errs,yr};if(!best||bad<best.bad)best=r;await cx.close();if(!bad)break}
  report.push(best)}}
await b.close();console.log('Pages, and pictures of each ✗: '+out);
for(const r of report){console.log(`${r.bad?'✗':'✓'} ${r.f} · ${r.use}${r.errs.length?' ERR '+r.errs[0]:''}`);console.log(r.log.join('\n'))}
