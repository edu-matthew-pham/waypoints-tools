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
  const widget=p.frameLocator(prefix+"[data-ab='widget:Sheet'] iframe").locator('wp-sheet-grid');
  const total=p.locator(prefix+"[data-ab='widget:TotalText']");
  const cell=k=>widget.locator('button[data-cell="'+k+'"]'),field=widget.getByRole('textbox');
  await cell('D4').waitFor();assert.equal(await cell('D4').textContent(),'16');
  await p.locator(prefix+"[data-ab='widget:SetGlueButton']").click();
  await total.getByText('Total: 22',{exact:true}).waitFor();
  await cell('D3').click();await field.fill('=D3');await field.press('Enter');
  await total.getByText('Total: Not available',{exact:true}).waitFor();
  await p.locator(prefix+"[data-ab='widget:Errors']").getByText('Formula errors: 2',{exact:true}).waitFor();
  await field.fill('=B3*C3');await field.press('Enter');
  await total.getByText('Total: 22',{exact:true}).waitFor();
  await cell('B2').click();await field.fill('8');await field.press('Enter');
  await total.getByText('Total: 32',{exact:true}).waitFor();
  await p.locator(prefix+"[data-ab='widget:ResetButton']").click();
  await total.getByText('Total: 16',{exact:true}).waitFor();
  assert.equal(await cell('D4').textContent(),'16');assert.deepEqual(p.errors,[]);
}
test('materials estimator template responds to numeric input and formula reports offline after loading',async()=>{
  const p=await page();const external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(BASE))external.push(r.url())});
  await p.context().route('https://**',r=>r.abort());await openApp(p,'?template=materials-estimator');await p.click("[data-ab='tab:run']");
  await p.context().setOffline(true);await exercise(p,'.view-run ');assert.deepEqual(external,[]);
});
test('materials estimator template standalone export runs from disk offline',async()=>{
  const p=await page();const project=buildTemplate('materials-estimator');templateById('materials-estimator').prepare(project,readFileSync(new URL('../../templates/sheet-grid.html',import.meta.url),'utf8'));
  const shell=readFileSync(new URL('../../player-shell.html',import.meta.url),'utf8');const dir=mkdtempSync(join(tmpdir(),'wp-sheet-'));
  try{const file=join(dir,'sheet.html');writeFileSync(file,buildStandaloneHtml(project,shell));await p.context().setOffline(true);await p.goto(pathToFileURL(file).href);await exercise(p);}finally{rmSync(dir,{recursive:true,force:true});}
});
