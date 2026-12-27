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
  const widget=p.frameLocator(prefix+"[data-ab='widget:Experiment'] iframe").locator('wp-probability-trials');
  const count=p.locator(prefix+"[data-ab='widget:TrialCount']");
  await widget.getByRole('button',{name:'Run 10',exact:true}).click();
  await count.getByText('Trials: 10',{exact:true}).waitFor();
  await p.locator(prefix+"[data-ab='widget:RunMoreButton']").click();
  await count.getByText('Trials: 110',{exact:true}).waitFor();
  assert.equal(await widget.evaluate(el=>el.state.trials),110);
  const successes=await widget.evaluate(el=>el.state.successes);
  await p.locator(prefix+"[data-ab='widget:SuccessCount']").getByText('Event A occurred: '+successes,{exact:true}).waitFor();
  await widget.getByRole('checkbox',{name:'2',exact:true}).check();
  await count.getByText('Trials: 0',{exact:true}).waitFor();
  assert.equal(await widget.evaluate(el=>el.state.probability),2/6);
  await widget.getByRole('button',{name:'Run 10',exact:true}).click();
  await count.getByText('Trials: 10',{exact:true}).waitFor();
  await p.locator(prefix+"[data-ab='widget:ResetButton']").click();
  await count.getByText('Trials: 0',{exact:true}).waitFor();
  assert.equal(await widget.evaluate(el=>el.state.trials),0);
  assert.deepEqual(p.errors,[]);
}
test('probability trials template responds to bidirectional trial and reset messages offline after loading',async()=>{
  const p=await page();const external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(BASE))external.push(r.url())});
  await p.context().route('https://**',r=>r.abort());await openApp(p,'?template=probability-trials');await p.click("[data-ab='tab:run']");
  await p.context().setOffline(true);await exercise(p,'.view-run ');assert.deepEqual(external,[]);
});
test('probability trials template standalone export runs from disk offline',async()=>{
  const p=await page();const project=buildTemplate('probability-trials');templateById('probability-trials').prepare(project,readFileSync(new URL('../../templates/probability-trials.html',import.meta.url),'utf8'));
  const shell=readFileSync(new URL('../../player-shell.html',import.meta.url),'utf8');const dir=mkdtempSync(join(tmpdir(),'wp-prob-'));
  try{const file=join(dir,'probability.html');writeFileSync(file,buildStandaloneHtml(project,shell));await p.context().setOffline(true);await p.goto(pathToFileURL(file).href);await exercise(p);}finally{rmSync(dir,{recursive:true,force:true});}
});
