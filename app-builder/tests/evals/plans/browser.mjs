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
import { helpers, follow } from './follow.mjs';
const [folder,only='']=process.argv.slice(2);
if(!folder){console.log('node tests/evals/plans/browser.mjs <replies folder> [part of a name]');process.exit(1)}
const shell=fs.readFileSync(new URL('../../../player-shell.html',import.meta.url),'utf8'),out=fs.mkdtempSync(path.join(os.tmpdir(),'plan-browser-'));
const page=(f)=>{const t=fs.readFileSync(path.join(folder,f),'utf8');if(f.endsWith('.html.md'))return/```html\s*\n([\s\S]*?)\n```/.exec(t)?.[1]||'';const r=readEventText(extractEmbedBlocks(t).text);if(r.errors.length)throw new Error(r.errors.map(e=>e.message||e.text||JSON.stringify(e)).join('; '));return buildStandaloneHtml(r.project,shell)};
const b=await chromium.launch();const report=[];
for(const f of fs.readdirSync(folder).filter(x=>/\.(app|html)\.md$/.test(x)&&x.includes(only))){const[c,k]=f.split('.');const plan=readPlan(fs.readFileSync(path.join(folder,c+'.plan.md'),'utf8'));
 const file=path.join(out,`${c}.${k}.html`);try{fs.writeFileSync(file,page(f))}catch(e){console.log(`✗ ${f} · doesn't open: ${e.message}`);continue}
 for(const use of plan.uses){let best=null;for(const yr of [2027,2026]){
  const cx=await b.newContext({viewport:{width:1280,height:900}});const p=await cx.newPage(),log=[],errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{log.push('   (dialog: '+d.message().slice(0,80)+')');d.accept()});
  await p.addInitScript(helpers);await p.goto('file://'+file);await p.waitForTimeout(500);
  const {bad,stop,log:did}=await follow(p,use.steps.map(s=>s.text),{pause:k==='app'?250:80,yr});log.push(...did);
  if(bad)await p.screenshot({path:path.join(out,`${c}.${k}.${plan.uses.indexOf(use)+1}.png`)});
  const r={f,use:use.name||use.title,bad,stop,log,errs,yr};if(!best||bad<best.bad)best=r;await cx.close();if(!bad)break}
  report.push(best)}}
await b.close();console.log('Pages, and pictures of each ✗: '+out);
for(const r of report){console.log(`${r.bad?'✗':'✓'} ${r.f} · ${r.use}${r.errs.length?' ERR '+r.errs[0]:''}`);console.log(r.log.join('\n'))}
