// The page in a browser, with made-up messages and then with a stand-in for Google's sign-in, picker and sheet.
// node --test experiments/form-messages/page.test.mjs (SHOT=<folder> saves pictures)
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = new URL('../../../', import.meta.url), PAGE = 'http://127.0.0.1:8125/app-builder/experiments/form-messages/';
const TYPES = { js: 'text/javascript', json: 'application/json', html: 'text/html' };
let b;
after(() => b?.close());
async function open(url, { google = null, view = { width: 900, height: 1000 } } = {}) {
  b ??= await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const c = await b.newContext({ viewport: view, deviceScaleFactor: 2 }), errors = [];
  await c.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin === 'http://127.0.0.1:8125') {
      const f = u.pathname.slice(1).replace(/\/$/, '/index.html');
      try { return r.fulfill({ contentType: TYPES[f.split('.').pop()] || 'text/plain', body: readFileSync(new URL(f, ROOT)) }); } catch { return r.fulfill({ status: 404, body: '' }); }
    }
    return google ? google(r, u) : r.abort();
  });
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(e.message));
  p.on('dialog', (d) => d.accept());
  await p.goto(url); await p.waitForSelector('html[data-ready]');
  return { p, errors, press: () => p.getByRole('button', { name: 'Get new messages' }).click(), says: (w) => p.locator('#says', { hasText: w }).waitFor() };
}
const cards = (p, name) => p.locator('#owner-app').getByText(name, { exact: true });

test('made-up messages', { timeout: 60000 }, async () => {
  const { p, press, says, errors } = await open(PAGE);
  await press(); await says('2 new messages');
  await press(); await says('No new messages');
  await p.click('#send'); await says('Marcus just sent'); await press(); await says('1 new message');
  await cards(p, 'Marcus').waitFor();
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/made-up.png' });
  await p.reload(); await p.waitForSelector('html[data-ready]');
  await cards(p, 'Priya').waitFor(); // still there after a reload
  await press(); await says('No new messages');
  // booking someone in still works, and doesn't bring their message back
  await cards(p, 'Priya').click();
  await p.waitForFunction(() => [...document.querySelectorAll('#owner-app input')].some((i) => i.value === 'Priya'));
  await p.click('#again'); await p.waitForFunction(() => document.documentElement.dataset.ready && !document.querySelector('#owner-app').textContent.includes('Priya'));
  assert.deepEqual(errors, []);
});

test('on a phone', { timeout: 60000 }, async () => {
  const { p, press, says } = await open(PAGE, { view: { width: 390, height: 844 } });
  await press(); await says('2 new messages');
  await p.locator('summary').click(); await p.locator('#copy').click(); // the notes can be reached under the app
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/phone.png', fullPage: true });
});

// Google, as its guides describe it
function pretendGoogle() {
  const g = { status: 200, csv: 'Timestamp,Your name,Email\n1/1/2027 9:00:00,Sam,sam@example.com\n', signIn: 'ok', pick: 'picked', asked: [], picker: null };
  g.route = async (r, u) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    if (u.pathname === '/gsi/client') return r.fulfill({ contentType: 'text/javascript', body: `window.google={...window.google,accounts:{oauth2:{revoke(){},initTokenClient:(o)=>({requestAccessToken(){fetch('https://www.googleapis.com/test/signin').then(x=>x.text()).then(s=>s==='ok'?o.callback({access_token:'tok',expires_in:3600}):o.callback({error:s}))}})}}};` });
    if (u.pathname === '/js/api.js') return r.fulfill({ contentType: 'text/javascript', body: `window.gapi={load:(n,o)=>{const P={ViewId:{SPREADSHEETS:'s'},DocsViewMode:{LIST:'l'},Action:{PICKED:'picked',CANCEL:'cancel'},DocsView:class{setMode(){return this}},PickerBuilder:class{constructor(){this.o={}}build(){const o=this.o;return{setVisible(){fetch('https://www.googleapis.com/test/pick?'+new URLSearchParams({app:o.AppId,token:o.OAuthToken,origin:o.Origin,key:o.DeveloperKey||''})).then(x=>x.text()).then(a=>{o.Callback({action:'loaded'});o.Callback(a==='picked'?{action:a,docs:[{id:'sheet1',name:'Form answers'}]}:{action:a})})}}}}};for(const k of ['AppId','OAuthToken','Origin','DeveloperKey','Title','Callback'])P.PickerBuilder.prototype['set'+k]=function(v){this.o[k]=v;return this};P.PickerBuilder.prototype.addView=function(){return this};window.google={...window.google,picker:P};o.callback()}};` });
    if (u.pathname === '/test/signin') return r.fulfill({ headers: cors, body: g.signIn });
    if (u.pathname === '/test/pick') { g.picker = Object.fromEntries(u.searchParams); return r.fulfill({ headers: cors, body: g.pick }); }
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.pathname.endsWith('/export')) { g.asked.push(u.pathname); return r.fulfill({ status: g.status, headers: cors, contentType: 'text/csv', body: g.status === 200 ? g.csv : JSON.stringify({ error: { message: 'why' } }) }); }
    if (u.pathname.endsWith('/userinfo')) return r.fulfill({ headers: cors, contentType: 'application/json', body: '{}' });
    return r.abort();
  };
  return g;
}

test('Google, and what can go wrong', { timeout: 60000 }, async () => {
  const g = pretendGoogle(), { p, press, says, errors } = await open(PAGE + '?with=google', { google: g.route });
  g.signIn = 'access_denied'; await press(); await says('didn’t get your OK');
  g.signIn = 'ok'; g.pick = 'cancel'; await press(); await says('didn’t pick a sheet');
  g.pick = 'picked'; const form = g.csv; g.csv = 'Item,Price\nClay,4\n'; await press(); await says('no Timestamp');
  assert.ok(await p.locator('#which').isHidden());
  g.csv = form; await press(); await says('1 new message');
  assert.deepEqual(g.picker, { app: '428985003790', token: 'tok', origin: 'http://127.0.0.1:8125', key: '' });
  assert.equal(await cards(p, 'Also said: Email sam@example.com').count(), 1);
  g.picker = null; g.csv += '1/1/2027 9:00:00,Alex,a@example.com\n'; await press(); await says('1 new message');
  assert.equal(g.picker, null, 'asked for the sheet only once');
  g.status = 401; await press(); await says('signed you out');
  g.status = 200; await press(); await says('No new messages');
  g.status = 404; await press(); await says('isn’t there any more');
  g.status = 200; await press(); await says('No new messages'); assert.ok(g.picker, 'asked again');
  const notes = await p.locator('#log').textContent();
  assert.doesNotMatch(notes, /Sam|example\.com|sheet1/);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/google.png', fullPage: true });
  assert.deepEqual(errors, []);
});
