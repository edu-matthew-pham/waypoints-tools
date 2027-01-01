// Rows in the maker's own Supabase project, in a real browser: the setup window, signing in, two people who can't see each
// other's rows, saving, going offline, and an exported page. Supabase is a small stand-in here.
// The same steps also run against Supabase's own software on this computer, never a real project (plans/supabase-plan.md):
//   SUPABASE_AUTH=http://localhost:9999 SUPABASE_REST=http://localhost:3001 SUPABASE_JWT=<its secret> SUPABASE_PSQL='psql -h /tmp -p 5499 -U postgres' node --test tests/browser/supabase.test.mjs
// SHOTS=<folder> also saves a picture of each step.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { setupText, makeOrganiserText, stopOrganiserText, useSupabase } from '../../src/core/supabase.js';
import { page, openApp, loadProject, close, BASE } from './helpers.mjs';

after(close);
const { SUPABASE_AUTH: AUTH, SUPABASE_REST: REST, SUPABASE_JWT: SECRET, SUPABASE_PSQL: PSQL } = process.env;
const ADDRESS = 'https://abcdefghijklmnopqrst.supabase.co', KEY = 'sb_publishable_made-up';
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, prefer', 'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE' };

// ---------- Supabase: its own software, or a stand-in that keeps each person's rows apart ----------
const psql = (text) => execSync(`${PSQL} -v ON_ERROR_STOP=1 -qAt`, { input: text, encoding: 'utf8' }).trim();
// what Postgres 16 answered with (tests/supabase-rules.test.js asks a real one)
const orOrganiser = '((( SELECT auth.uid() AS uid) = _row_owner) OR (EXISTS ( SELECT 1\n   FROM public.waypoints_organisers o\n  WHERE (o.person = ( SELECT auth.uid() AS uid)))))';
const orOrganiserOnceSent = orOrganiser.replace('(EXISTS', '((EXISTS').replace(/\)$/, " AND (COALESCE(status, ''::text) <> ALL (ARRAY[''::text, 'Draft'::text]))))");
const mine = '(( SELECT auth.uid() AS uid) = _row_owner)', rule = (f, ...sides) => ({ for: f, to: ['authenticated'], ...Object.fromEntries(sides.map((s) => [s, mine])) });
const open = (r, yes) => (yes ? { ...r, ...(r.using ? { using: 'true' } : {}), ...(r.check ? { check: 'true' } : {}) } : r);
function standIn() {
  const s = { signUps: true, columns: null, people: new Map(), rows: [], open: false, share: '', organisers: new Set() };
  const isOpen = () => s.share === 'own' || s.share === 'all';
  const fail = (status, code) => ({ status, body: { code, error_code: code, message: code } });
  return {
    sql(text) {
      if (/create table/.test(text)) s.columns = ['_row_id', '_row_owner', '_row_added', ...[...text.matchAll(/^ {2}"(\w+)" (?:text|double precision|jsonb)/gm)].map((m) => m[1])];
      for (const m of text.matchAll(/add column if not exists "(\w+)"/g)) s.columns.push(m[1]);
      const lock = /\$lock\$([^]*)\$lock\$/.exec(text); if (lock) s.lock = { on: 'O', does: 'CREATE TRIGGER waypoints_lock BEFORE INSERT OR DELETE OR UPDATE ON public.requests FOR EACH ROW EXECUTE FUNCTION public.requests_row_lock()', says: lock[1] };
      if (/or organiser" on/.test(text)) s.hide = /coalesce\("status"/.test(text);
      if (/create policy/.test(text)) s.share = /or organiser/.test(text) ? 'organiser' : /"change all" on [^\n]+using/.test(text) ? 'all' : /"read all"/.test(text) || s.share ? 'own' : '';
      const made = /insert into public\.waypoints_organisers[^]*where email = '(.+?)'/.exec(text); if (made) s.organisers.add(made[1]);
      const pw = /crypt\('(.+?)'[^]*where email = '(.+?)'/.exec(text); if (pw) s.people.set(pw[2], pw[1]);
    },
    closeSignUps() { s.signUps = false; },
    loosen() { s.open = true; }, tighten() { s.open = false; }, rows() { return s.rows.length; },
    async person(email, password) { s.people.set(email, password); },
    async answer({ method, path, query, body, token }) {
      if (path === '/auth/v1/token') {
        const email = body.email || body.refresh_token;
        if (!s.people.has(email) || (body.email && s.people.get(email) !== body.password)) return fail(400, 'invalid_credentials');
        return { status: 200, body: { access_token: email, refresh_token: email, expires_in: 3600, user: { id: 'id-' + email, email } } };
      }
      if (path === '/auth/v1/settings') return { status: 200, body: { disable_signup: !s.signUps } };
      if (path === '/auth/v1/user') { s.people.set(token, body.password); return { status: 200, body: {} }; }
      if (path.startsWith('/auth/')) return { status: 204 };
      if (path.endsWith('/waypoints_rules') && body.table_name === 'waypoints_organisers') return { status: 200, body: s.share === 'organiser' ? { locked: true, signed_out: false, rules: [{ for: 'SELECT', to: ['authenticated'], using: '(( SELECT auth.uid() AS uid) = person)' }] } : null };
      if (path.endsWith('/waypoints_organisers')) return method === 'GET' ? { status: 200, body: s.organisers.has(token) ? [{ person: 'id-' + token }] : [] } : fail(403, '42501');
      if (path.endsWith('/waypoints_rules')) return s.columns ? { status: 200, body: { locked: true, signed_out: false, lock: s.lock, columns: s.columns, can_change: s.columns.slice(['all', 'organiser'].includes(s.share) ? 3 : 0), rules: [open(rule('DELETE', 'using'), s.share === 'all'), rule('INSERT', 'check'), open(rule('SELECT', 'using'), s.open || isOpen()), open(rule('UPDATE', 'using', 'check'), s.share === 'all')].map((r) => (s.share === 'organiser' && r.using === mine ? { ...r, using: s.hide ? orOrganiserOnceSent : orOrganiser, ...(r.check ? { check: s.hide ? orOrganiserOnceSent : orOrganiser } : {}) } : r)) } } : fail(404, 'PGRST202');
      if (!token) return fail(401, '42501');
      const id = query.get('_row_id'), not = query.get('_row_owner')?.slice(4), sees = (r) => r.who === token || (s.share === 'organiser' && s.organisers.has(token) && !(s.hide && ['', 'Draft'].includes(r.status ?? ''))) || ((s.open || isOpen()) && method === 'GET') || s.share === 'all', hit = (r) => sees(r) && (!id || id.includes(r._row_id)) && 'id-' + r.who !== not;
      if (method === 'PATCH' && ['all', 'organiser'].includes(s.share) && body._row_owner) return fail(403, '42501');
      if (method === 'POST' && body.some((r) => r._row_owner && r._row_owner !== 'id-' + token)) return fail(403, '42501');
      if (Object.values(body || {}).flat().some((x) => x && Object.values(x).some((v) => String(v).length > 10000))) return fail(400, '23514');
      if (s.lock && method !== 'GET') { // the settings the test below uses: tests/supabase-rules.test.js tries the real ones
        const no = (message) => ({ status: 403, body: { code: '42501', message: 'waypoints_' + message } }), answers = (b) => b.decision || !['', 'Draft', 'Submitted', undefined, null].includes(b.status);
        if (method === 'POST' && body.some(answers)) return no('decide');
        for (const r of method === 'POST' ? [] : s.rows.filter(hit)) {
          const status = r.status || 'Draft';
          if (s.organisers.has(token) && r.who !== token) { if (method === 'DELETE') return no('keep'); if (Object.keys(body).some((k) => !['status', 'decision'].includes(k))) return no('theirs'); if (s.hide && body.status === 'Draft') return no('hidden'); continue; }
          if (s.hide && status === 'Sent back' && body?.status !== 'Draft') return no('back');
          if (status !== 'Draft' && !(['Submitted', s.hide && 'Sent back'].includes(status) && body?.status === 'Draft')) return no(status === 'Submitted' ? 'sent' : 'taken');
          if (method === 'PATCH' && answers(body)) return no('decide');
        }
        const version = query.get('_row_version');
        if (method === 'PATCH') { const got = s.rows.filter((r) => hit(r) && (!version || version === `eq.${r._row_version}`)); got.forEach((r) => Object.assign(r, body, { _row_version: r._row_version + 1 })); return { status: 200, body: got }; }
        if (method === 'POST') body.forEach((r) => { r._row_version = 1; });
      }
      if (method === 'GET') return { status: 200, body: s.rows.filter(hit).map((r) => ({ ...r, _row_owner: 'id-' + r.who })).reverse() };
      if (method === 'POST') { s.rows.push(...body.map((r) => ({ _row_added: '2026-12-28T00:00:00Z', ...r, who: token }))); return { status: 201 }; }
      if (method === 'PATCH') { const got = s.rows.filter(hit); got.forEach((r) => Object.assign(r, body)); return { status: 200, body: got }; }
      s.rows = s.rows.filter((r) => !hit(r)); return { status: 204 };
    },
  };
}
function realOne() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), head = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ role: 'service_role', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 });
  const admin = head + '.' + createHmac('sha256', SECRET).update(head).digest('base64url');
  psql('drop table if exists public.reading_log, public.reading_log_shared, public.club_list, public.club_list_organiser, public.items, public.notes, public.requests, public.waypoints_organisers cascade; drop function if exists public.requests_row_lock(); drop function if exists public.items_row_lock(); drop function if exists public.notes_row_lock(); drop function if exists public.waypoints_rules(text); delete from auth.users; notify pgrst, \'reload schema\';');
  return {
    sql(text) { psql(text); execSync('sleep 1.5'); }, // PostgREST reads the new table a moment later
    closeSignUps() { this.closed = true; }, // the program here has them off already: its answer is changed, below
    loosen() { psql(`alter policy "read own" on public.reading_log using (true);`); },
    tighten() { psql(`alter policy "read own" on public.reading_log using ((select auth.uid()) = _row_owner);`); },
    rows(table = 'reading_log') { return Number(psql(`select count(*) from public.${table};`)); },
    async person(email, password) {
      const r = await fetch(AUTH + '/admin/users', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + admin }, body: JSON.stringify({ email, password, email_confirm: true }) });
      assert.ok(r.ok, await r.text());
    },
    async answer({ method, path, query, raw, headers }) {
      const to = path.startsWith('/auth/v1') ? AUTH + path.slice(8) : REST + path.slice(8), q = String(query);
      const r = await fetch(to + (q ? '?' + q : ''), { method, body: raw || undefined, headers: Object.fromEntries(['authorization', 'content-type', 'prefer'].filter((k) => headers[k]).map((k) => [k, headers[k]])) });
      const text = r.status === 204 ? '' : await r.text();
      return { status: r.status, text: path.endsWith('/settings') && !this.closed ? text.replace('"disable_signup":true', '"disable_signup":false') : text };
    },
  };
}
async function connect(p, db, net) {
  await p.context().route(ADDRESS + '/**', async (route) => {
    const r = route.request(), url = new URL(r.url()), raw = r.postData(), headers = r.headers();
    if (net.down) return route.abort();
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    net.asked.push([r.method(), url.pathname]);
    assert.equal(headers.apikey, KEY);
    const a = await db.answer({ method: r.method(), path: url.pathname, query: url.searchParams, raw, body: raw ? JSON.parse(raw) : null, headers, token: headers.authorization?.slice(7) });
    return route.fulfill({ status: a.status, headers: { ...cors, 'content-type': 'application/json' }, body: a.text ?? (a.body ? JSON.stringify(a.body) : '') });
  });
}

// ---------- the app: a reading log ----------
const ab = (name) => `[data-ab="${name}"]`, at = (name) => ab('supa-' + name);
const ev = (id, conds, ...actions) => ({ id, else: false, conds, actions, children: [] });
const reading = () => ({
  version: 2, name: 'Reading log', device: 'web', features: { level: 4 }, extensions: ['supabase'],
  variables: [{ name: 'readingLog', table: { fields: [{ name: 'book', type: 'text' }, { name: 'pages', type: 'number' }] }, value: [{ book: 'Example book', pages: 1 }] }, { name: 'visits', value: 0, remember: true }],
  screens: [{ id: 's1', name: 'Home', objects: [
    { name: 'Title', kind: 'text', instanceVars: [], instances: [{ id: 'title', x: 30, y: 16, w: 500, h: 40, text: 'Reading log' }] },
    { name: 'Book', kind: 'input', instanceVars: [], instances: [{ id: 'book', x: 30, y: 70, w: 360, h: 44, text: '', placeholder: 'Book' }] },
    ...[['Add', 410], ['More', 530], ['Drop', 650]].map(([n, x]) => ({ name: n, kind: 'button', instanceVars: [], instances: [{ id: n, x, y: 70, w: 110, h: 44, text: n }] })),
    { name: 'List', kind: 'table', instanceVars: [], instances: [{ id: 'list', x: 30, y: 130, w: 740, h: 330, source: 'readingLog' }] },
  ], events: [
    ev('e0', [{ type: 'onStart' }], { type: 'addTo', var: 'visits', value: '1' }),
    ev('e1', [{ type: 'onClicked', target: 'Add' }], { type: 'tableAdd', table: 'readingLog', values: { book: 'Book.text', pages: '10' } }),
    ev('e2', [{ type: 'onClicked', target: 'More' }], { type: 'tableAddTo', table: 'readingLog', index: '0', field: 'pages', value: '5' }),
    ev('e3', [{ type: 'onClicked', target: 'Drop' }], { type: 'tableRemove', table: 'readingLog', index: '0' }),
  ] }],
});
const shot = async (p, name) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };

// only what's on show: the Design tab has a stage of its own
const SEEN = (sel) => `${sel}:not(.view-design *)`, ROWS = SEEN('.stage tbody tr.lst-row'), BAR = SEEN('.stage .online-bar');
const rowsOf = (l) => l.map((r) => [...r.children].map((c) => c.textContent.trim()).join(' ').trim());
const shows = async (p, want) => {
  for (let n = 0; n < 80; n++) { if (JSON.stringify(await p.locator(ROWS).evaluateAll(rowsOf)) === JSON.stringify(want)) return; await p.waitForTimeout(50); }
  assert.deepEqual(await p.locator(ROWS).evaluateAll(rowsOf), want);
};
const says = (p, re) => p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s)?.textContent), [BAR, re.source]);
const press = (p, n) => p.locator(SEEN('.stage .w-button button'), { hasText: n }).click();
async function signIn(p, email, password, stay) {
  await p.fill(ab('signin-email'), email); await p.fill(ab('signin-password'), password);
  if (stay) await p.check(ab('signin-stay'));
  await p.click(ab('signin-go'));
}
const problem = async (p, re) => { await p.waitForFunction(([s, r]) => new RegExp(r).test(document.querySelector(s)?.textContent), [at('problem'), re.source]); };

test('set up, sign in as two people, save, go offline, and export', async () => {
  const db = PSQL ? realOne() : standIn(), net = { asked: [], down: false };
  const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000);
  await connect(p, db, net);
  await openApp(p); await loadProject(p, reading());

  // not connected yet: Run says the rows aren't going anywhere
  await p.click(ab('tab:run')); assert.match(await p.textContent(ab('rows-kept')), /readingLog: rows you add here aren’t saved anywhere/); await shot(p, 'not-connected'); await p.click(ab('tab:design'));

  // turning the extension on goes straight to where it's set up
  await p.evaluate(() => { const q = structuredClone(window.__app.S.project); delete q.extensions; return window.__app.loadProject(q); });
  assert.equal(await p.locator(ab('supabase')).count(), 0);
  await p.click(ab('options')); await p.click(ab('extensions')); await p.check(ab('ext:supabase') + ' input'); await shot(p, 'extension'); await p.click(ab('ext-done'));
  await p.waitForSelector(at('address'));

  // the item in the Project list, and its settings in Properties
  const from = ab('rows-from:readingLog');
  await p.click(ab('supabase')); assert.match(await p.textContent(ab('supabase')), /set up/);
  assert.ok(await p.isDisabled(at('connect'))); await p.check(at('adult')); await shot(p, 'connect');
  await p.fill(at('key'), 'sb_secret_abc'); await problem(p, /secret key/); assert.equal(await p.inputValue(at('key')), ''); // only a publishable key
  await p.fill(at('address'), 'https://example.com'); await p.fill(at('key'), KEY); await p.click(at('connect')); await problem(p, /isn’t a Supabase/);
  await p.fill(at('address'), 'https://supabase.com/dashboard/project/abcdefghijklmnopqrst');
  net.down = true; await p.click(at('connect')); await problem(p, /Couldn’t reach Supabase/); net.down = false;
  await p.click(at('connect')); await p.waitForSelector(at('connected'));
  const saved = () => p.evaluate(() => { const { supabase, variables } = window.__app.S.project; return [supabase, variables[0].source]; });
  assert.deepEqual(await saved(), [{ address: ADDRESS, key: KEY }, undefined]);
  await p.locator(at('signups')).waitFor(); assert.match(await p.textContent(at('signups')), /Anyone can make themselves an account/); await shot(p, 'connected');
  db.closeSignUps(); await p.click(at('signups-again')); await p.locator(at('signups')).waitFor({ state: 'hidden' });
  // the table, from its own setting: the window opens, and nothing changes until it's finished
  await p.selectOption(from, 'supabase'); assert.equal(await p.inputValue(from), 'app');
  assert.ok(await p.isDisabled(at('keep')));
  await p.click(at('check')); await problem(p, /no table called reading_log/);
  await p.fill(at('name'), 'Bad Name'); assert.ok(await p.isDisabled(at('check'))); await p.fill(at('name'), 'reading_log');
  // every line of the text is on show, beside what it does
  const lines = (t) => t.split('\n').map((l) => l.trim()).filter(Boolean), setup = await p.textContent(at('copy-text'));
  assert.deepEqual(lines((await p.locator('.supa-part pre').allTextContents()).join('\n')), lines(setup)); await shot(p, 'parts');
  db.sql(setup);
  await db.person('ana@example.com', 'made-up-ana-1'); await db.person('ben@example.com', 'made-up-ben-1');
  assert.ok(await p.locator(at('break-rules')).isHidden());
  await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled'); await shot(p, 'table');
  // trying to break the rules: they hold, a loose one is caught, and nothing is left behind
  await p.click(at('break-rules') + ' summary');
  const tries = async (other = 'made-up-ben-1') => { await p.fill(at('owner-password'), 'made-up-ana-1'); await p.fill(at('other-password'), other); await p.click(at('break')); await p.waitForSelector(at('break') + ':enabled'); return p.locator('.supa-tries li').allTextContents(); };
  assert.deepEqual(await tries('wrong'), []); assert.match(await p.textContent(at('break-problem')), /don’t match/);
  const held = await tries(); assert.equal(held.length, 5); assert.ok(held.every((t) => t.startsWith('✓')), held.join()); await p.locator(at('tries')).scrollIntoViewIfNeeded(); await shot(p, 'held');
  assert.equal(await p.inputValue(at('owner-password')), ''); assert.equal(db.rows(), 0);
  db.loosen(); const broke = await tries(); assert.match(broke[0], /^✗ ben could read/); assert.ok(broke.slice(1).every((t) => t.startsWith('✓')), broke.join()); assert.equal(db.rows(), 0); db.tighten();
  assert.ok(!/made-up-/.test(await p.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, window.__app.S.project]))), 'the try keeps no password or sign-in');
  await p.click('.supa-dlg ' + at('risks') + ' summary'); await p.locator('.supa-dlg ' + at('risks')).scrollIntoViewIfNeeded(); await shot(p, 'risks');
  await p.click(at('keep'));
  assert.deepEqual((await saved())[1], { kind: 'supabase', table: 'reading_log', columns: { book: 'book', pages: 'pages' } });
  assert.match(await p.textContent(at('table:readingLog')), /Private/); await shot(p, 'kept');
  // the Table on the screen has the same choice in its Properties
  await p.click(ab('object:List')); assert.equal(await p.inputValue(ab('props-rows-from:readingLog')), 'supabase'); await shot(p, 'table-properties');
  await p.click(ab('props-to-supabase:readingLog')); await p.waitForSelector(at('connected'));

  // Ana
  await p.click(ab('tab:run')); await p.waitForSelector(ab('signin')); assert.ok(await p.locator(ab('rows-kept')).isHidden());
  assert.ok(await p.locator('.view-run .stage').isHidden()); assert.match(await p.textContent(ab('signin')), /abcdefghijklmnopqrst\.supabase\.co/); await shot(p, 'sign-in');
  await signIn(p, 'ana@example.com', 'wrong'); await p.waitForFunction((s) => /don’t match/.test(document.querySelector(s).textContent), ab('signin-say'));
  await signIn(p, 'ana@example.com', 'made-up-ana-1');
  await says(p, /^Updated/); await shows(p, []); // her own rows: none, and not the example
  await p.fill(SEEN('.stage input'), 'Paper Kite'); await press(p, 'Add'); await says(p, /^Saved/);
  await press(p, 'More'); await shows(p, ['Paper Kite 15']); await says(p, /^Saved/); await shot(p, 'saved');
  assert.match(await p.textContent(ab('account')), /Signed in as ana@example\.com/);
  // too long: refused and undone, the rest stays
  await p.fill(SEEN('.stage input'), 'x'.repeat(10001)); await press(p, 'Add'); await says(p, /couldn’t be saved, so it’s been undone/); await shows(p, ['Paper Kite 15']); await shot(p, 'undone');
  // offline: kept, then sent
  net.down = true; await p.fill(SEEN('.stage input'), 'Tin Harbour'); await press(p, 'Add'); await says(p, /Not saved yet/); await shows(p, ['Paper Kite 15', 'Tin Harbour 10']); await shot(p, 'offline');
  net.down = false; await p.click(ab('online-refresh')); await says(p, /^Updated/); await shows(p, ['Paper Kite 15', 'Tin Harbour 10']);
  await p.click('.view-run ' + ab('restart')); await says(p, /^Updated/); await shows(p, ['Paper Kite 15', 'Tin Harbour 10']); // still signed in
  // her own new password
  await p.click(ab('change-password')); await p.fill(ab('new-password'), 'made-up-ana-2'); await p.fill(ab('new-password-again'), 'other'); await p.click(ab('password-save'));
  assert.match(await p.textContent(ab('password-say')), /aren’t the same/);
  await p.fill(ab('new-password-again'), 'made-up-ana-2'); await p.click(ab('password-save')); await p.waitForSelector(ab('password-say'), { state: 'detached' });
  // nothing of hers stays on the page, not even until it's next drawn (What just happened lists her rows)
  await p.evaluate(() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; });
  await p.locator(ab('sign-out')).evaluate((b) => b.click()); await p.waitForFunction((s) => document.querySelector(s), ab('signin'), { polling: 50 });
  assert.ok(!(await p.textContent('.view-run')).includes('Paper Kite'));
  await p.evaluate(() => { window.requestAnimationFrame = window.__raf; });

  // Ben sees none of it
  await signIn(p, 'ben@example.com', 'made-up-ben-1'); await says(p, /^Updated/); await shows(p, []);
  await p.fill(SEEN('.stage input'), 'Ben’s book'); await press(p, 'Add'); await says(p, /^Saved/);
  assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).filter((k) => /visits/.test(k)).length), 3, 'Remember: one before anyone signed in, then each person’s own');
  await p.click(ab('sign-out')); await p.waitForSelector(ab('signin'));

  // a new field, and the rules changed behind the maker's back
  await p.click(ab('tab:design'));
  await p.evaluate(() => { const q = structuredClone(window.__app.S.project); q.variables[0].table.fields.push({ name: 'stars', type: 'number' }); return window.__app.loadProject(q); });
  assert.match(await p.textContent(ab('not-there:readingLog')), /stars isn’t in Supabase yet/);
  await p.click(ab('online-setup:readingLog')); db.sql(await p.textContent(at('copy-text'))); await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled'); await shot(p, 'new-field'); await p.click(at('keep'));
  assert.equal((await saved())[1].columns.stars, 'stars'); assert.equal(await p.locator(ab('not-there:readingLog')).count(), 0);
  await p.click(ab('supabase')); await p.click('.supa-forgot summary'); await p.fill(at('forgot'), 'ben@example.com'); await shot(p, 'forgot');

  // sharing: a link has the example rows and nothing about the project; the file signs in
  await p.click(ab('share'));
  assert.match(await p.locator('.share-panel:visible ' + ab('share-signin')).textContent(), /nobody can sign in/);
  const link = await p.inputValue(ab('share-link'));
  await p.click(ab('share-tab-html')); await shot(p, 'share-file');
  const [file] = await Promise.all([p.waitForEvent('download'), p.click(ab('export-html-btn'))]), path = await file.path(), html = readFileSync(path, 'utf8');
  const q = await p.context().newPage(), asked = net.asked.length;
  await q.goto(link.replace(/^.*#/, BASE + 'index.html#')); await shows(q, ['Example book 1']);
  assert.match(await q.textContent(BAR), /Nothing you change here is saved/); assert.equal(net.asked.length, asked);
  await q.route('https://example.org/log.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await q.setViewportSize({ width: 390, height: 760 });
  await q.goto('https://example.org/log.html'); await q.waitForSelector(ab('signin')); await shot(q, 'phone-sign-in');
  await signIn(q, 'ana@example.com', 'made-up-ana-2', true); await says(q, /^Updated/); await shows(q, ['Paper Kite 15', 'Tin Harbour 10']); await shot(q, 'phone-app');
  assert.deepEqual(await q.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight]), [true, true], 'it fits a phone');
  await q.reload(); await says(q, /^Updated/); await press(q, 'Drop'); await says(q, /^Saved/); await shows(q, ['Tin Harbour 10']);
  assert.ok(!(await q.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).match(/made-up-ana|Tin Harbour/), 'no password and no rows are kept');
  // sealed, as in Site Builder's preview: the example rows
  await q.evaluate((doc) => { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.id = 'sealed'; f.srcdoc = doc; document.body.append(f); }, html);
  await q.frameLocator('#sealed').locator('.online-bar', { hasText: 'These are example rows' }).waitFor();
  // opened from a folder
  const f = await p.context().newPage(); writeFileSync(join(tmpdir(), 'ab-log.html'), html); await f.goto(pathToFileURL(join(tmpdir(), 'ab-log.html')).href);
  await signIn(f, 'ana@example.com', 'made-up-ana-2'); await says(f, /^Updated/); await shows(f, ['Tin Harbour 10']);

  await p.click('.dlg .x, [data-ab="share-close"]').catch(() => p.keyboard.press('Escape'));
  db.loosen(); await p.click(ab('tab:run')); await p.waitForSelector(ab('signin'));
  await signIn(p, 'ana@example.com', 'made-up-ana-2');
  await p.locator('.view-run ' + ab('online-problem'), { hasText: 'People can see each other’s rows' }).waitFor(); await shot(p, 'rules-changed');
  for (const x of [p, q, f]) assert.deepEqual(x.errors || [], []);
});

test('a shared table: a book club’s list', async () => {
  const db = PSQL ? realOne() : standIn(), net = { asked: [], down: false };
  const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000);
  await connect(p, db, net);
  await openApp(p);
  const app = reading(); app.supabase = { address: ADDRESS, key: KEY }; app.name = 'Book club';
  app.variables[0].name = 'clubList'; app.screens[0].objects.at(-1).instances[0].source = 'clubList';
  for (const e of app.screens[0].events) for (const a of e.actions) if (a.table) a.table = 'clubList';
  await loadProject(p, app); db.closeSignUps();
  await db.person('ana@example.com', 'made-up-ana-1'); await db.person('ben@example.com', 'made-up-ben-1');
  const source = () => p.evaluate(() => window.__app.S.project.variables[0].source), ready = () => p.waitForSelector(at('keep') + ':enabled');
  const tries = async () => { await p.click(at('break-rules') + ' summary'); await p.fill(at('owner-password'), 'made-up-ana-1'); await p.fill(at('other-password'), 'made-up-ben-1'); await p.click(at('break')); await p.waitForSelector('.supa-tries'); await p.locator(at('tries')).scrollIntoViewIfNeeded(); return p.locator('.supa-tries li').allTextContents(); };

  // the choice changes the setup text, and Check it won't take one kind for another
  await p.selectOption(ab('rows-from:clubList'), 'supabase'); const secret = await p.textContent(at('copy-text'));
  await p.check(at('share:own')); const shared = await p.textContent(at('copy-text')); assert.notEqual(shared, secret); await shot(p, 'share-choice');
  db.sql(shared); await p.check(at('share:private')); await p.click(at('check')); await problem(p, /for “Shared, edit your own”/); assert.ok(await p.isDisabled(at('keep')));
  await p.check(at('share:own')); await p.click(at('check')); await ready();
  const own = await tries(); assert.match(own[0], /^• ben could see ana’s row/); assert.deepEqual(own.slice(1).map((t) => t[0]), ['✓', '✓', '✓', '✓']); await shot(p, 'share-own-tries');
  await p.click(at('keep')); assert.deepEqual(await source(), { kind: 'supabase', table: 'club_list', columns: { book: 'book', pages: 'pages' }, share: 'own' });
  assert.equal(await p.inputValue(ab('share:clubList')), 'own'); await shot(p, 'share-setting');

  // Ana adds one. Ben sees it, and can't remove it
  await p.click(ab('tab:run')); assert.match(await p.textContent(ab('signin')), /everyone who signs in can see/);
  await signIn(p, 'ana@example.com', 'made-up-ana-1'); await says(p, /^Updated/); await p.fill(SEEN('.stage input'), 'Paper Kite'); await press(p, 'Add'); await says(p, /^Saved/);
  await p.click(ab('sign-out')); await signIn(p, 'ben@example.com', 'made-up-ben-1'); await says(p, /^Updated/); await shows(p, ['Paper Kite 10']);
  await press(p, 'Drop'); await says(p, /Someone else added that/); await shows(p, ['Paper Kite 10']); await shot(p, 'share-refused');
  await p.click(ab('sign-out')); await p.waitForSelector(ab('signin')); await p.click(ab('tab:design'));

  // changing who can edit: nothing changes until the rules have
  await p.selectOption(ab('share:clubList'), 'all'); assert.equal(await p.inputValue(ab('share:clubList')), 'own');
  await p.click(at('check')); await problem(p, /for “Shared, edit your own”/); await shot(p, 'share-change');
  db.sql(await p.textContent(at('copy-text'))); await p.click(at('check')); await ready();
  const all = await tries(); assert.deepEqual(all.map((t) => t[0]), ['•', '•', '✓', '•', '✓', '✓'], all.join()); assert.match(all[2], /make ana’s row their own/); await shot(p, 'share-all-tries');
  await p.click(at('keep')); assert.equal((await source()).share, 'all');
  await p.click(ab('tab:run')); await signIn(p, 'ben@example.com', 'made-up-ben-1'); await says(p, /^Updated/); await shows(p, ['Paper Kite 10']);
  await press(p, 'More'); await says(p, /^Saved/); await shows(p, ['Paper Kite 15']); await press(p, 'Drop'); await says(p, /^Saved/); await shows(p, []);
  await p.click(ab('sign-out')); await p.waitForSelector(ab('signin')); await p.click(ab('tab:design'));

  // private again is a new table, and it says why
  await p.selectOption(ab('share:clubList'), ''); assert.equal(await p.inputValue(at('name')), 'club_list_private'); assert.match(await p.textContent(at('new-table')), /new, empty table/); await shot(p, 'share-new-table');
  await p.click(at('close')); assert.equal((await source()).share, 'all');
  assert.deepEqual(p.errors || [], []);
});

test('an organiser sees everyone’s rows, and nobody else does', async () => {
  const db = PSQL ? realOne() : standIn(), net = { asked: [], down: false };
  const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000);
  await connect(p, db, net); await openApp(p);
  const app = reading(); app.name = 'Requests';
  app.screens[0].events[0].actions.push({ type: 'setText', target: 'Title', value: 'if(User.organiser, "Everyone’s requests", "Your requests")' });
  const title = async (want) => p.waitForFunction(([s, w]) => document.querySelector(s)?.textContent.includes(w), [SEEN('.stage'), want]);
  // not connected: the example rows, seen from either side
  await loadProject(p, app); await p.click(ab('tab:run')); await title('Your requests'); await p.click(ab('side-organiser')); await title('Everyone’s requests');
  assert.equal(await p.getAttribute(ab('side-organiser'), 'aria-pressed'), 'true'); await shot(p, 'organiser-sides');
  const [under, kept] = await Promise.all([ab('sides'), ab('rows-kept')].map((s) => p.locator('.view-run ' + s).boundingBox())); assert.ok(under.y + under.height <= kept.y, 'the lines under the app don’t overlap'); await p.click(ab('side-anyone')); await title('Your requests'); await p.click(ab('tab:design'));
  app.supabase = { address: ADDRESS, key: KEY }; await loadProject(p, app); db.closeSignUps();
  for (const n of ['ana', 'ben', 'olive']) await db.person(`${n}@example.com`, `made-up-${n}-1`);
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const line = async (id) => { await p.click(at(id)); await p.waitForFunction((s) => /^Copied/.test(document.querySelector(s).textContent), at('organiser-say')); return p.evaluate(() => navigator.clipboard.readText()); };

  await p.click(ab('supabase')); assert.equal(await p.locator(at('organisers')).count(), 0); // nothing has one yet
  await p.selectOption(ab('rows-from:readingLog'), 'supabase'); await p.check(at('share:organiser')); await shot(p, 'organiser-choice');
  db.sql(await p.textContent(at('copy-text'))); await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled');
  // three people, and the third isn't an organiser yet
  await p.click(at('break-rules') + ' summary');
  const tries = async () => { for (const [id, n] of [['owner', 'ana'], ['other', 'ben'], ['organiser', 'olive']]) await p.fill(at(id + '-password'), `made-up-${n}-1`); await p.click(at('break')); await p.waitForSelector(at('break') + ':enabled'); await p.waitForSelector('.supa-tries'); return p.locator('.supa-tries li').allTextContents(); };
  const before = await tries(); assert.equal(before.length, 9, before.join('\n')); assert.match(before[5], /aren’t an organiser yet/); assert.ok(before.every((t) => !t.startsWith('✗')), before.join('\n'));
  await p.click(at('keep')); assert.equal(await p.evaluate(() => window.__app.S.project.variables[0].source.share), 'organiser');
  await p.click(ab('supabase')); await p.click(at('organisers') + ' summary'); await p.click(at('organiser-make')); assert.match(await p.textContent(at('organiser-say')), /Type their email/);
  await p.fill(at('organiser'), 'olive@example.com'); db.sql(await line('organiser-make')); await p.locator(at('organisers')).scrollIntoViewIfNeeded(); await shot(p, 'organiser-people');
  assert.match(await line('organiser-stop'), /^-- Stops olive@example\.com/);
  await p.click(at('keep:readingLog')); await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled'); await p.click(at('break-rules') + ' summary');
  const after = await tries(); assert.deepEqual(after.map((t) => t[0]), ['✓', '✓', '✓', '✓', '✓', '•', '•', '✓', '✓'], after.join('\n')); assert.match(after[5], /olive could see ana’s row/);
  await p.locator(at('tries')).scrollIntoViewIfNeeded(); await shot(p, 'organiser-tries');
  // the wrong person in the second box
  await p.fill(at('other-email'), 'olive@example.com'); await p.fill(at('organiser-email'), 'ben@example.com');
  await p.fill(at('owner-password'), 'made-up-ana-1'); await p.fill(at('other-password'), 'made-up-olive-1'); await p.fill(at('organiser-password'), 'made-up-ben-1'); await p.click(at('break'));
  await p.waitForFunction((s) => /olive is an organiser/.test(document.querySelector(s).textContent), at('break-problem'));
  await p.click(at('keep'));

  await p.click(ab('tab:run')); assert.match(await p.textContent(ab('signin')), /and so can its organisers/); await shot(p, 'organiser-sign-in');
  const goIn = async (n) => { await signIn(p, `${n}@example.com`, `made-up-${n}-1`); await says(p, /^Updated/); }, out = async () => { await p.click(ab('sign-out')); await p.waitForSelector(ab('signin')); };
  const add = async (text) => { await p.fill(SEEN('.stage input'), text); await press(p, 'Add'); await says(p, /^Saved/); };
  await goIn('ana'); await title('Your requests'); assert.equal(await p.locator(ab('sides')).count(), 0); await add('From Ana'); await out();
  await goIn('ben'); await shows(p, []); await add('From Ben'); await shows(p, ['From Ben 10']); await out();
  await goIn('olive'); await title('Everyone’s requests'); await shows(p, ['From Ana 10', 'From Ben 10']); await press(p, 'More'); await says(p, /^Saved/); await shot(p, 'organiser-sees'); await out();
  await goIn('ana'); await shows(p, ['From Ana 15']); await out(); // what the organiser changed, in her own row
  assert.equal(await p.locator('.view-run ' + ab('online-problem')).filter({ hasText: /rules/ }).count(), 0);
  // private is a different table from here on
  await p.click(ab('tab:design')); await p.click(ab('supabase')); await p.click(at('keep:readingLog')); await p.check(at('share:private')); assert.match(await p.textContent(at('new-table')), /for its owners and the organisers/);
  assert.deepEqual(p.errors || [], []);
});

// Two browsers that share nothing but the project, both signed in at once
for (const share of ['organiser', 'own', 'all']) test(`two devices at once: ${share}`, async () => {
  const db = PSQL ? realOne() : standIn(), net = { asked: [], down: false }, app = reading(), log = app.variables[0], TABLE = 'reading_log';
  app.screens[0].events[0].actions.push({ type: 'setText', target: 'Title', value: 'if(User.organiser, "Everyone’s requests", "Your requests")' });
  db.sql(setupText(log, TABLE, share)); useSupabase(log, { name: TABLE, share }); app.supabase = { address: ADDRESS, key: KEY };
  for (const n of ['ana', 'olive']) await db.person(`${n}@example.com`, `made-up-${n}-1`);
  if (share === 'organiser') db.sql(makeOrganiserText('olive@example.com'));
  const device = async (n) => {
    const p = await page({ view: [1300, 900] }); p.setDefaultTimeout(8000); await connect(p, db, net); await openApp(p); await loadProject(p, app);
    await p.click(ab('tab:run')); await signIn(p, `${n}@example.com`, `made-up-${n}-1`); await says(p, /^Updated/); return p;
  };
  const ana = await device('ana'), olive = await device('olive'); // one after the other: the first starts the browser
  const fresh = async (p, want) => { await p.locator(BAR + ' button', { hasText: 'Refresh' }).click(); await shows(p, want); await says(p, /^Updated/); };
  const title = (p, want) => p.waitForFunction(([s, w]) => document.querySelector(s)?.textContent.includes(w), [SEEN('.stage'), want]);
  await title(olive, share === 'organiser' ? 'Everyone’s requests' : 'Your requests'); await title(ana, 'Your requests');
  await ana.fill(SEEN('.stage input'), 'From Ana'); await press(ana, 'Add'); await says(ana, /^Saved/);
  await shows(olive, []); await fresh(olive, ['From Ana 10']); // nothing arrives until she presses Refresh
  await press(olive, 'More');
  if (share === 'own') { await olive.waitForFunction((s) => /only they can change it/.test(document.querySelector(s).textContent), '.view-run'); await fresh(ana, ['From Ana 10']); } else { await says(olive, /^Saved/); await fresh(ana, ['From Ana 15']); }
  if (share === 'organiser') { // Olive's own row stays hers, and when she stops being an organiser, Ana's goes from her screen
    await olive.fill(SEEN('.stage input'), 'From Olive'); await press(olive, 'Add'); await says(olive, /^Saved/); await fresh(ana, ['From Ana 15']);
    if (PSQL) { db.sql(stopOrganiserText('olive@example.com')); await fresh(olive, ['From Olive 10']); await title(ana, 'Your requests'); }
  }
  assert.deepEqual([...(ana.errors || []), ...(olive.errors || [])], []);
});

test('rows lock once they’re sent: set up, tried, and used on two devices', async () => {
  const db = PSQL ? realOne() : standIn(), net = { asked: [], down: false };
  const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000); await connect(p, db, net); await openApp(p);
  const app = reading(), s = app.screens[0], set = (field, value) => ({ type: 'tableSet', table: 'requests', index: '0', field, value });
  app.name = 'Requests'; app.supabase = { address: ADDRESS, key: KEY };
  app.variables = [{ name: 'requests', table: { fields: ['title', 'status', 'decision'].map((name) => ({ name, type: 'text' })) }, value: [] }];
  const does = { Add: { type: 'tableAdd', table: 'requests', values: { title: 'Book.text', status: '"Draft"' } }, Edit: set('title', 'Book.text'), Send: set('status', '"Submitted"'), Back: set('status', '"Draft"'), Approve: set('status', '"Approved"'), Drop: { type: 'tableRemove', table: 'requests', index: '0' } };
  s.objects = [s.objects[0], s.objects[1], ...Object.keys(does).map((n, i) => ({ name: n, kind: 'button', instanceVars: [], instances: [{ id: n, x: 30 + 120 * i, y: 120, w: 110, h: 44, text: n }] })), { name: 'List', kind: 'table', instanceVars: [], instances: [{ id: 'list', x: 30, y: 180, w: 740, h: 280, source: 'requests' }] }];
  s.events = Object.entries(does).map(([n, a], i) => ev('b' + i, [{ type: 'onClicked', target: n }], a));
  for (const n of ['ana', 'ben', 'olive']) await db.person(`${n}@example.com`, `made-up-${n}-1`);
  await loadProject(p, app); await p.click(ab('supabase')); await p.click(at('keep:requests'));

  // the settings
  assert.ok(!(await p.isVisible(ab('supa-lock')))); await p.check(at('share:organiser')); assert.ok(!(await p.isVisible(at('lock-field')))); await p.check(at('lock-on'));
  assert.equal(await p.inputValue(at('lock-field')), 'status'); // it finds a field called status
  await p.fill(at('lock-sent'), 'Draft'); assert.match(await p.textContent(at('problem')), /need to be different/); assert.ok(await p.isDisabled(at('copy'))); assert.ok(await p.isDisabled(at('check')));
  await p.fill(at('lock-sent'), 'Submitted'); assert.equal(await p.textContent(at('problem')), ''); await p.check(at('lock-only:decision'));
  assert.match(await p.textContent(at('lock-sum')), /Can change title, send it or remove it[^]*Can change status and decision[^]*remove it, or approve their own/);
  await shot(p, 'lock-settings'); await p.locator(at('lock-sum')).scrollIntoViewIfNeeded(); await shot(p, 'lock-settings-2');
  assert.match(await p.textContent(at('parts')), /Lock rows once they’re sent/); db.sql(await p.textContent(at('copy-text')));
  db.sql(makeOrganiserText('olive@example.com')); await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled');
  // a setting that isn't what was run is noticed
  await p.check(at('lock-remove')); await p.click(at('check')); await problem(p, /doesn’t lock rows the way this table is set to/); await p.uncheck(at('lock-remove')); await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled');

  // trying to break it
  await p.click(at('break-rules') + ' summary'); for (const [id, n] of [['owner', 'ana'], ['other', 'ben'], ['organiser', 'olive']]) await p.fill(at(id + '-password'), `made-up-${n}-1`);
  await p.click(at('break')); await p.waitForSelector('.supa-tries'); const tries = await p.locator('.supa-tries li').allTextContents();
  assert.ok(tries.every((t) => !t.startsWith('✗')), tries.join('\n')); for (const re of [/ana tried to approve their own/, /ana sent the row, then tried to change it/, /olive tried to change what ana wrote/, /olive tried to remove ana’s row/]) assert.ok(tries.some((t) => re.test(t)), re + '\n' + tries.join('\n'));
  assert.ok(!/may be left/.test(await p.textContent(at('tries')))); assert.equal(PSQL ? db.rows('requests') : db.rows(), 0); await p.locator(at('tries')).scrollIntoViewIfNeeded(); await shot(p, 'lock-tries');
  await p.click(at('keep')); const kept = await p.evaluate(() => window.__app.S.project); assert.deepEqual(kept.variables[0].source.lock, { column: 'status', open: 'Draft', sent: 'Submitted', only: ['decision'], back: true, all: false, remove: false });
  assert.match(await p.textContent(ab('supa-table:requests')), /Rows lock once they’re sent/);

  // two devices
  const device = async (n) => { const q = n === 'ana' ? p : await page({ view: [1300, 900] }); q.setDefaultTimeout(8000); if (q !== p) { await connect(q, db, net); await openApp(q); await loadProject(q, kept); } await q.click(ab('tab:run')); await signIn(q, `${n}@example.com`, `made-up-${n}-1`); await says(q, /^Updated/); return q; };
  const ana = await device('ana'), olive = await device('olive');
  const does1 = async (q, n, re, rows) => { await press(q, n); await says(q, re); await shows(q, rows); }, type = (text) => ana.fill(SEEN('.stage input'), text);
  const fresh = async (q, rows) => { await q.locator(BAR + ' button', { hasText: 'Refresh' }).click(); await shows(q, rows); await says(q, /^Updated/); };
  await type('Lights'); await does1(ana, 'Add', /^Saved/, ['Lights Draft']); await does1(ana, 'Approve', /Only an organiser can do that/, ['Lights Draft']); await fresh(ana, ['Lights Draft']);
  await does1(ana, 'Send', /^Saved/, ['Lights Submitted']); await fresh(olive, ['Lights Submitted']);
  await type('Lamps'); await does1(ana, 'Edit', /been sent, so it can’t be changed\. Take it back first/, ['Lights Submitted']); await shot(ana, 'lock-refused'); await fresh(ana, ['Lights Submitted']); await does1(ana, 'Drop', /been sent/, ['Lights Submitted']); await fresh(ana, ['Lights Submitted']);
  // Ana takes it back, changes it and sends it again. Olive still has the old one on her screen, so she can't approve it
  await does1(ana, 'Back', /^Saved/, ['Lights Draft']); await does1(ana, 'Edit', /^Saved/, ['Lamps Draft']); await does1(ana, 'Send', /^Saved/, ['Lamps Submitted']);
  await does1(olive, 'Approve', /has changed since it was loaded here/, ['Lights Submitted']); await fresh(olive, ['Lamps Submitted']);
  await does1(olive, 'Drop', /can’t remove other people’s rows/, ['Lamps Submitted']); await fresh(olive, ['Lamps Submitted']); await does1(olive, 'Approve', /^Saved/, ['Lamps Approved']);
  await fresh(ana, ['Lamps Approved']); await does1(ana, 'Back', /An organiser has this now/, ['Lamps Approved']);
  // a hidden table whose rows are in Supabase stays hidden
  assert.equal(await ana.evaluate((s) => { const w = document.querySelector(s).closest('.w'); w.classList.add('hidden'); const d = getComputedStyle(w).display; w.classList.remove('hidden'); return d; }, BAR), 'none');
  // opened again, it's as it was left
  await ana.click(ab('tab:design')); await ana.click(ab('supabase')); await ana.click(at('keep:requests')); assert.ok(await ana.isChecked(at('lock-only:decision'))); await ana.uncheck(at('lock-back')); assert.match(await ana.textContent(at('parts')), /After Submitted, they can’t/); await ana.uncheck(at('lock-on')); assert.match(await ana.textContent(at('parts')), /Stop locking rows/);
  assert.deepEqual([...(ana.errors || []), ...(olive.errors || [])], []);
});

test('an organiser can’t see a row until it’s sent: set up, tried, and used on two devices', async () => {
  const db = PSQL ? realOne() : standIn(), net = { asked: [], down: false };
  const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000); await connect(p, db, net); await openApp(p);
  const app = reading(), s = app.screens[0], set = (field, value) => ({ type: 'tableSet', table: 'requests', index: '0', field, value });
  app.name = 'Requests'; app.supabase = { address: ADDRESS, key: KEY };
  app.variables = [{ name: 'requests', table: { fields: ['title', 'status', 'decision'].map((name) => ({ name, type: 'text' })) }, value: [] }];
  const does = { Add: { type: 'tableAdd', table: 'requests', values: { title: 'Book.text', status: '"Draft"' } }, Edit: set('title', 'Book.text'), Send: set('status', '"Submitted"'), Open: set('status', '"Draft"'), Return: set('status', '"Sent back"') };
  s.objects = [s.objects[0], s.objects[1], ...Object.keys(does).map((n, i) => ({ name: n, kind: 'button', instanceVars: [], instances: [{ id: n, x: 30 + 120 * i, y: 120, w: 110, h: 44, text: n }] })), { name: 'List', kind: 'table', instanceVars: [], instances: [{ id: 'list', x: 30, y: 180, w: 740, h: 280, source: 'requests' }] }];
  s.events = Object.entries(does).map(([n, a], i) => ev('b' + i, [{ type: 'onClicked', target: n }], a));
  for (const n of ['ana', 'ben', 'olive']) await db.person(`${n}@example.com`, `made-up-${n}-1`);
  await loadProject(p, app); await p.click(ab('supabase')); await p.click(at('keep:requests')); await p.check(at('share:organiser')); await p.check(at('lock-on')); await p.check(at('lock-only:decision'));
  assert.ok(!(await p.isChecked(at('lock-hide-on')))); assert.ok(!(await p.isVisible(at('lock-hide')))); await p.check(at('lock-hide-on')); assert.equal(await p.inputValue(at('lock-hide')), 'Sent back');
  await p.fill(at('lock-hide'), 'Draft'); assert.match(await p.textContent(at('problem')), /different from the other two/); await p.fill(at('lock-hide'), 'Sent back'); assert.match(await p.textContent(at('lock-sum')), /Can’t see it/);
  await p.locator(at('lock-hide')).scrollIntoViewIfNeeded(); await shot(p, 'hide-settings'); db.sql(await p.textContent(at('copy-text'))); db.sql(makeOrganiserText('olive@example.com')); await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled');
  await p.click(at('break-rules') + ' summary'); for (const [id, n] of [['owner', 'ana'], ['other', 'ben'], ['organiser', 'olive']]) await p.fill(at(id + '-password'), `made-up-${n}-1`);
  await p.click(at('break')); await p.waitForSelector('.supa-tries'); const tries = await p.locator('.supa-tries li').allTextContents();
  assert.ok(tries.every((t) => !t.startsWith('✗')), tries.join('\n')); assert.ok(tries.some((t) => /olive looked for ana’s row before it was sent/.test(t))); assert.ok(!/may be left/.test(await p.textContent(at('tries'))));
  await p.click(at('keep')); const kept = await p.evaluate(() => window.__app.S.project); assert.equal(kept.variables[0].source.lock.hide, 'Sent back');
  // it can't be undone: what people wrote in private stays private
  await p.click(at('keep:requests')); await p.uncheck(at('lock-hide-on')); assert.match(await p.textContent(at('problem')), /have to stay as they are/); assert.ok(await p.isDisabled(at('check'))); await p.keyboard.press('Escape');

  const device = async (n) => { const q = n === 'ana' ? p : await page({ view: [1300, 900] }); q.setDefaultTimeout(8000); if (q !== p) { await connect(q, db, net); await openApp(q); await loadProject(q, kept); } await q.click(ab('tab:run')); assert.match(await q.textContent(ab('signin')), /organisers once you’ve sent it/); await signIn(q, `${n}@example.com`, `made-up-${n}-1`); await says(q, /^Updated/); return q; };
  const ana = await device('ana'), olive = await device('olive'), does1 = async (q, n, re, rows) => { await press(q, n); await says(q, re); await shows(q, rows); };
  const fresh = async (q, rows) => { await q.locator(BAR + ' button', { hasText: 'Refresh' }).click(); await shows(q, rows); await says(q, /^Updated/); };
  await ana.fill(SEEN('.stage input'), 'Lights'); await does1(ana, 'Add', /^Saved/, ['Lights Draft']); await fresh(ana, ['Lights Draft']); await fresh(olive, []);
  await does1(ana, 'Send', /^Saved/, ['Lights Submitted']); await fresh(olive, ['Lights Submitted']); await does1(olive, 'Open', /can’t see Draft rows here\. To send this back, change it to Sent back/, ['Lights Submitted']); await fresh(olive, ['Lights Submitted']);
  await does1(olive, 'Return', /^Saved/, ['Lights Sent back']); await fresh(ana, ['Lights Sent back']); await ana.fill(SEEN('.stage input'), 'Lamps'); await does1(ana, 'Edit', /was sent back\. Change it to Draft first/, ['Lights Sent back']); await fresh(ana, ['Lights Sent back']);
  await does1(ana, 'Open', /^Saved/, ['Lights Draft']); await does1(olive, 'Send', /has changed since/, ['Lights Sent back']); await fresh(olive, []);
  assert.deepEqual([...(ana.errors || []), ...(olive.errors || [])], []);
});

// The stand-in above keeps one table, so without Supabase's own software this stops after the settings.
// tests/supabase.test.js saves linked rows, and tests/supabase-rules.test.js tries their rules
test('rows that go with another table: set up, tried, and used on two devices', async () => {
  const db = PSQL ? realOne() : standIn(), net = { asked: [], down: false };
  const p = await page({ view: [1300, 900], dpr: process.env.SHOTS ? 2 : 1 }); p.setDefaultTimeout(8000); await connect(p, db, net); await openApp(p);
  const app = reading(), s = app.screens[0], LOCK = { column: 'status', open: 'Draft', sent: 'Submitted', only: ['decision'], back: true, all: false, remove: false };
  const table = (name, fields) => ({ name, value: [], table: { fields: Object.entries(fields).map(([n, type]) => ({ name: n, type })) } });
  const requests = table('requests', { id: 'number', status: 'text', decision: 'text' }), items = table('items', { requestId: 'number', what: 'text', checked: 'text' }), notes = table('notes', { requestId: 'number', words: 'text' });
  app.name = 'Requests'; app.supabase = { address: ADDRESS, key: KEY }; app.variables = [items, notes, requests];
  const set = (t, field, value) => ({ type: 'tableSet', table: t, index: '0', field, value }), add = (t, values) => ({ type: 'tableAdd', table: t, values });
  const does = { New: [add('requests', { id: '1', status: '"Draft"' }), add('items', { requestId: '1', what: 'Book.text' })], Edit: [set('items', 'what', 'Book.text')], Send: [set('requests', 'status', '"Submitted"')], Back: [set('requests', 'status', '"Draft"')],
    Tick: [set('items', 'checked', '"Yes"')], Note: [add('notes', { requestId: '1', words: 'Book.text' })], Drop: [{ type: 'tableRemove', table: 'requests', index: '0' }] };
  s.objects = [s.objects[0], s.objects[1], ...Object.keys(does).map((n, i) => ({ name: n, kind: 'button', instanceVars: [], instances: [{ id: n, x: 30 + 105 * i, y: 120, w: 95, h: 44, text: n }] })),
    ...['requests', 'items', 'notes'].map((t, i) => ({ name: 'List' + i, kind: 'table', instanceVars: [], instances: [{ id: 'list' + i, x: 30, y: 180 + 130 * i, w: 740, h: 120, source: t }] }))];
  s.events = Object.entries(does).map(([n, a], i) => ev('b' + i, [{ type: 'onClicked', target: n }], ...a));
  await loadProject(p, app);

  // nothing for it to go with yet
  await p.click(ab('supabase')); await p.click(at('keep:items')); assert.ok(!(await p.isVisible(ab('supa-linked')))); await p.check(at('share:linked'));
  assert.match(await p.textContent(at('problem')), /First keep the other table in Supabase/); assert.ok(await p.isDisabled(at('check'))); await p.keyboard.press('Escape');
  useSupabase(requests, { name: 'requests', share: 'organiser', lock: LOCK });
  await loadProject(p, app); await p.click(ab('supabase')); await p.click(at('keep:items')); await p.check(at('share:linked'));
  assert.deepEqual([await p.inputValue(at('linked-table')), await p.inputValue(at('linked-column')), await p.inputValue(at('linked-key'))], ['requests', 'requestId', 'id']); // it finds them
  await p.check(at('linked-only:checked')); assert.match(await p.textContent(at('linked-says')), /only while requests says Draft\. An organiser can change only checked\./); await shot(p, 'linked-settings');
  { await p.setViewportSize({ width: 390, height: 844 }); await p.locator(at('linked-says')).scrollIntoViewIfNeeded(); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390)); await shot(p, 'linked-phone'); await p.setViewportSize({ width: 1300, height: 900 }); }
  await p.check(at('linked-log')); assert.ok(!(await p.isVisible(at('linked-only:checked')))); await p.uncheck(at('linked-log'));
  const text = await p.textContent(at('copy-text')); assert.match(text, /references public\."requests"/);
  if (!PSQL) { assert.deepEqual(p.errors || [], []); return; }

  for (const n of ['ana', 'ben', 'olive']) await db.person(`${n}@example.com`, `made-up-${n}-1`);
  db.sql(setupText(requests, 'requests', 'organiser', LOCK)); db.sql(makeOrganiserText('olive@example.com')); db.sql(text);
  const keep = async () => { await p.click(at('check')); await p.waitForSelector(at('keep') + ':enabled'); };
  const tryIt = async (...want) => {
    await p.click(at('break-rules') + ' summary'); for (const [id, n] of [['owner', 'ana'], ['other', 'ben'], ['organiser', 'olive']]) await p.fill(at(id + '-password'), `made-up-${n}-1`);
    await p.click(at('break')); await p.waitForSelector('.supa-tries'); const tries = await p.locator('.supa-tries li').allTextContents();
    assert.ok(tries.every((t) => !t.startsWith('✗')), tries.join('\n')); for (const re of want) assert.ok(tries.some((t) => re.test(t)), re + '\n' + tries.join('\n')); assert.ok(!/may be left/.test(await p.textContent(at('tries'))));
    assert.equal(db.rows('requests') + db.rows('items'), 0);
  };
  await keep(); await tryIt(/ben tried to add a row to what’s ana’s/, /ana sent it, then tried to change a row in it/, /olive tried to change what ana wrote/); await p.locator(at('tries')).scrollIntoViewIfNeeded(); await shot(p, 'linked-tries'); await p.click(at('keep'));
  assert.match(await p.textContent(ab('supa-table:items')), /requests/);
  await p.click(at('keep:notes')); await p.check(at('share:linked')); await p.check(at('linked-log')); db.sql(await p.textContent(at('copy-text'))); await keep(); await tryIt(/ana tried to change a row after adding it/, /olive tried to remove ana’s row/); await p.click(at('keep'));
  const kept = await p.evaluate(() => window.__app.S.project); assert.deepEqual(kept.variables[0].source.follow, { table: 'requests', key: 'id', column: 'requestId', only: ['checked'], log: false });

  // two devices
  const device = async (n) => { const q = n === 'ana' ? p : await page({ view: [1300, 900] }); q.setDefaultTimeout(8000); if (q !== p) { await connect(q, db, net); await openApp(q); await loadProject(q, kept); } await q.click(ab('tab:run')); await signIn(q, `${n}@example.com`, `made-up-${n}-1`); await says(q, /^Updated/); return q; };
  const ana = await device('ana'), ben = await device('ben'), olive = await device('olive');
  const go = async (q, n, rows) => { await press(q, n); await shows(q, rows); await q.waitForFunction((s) => [...document.querySelectorAll(s)].every((x) => !/Saving/.test(x.textContent)), BAR); await q.waitForTimeout(700); }, type = (q, t) => q.fill(SEEN('.stage input'), t);
  const fresh = async (q, rows) => { await q.locator(BAR + ' button', { hasText: 'Refresh' }).first().click(); await shows(q, rows); }, any = (q, re) => q.waitForFunction(([s, r]) => [...document.querySelectorAll(s)].some((x) => new RegExp(r).test(x.textContent)), [BAR, re.source]);
  await type(ana, 'Lamp'); await go(ana, 'New', ['1 Draft', '1 Lamp']); await go(ana, 'Send', ['1 Submitted', '1 Lamp']);
  await fresh(olive, ['1 Submitted', '1 Lamp']); await fresh(ben, []); assert.equal(psql('select status from public.requests'), 'Submitted');
  await type(ana, 'Rug'); await press(ana, 'Edit'); await any(ana, /been sent/); await fresh(ana, ['1 Submitted', '1 Lamp']);
  await go(olive, 'Tick', ['1 Submitted', '1 Lamp Yes']); await type(olive, 'Which room?'); await go(olive, 'Note', ['1 Submitted', '1 Lamp Yes', '1 Which room?']); await shot(ana, 'linked-app');
  await fresh(ana, ['1 Submitted', '1 Lamp Yes', '1 Which room?']); await go(ana, 'Back', ['1 Draft', '1 Lamp Yes', '1 Which room?']); await go(ana, 'Edit', ['1 Draft', '1 Rug Yes', '1 Which room?']);
  // Ben has a number 1 too. Olive sees both, told apart, with each one's items
  await type(ben, 'Desk'); await go(ben, 'New', ['1 Draft', '1 Desk']); await fresh(olive, ['1 Draft', '2 Draft', '1 Rug Yes', '2 Desk', '1 Which room?']); await fresh(ana, ['1 Draft', '1 Rug Yes', '1 Which room?']);
  await go(ana, 'Drop', []); await fresh(olive, ['1 Draft', '1 Desk']); assert.equal(db.rows('items') + db.rows('notes'), 1);
  assert.deepEqual([ana, ben, olive].flatMap((q) => q.errors || []), []);
});
