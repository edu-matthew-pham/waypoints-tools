import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {page,openApp,close,BASE} from './helpers.mjs';
import {buildTemplate,templateById} from '../../src/templates.js';
import {buildStandaloneHtml} from '../../src/standalone-export.js';
after(close);
async function exercise(p,kind,prefix=''){
  const frame=p.frameLocator(prefix+"[data-ab='widget:Activity'] iframe");
  const feedback=p.locator(prefix+"[data-ab='widget:Feedback']"),attempts=p.locator(prefix+"[data-ab='widget:Attempts']");
  const retry=()=>p.locator(prefix+"[data-ab='widget:RetryButton']").click();
  if(kind==='image'){
    const stage=frame.locator('identify-hotspots').locator('#stage');await stage.waitFor();await stage.locator('img').evaluate(img=>img.decode());
    const pick=async(x,y)=>{const b=await stage.boundingBox();await stage.click({position:{x:b.width*x,y:b.height*y}});};
    await pick(.74,.26);await pick(.5,.5);
    await feedback.getByText('Try again',{exact:true}).waitFor();await attempts.getByText('Attempts: 1',{exact:true}).waitFor();
    await retry();await stage.waitFor();await pick(.26,.26);await pick(.74,.73);
  }else{
    const w=frame.locator('wp-text-identification');
    await w.getByRole('button',{name:'print',exact:true}).press('Enter');
    await w.getByRole('button',{name:'Check answer'}).press('Enter');
    await feedback.getByText('Try again',{exact:true}).waitFor();await attempts.getByText('Attempts: 1',{exact:true}).waitFor();
    await retry();
    // Retry reaches the activity as a message: answer once it has cleared, or the late reset wipes the answer
    await w.locator('button[aria-pressed="false"]:not(:disabled)',{hasText:'print'}).waitFor();
    for(const b of await w.getByRole('button',{name:'score',exact:true}).all())await b.press('Enter');
    await w.getByRole('button',{name:'Check answer'}).press('Enter');
  }
  await feedback.getByText('Correct',{exact:true}).waitFor();await attempts.getByText('Attempts: 2',{exact:true}).waitFor();
  assert.deepEqual(p.errors,[]);
}
for(const [kind,id] of [['image','image-hotspots'],['text','text-identification']]){
  test(id+' uses result and retry messages offline',async()=>{
    const p=await page({view:[1450,1000]}),external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(BASE))external.push(r.url());});
    await p.context().route('https://**',r=>r.abort());await openApp(p,'?template='+id);await p.click("[data-ab='tab:run']");await p.click("[data-ab='run-fullscreen']");
    await p.context().setOffline(true);await exercise(p,kind,'.view-run ');assert.deepEqual(external,[]);
  });
  test(id+' standalone export runs offline',async()=>{
    const p=await page({view:[1450,1000]}),tpl=templateById(id),project=buildTemplate(id);
    tpl.prepare(project,readFileSync(new URL('../../'+tpl.pageUrl,import.meta.url),'utf8'));
    const shell=readFileSync(new URL('../../player-shell.html',import.meta.url),'utf8'),dir=mkdtempSync(join(tmpdir(),'wp-identification-'));
    try{const file=join(dir,'app.html');writeFileSync(file,buildStandaloneHtml(project,shell));await p.context().setOffline(true);await p.goto(pathToFileURL(file).href);await exercise(p,kind);}finally{rmSync(dir,{recursive:true,force:true});}
  });
}
