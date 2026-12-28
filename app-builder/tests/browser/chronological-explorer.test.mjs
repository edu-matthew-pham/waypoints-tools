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
async function exercise(p,prefix=''){
  const widget=p.frameLocator(prefix+"[data-ab='widget:Timeline'] iframe").locator('wp-timeline');
  const status=p.locator(prefix+"[data-ab='widget:Selection']");
  const expect=async(n)=>{await status.getByText('Record '+(n+1)+' of 4',{exact:true}).waitFor();assert.equal(await widget.evaluate(e=>e.state.index),n);};
  await widget.getByRole('button',{name:'Next'}).waitFor();
  await p.locator(prefix+"[data-ab='widget:BridgeButton']").click();await expect(2);
  await widget.getByRole('button',{name:'Previous'}).press('Enter');await expect(1);
  await p.locator(prefix+"[data-ab='widget:LastButton']").click();await expect(3);
  await p.locator(prefix+"[data-ab='widget:FirstButton']").click();await expect(0);
  assert.deepEqual(p.errors,[]);
}
test('chronological explorer app responds to selection and host controls offline',async()=>{
  const p=await page();const external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(BASE))external.push(r.url());});
  await p.context().route('https://**',r=>r.abort());await openApp(p,'?template=chronological-explorer');await p.click("[data-ab='tab:run']");
  await p.locator(".view-run [data-ab='widget:Selection']").getByText('Record 1 of 4').waitFor();await p.frameLocator(".view-run [data-ab='widget:Timeline'] iframe").locator('wp-timeline').waitFor();await p.waitForTimeout(500);assert.equal(await p.getByText('sent event_count yet').count(),0);
  await p.context().setOffline(true);await exercise(p,'.view-run ');assert.deepEqual(external,[]);
});
test('chronological explorer standalone export runs offline',async()=>{
  const p=await page();const project=buildTemplate('chronological-explorer');templateById('chronological-explorer').prepare(project,readFileSync(new URL('../../templates/timeline.html',import.meta.url),'utf8'));
  const shell=readFileSync(new URL('../../player-shell.html',import.meta.url),'utf8');const dir=mkdtempSync(join(tmpdir(),'wp-timeline-'));
  try{const file=join(dir,'timeline.html');writeFileSync(file,buildStandaloneHtml(project,shell));await p.context().setOffline(true);await p.goto(pathToFileURL(file).href);await exercise(p);}finally{rmSync(dir,{recursive:true,force:true});}
});
