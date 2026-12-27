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
  const widget=p.frameLocator(prefix+"[data-ab='widget:Line'] iframe").locator('wp-number-line');
  const result=p.locator(prefix+"[data-ab='widget:Result']");
  const slider=widget.getByRole('slider',{name:'P'});
  await slider.fill('-3');await result.getByText('P = -3',{exact:true}).waitFor();
  await p.locator(prefix+"[data-ab='widget:ResetButton']").click();
  await result.getByText('P = 1',{exact:true}).waitFor();
  assert.equal(await widget.evaluate(el=>el.value),1);
  assert.deepEqual(p.errors,[]);
}
test('number line template responds to movement and reset offline after loading',async()=>{
  const p=await page();const external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(BASE))external.push(r.url())});
  await p.context().route('https://**',r=>r.abort());await openApp(p,'?template=number-line');await p.click("[data-ab='tab:run']");
  await p.context().setOffline(true);await exercise(p,'.view-run ');assert.deepEqual(external,[]);
});
test('number line template standalone export runs from disk offline',async()=>{
  const p=await page();const project=buildTemplate('number-line');templateById('number-line').prepare(project,readFileSync(new URL('../../templates/number-line.html',import.meta.url),'utf8'));
  const shell=readFileSync(new URL('../../player-shell.html',import.meta.url),'utf8');const dir=mkdtempSync(join(tmpdir(),'wp-line-'));
  try{const file=join(dir,'line.html');writeFileSync(file,buildStandaloneHtml(project,shell));await p.context().setOffline(true);await p.goto(pathToFileURL(file).href);await exercise(p);}finally{rmSync(dir,{recursive:true,force:true});}
});
