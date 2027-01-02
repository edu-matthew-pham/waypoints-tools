// Request and Decide, in a real browser: both sides with the example rows on a phone, then two people and an organiser signed in
// to Supabase's own software on this computer, never a real project (tests/supabase-here.sh starts it):
//   . tests/supabase-here.sh start && node --test tests/browser/request-and-decide.test.mjs
// Without that, the second test is skipped. SHOTS=<folder> also saves a picture of each step.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { buildTemplate } from '../../src/templates.js';
import { encodePlay } from '../../src/core/share-link.js';
import { makeOrganiserText } from '../../src/core/supabase.js';
import { page, openApp, loadProject, close, BASE } from './helpers.mjs';

after(close);
const { SUPABASE_AUTH: AUTH, SUPABASE_REST: REST, SUPABASE_STORAGE: STORAGE, SUPABASE_JWT: SECRET, SUPABASE_PSQL: PSQL } = process.env;
const ab = (n) => `[data-ab="${n}"]`, SEEN = (s) => `.view-run ${s}, body:not(:has(.view-run)) ${s}`, at = (p, n) => p.locator(SEEN(ab('widget:' + n)));
const shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, n + '.png') }); };
const press = (p, n) => at(p, n).locator('button').or(at(p, n).and(p.locator('button'))).first().click();
const fill = (p, n, words) => at(p, n).locator('input, textarea').first().fill(words);
const open = async (p, words) => { await at(p, 'RequestCards').getByText(words, { exact: true }).click(); await at(p, 'RequestText').getByText(words).waitFor(); };
const seen = async (p, names) => { const out = []; for (const n of names) if (await at(p, n).isVisible()) out.push(n); return out; };
const PARTS = ['SenderPart', 'SentPart', 'DecidePart', 'ReopenButton'];

test('both sides with the example rows, on a phone', async () => {
  const p = await page({ view: [390, 800], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000);
  await p.goto(BASE + 'index.html#play=' + await encodePlay(buildTemplate('request-and-decide')));
  await at(p, 'AddButton').waitFor(); await shot(p, 'rd-1-sender');
  await press(p, 'AddButton'); await at(p, 'AskForText').getByText('Add a photo of the receipt or quote.').waitFor();
  await at(p, 'KindPicker').locator('select').selectOption('Repair'); await at(p, 'AskForText').getByText('Say where it is').waitFor(); await shot(p, 'rd-2-ask');
  await fill(p, 'WhatInput', 'Gate won’t shut'); await fill(p, 'NameInput', 'Ben'); await press(p, 'SendButton');
  await open(p, 'Gate won’t shut'); assert.equal(await p.evaluate(() => document.querySelector('.stage-host').scrollTop), 0, 'it opens at the top, though the form was left at the bottom'); assert.deepEqual(await seen(p, PARTS), ['SentPart']); await shot(p, 'rd-3-sent');
  await p.click(ab('side-organiser')); await at(p, 'PrintButton').waitFor(); assert.equal(await at(p, 'AddButton').isVisible(), false);
  assert.equal(await at(p, 'RequestCards').getByText('Trip to the river').count(), 0, 'only the ones to answer'); await shot(p, 'rd-4-organiser');
  await open(p, 'Bus for the museum visit'); assert.deepEqual(await seen(p, PARTS), ['DecidePart']);
  await fill(p, 'DeciderInput', 'Lee'); await at(p, 'ReplyPicker').locator('select').selectOption('Change the cost'); await shot(p, 'rd-5-decide');
  await press(p, 'SendBackButton'); assert.equal(await at(p, 'DecidePart').isVisible(), true, 'a blank is left');
  await at(p, 'ReasonInput').locator('input').first().fill('500'); await press(p, 'SendBackButton'); await at(p, 'PrintButton').waitFor();
  assert.equal(await at(p, 'RequestCards').getByText('Bus for the museum visit').count(), 0);
  // an answer that's changed needs a reason, and every one before it is still there
  await at(p, 'ProgressFilter').getByText('Waiting', { exact: true }).click(); await open(p, 'Paint for the open day'); await at(p, 'AnswerText').getByText('20 February 2027, Lee (example): Sent back.').waitFor(); await shot(p, 'rd-5b-every-answer');
  await press(p, 'ReopenButton'); await at(p, 'AnswerHelp').getByText('Say why').waitFor(); await press(p, 'AcceptButton'); assert.equal(await at(p, 'DecidePart').isVisible(), true); await shot(p, 'rd-5c-change');
  await fill(p, 'ReasonInput', 'It was for a different event.'); await press(p, 'NoButton'); await at(p, 'ProgressFilter').getByText('Waiting', { exact: true }).click(); await open(p, 'Paint for the open day'); await at(p, 'AnswerText').getByText(/Lee: Not accepted\. It was for a different event\.\s+21 February 2027, Lee \(example\): Accepted\.\s+20 February/).waitFor();
  // nothing in the answer part is cut off or runs off the side
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(p.errors, []);
});

test('a request with a long history: every answer and button can still be reached, and the next one opens at its top', async () => {
  const p = await page({ view: [390, 800], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000);
  const project = buildTemplate('request-and-decide'), rows = project.variables.find((v) => v.name === 'requests').value, lots = (n) => Array.from({ length: n }, (_, i) => `${i + 1} March 2027, Lee: Sent back. Please add the receipt for item ${i + 1}, then send it again.`).join('\n\n');
  rows[0].answers = lots(12); rows[1].answers = lots(11);
  await p.goto(BASE + 'index.html#play=' + await encodePlay(project)); await p.click(ab('side-organiser')); await open(p, rows[0].what);
  const inView = (n) => at(p, n).evaluate((el) => { const b = el.getBoundingClientRect(), cut = el.closest('.cnt-scroll').getBoundingClientRect(); return b.top >= cut.top - 1 && b.bottom <= cut.bottom + 1; });
  await at(p, 'NoButton').scrollIntoViewIfNeeded(); assert.ok(await inView('NoButton')); await shot(p, 'rd-10-long');
  await fill(p, 'DeciderInput', 'Lee'); await fill(p, 'ReasonInput', 'No room in the budget.'); await press(p, 'NoButton'); await open(p, rows[1].what);
  assert.ok(await inView('ProgressText'), 'it opens at the top'); assert.deepEqual(p.errors, []);
});

// ---------- signed in ----------
const ADDRESS = 'https://abcdefghijklmnopqrst.supabase.co', KEY = 'sb_publishable_made-up', pass = (n) => `made-up-${n}-1`;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, prefer', 'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE' };
const psql = (text) => execSync(`${PSQL} -v ON_ERROR_STOP=1 -qAt`, { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
async function empty() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), head = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ role: 'service_role', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 });
  const headers = { authorization: 'Bearer ' + head + '.' + createHmac('sha256', SECRET).update(head).digest('base64url'), 'content-type': 'application/json' };
  await fetch(STORAGE + '/bucket/requests_photos/empty', { method: 'POST', headers, body: '{}' }); await fetch(STORAGE + '/bucket/requests_photos', { method: 'DELETE', headers, body: '{}' });
  psql(`drop table if exists public.requests, public.waypoints_organisers cascade; drop function if exists public.requests_photo_used(text) cascade; drop function if exists public.requests_row_lock() cascade; drop policy if exists "requests photos: add" on storage.objects; delete from auth.users;`);
  for (const n of ['ana', 'ben', 'olive']) { const r = await fetch(AUTH + '/admin/users', { method: 'POST', headers, body: JSON.stringify({ email: n + '@example.com', password: pass(n), email_confirm: true }) }); assert.ok(r.ok, await r.text()); }
}
const connect = (p) => p.context().route(ADDRESS + '/**', async (route) => {
  const r = route.request(), { pathname: path, search } = new URL(r.url()), h = r.headers();
  if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  const to = path.startsWith('/auth/v1') ? AUTH + path.slice(8) : path.startsWith('/storage/v1') ? STORAGE + path.slice(11) : REST + path.slice(8);
  const a = await fetch(to + search, { method: r.method(), body: r.postDataBuffer() || undefined, headers: Object.fromEntries(['authorization', 'content-type', 'prefer'].filter((k) => h[k]).map((k) => [k, h[k]])) });
  return route.fulfill({ status: a.status, headers: { ...cors, 'content-type': a.headers.get('content-type') || '' }, body: a.status === 204 ? '' : Buffer.from(await a.arrayBuffer()) });
});
const until = async (fn, want) => { let now; for (let i = 0; i < 60; i++) { now = await fn(); if (String(now) === String(want)) return; await new Promise((ok) => { setTimeout(ok, 100); }); } assert.deepEqual(now, want); };
const row = (what) => JSON.parse(psql(`select row_to_json(r) from public.requests r where what = '${what}'`) || 'null');

test('two people and an organiser, each signed in: the setup window’s own choices keep everyone to their part', { skip: !(PSQL && STORAGE) }, async () => {
  await empty();
  const project = buildTemplate('request-and-decide'); project.supabase = { address: ADDRESS, key: KEY };
  const maker = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); maker.setDefaultTimeout(8000); await connect(maker); await openApp(maker); await loadProject(maker, project);
  // nothing is changed in the window: the template brought its choices
  await maker.click(ab('supabase')); await maker.click(ab('supa-keep:requests'));
  assert.ok(await maker.isChecked(ab('supa-share:organiser'))); assert.ok(await maker.isChecked(ab('supa-lock-on'))); await shot(maker, 'rd-6-setup');
  for (const f of ['reason', 'answeredBy', 'answeredOn', 'answers']) assert.ok(await maker.isChecked(ab('supa-lock-only:' + f)), f);
  psql(await maker.textContent(ab('supa-copy-text'))); psql(makeOrganiserText('olive@example.com')); await maker.waitForTimeout(1500);
  await maker.click(ab('supa-check')); await maker.waitForSelector(ab('supa-keep') + ':enabled'); await maker.click(ab('supa-keep'));
  const ready = await maker.evaluate(() => JSON.parse(JSON.stringify(window.__app.S.project)));
  const device = async (n) => {
    const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000); await connect(p); await openApp(p); await loadProject(p, ready); await p.click(ab('tab:run'));
    await p.fill(ab('signin-email'), n + '@example.com'); await p.fill(ab('signin-password'), pass(n)); await p.click(ab('signin-go')); await at(p, 'RequestCards').waitFor(); await p.waitForFunction(() => /Updated/.test(document.querySelector('.view-run .online-bar')?.textContent)); return p;
  };
  const ana = await device('ana'), ben = await device('ben'), olive = await device('olive');
  const refresh = async (p) => { await p.locator('.view-run .online-bar button', { hasText: 'Refresh' }).click(); await p.waitForTimeout(600); };
  const cards = (p, what) => at(p, 'RequestCards').getByText(what, { exact: true }).count();

  // Ana sends one with a photo
  await press(ana, 'AddButton'); await fill(ana, 'WhatInput', 'Projector bulb'); await fill(ana, 'CostInput', '95'); await fill(ana, 'NameInput', 'Ana');
  const buffer = Buffer.from(await ana.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 400, 300); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  const [chooser] = await Promise.all([ana.waitForEvent('filechooser'), ana.locator(ab('photo-choose') + ':enabled').click()]); await chooser.setFiles({ name: 'receipt.png', mimeType: 'image/png', buffer }); await at(ana, 'NoPhotoButton').waitFor();
  await press(ana, 'SendButton'); await until(() => row('Projector bulb')?.status, 'Submitted'); assert.match(row('Projector bulb').photo, /^photo:/);
  // Ben can't see it, and Olive sees it with its photo
  await refresh(ben); assert.equal(await cards(ben, 'Projector bulb'), 0);
  await refresh(olive); await open(olive, 'Projector bulb'); await olive.waitForFunction(() => { const i = document.querySelector('.view-run [data-ab="widget:RequestPhoto"] img, .view-run img[data-ab="widget:RequestPhoto"]'); return i?.complete && i.naturalWidth === 400; }); await shot(olive, 'rd-7-answer');
  // she sends it back, and it's Ana's again, with the reason
  await fill(olive, 'DeciderInput', 'Olive'); await at(olive, 'ReplyPicker').locator('select').selectOption('Something is missing'); await at(olive, 'ReasonInput').locator('input').first().fill('the receipt'); await press(olive, 'SendBackButton');
  await until(() => row('Projector bulb').status, 'Draft'); assert.equal(row('Projector bulb').reason, 'Please add the receipt, then send it again.');
  await refresh(ana); await open(ana, 'Projector bulb'); await at(ana, 'AnswerText').getByText('Please add the receipt').waitFor(); await shot(ana, 'rd-8-sent-back');
  await press(ana, 'ChangeButton'); await fill(ana, 'EvidenceInput', 'Receipt 88'); await press(ana, 'SendButton'); await until(() => row('Projector bulb').status, 'Submitted'); assert.match(row('Projector bulb').photo, /^photo:/, 'the photo stays');
  // and accepts it. After that, neither Ana nor anyone else can change it, whatever they send
  await refresh(olive); await open(olive, 'Projector bulb'); await press(olive, 'AcceptButton'); await until(() => row('Projector bulb').status, 'Accepted');
  const { answeredBy, reason, _row_id: id } = row('Projector bulb'); assert.deepEqual([answeredBy, reason], ['Olive', '']);
  const token = async (n) => (await (await fetch(AUTH + '/token?grant_type=password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: n + '@example.com', password: pass(n) }) })).json()).access_token;
  const change = async (n, what, body) => fetch(`${REST}/requests?_row_id=eq.${what}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + await token(n), 'content-type': 'application/json' }, body: JSON.stringify(body) });
  assert.match(row('Projector bulb').answers, /^[^\n]*Olive: Accepted\.\n\n[^\n]*Olive: Sent back\. Please add the receipt, then send it again\.$/);
  assert.equal((await change('ana', id, { answers: '' })).status, 403); assert.equal((await change('ana', id, { cost: 950 })).status, 403); assert.equal((await change('ana', id, { status: 'Draft' })).status, 403); await change('ben', id, { cost: 1 }); assert.equal(row('Projector bulb').cost, 95);
  // she changes her mind, with a reason: nothing is saved until she answers, and the two answers before it stay
  await refresh(olive); const kept = row('Projector bulb').answers; await open(olive, 'Projector bulb'); await press(olive, 'ReopenButton'); await at(olive, 'AnswerHelp').getByText('Say why').waitFor(); assert.equal(row('Projector bulb').status, 'Accepted');
  await fill(olive, 'ReasonInput', 'We found a spare.'); await press(olive, 'NoButton'); await until(() => row('Projector bulb').status, 'Not accepted'); assert.ok(row('Projector bulb').answers.endsWith('Olive: Not accepted. We found a spare.\n\n' + kept));
  // nobody decides their own: not Ben, and not an organiser
  await press(ben, 'AddButton'); await fill(ben, 'WhatInput', 'Bens bike rack'); await fill(ben, 'NameInput', 'Ben'); await press(ben, 'KeepButton'); await until(() => row('Bens bike rack')?.status, 'Draft');
  const mine = row('Bens bike rack')._row_id; assert.equal((await change('ben', mine, { status: 'Accepted' })).status, 403); assert.equal((await change('ben', mine, { reason: 'Yes' })).status, 403); assert.equal((await change('ben', mine, { answers: 'Olive: Accepted.' })).status, 403); assert.equal((await change('olive', mine, { cost: 5 })).status, 403);
  await refresh(ana); await open(ana, 'Projector bulb'); assert.deepEqual(await seen(ana, PARTS), []); await shot(ana, 'rd-9-accepted');
  for (const p of [maker, ana, ben, olive]) assert.deepEqual(p.errors, []);
});
