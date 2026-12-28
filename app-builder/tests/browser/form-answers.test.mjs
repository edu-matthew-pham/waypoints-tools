// Import form answers (2.62.0) in the Messages from Your Website template, with a stand-in for Google's sign-in, its picker
// and the sheet: in App Builder at the address Google knows, in My apps on two devices, and at an address it doesn't know.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { page, openApp, close, loadProject, ROOT } from './helpers.mjs';
import { buildTemplate } from '../../src/templates.js';
after(close);

const HOME = 'https://tools.learningwaypoints.com/app-builder/', APP = buildTemplate('website-messages');
const TYPES = { html: 'text/html', json: 'application/json', js: 'text/javascript', svg: 'image/svg+xml' };
const LONG = 'We’d love to come along on Saturday. '.repeat(8).trim();

function google() {
  const g = { status: 200, signIn: 'ok', pick: 'picked', sheet: 'Website messages (Responses)', picks: [], reads: 0, signIns: 0, files: null,
    csv: `Timestamp,Your name,Email,Message,How did you find us?\n14/01/2027 9:00:00,Priya,priya@example.com,"${LONG}",A friend\n` };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  const js = (r, body) => r.fulfill({ contentType: 'text/javascript', body }), json = (r, b, status = 200) => r.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(b) });
  g.accounts = (r) => js(r, `window.google={...window.google,accounts:{oauth2:{revoke(){},initTokenClient:(o)=>({requestAccessToken(how){fetch('https://www.googleapis.com/test/signin?hint='+(how.login_hint||'')).then(x=>x.text()).then(s=>s==='ok'?o.callback({access_token:'tok',expires_in:3600}):o.callback({error:s}))}})}}};`);
  g.picker = (r) => js(r, `window.gapi={load:(n,o)=>{const P={ViewId:{SPREADSHEETS:'s'},DocsViewMode:{LIST:'l'},Action:{PICKED:'picked',CANCEL:'cancel'},DocsView:class{setMode(){return this}},PickerBuilder:class{constructor(){this.o={}}build(){const o=this.o;return{setVisible(){fetch('https://www.googleapis.com/test/pick?'+new URLSearchParams({app:o.AppId,token:o.OAuthToken,origin:o.Origin})).then(x=>x.json()).then(a=>{o.Callback({action:'loaded'});o.Callback(a.action==='picked'?{action:'picked',docs:[{id:'sheet1',name:a.name}]}:{action:'cancel'})})}}}}};for(const k of ['AppId','OAuthToken','Origin','Title','Callback'])P.PickerBuilder.prototype['set'+k]=function(v){this.o[k]=v;return this};P.PickerBuilder.prototype.addView=function(){return this};window.google={...window.google,picker:P};o.callback()}};`);
  g.api = (r) => {
    const q = r.request(), u = new URL(q.url());
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.pathname === '/test/signin') { g.signIns++; g.hint = u.searchParams.get('hint'); return r.fulfill({ headers: cors, body: g.signIn }); }
    if (u.pathname === '/test/pick') { g.picks.push(Object.fromEntries(u.searchParams)); return json(r, { action: g.pick, name: g.sheet }); }
    if (u.pathname.endsWith('/userinfo')) return json(r, { name: 'Olive', email: 'olive@example.com' });
    if (u.pathname.endsWith('/export')) { g.reads++; const status = g.status; if (status !== 200) g.status = 200; return status === 200 ? r.fulfill({ headers: cors, contentType: 'text/csv', body: g.csv }) : json(r, {}, status); }
    return g.files ? g.files(r, q, u, json) : r.abort();
  };
  return g;
}
async function at(g, opts = {}) {
  const p = await page(opts); p.setDefaultTimeout(8000);
  await p.route(HOME + '**', (r) => {
    const path = new URL(r.request().url()).pathname.replace('/app-builder/', '') || 'index.html', file = join(ROOT, path);
    if (!existsSync(file) || statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ body: readFileSync(file), contentType: TYPES[path.split('.').pop()] || 'application/octet-stream' });
  });
  await p.route('https://accounts.google.com/gsi/client', g.accounts); await p.route('https://apis.google.com/js/api.js', g.picker); await p.route('https://www.googleapis.com/**', g.api);
  return p;
}
const inApp = (p) => {
  const run = p.locator('.stage:not(.design)').last();
  return { run, get: () => run.getByRole('button', { name: 'Get new messages' }).click(), says: (w) => p.locator('.ab-toast:visible', { hasText: w }).waitFor(), asks: (w) => p.locator('.ab-dlg:visible', { hasText: w }).waitFor(),
    press: (name) => p.locator('.ab-dlg:visible').getByRole('button', { name }).click(), who: (name) => run.getByText(name, { exact: true }).waitFor(), count: (name) => run.getByText(name, { exact: true }).count() };
};
const shot = (p, n) => (process.env.SHOT ? p.screenshot({ path: `${process.env.SHOT}-${n}.png` }) : null);

test('in App Builder: signing in, picking the sheet, each answer once, and what can go wrong', { timeout: 90000 }, async () => {
  const g = google(), p = await at(g, { dpr: 2 });
  await p.goto(HOME); await p.waitForSelector("[data-ab='tab:design']"); await loadProject(p, APP); await p.evaluate(() => window.__app.setTab('run'));
  const a = inApp(p);
  await a.who('Noor (example)');
  await a.get(); await a.asks('Bring in your form’s answers'); await a.asks('never change it'); await shot(p, 'first');
  await a.press('Cancel'); assert.equal(g.signIns, 0);
  g.signIn = 'access_denied'; await a.get(); await a.press('Sign in to Google'); await a.says('didn’t get your OK');
  g.signIn = 'ok'; g.pick = 'cancel'; await a.get(); await a.press('Sign in to Google'); await p.waitForFunction(() => window.google?.picker); while (!g.picks.length) await p.waitForTimeout(20);
  assert.deepEqual(g.picks[0], { app: '428985003790', token: 'tok', origin: 'https://tools.learningwaypoints.com' });
  // signed in now, so it goes on to the picker. A sheet that isn't a form's is said so, and another can be picked
  const form = g.csv; g.csv = 'Item,Price\nClay,4\n'; g.pick = 'picked';
  await a.get(); await a.press('Pick the sheet'); await a.asks('no Timestamp column');
  g.csv = form; await a.press('Pick a different sheet'); await a.says('1 new answer'); await a.who('Priya');
  // a long message shows in full: the card grew, and its buttons are under the words
  const card = a.run.locator('.card-item', { hasText: 'Priya' });
  const fits = await card.evaluate((el) => { const t = [...el.querySelectorAll('.w-text > .t')].find((x) => x.textContent.includes('Saturday')), b = el.querySelector('.w-button').getBoundingClientRect(), box = el.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(t); const words = r.getBoundingClientRect(); return { cut: words.bottom > t.getBoundingClientRect().bottom + 1, over: words.bottom > b.top, out: b.bottom > box.bottom, says: el.textContent }; });
  assert.deepEqual([fits.cut, fits.over, fits.out], [false, false, false]); assert.match(fits.says, /How did you find us\? A friend/);
  await card.scrollIntoViewIfNeeded(); await shot(p, 'long');
  const [short, tall] = await a.run.locator('.card-item').evaluateAll((els) => [els[0].offsetHeight, els.at(-1).offsetHeight]); assert.ok(tall > short);

  const picks = g.picks.length;
  await card.getByRole('button', { name: 'Remove' }).click(); await p.waitForFunction(() => ![...document.querySelectorAll('.card-item')].some((c) => c.textContent.includes('Priya')));
  await a.get(); await a.asks('You’re up to date'); await a.asks('Website messages (Responses)'); await a.press('OK'); assert.equal(await a.count('Priya'), 0, 'removed, so it stays gone');
  g.csv += '14/01/2027 9:00:00,Alex,alex@example.com,Hello,\n15/01/2027 8:00:00,Jo,jo@example.com,Hi,\n';
  await a.get(); await a.says('2 new answers'); await a.who('Alex'); await a.who('Jo'); assert.equal(g.picks.length, picks, 'the sheet is only asked for once');
  g.status = 401; await a.get(); await a.asks('Your sign-in ran out'); await a.press('Sign in to Google'); await a.asks('You’re up to date'); assert.equal(g.hint, 'olive@example.com'); await a.press('OK');
  g.status = 404; await a.get(); await a.asks('couldn’t open “Website messages (Responses)”'); await a.press('Pick the sheet again'); await a.asks('You’re up to date'); assert.equal(g.picks.length, picks + 1); assert.equal(await a.count('Priya'), 0);
  // picking on purpose starts afresh, so what was removed can be brought back
  await a.press('Use a different sheet'); await a.says('1 new answer'); await a.who('Priya');
  g.status = 500; await a.get(); await a.says('Google had a problem');
  // the sheet's place is kept with the app's records, never in the app itself
  const kept = await p.evaluate(() => Object.entries(localStorage).filter(([, v]) => v.includes('sheet1')).map(([k]) => k)); assert.equal(kept.length, 1); assert.match(kept[0], /\.remember\.messages form$/);
  assert.deepEqual(p.errors, []);
});

test('in My apps: the sheet picked on one device is known on the next', { timeout: 60000 }, async () => {
  const g = google(), files = [{ id: 'appfile-1234567', name: 'Website-messages.app.json', text: JSON.stringify(APP), v: 1 }]; let up = null;
  g.files = (r, q, u, json) => {
    if (u.pathname.startsWith('/upload/')) { up = { id: u.pathname.split('/files/')[1], name: q.postDataJSON().name }; return r.fulfill({ headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*', Location: 'https://www.googleapis.com/put' } }); }
    if (u.pathname === '/put') { let f = files.find((x) => x.id === up.id); if (!f) files.push(f = { id: 'new-' + files.length, v: 0 }); Object.assign(f, { name: up.name, text: q.postData(), v: f.v + 1 }); return json(r, { id: f.id, name: f.name, headRevisionId: String(f.v) }); }
    const f = files.find((x) => x.id === u.pathname.split('/files/')[1]);
    if (f) return u.searchParams.get('alt') ? r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: f.text }) : json(r, { headRevisionId: String(f.v) });
    return json(r, { files: (u.searchParams.get('q') || '').includes('mimeType') ? [{ id: 'F' }] : files.map((x) => ({ id: x.id, name: x.name, modifiedTime: '2026-12-29T00:00:00Z' })) });
  };
  const device = async (view) => { const p = await at(g, { view }); await p.goto(HOME + 'my-apps.html'); await p.click("[data-ab='signin:google']"); await p.click("[data-ab='open-app']"); const a = inApp(p); await a.who('Noor (example)'); return { p, a }; };
  const one = await device([1100, 900]);
  await one.a.get(); await one.a.press('Pick the sheet'); await one.a.says('1 new answer'); await one.a.who('Priya');
  while (!files.some((f) => f.name.endsWith('.records.json') && f.text.includes('sheet1'))) await one.p.waitForTimeout(50);
  const two = await device([390, 844]);
  await two.a.who('Priya'); await two.a.get(); await two.a.asks('You’re up to date'); assert.equal(g.picks.length, 1);
  assert.deepEqual([...one.p.errors, ...two.p.errors], []);
});

test('at an address Google doesn’t know, it says where to go', async () => {
  const g = google(), p = await at(g); await openApp(p); await loadProject(p, APP); await p.evaluate(() => window.__app.setTab('run'));
  const a = inApp(p); await a.get(); await a.asks('Open this app in My apps');
  assert.equal(await p.locator('.ab-dlg a').getAttribute('href'), HOME + 'my-apps.html'); await a.press('OK'); assert.equal(g.signIns, 0);
});
