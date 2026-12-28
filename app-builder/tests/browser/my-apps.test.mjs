// My apps (my-apps.html) in a real browser, with a pretend Google Drive that two devices share: nothing here signs in.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readEventText } from '../../src/core/event-text-read.js';
import { page, close, BASE, openApp } from './helpers.mjs';
after(close);

const read = readEventText(`# App Shop

- event text: 3
- variable sold = 0 (remembered)
- variable made = 0 (remembered)

# Screen Home

- SellButton: button "Sell"; x: 20; y: 20; width: 200; height: 50
- MakeButton: button "Make"; x: 20; y: 90; width: 200; height: 50
- Count: text ""; x: 20; y: 160; width: 300; height: 40

## Screen starts
- Count.text = "Sold {sold}, made {made}"

## SellButton clicked
- sold = sold + 1
- Count.text = "Sold {sold}, made {made}"

## MakeButton clicked
- made = made + 1
- Count.text = "Sold {sold}, made {made}"
`);
const APP = read.project;

function drive(remembered) {
  const d = { files: [{ id: 'appfile-1234567', name: 'Corner-Shop.app.json', text: JSON.stringify({ ...APP, ...(remembered && { remembered }) }), v: 1 }], off: false, expired: false };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  let up = null;
  d.answer = (r) => {
    const q = r.request(), u = new URL(q.url()), m = q.method();
    const json = (b, status = 200) => r.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(b) });
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (d.off) return r.abort();
    if (d.expired) return json({}, 401);
    if (u.pathname.startsWith('/upload/')) { const id = u.pathname.split('/files/')[1]; up = { id, name: q.postDataJSON().name }; return r.fulfill({ status: 200, headers: { ...cors, Location: 'https://www.googleapis.com/put' } }); }
    if (u.pathname === '/put') {
      let f = d.files.find((x) => x.id === up.id);
      if (!f) d.files.push(f = { id: 'new-' + d.files.length, v: 0 });
      Object.assign(f, { name: up.name, text: q.postData(), v: f.v + 1 });
      return json({ id: f.id, name: f.name, headRevisionId: String(f.v) });
    }
    const id = u.pathname.split('/files/')[1], f = d.files.find((x) => x.id === id);
    if (f) return u.searchParams.get('alt') ? r.fulfill({ headers: cors, body: f.text }) : json({ headRevisionId: String(f.v) });
    if ((u.searchParams.get('q') || '').includes('mimeType')) return json({ files: [{ id: 'F' }] });
    return json({ files: d.files.map((x) => ({ id: x.id, name: x.name, modifiedTime: '2026-12-29T00:00:00Z' })) });
  };
  d.records = () => { const f = d.files.find((x) => x.name.endsWith('.records.json')); return f && JSON.parse(f.text).values; };
  d.copies = () => d.files.filter((x) => x.name.includes('records copy'));
  return d;
}
async function device(d, view) {
  const p = await page(view ? { view } : {});
  await p.route('https://www.googleapis.com/**', d.answer);
  await p.addInitScript(() => {
    if (!sessionStorage.getItem('appbuilder.drive.g')) sessionStorage.setItem('appbuilder.drive.g', JSON.stringify({ access: 'G', expires: Date.now() + 1e7, email: 'olive@example.com' }));
    window.google = { accounts: { oauth2: { initTokenClient: (o) => ({ requestAccessToken: () => { window.__signins = (window.__signins || 0) + 1; o.callback({ access_token: 'G2', expires_in: 3600 }); } }), revoke() {} } } };
  });
  await p.goto(BASE + 'my-apps.html');
  await p.click("[data-ab='open-app']");
  return p;
}
const count = (p, text) => p.locator('.stage').getByText(text, { exact: true }).waitFor({ timeout: 8000 });
const says = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector("[data-ab='my-status']")?.textContent), re.source, { timeout: 15000 });
const back = (p) => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const press = (p, name) => p.locator('.stage').getByRole('button', { name }).click();

test('records go with the owner: used on one device, there on the next, and back', async () => {
  const d = drive(), a = await device(d);
  await count(a, 'Sold 0, made 0');
  await press(a, 'Sell'); await says(a, /^Saving/); await says(a, /^Saved in your Google Drive/);
  assert.equal(d.records().sold, 1);
  assert.equal(JSON.parse(d.files[0].text).remembered, undefined, 'the app’s own file is left alone');
  assert.ok(await a.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.querySelector('.my-bar').offsetWidth === innerWidth), 'the whole app fits the window, under a full-width bar');
  const b = await device(d, [390, 800]);
  await count(b, 'Sold 1, made 0');
  assert.ok(await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out on a phone');
  await press(b, 'Make'); await says(b, /^Saving/); await says(b, /^Saved/);
  await back(a); await count(a, 'Sold 1, made 1');
  assert.equal(await a.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('remember')).length), 0, 'no records are left in the browser');
  assert.deepEqual([...a.errors, ...b.errors], []);
});

test('a new version of the app keeps the records', async () => {
  const d = drive(), a = await device(d);
  await press(a, 'Sell'); await says(a, /^Saving/); await says(a, /^Saved/);
  const next = JSON.parse(JSON.stringify(APP).replace('Sold {sold}, made {made}', 'Total {sold}')); next.remembered = { sold: 99 };
  d.files[0].text = JSON.stringify(next);
  await count(await device(d), 'Total 1');
});

test('the first time, it asks about rows added while making the app', async () => {
  for (const [answer, n] of [[0, 5], [1, 0]]) {
    const p = await device(drive({ sold: 5 }));
    await p.click(`[data-ab='answer:${answer}']`);
    await count(p, `Sold ${n}, made 0`);
  }
});

test('the same thing changed on two devices: the owner chooses, and the other goes in a copy', async () => {
  const d = drive(), a = await device(d), b = await device(d);
  await count(a, 'Sold 0, made 0'); await count(b, 'Sold 0, made 0');
  await press(a, 'Sell'); await says(a, /^Saving/); await says(a, /^Saved/);
  await press(b, 'Sell'); await press(b, 'Sell');
  await b.click("[data-ab='answer:0']"); await says(b, /^Saved/);
  assert.equal(d.records().sold, 2);
  assert.equal(JSON.parse(d.copies()[0].text).values.sold, 1);
});

test('no internet, then a sign-in that ran out: nothing is lost', async () => {
  const d = drive(), p = await device(d);
  await count(p, 'Sold 0, made 0');
  d.off = true; await press(p, 'Sell'); await says(p, /^Not saved yet/);
  await p.click("[data-ab='back']"); await p.click("[data-ab='answer:0']");
  await count(p, 'Sold 1, made 0');
  d.off = false; await p.evaluate(() => dispatchEvent(new Event('online'))); await says(p, /^Saved/);
  assert.equal(d.records().sold, 1);
  d.expired = true; await press(p, 'Sell'); await says(p, /sign-in ran out/);
  d.expired = false; await p.click("[data-ab='sign-again']"); await says(p, /^Saved/);
  assert.equal(d.records().sold, 2); await count(p, 'Sold 2, made 0');
});

test('signed out, it offers both accounts; App Builder’s drive box links here', async () => {
  const p = await page(); await p.goto(BASE + 'my-apps.html');
  assert.deepEqual(await p.locator('.my-welcome button').allInnerTexts(), ['Sign in with Microsoft', 'Sign in with Google']);
  const e = await page();
  await e.route('https://www.googleapis.com/**', drive().answer);
  await e.addInitScript(() => sessionStorage.setItem('appbuilder.drive.g', JSON.stringify({ access: 'G', expires: Date.now() + 1e7 })));
  await openApp(e); await e.click("[data-ab='save']"); await e.getByText('Save to Google Drive…').click();
  assert.equal(await e.locator("[data-ab='drive-my-apps']").getAttribute('href'), 'my-apps.html');
});
