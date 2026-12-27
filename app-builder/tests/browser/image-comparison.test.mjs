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
  const widget=p.frameLocator(prefix+"[data-ab='widget:Compare'] iframe").locator('a11y-compare-image'), slider=widget.getByRole('slider');
  const status=p.locator(prefix+"[data-ab='widget:Position']");
  const expect=async(n)=>{await status.getByText('After image: '+n+'%',{exact:true}).waitFor();assert.equal(await widget.evaluate(e=>e.position),n);};
  await slider.waitFor();
  await p.locator(prefix+"[data-ab='widget:BeforeButton']").click();await expect(0);
  await slider.press('End');await expect(100);
  await p.locator(prefix+"[data-ab='widget:ResetButton']").click();await expect(50);
  await slider.press('PageUp');await expect(60);
  await p.locator(prefix+"[data-ab='widget:AfterButton']").click();await expect(100);
  assert.deepEqual(p.errors,[]);
}
test('image comparison app responds to slider and host controls offline',async()=>{
  const p=await page();const external=[];p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(BASE))external.push(r.url());});
  await p.context().route('https://**',r=>r.abort());await openApp(p,'?template=image-comparison');await p.click("[data-ab='tab:run']");
  await p.context().setOffline(true);await exercise(p,'.view-run ');assert.deepEqual(external,[]);
});
test('image comparison standalone export runs offline',async()=>{
  const p=await page();const project=buildTemplate('image-comparison');templateById('image-comparison').prepare(project,readFileSync(new URL('../../templates/compare-image.html',import.meta.url),'utf8'));
  const shell=readFileSync(new URL('../../player-shell.html',import.meta.url),'utf8');const dir=mkdtempSync(join(tmpdir(),'wp-compare-'));
  try{const file=join(dir,'comparison.html');writeFileSync(file,buildStandaloneHtml(project,shell));await p.context().setOffline(true);await p.goto(pathToFileURL(file).href);await exercise(p);}finally{rmSync(dir,{recursive:true,force:true});}
});
