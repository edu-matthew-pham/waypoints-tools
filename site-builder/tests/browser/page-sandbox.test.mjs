// Preview and a shared link listen for clicks in the page, and nothing in the page can run scripts, in every browser (src/page-sandbox.js)
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { encodeSite } from '../../src/core/share-link.js';
import { readSiteText } from '../../src/core/site-text-read.js';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8'), TOOL = 'https://tool.test/';
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }); });
after(() => browser.close());
const SITE = readSiteText('# Site Plain\n- style: Clean\n- colours: Ocean\n- event text: 3\n- value count = 0\n\n# Page Home\n- title: Plain\n- Paragraph: Pressed {Site.count}\n- Action button, id go: Go\n\n## go clicked\n- Site.count += 1\n');

for (const viewer of [false, true]) test(`${viewer ? 'a shared link' : 'Preview'}: buttons work, and scripts in the page don’t`, async () => {
  assert.deepEqual(SITE.errors || [], []);
  const context = await browser.newContext(), p = await context.newPage(); p.setDefaultTimeout(8000);
  await context.route(TOOL + '**', (r) => r.fulfill({ contentType: 'text/html', body: HTML }));
  if (!viewer) await context.addInitScript((s) => localStorage.setItem('site-builder.project', s), JSON.stringify(SITE.project));
  await p.goto(TOOL + (viewer ? '#view=' + await encodeSite(SITE.project) : ''));
  if (!viewer) await p.click('[data-do=preview]');
  const where = viewer ? '[data-sb=view-frame]' : '.sheet iframe', frame = p.frameLocator(where);
  await frame.getByRole('button', { name: 'Go' }).click(); await frame.getByText('Pressed 1', { exact: true }).waitFor();
  // The worst a page could hold, put straight into it
  await p.evaluate((at) => {
    window.ran = []; const doc = document.querySelector(at).contentDocument;
    doc.body.insertAdjacentHTML('beforeend', '<img src="x" onerror="parent.ran.push(\'onerror\')"><a id="js" href="javascript:parent.ran.push(\'link\')">js</a><button id="on" onclick="parent.ran.push(\'onclick\')">on</button><iframe srcdoc="<script>top.ran.push(\'inner\')<\/script>"></iframe>');
    const s = doc.createElement('script'); s.textContent = 'parent.ran.push("script")'; doc.body.append(s);
    const f = doc.createElement('script'); f.src = 'data:text/javascript,parent.ran.push("src")'; doc.body.append(f);
    doc.getElementById('on').click(); doc.getElementById('js').click();
  }, where);
  await p.waitForTimeout(400);
  assert.deepEqual(await p.evaluate(() => window.ran), []);
  await context.close();
});
