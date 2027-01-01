// Pictures in rows kept in Supabase, in a real browser (plans/photos-plan.md): the setup window, taking and showing pictures,
// a second person who can't get at them, and an exported page. Supabase is a small stand-in here.
// The same steps, and three people with a table that locks, also run against Supabase's own software on this computer, never a
// real project. Its Storage program is needed too (tests/supabase-here.sh starts it all):
//   . tests/supabase-here.sh start && node --test tests/browser/supabase-photos.test.mjs
// SHOTS=<folder> also saves a picture of each step.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeOrganiserText, setupText, useSupabase } from '../../src/core/supabase.js';
import { page, openApp, loadProject, close } from './helpers.mjs';

after(close);
const { SUPABASE_AUTH: AUTH, SUPABASE_REST: REST, SUPABASE_STORAGE: STORAGE, SUPABASE_JWT: SECRET, SUPABASE_PSQL: PSQL } = process.env;
const ADDRESS = 'https://abcdefghijklmnopqrst.supabase.co', KEY = 'sb_publishable_made-up', PEOPLE = ['ana', 'ben', 'olive'], pass = (n) => `made-up-${n}-1`;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, prefer', 'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE' };
const json = (status, body) => ({ status, type: 'application/json', body: body === undefined ? '' : JSON.stringify(body) });

// One private table and its pictures: each person has their own
function standIn() {
  const s = { rows: [], files: new Map() }; let said = null;
  const no = (code, message) => json(400, { statusCode: String(code), error: message, message });
  return {
    sql(text) { said = { used: /_photo_used"\(file text\)[^]*?as \$\$([^]*?)\$\$/.exec(text)[1] }; },
    files: () => s.files.size,
    async answer({ method, path, query, raw, headers }) {
      const token = headers.authorization?.slice(7), file = path.startsWith('/storage/'), b = raw && !(file && method === 'POST') ? JSON.parse(raw) : null;
      if (path === '/auth/v1/token') { const email = b.email || b.refresh_token; return json(200, { access_token: email, refresh_token: email, expires_in: 3600, user: { id: 'id-' + email, email } }); }
      if (path === '/auth/v1/settings') return json(200, { disable_signup: true });
      if (path.startsWith('/auth/')) return json(204);
      const me = '( SELECT auth.uid() AS uid)', mine = `(${me} = _row_owner)`, own = `((${me})::text = owner_id)`, at = `(bucket_id = 'jobs_photos'::text)`, to = ['authenticated'];
      if (path.endsWith('/waypoints_rules')) return said ? json(200, { locked: true, signed_out: false, columns: ['_row_id', '_row_owner', '_row_added', 'title', 'photo'], rules: [['SELECT', 1, 0], ['INSERT', 0, 1], ['UPDATE', 1, 1], ['DELETE', 1, 0]].map(([f, u, c]) => ({ for: f, to, ...(u ? { using: mine } : {}), ...(c ? { check: mine } : {}) })) }) : json(404, { code: 'PGRST202' });
      if (path.endsWith('/waypoints_photo_rules')) return json(200, { locked: true, bucket: { open: false }, others: [], used: { all: true, does: said.used }, rules: [{ for: 'INSERT', to, check: `(${at} AND ${own})` }, { for: 'DELETE', to, using: `(${at} AND ${own} AND (NOT public.jobs_photo_used(name)))` },
        { for: 'SELECT', to, using: `(${at} AND (${own} OR (EXISTS ( SELECT 1\n   FROM public.jobs r\n  WHERE ((r._row_id)::text = split_part(objects.name, '/'::text, 1))))))` }] });
      if (!token) return file ? no(400, 'no authorization') : json(401, { code: '42501' });
      if (file) {
        const name = path.split('jobs_photos/')[1];
        if (method === 'POST') { s.files.set(name, { raw, who: token, type: headers['content-type'] }); return json(200, {}); }
        if (method === 'GET') { const f = s.files.get(name); return f?.who === token && !path.includes('/public/') ? { status: 200, type: f.type, body: f.raw } : no(404, 'Object not found'); }
        for (const f of b.prefixes) if (s.files.get(f)?.who === token && !s.rows.some((r) => r.photo === 'photo:' + f)) s.files.delete(f);
        return json(200, []);
      }
      if (method === 'POST') { if (b.some((r) => r._row_owner && r._row_owner !== 'id-' + token)) return json(403, { code: '42501' }); s.rows.push(...b.map((r) => ({ title: null, photo: null, ...r, who: token }))); return json(201); }
      const hit = s.rows.filter((r) => r.who === token && (!query.get('_row_id') || query.get('_row_id').includes(r._row_id)) && query.get('_row_owner')?.slice(4) !== 'id-' + r.who).map((r) => r);
      if (method === 'GET') return json(200, hit.map((r) => ({ ...r, _row_owner: 'id-' + r.who })).reverse());
      if (method === 'PATCH') { hit.forEach((r) => Object.assign(r, b)); return json(200, hit); }
      s.rows = s.rows.filter((r) => !hit.includes(r)); return json(204);
    },
  };
}
async function realOne() {
  const psql = (text) => execSync(`${PSQL} -v ON_ERROR_STOP=1 -qAt`, { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), head = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ role: 'service_role', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 });
  const admin = { authorization: 'Bearer ' + head + '.' + createHmac('sha256', SECRET).update(head).digest('base64url'), 'content-type': 'application/json' };
  await fetch(STORAGE + '/bucket/jobs_photos/empty', { method: 'POST', headers: admin, body: '{}' }); await fetch(STORAGE + '/bucket/jobs_photos', { method: 'DELETE', headers: admin, body: '{}' });
  psql(`drop table if exists public.jobs, public.waypoints_organisers cascade; drop function if exists public.jobs_photo_used(text) cascade; drop function if exists public.jobs_row_lock() cascade; drop policy if exists "jobs photos: add" on storage.objects; delete from auth.users;`);
  for (const n of PEOPLE) { const r = await fetch(AUTH + '/admin/users', { method: 'POST', headers: admin, body: JSON.stringify({ email: n + '@example.com', password: pass(n), email_confirm: true }) }); assert.ok(r.ok, await r.text()); }
  return {
    sql(text) { psql(text); execSync('sleep 1.5'); }, psql,
    files: () => Number(psql(`select count(*) from storage.objects where bucket_id = 'jobs_photos'`)),
    async answer({ method, path, query, raw, headers }) {
      const to = path.startsWith('/auth/v1') ? AUTH + path.slice(8) : path.startsWith('/storage/v1') ? STORAGE + path.slice(11) : REST + path.slice(8), q = String(query);
      const r = await fetch(to + (q ? '?' + q : ''), { method, body: raw || undefined, headers: Object.fromEntries(['authorization', 'content-type', 'prefer'].filter((k) => headers[k]).map((k) => [k, headers[k]])) });
      return { status: r.status, type: r.headers.get('content-type') || '', body: r.status === 204 ? '' : Buffer.from(await r.arrayBuffer()) };
    },
  };
}
async function connect(p, db, net) {
  await p.context().route(ADDRESS + '/**', async (route) => {
    const r = route.request(), url = new URL(r.url());
    if (net.down) return route.abort();
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    net.asked.push([r.method(), url.pathname]); assert.equal(r.headers().apikey, KEY);
    const a = await db.answer({ method: r.method(), path: url.pathname, query: url.searchParams, raw: r.postDataBuffer(), headers: r.headers() });
    return route.fulfill({ status: a.status, headers: { ...cors, 'content-type': a.type }, body: a.body });
  });
}

// ---------- the app: jobs, each with a photo ----------
const ab = (name) => `[data-ab="${name}"]`, at = (name) => ab('supa-' + name), BAR = '.view-run .online-bar';
const app = (fields) => {
  const does = { Add: { type: 'tableAdd', table: 'jobs', values: { title: 'Name.text', photo: 'Camera.picture' } }, Swap: { type: 'tableSet', table: 'jobs', index: '0', field: 'photo', value: 'Camera.picture' }, Drop: { type: 'tableRemove', table: 'jobs', index: '0' },
    ...(fields.status ? { Send: { type: 'tableSet', table: 'jobs', index: '0', field: 'status', value: '"Submitted"' } } : { Print: { type: 'printTable', table: 'jobs', options: { title: '"Jobs"' } } }) };
  const one = (name, kind, x, y, w, h, more) => ({ name, kind, instanceVars: [], instances: [{ id: name, x, y, w, h, ...more }] });
  return { version: 2, name: 'Jobs', device: 'web', features: { level: 4 }, extensions: ['supabase', 'export'], supabase: { address: ADDRESS, key: KEY },
    variables: [{ name: 'jobs', value: [], table: { fields: Object.entries(fields).map(([name, type]) => ({ name, type })) } }],
    screens: [{ id: 's1', name: 'Home', objects: [one('Name', 'input', 30, 16, 300, 44, { text: '' }), ...Object.keys(does).map((n, i) => one(n, 'button', 350 + 105 * i, 16, 95, 44, { text: n })), one('Camera', 'photo', 30, 70, 240, 160, { text: '' }), one('List', 'table', 290, 70, 480, 380, { source: 'jobs' })],
      events: Object.entries(does).map(([n, a], i) => ({ id: 'e' + i, else: false, conds: [{ type: 'onClicked', target: n }], actions: [a], children: [] })) }] };
};
const SEEN = (s) => `.view-run ${s}, body:not(:has(.view-run)) ${s}`;
const shot = async (p, name) => { if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, name + '.png') }); };
const bar = (p) => p.evaluate(() => [...document.querySelectorAll('.online-bar')].map((e) => e.textContent).join(' '));
const says = async (p, re) => { for (let i = 0; i < 80; i++) { if (re.test(await bar(p))) return; await p.waitForTimeout(100); } assert.match(await bar(p), re); };
const signIn = async (p, n) => { await p.fill(ab('signin-email'), n + '@example.com'); await p.fill(ab('signin-password'), pass(n)); await p.click(ab('signin-go')); await says(p, /Updated/); };
const press = (p, name) => p.locator(SEEN('.stage button')).filter({ hasText: new RegExp(`^${name}$`) }).click();
const choose = async (p, colour) => {
  const buffer = Buffer.from(await p.evaluate((c) => { const k = document.createElement('canvas'); k.width = 1600; k.height = 1200; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1600, 1200); return k.toDataURL('image/png').split(',')[1]; }, colour), 'base64');
  const [f] = await Promise.all([p.waitForEvent('filechooser'), p.locator(ab('photo-choose') + ':enabled').click()]); await f.setFiles({ name: 'site.png', mimeType: 'image/png', buffer });
  await p.waitForFunction(() => document.querySelector('.view-run .pho-pic, body:not(:has(.view-run)) .pho-pic')?.complete); await p.waitForTimeout(150);
};
// the colours of the pictures in the table: they've really arrived
const colours = (p) => p.evaluate(async () => { const out = []; for (const i of document.querySelectorAll('.view-run .stage .cell-pic, body:not(:has(.view-run)) .stage .cell-pic')) { if (!i.src.startsWith('blob:')) { out.push(i.src.startsWith('data:') ? 'waiting' : 'none'); continue; } await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 1, 1); const [r, gr, b] = g.getImageData(0, 0, 1, 1).data; out.push(r > 200 ? 'red' : b > 200 ? 'blue' : gr > 90 ? 'green' : '?'); } return out; });
const shows = async (p, want) => { for (let i = 0; i < 60; i++) { if (String(await colours(p)) === String(want)) return; await p.waitForTimeout(100); } assert.deepEqual(await colours(p), want); };
const tries = async (p, who) => { await p.click(at('break-rules') + ' summary'); for (const [id, n] of who) await p.fill(at(id + '-password'), pass(n)); await p.click(at('break')); await p.waitForSelector('.supa-tries'); await p.locator(at('tries')).scrollIntoViewIfNeeded(); return p.locator('.supa-tries li').allTextContents(); };

test('pictures in a private table: set up, tried, taken, seen again, and printed', async () => {
  const db = PSQL && STORAGE ? await realOne() : standIn(), net = { asked: [], down: false };
  const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000); await connect(p, db, net); await openApp(p); await loadProject(p, app({ title: 'text', photo: 'picture' }));
  await p.click(ab('supabase')); await p.click(at('keep:jobs')); assert.match(await p.textContent(at('parts')), /Keep the pictures in photo/); await p.locator('.supa-part', { hasText: 'Keep the pictures' }).scrollIntoViewIfNeeded(); await shot(p, 'photos-setup');
  db.sql(await p.textContent(at('copy-text'))); await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled');
  const broke = await tries(p, [['owner', 'ana'], ['other', 'ben']]); assert.ok(broke.every((t) => t.startsWith('✓')), broke.join('\n')); for (const re of [/ben asked for the picture/, /ben tried to delete the picture/, /while the row still used it/, /hasn’t signed in asked for the picture/]) assert.ok(broke.some((t) => re.test(t)), re + broke.join('\n')); await shot(p, 'photos-tries'); assert.equal(db.files(), 0);
  await p.click(at('keep')); assert.deepEqual(await p.evaluate(() => window.__app.S.project.variables[0].source), { kind: 'supabase', table: 'jobs', columns: { title: 'title', photo: 'photo' }, photos: ['photo'] });

  await p.click(ab('tab:run')); await p.waitForSelector(ab('signin')); await signIn(p, 'ana'); await p.fill(SEEN('.stage input'), 'Roof'); await choose(p, '#ff0000'); await press(p, 'Add'); await says(p, /Saved/); await shows(p, ['red']); assert.equal(db.files(), 1);
  // offline it waits, and goes when it can
  net.down = true; await choose(p, '#0000ff'); await press(p, 'Add'); await says(p, /Not saved yet/); await shows(p, ['red', 'blue']); net.down = false; await p.click('.view-run ' + ab('online-refresh')); await says(p, /Updated/); await shows(p, ['red', 'blue']); assert.equal(db.files(), 2); await shot(p, 'photos-run');
  // a new one in its place, and a row removed: the old files go
  await choose(p, '#008000'); await press(p, 'Swap'); await says(p, /Saved/); await shows(p, ['green', 'blue']); await p.waitForTimeout(400); assert.equal(db.files(), 2);

  // the exported page, on a phone: her pictures arrive, and nothing is left behind when she's done
  await p.click(ab('share')); await p.click(ab('share-tab-html')); const [file] = await Promise.all([p.waitForEvent('download'), p.click(ab('export-html-btn'))]), html = readFileSync(await file.path(), 'utf8');
  const q = await p.context().newPage(); q.setDefaultTimeout(8000); await q.route('https://example.org/jobs.html', (r) => r.fulfill({ contentType: 'text/html', body: html })); await q.setViewportSize({ width: 390, height: 760 });
  await q.goto('https://example.org/jobs.html'); await q.waitForSelector(ab('signin')); await signIn(q, 'ana'); await shows(q, ['green', 'blue']); await shot(q, 'photos-phone');
  await choose(q, '#ff0000'); await press(q, 'Add'); await says(q, /Saved/); await shows(q, ['green', 'blue', 'red']);
  const left = await q.evaluate(async () => { const all = await indexedDB.databases(); let n = 0; for (const { name } of all) n += await new Promise((ok) => { const o = indexedDB.open(name); o.onsuccess = () => { const s = [...o.result.objectStoreNames]; if (!s.length) return ok(0); const c = o.result.transaction(s).objectStore(s[0]).count(); c.onsuccess = () => ok(c.result); }; }); return [n, JSON.stringify([{ ...localStorage }, { ...sessionStorage }]).includes('photo')]; }); assert.deepEqual(left, [0, false], 'no picture stays in the browser');
  // printing waits for them, even straight after signing in
  await q.reload(); await says(q, /Updated/); const [sheet] = await Promise.all([q.waitForEvent('popup'), press(q, 'Print')]); sheet.setDefaultTimeout(8000); await sheet.waitForFunction(() => document.images.length === 3 && [...document.images].every((i) => i.src.startsWith('blob:') && i.complete && i.naturalWidth)); await sheet.close();
  await press(q, 'Drop'); await says(q, /Saved/); await q.waitForTimeout(400); assert.equal(db.files(), 2);
  await q.click(ab('sign-out')); await q.waitForSelector(ab('signin')); assert.equal(await q.locator('.stage .cell-pic').count(), 0); await signIn(q, 'ben'); assert.deepEqual(await colours(q), []);
  for (const x of [p, q]) assert.deepEqual(x.errors || [], []);
});

test('pictures go by an organiser and a lock, on three devices', { skip: !(PSQL && STORAGE) }, async () => {
  const db = await realOne(), net = { asked: [], down: false }, a = app({ title: 'text', photo: 'picture', status: 'text' }), v = a.variables[0];
  const lock = { column: 'status', open: 'Draft', sent: 'Submitted', only: [], back: true, all: false, remove: true };
  db.sql(setupText(v, 'jobs', 'organiser', lock)); useSupabase(v, { name: 'jobs', share: 'organiser', lock }); db.sql(makeOrganiserText('olive@example.com'));
  const device = async (n) => { const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000); await connect(p, db, net); await openApp(p); await loadProject(p, a); await p.click(ab('tab:run')); await p.waitForSelector(ab('signin')); await signIn(p, n); return p; };
  const ana = await device('ana'), ben = await device('ben'), olive = await device('olive'), fresh = async (p, want) => { await p.locator(BAR + ' button', { hasText: 'Refresh' }).click(); await says(p, /Updated/); await shows(p, want); };
  await choose(ana, '#ff0000'); await press(ana, 'Add'); await says(ana, /Saved/); await ana.waitForTimeout(500); await press(ana, 'Send'); await ana.waitForTimeout(900); await says(ana, /Saved/); assert.equal(db.psql('select status from public.jobs'), 'Submitted');
  await fresh(olive, ['red']); await fresh(ben, []); await shot(olive, 'photos-organiser');
  // sent: neither of them can swap it, and the one that was tried is tidied away
  await choose(ana, '#0000ff'); await press(ana, 'Swap'); await says(ana, /been sent, so it can’t be changed/); await shows(ana, ['red']); await choose(olive, '#0000ff'); await press(olive, 'Swap'); await says(olive, /Only the person who sent it can change that/); await shows(olive, ['red']); await ana.waitForTimeout(500); assert.equal(db.files(), 1);
  // this organiser may remove it, and its picture goes too
  await fresh(olive, ['red']); await press(olive, 'Drop'); await says(olive, /Saved/); await olive.waitForTimeout(500); assert.equal(db.files(), 0); await fresh(ana, []);
  // in the setup window, with an organiser to try as well
  await ana.click(ab('tab:design')); await ana.click(ab('supabase')); await ana.click(at('keep:jobs')); await ana.click(at('check')); await ana.waitForSelector(at('keep') + ':enabled');
  const broke = await tries(ana, [['owner', 'ana'], ['other', 'ben'], ['organiser', 'olive']]); assert.ok(broke.every((t) => !t.startsWith('✗')), broke.join('\n')); assert.equal(db.files(), 0);
  // loosened behind the maker's back: Check it says so, and offers the text that puts it right
  db.sql(`create policy "all in" on storage.objects for select to anon using (true)`); await ana.click(at('check')); await ana.waitForFunction((s) => /all in/.test(document.querySelector(s).textContent), at('problem')); db.sql(`drop policy "all in" on storage.objects; alter policy "jobs photos: read" on storage.objects using (bucket_id = 'jobs_photos')`);
  await ana.click(at('check')); await ana.waitForFunction((s) => /aren’t the ones App Builder wrote/.test(document.querySelector(s).textContent), at('problem')); db.sql(await ana.textContent(at('copy-text'))); await ana.click(at('check')); await ana.waitForSelector(at('keep') + ':enabled');
  for (const x of [ana, ben, olive]) assert.deepEqual(x.errors || [], []);
});
