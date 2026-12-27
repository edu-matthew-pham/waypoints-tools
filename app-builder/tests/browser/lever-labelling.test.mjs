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
  const frame=p.frameLocator(prefix+"[data-ab='widget:Lever'] iframe"),activity=frame.locator('image-dropzone');
  const feedback=p.locator(prefix+"[data-ab='widget:Feedback']"),attempts=p.locator(prefix+"[data-ab='widget:Attempts']");
  const label=n=>frame.locator('button.dz-label').filter({hasText:n}),zone=n=>frame.locator('button.dz-zone').filter({hasText:n});
  const pick=async(n,z)=>{await label(n).click();await zone(z).click();};
  await pick('Effort','Right block');await pick('Load','Left arrow');await pick('Pivot','Triangle support');
  await frame.locator('simple-toolbar-button#check').locator('button').press('Enter');await feedback.getByText('Try again',{exact:true}).waitFor();await attempts.getByText('Attempts: 1',{exact:true}).waitFor();
  await p.locator(prefix+"[data-ab='widget:RetryButton']").click();await zone('Right block').click();await zone('Left arrow').click();
  await pick('Effort','Left arrow');await pick('Load','Right block');await frame.locator('simple-toolbar-button#check').locator('button').press('Enter');await feedback.getByText('Correct',{exact:true}).waitFor();
  assert.equal(await activity.evaluate(el=>el.isCorrect()),true);assert.deepEqual(p.errors,[]);
}
test('lever labelling template responds to checks and retry offline',async()=>{
  const p=await page({view:[1450,1000]});const external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(BASE))external.push(r.url())});await p.context().route('https://**',r=>r.abort());await openApp(p,'?template=lever-labelling');await p.click("[data-ab='tab:run']");await p.click("[data-ab='run-fullscreen']");await p.context().setOffline(true);await exercise(p,'.view-run ');assert.deepEqual(external,[]);
});
test('lever labelling standalone HTML works offline from disk',async()=>{
  const p=await page({view:[1450,1000]});const project=buildTemplate('lever-labelling');templateById('lever-labelling').prepare(project,readFileSync(new URL('../../templates/image-dropzone.html',import.meta.url),'utf8'));
  const shell=readFileSync(new URL('../../player-shell.html',import.meta.url),'utf8'),dir=mkdtempSync(join(tmpdir(),'wp-lever-'));
  try{const file=join(dir,'lever.html');writeFileSync(file,buildStandaloneHtml(project,shell));await p.context().setOffline(true);await p.goto(pathToFileURL(file).href);await exercise(p);}finally{rmSync(dir,{recursive:true,force:true});}
});
