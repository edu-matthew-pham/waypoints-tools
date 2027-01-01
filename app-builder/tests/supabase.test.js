// A table whose rows are in the maker's own Supabase project: the setup text, the checks, signing in, and saving
// (core/supabase.js, supabase-client.js, own-rows.js, online-loader.js). Everything here is made up; nothing uses the network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readProjectAddress, keyProblem, soundTable, tableNameFor, tableNameProblem, fieldsProblem, setupText, setupParts, newColumns, changeText, changeParts, shareOf, rulesProblem, newPasswordText, madePassword, newRowId, changesBetween, useSupabase, disconnect, sameKind, makeOrganiserText, asksOrganiser, signsIn, soundProject, ROW, lockProblem, lockSays, parentOf, linkedTo } from '../src/core/supabase.js';
import { Account, SupabaseProblem } from '../src/supabase-client.js';
import { OnlineData, canSignIn } from '../src/online-loader.js';
import { Runtime } from '../src/core/runtime.js';
import { encodeApp, decodeApp } from '../src/core/share-link.js';
import { newProject, scopeFor, checkProject } from '../src/core/project.js';
import { renameField } from '../src/core/rename.js';
import { eventText } from '../src/core/event-text.js';
import { readEventText } from '../src/core/event-text-read.js';
import { buildCreatePrompt } from '../src/core/ai-prompt.js';
import { buildAppSpec, buildHandoffPrompt } from '../src/core/spec-export.js';
import { keepSources, withoutAddresses } from '../src/core/online-source.js';
import { usedExtensions } from '../src/core/extensions.js';
import { CONDITIONS, ACTIONS, tablesFor } from '../src/core/catalog.js';
import { footOf } from '../../shared/app-size.js';

const ADDRESS = 'https://abcdefghijklmnopqrst.supabase.co', KEY = 'sb_publishable_made-up_1';
const book = (over = {}) => ({ name: 'Log', value: [{ book: 'Example', pages: 1 }], table: { fields: [{ name: 'book', type: 'text' }, { name: 'pages', type: 'number' }] }, ...over });
function app(connected = true) {
  const p = newProject('Reading'), log = book();
  p.extensions = ['supabase']; p.variables = [log];
  if (connected) { p.supabase = { address: ADDRESS, key: KEY }; useSupabase(log, { name: 'log' }); }
  return p;
}

test('a project address is read from the address bar or the project’s own, and nothing else', () => {
  for (const good of [ADDRESS, ADDRESS + '/', ' https://supabase.com/dashboard/project/abcdefghijklmnopqrst/editor/1?x=1 ']) assert.equal(readProjectAddress(good), ADDRESS);
  for (const bad of ['', null, 'abcdefghijklmnopqrst', 'http://abcdefghijklmnopqrst.supabase.co', 'https://supabase.com/dashboard/projects', 'https://abcdefghijklmnopqrst.supabase.co.example.com', 'https://example.com/dashboard/project/abcdefghijklmnopqrst', 'https://a:b@abcdefghijklmnopqrst.supabase.co']) assert.equal(readProjectAddress(bad), null, bad);
});
test('only a publishable key is taken', () => {
  assert.equal(keyProblem(KEY), null);
  assert.equal(keyProblem('sb_secret_abc').secret, true);
  assert.equal(keyProblem('eyJhbGciOi.x.y').secret, true);
  assert.equal(keyProblem('hello').secret, false);
  assert.equal(keyProblem('').secret, false);
});
test('what a file says is only used if App Builder would have made it', () => {
  const p = app(), s = p.variables[0].source;
  assert.ok(signsIn(p) && soundTable(s));
  for (const bad of [{ address: 'https://example.com' }, { key: 'sb_secret_x' }, { address: undefined }]) assert.ok(!soundProject({ ...p.supabase, ...bad }), JSON.stringify(bad));
  for (const bad of [{ table: 'x y' }, { columns: { a: 'b,c' } }, { columns: null }]) assert.ok(!soundTable({ ...s, ...bad }), JSON.stringify(bad));
  assert.equal(checkProject({ ...structuredClone(p), supabase: { address: ADDRESS, key: 'sb_secret_x' } }).supabase, undefined, 'a secret key is not kept');
});
test('one project for the app: the first trial’s apps still open, and disconnecting leaves plain tables', () => {
  const old = app(false); old.extensions = ['online']; old.variables[0].source = { kind: 'supabase', address: ADDRESS, key: KEY, table: 'log', columns: { book: 'book', pages: 'pages' } };
  const p = checkProject(old);
  assert.deepEqual(p.supabase, { address: ADDRESS, key: KEY }); assert.deepEqual(p.variables[0].source, app().variables[0].source); assert.ok(p.extensions.includes('supabase'));
  assert.deepEqual(usedExtensions(p), ['supabase']);
  const idle = app(false); idle.supabase = p.supabase; assert.equal(signsIn(idle), null, 'no table there: nobody is asked to sign in');
  disconnect(p); assert.equal(p.supabase, undefined); assert.equal(p.variables[0].source, undefined); assert.equal(p.variables[0].value.length, 1);
});
test('table names and fields Supabase can take', () => {
  assert.equal(tableNameFor('readingLog'), 'reading_log');
  assert.equal(tableNameFor('2'), 'rows');
  assert.equal(tableNameProblem('reading_log'), '');
  assert.ok(tableNameProblem('Reading; drop'));
  assert.equal(fieldsProblem(book()), '');
  assert.match(fieldsProblem({ table: { fields: [{ name: 'photo', type: 'picture' }] } }), /photo/);
  assert.match(fieldsProblem({ table: { fields: [{ name: '_row_id', type: 'text' }] } }), /Rename _row_id/);
  assert.match(fieldsProblem({ table: { fields: [] } }), /no fields/);
});
test('the setup text locks the table before letting anyone in, and never replaces one', () => {
  const sql = setupText(book(), 'log');
  const at = (s) => { const i = sql.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at('create table') < at('enable row level security') && at('enable row level security') < at('grant select'));
  assert.equal(sql.match(/create policy/g).length, 4);
  assert.ok(!/drop |if not exists|to anon, authenticated using/.test(sql));
  assert.match(sql, /"pages" double precision/);
  // shown in parts, and every line of it is in one that says what it does
  const parts = setupParts(book(), 'log');
  assert.equal(parts.map((p) => p.sql).join('\n'), sql);
  for (const p of parts) assert.ok(p.title && p.says && p.sql.trim(), p.title);
});
test('new fields get a column of their own, and renamed ones keep theirs', () => {
  const p = app(), log = p.variables[0];
  renameField(p, 'Log', 'book', 'title');
  assert.deepEqual(log.source.columns, { title: 'book', pages: 'pages' });
  log.table.fields.push({ name: 'book', type: 'text' });
  assert.deepEqual(newColumns(log), { book: 'book_2' });
  assert.match(changeText(log), /add column if not exists "book_2" text/);
});
test('the line for a forgotten password can’t be broken out of', () => {
  const sql = newPasswordText("o'x@example.com\n; drop table x", "a'b");
  assert.match(sql, /where email = 'o''x@example\.com\n; drop table x'/);
  assert.match(sql, /crypt\('a''b'/);
  assert.ok(!sql.split('\n')[1].startsWith(';'));
  assert.match(madePassword(), /^[a-zA-Z2-9]{14}$/);
});

const MINE = '(( SELECT auth.uid() AS uid) = _row_owner)';
const answer = (over = {}) => ({ locked: true, signed_out: false, columns: ['_row_id', '_row_owner', '_row_added', 'book', 'pages'],
  rules: [{ for: 'DELETE', to: ['authenticated'], using: MINE }, { for: 'INSERT', to: ['authenticated'], check: MINE }, { for: 'SELECT', to: ['authenticated'], using: MINE }, { for: 'UPDATE', to: ['authenticated'], using: MINE, check: MINE }], ...over });
test('the rules check passes only the rules App Builder wrote', () => {
  assert.equal(rulesProblem(answer(), 'log', ['book', 'pages']), '');
  assert.match(rulesProblem(null, 'log'), /no table/);
  assert.match(rulesProblem(answer({ locked: false }), 'log'), /switched off/);
  assert.match(rulesProblem(answer({ signed_out: true }), 'log'), /haven’t signed in/);
  assert.match(rulesProblem(answer({ rules: [...answer().rules, { for: 'SELECT', to: ['public'], using: 'true' }] }), 'log'), /aren’t the ones/);
  const open = answer().rules.map((r) => (r.for === 'SELECT' ? { ...r, using: `(${MINE} OR true)` } : r));
  assert.match(rulesProblem(answer({ rules: open }), 'log'), /aren’t the ones/);
  assert.match(rulesProblem(answer({ rules: answer().rules.map((r) => ({ ...r, to: ['anon', 'authenticated'] })) }), 'log'), /aren’t the ones/);
  assert.match(rulesProblem(answer(), 'log', ['book', 'stars']), /doesn’t have stars/);
});

test('each kind of sharing has its own rules, and Check it tells them apart', () => {
  const now = { can_change: ['book', 'pages'] }, open = (...which) => answer().rules.map((r) => (which.includes(r.for) ? { ...r, using: 'true', ...(r.check && r.for === 'UPDATE' ? { check: 'true' } : {}) } : r));
  const own = answer({ rules: open('SELECT') }), all = answer({ rules: open('SELECT', 'UPDATE', 'DELETE'), ...now }), says = (a, share) => rulesProblem(a, 'log', ['book', 'pages'], share);
  assert.equal(says(own, 'own'), ''); assert.equal(says(all, 'all'), '');
  assert.match(says(own, ''), /for “Shared, edit your own”, and this table is set to “Private”/);
  assert.match(says(answer(), 'own'), /for “Private”/); assert.match(says(all, 'own'), /edit each other’s/);
  assert.match(says(answer({ rules: open('SELECT', 'DELETE') }), 'own'), /aren’t the ones/);
  assert.match(says({ ...all, can_change: ['_row_owner', 'book', 'pages'] }, 'all'), /who a row in log belongs to/);
  assert.match(says({ ...all, can_change: ['book'] }, 'all'), /can’t change pages/);
  assert.match(says({ ...all, can_change: undefined }, 'all'), /can’t change/); // the checker from before sharing
});
test('setup text for shared tables: anyone reads, adding is always in your own name', () => {
  const own = setupText(book(), 'club', 'own'), all = setupText(book(), 'club', 'all');
  for (const sql of [own, all]) { assert.match(sql, /"read all"[^\n]+using \(true\)/); assert.match(sql, /"add own"[^\n]+with check \(\(select auth\.uid\(\)\)/); assert.ok(!/create policy[^\n]+ to (anon|public)\b/.test(sql)); }
  assert.equal(own.match(/using \(true\)/g).length, 1); assert.equal(all.match(/using \(true\)/g).length, 3);
  assert.match(all, /grant update \("book", "pages"\)/); assert.ok(!/grant [^\n]*update,/.test(all));
});
test('a shared table can change who edits, and never becomes private, or the other way round', () => {
  const p = app(), log = p.variables[0];
  assert.throws(() => changeParts(log, 'own')); assert.deepEqual(changeParts(log), []);
  log.source.share = 'own'; assert.equal(shareOf(log), 'own'); assert.throws(() => changeParts(log, ''));
  log.table.fields.push({ name: 'stars', type: 'number' });
  const sql = changeText(log, 'all');
  assert.match(sql, /add column if not exists "stars"/); assert.match(sql, /grant update \("book", "pages", "stars"\)/); assert.match(sql, /revoke update/);
  log.source.share = 'all'; assert.match(changeText(log), /grant update \("stars"\)/); assert.ok(!/policy/.test(changeText(log).split('create or replace')[0]));
  assert.ok(soundTable(log.source)); assert.ok(!soundTable({ ...log.source, share: 'everyone' }));
});
test('an organiser: a new kind of table, with a list only the maker changes', () => {
  const sql = setupText(book(), 'claims', 'organiser');
  assert.equal(sql.match(/ or exists \(select 1 from public\.waypoints_organisers/g).length, 4); // read, delete, and both sides of change
  assert.match(sql, /"add own"[^\n]+with check \(\(select auth\.uid\(\)\) = "_row_owner"\);/); assert.match(sql, /grant update \("book", "pages"\)/);
  assert.ok(!/grant (?!select )[^\n]*waypoints_organisers/.test(sql)); assert.ok(tableNameProblem('waypoints_organisers'));
  for (const [a, b, same] of [['own', 'all', true], ['', 'organiser', false], ['organiser', 'own', false], ['', 'all', false], ['organiser', 'organiser', true]]) assert.equal(sameKind(a, b), same);
  const p = app(), log = p.variables[0]; assert.throws(() => changeParts(log, 'organiser')); log.source.share = 'organiser'; assert.ok(soundTable(log.source)); assert.throws(() => changeParts(log, 'all'));
  assert.match(makeOrganiserText("o'x@example.com\n; drop"), /'o''x@example\.com\n; drop'/);
  // the event text says own rows, as that's what most people get, and the AI hears about the organiser
  assert.match(eventText(p), /own rows, from Supabase/); assert.match(buildCreatePrompt({ mode: 'edit', currentProject: p }), /An organiser sees and can change everyone’s rows in Log/);
  assert.ok(!/An organiser sees/.test(buildCreatePrompt({ mode: 'edit', currentProject: app() })));
});
test('User.organiser: a value for apps with Supabase, unless User is something of theirs', async () => {
  const p = app(); assert.equal(asksOrganiser(p), false);
  p.variables.push({ name: 'sees', value: '' });
  p.screens[0].events = [{ id: 'e', conds: [{ type: 'onStart' }], actions: [{ type: 'setVar', var: 'sees', value: 'if(User.organiser, "all", "own")' }] }];
  assert.ok(asksOrganiser(p)); assert.ok(asksOrganiser((await decodeApp(await encodeApp(p)))), 'a play link still knows');
  const scope = scopeFor(p, p.screens[0]).exprScope ?? null; if (scope) assert.ok(scope.objects.get('User').has('organiser'));
  for (const [is, want] of [[false, 'own'], [true, 'all']]) { const rt = new Runtime(structuredClone(p)); rt.user.organiser = is; rt.start(); assert.equal(rt.globals.get('sees'), want); assert.deepEqual(rt.errors, []); }
  const back = readEventText(eventText(p)); assert.deepEqual((back.project || back).screens[0].events[0].actions, p.screens[0].events[0].actions);
  assert.equal(footOf(p) - footOf(app(false)), 26);
  p.variables.push({ name: 'User', value: 1 }); assert.equal(asksOrganiser(p), false);
  // asked once for each person, and nobody is one where there's no list
  const s = project(), a = s.account(), real = s.fetch; let list = [{ person: 'ana' }], down = false;
  s.fetch = async (url, o) => (!url.includes('waypoints_organisers') ? real(url, o) : down ? Promise.reject(new TypeError('offline')) : { ok: !!list, status: list ? 200 : 404, text: async () => JSON.stringify(list || { code: 'PGRST205', message: 'no table' }) });
  a.fetch = s.fetch; await a.signIn('ana@example.com', 'x'); assert.equal(a.organiser, undefined);
  assert.equal(await a.askOrganiser(), true); assert.equal(a.organiser, true);
  await a.signIn('ben@example.com', 'x'); assert.equal(a.organiser, undefined, 'someone else: ask again');
  list = null; assert.equal(await a.askOrganiser(), false); down = true; await assert.rejects(a.askOrganiser(), (e) => e.code === 'unreachable');
});
test('changes are worked out row by row', () => {
  const s = app().variables[0].source, a = newRowId(), b = newRowId();
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const known = new Map([[a, { book: 'A', pages: 1 }], [b, { book: 'B', pages: 2 }]]);
  const copy = { book: 'A', pages: 1, [ROW]: a };
  const got = changesBetween([{ book: 'A', pages: 5, [ROW]: a }, copy], known, s);
  assert.deepEqual(got.change.map((c) => c.diff), [{ pages: 5 }]);
  assert.equal(got.add.length, 1); assert.notEqual(copy[ROW], a); // a copied row is a new row
  assert.deepEqual(got.remove, [b]);
});

// ---------- a stand-in for a project: every row belongs to whoever's token was used ----------
const flush = () => new Promise((r) => setTimeout(r, 0));
const box = () => { const m = new Map(); return { m, get: (k) => m.get(k) ?? null, set: (k, v) => { if (v) m.set(k, v); else m.delete(k); return true; } }; };
function project(rows = []) {
  const p = { rows, calls: [], down: false, refuse: null, clock: 1e6, tab: box(), kept: box() };
  const reply = (status, data) => ({ ok: status < 300, status, text: async () => (data === undefined ? '' : JSON.stringify(data)) });
  p.fetch = async (url, { method, headers, body }) => {
    const u = new URL(url), b = body && JSON.parse(body), who = headers.Authorization?.slice(7).split('.')[0];
    p.calls.push({ method, path: u.pathname, who, body: b, headers });
    if (p.down) throw new TypeError('offline');
    if (u.pathname === '/auth/v1/token') {
      const [name] = (b.email || b.refresh_token).split(/[@.]/);
      if (b.password === 'wrong' || p.ended) return reply(400, { error_code: 'invalid_credentials', msg: 'no' });
      return reply(200, { access_token: `${name}.${p.calls.length}`, refresh_token: `${name}.r${p.calls.length}`, expires_in: 3600, user: { id: name, email: name + '@example.com' } });
    }
    if (u.pathname.startsWith('/auth/')) return reply(200, {});
    if (u.pathname.endsWith('/waypoints_rules')) return reply(200, p.answer || answer());
    if (!who) return reply(401, { code: '42501', message: 'permission denied' });
    const eq = u.searchParams.get('_row_id'), mayDo = (r) => r.owner === who || p.share === 'all' || (p.share && method === 'GET'), hit = (r) => mayDo(r) && (!eq || eq.includes(r._row_id));
    if (method === 'GET') return reply(200, p.rows.filter(hit).map((r) => ({ ...r, _row_owner: r.owner })).reverse());
    if (p.refuse?.(method, b)) return reply(400, { code: '23514', message: 'too long' });
    if (method === 'POST') { p.rows.push(...b.map((r) => ({ ...r, owner: who }))); return reply(201); }
    if (method === 'PATCH') { const got = p.rows.filter(hit); got.forEach((r) => Object.assign(r, b)); return reply(200, got); }
    if (method === 'DELETE') { p.rows = p.rows.filter((r) => !hit(r)); return reply(204); }
  };
  p.account = () => new Account({ address: ADDRESS, key: KEY }, { fetch: p.fetch, now: () => p.clock, tab: p.tab, kept: p.kept });
  return p;
}
async function running(p, { who = 'ana', events = [], checkRules = null, share, lock } = {}) {
  const project1 = app(), account = p.account(), out = { signedOut: 0 };
  project1.screens[0].events = events;
  if (share) project1.variables[0].source.share = share;
  if (lock) project1.variables[0].source.lock = lock;
  if (who) await account.signIn(who + '@example.com', 'x');
  const online = new OnlineData({ signIn: true, checkRules, account: () => account, now: () => p.clock, onSignedOut: () => { out.signedOut++; } });
  const rt = new Runtime(online.prepare(project1), { hooks: { canChange: (t) => online.canChange(t), tableChanged: (t) => online.changed(t), refreshTable: (t) => online.refresh(t) } });
  rt.start(); online.begin(rt, project1);
  for (let i = 0; i < 12; i++) await flush();
  const save = async () => { online.save(); for (let i = 0; i < 20; i++) await flush(); };
  return Object.assign(out, { online, rt, account, save, log: () => rt.globals.get('Log'), act: (a) => ACTIONS[a.type].run(rt, { picked: new Map(), loop: [] }, a) });
}
const row = (n, over = {}) => ({ _row_id: `00000000-0000-4000-8000-00000000000${n}`, book: 'B' + n, pages: n, owner: 'ana', ...over });

test('signing in: the key and password go only to the project, and are not kept', async () => {
  const p = project(), a = p.account();
  await assert.rejects(a.signIn('ana@example.com', 'wrong'), (e) => e instanceof SupabaseProblem && e.code === 'wrong');
  await a.signIn(' ana@example.com ', 'pass word');
  assert.equal(a.session.email, 'ana@example.com');
  assert.ok(!JSON.stringify([...p.tab.m, ...p.kept.m]).includes('pass word'));
  assert.equal(p.kept.m.size, 0);
  await a.signIn('ana@example.com', 'x', true);
  assert.equal(p.tab.m.size, 0); assert.equal(p.kept.m.size, 1);
  await a.signOut();
  assert.equal(a.session, null); assert.equal(p.kept.m.size, 0);
});
test('a sign-in is renewed once, and ends when it can’t be', async () => {
  const p = project(), a = p.account();
  await a.signIn('ana@example.com', 'x');
  p.clock += 3600e3;
  const n = p.calls.length, [x, y] = await Promise.all([a.token(), a.token()]);
  assert.equal(x, y); assert.equal(p.calls.length, n + 1);
  p.clock += 3600e3; p.ended = true;
  await assert.rejects(a.token(), (e) => e.code === 'signedout');
  assert.equal(a.session, null);
});
test('signing out in another tab signs out here too', async () => {
  const p = project(), a = p.account(), b = p.account();
  await a.signIn('ana@example.com', 'x', true);
  await b.signOut();
  assert.equal(a.session, null);
});
test('each person gets only their own rows, and their changes are saved', async () => {
  const p = project([row(1), row(2, { owner: 'ben' }), row(3)]), t = await running(p);
  assert.deepEqual(t.log().map((r) => r.book), ['B1', 'B3']);
  t.act({ type: 'tableAdd', table: 'Log', values: { book: '"New"', pages: '7' } });
  t.act({ type: 'tableSet', table: 'Log', index: '0', field: 'pages', value: '99' });
  t.act({ type: 'tableRemove', table: 'Log', index: '1' });
  assert.equal(t.online.unsaved, true);
  await t.save();
  assert.equal(t.online.unsaved, false);
  assert.deepEqual(p.rows.filter((r) => r.owner === 'ana').map((r) => [r.book, r.pages]), [['B1', 99], ['New', 7]]);
  assert.equal(p.rows.find((r) => r.owner === 'ben').pages, 2);
  assert.match(t.online.view('Log').text, /^Saved /);
});
test('a shared table: everyone’s rows, and someone else’s goes back where it was', async () => {
  const p = project([row(1, { owner: 'ben' }), row(2), row(3, { owner: 'ben' })]); p.share = 'own';
  const t = await running(p, { share: 'own' }), n = p.calls.length;
  assert.deepEqual(t.log().map((r) => r.book), ['B1', 'B2', 'B3']);
  t.act({ type: 'tableSet', table: 'Log', index: '2', field: 'pages', value: '99' });
  t.act({ type: 'tableRemove', table: 'Log', index: '0' }); await t.save();
  assert.deepEqual(t.log().map((r) => [r.book, r.pages]), [['B1', 1], ['B2', 2], ['B3', 3]]);
  assert.equal(p.calls.length, n); // it isn't sent: Supabase would say fine and do nothing
  assert.match(t.online.view('Log').text, /Someone else added that/);
  t.act({ type: 'tableRemove', table: 'Log', index: '1' }); await t.save();
  assert.deepEqual(p.rows.map((r) => r.book), ['B1', 'B3']); assert.match(t.online.view('Log').text, /^Saved/);
});
test('a shared table people may edit together', async () => {
  const p = project([row(1, { owner: 'ben' }), row(2)]); p.share = 'all';
  const t = await running(p, { share: 'all' });
  t.act({ type: 'tableSet', table: 'Log', index: '0', field: 'pages', value: '99' }); await t.save();
  assert.equal(p.rows[0].pages, 99); assert.equal(p.rows[0].owner, 'ben');
  t.act({ type: 'tableRemove', table: 'Log', index: '0' }); await t.save();
  assert.deepEqual(p.rows.map((r) => r.book), ['B2']);
});
test('offline, a change stays on the screen and is sent later', async () => {
  const p = project([row(1)]), t = await running(p);
  p.down = true;
  t.act({ type: 'tableAdd', table: 'Log', values: { book: '"New"' } }); await t.save();
  assert.equal(t.online.state('Log').phase, 'unsaved'); assert.equal(t.log().length, 2); assert.ok(t.online.unsaved);
  p.down = false;
  await t.online.refresh('Log');
  assert.deepEqual(p.rows.map((r) => r.book), ['B1', 'New']); assert.equal(t.log().length, 2); assert.ok(!t.online.unsaved);
});
test('a change Supabase refuses is undone, and the others are kept', async () => {
  const p = project([row(1), row(3)]), t = await running(p);
  p.refuse = (method, b) => JSON.stringify(b ?? '').includes('BAD');
  t.act({ type: 'tableSet', table: 'Log', index: '0', field: 'book', value: '"BAD"' });
  t.act({ type: 'tableAdd', table: 'Log', values: { book: '"BAD"' } });
  t.act({ type: 'tableAdd', table: 'Log', values: { book: '"Good"' } });
  await t.save();
  assert.equal(t.online.state('Log').phase, 'undone');
  assert.deepEqual(t.log().map((r) => r.book), ['B1', 'B3', 'Good']);
  assert.match(t.online.problems()[0], /too long/);
});
test('Log failed runs when rows can’t be loaded', async () => {
  const p = project(), a = p.account();
  await a.signIn('ana@example.com', 'x');
  const project1 = app(); project1.variables.push({ name: 'n', value: 0 });
  project1.screens[0].events = [{ id: 'e1', conds: [{ type: 'onTableFailed', table: 'Log' }], actions: [{ type: 'addTo', var: 'n', value: '1' }] }];
  p.down = true;
  const online = new OnlineData({ signIn: true, account: () => a, now: () => p.clock });
  const rt = new Runtime(online.prepare(project1), { hooks: { canChange: (t) => online.canChange(t) } });
  rt.start(); online.begin(rt, project1); for (let i = 0; i < 12; i++) await flush();
  assert.equal(rt.globals.get('n'), 1); assert.equal(online.state('Log').phase, 'none');
  assert.equal(online.canChange('Log'), false); // nothing can be changed until the rows are here
});
test('someone else signing in in another tab: nothing is sent as them', async () => {
  const p = project([row(1)]), t = await running(p);
  await p.account().signIn('ben@example.com', 'x');
  t.act({ type: 'tableAdd', table: 'Log', values: { book: '"Ana’s"' } }); await t.save();
  assert.equal(p.rows.length, 1); assert.equal(t.signedOut, 1);
});
test('changed rules are reported to the maker', async () => {
  const p = project([]); p.answer = answer({ locked: false });
  const t = await running(p, { checkRules: rulesProblem });
  assert.match(t.online.problems().join(), /switched off/);
});

test('where people can sign in', () => {
  const at = (href, origin) => { const u = new URL(href); return { location: { protocol: u.protocol, hostname: u.hostname, origin: origin ?? u.origin }, origin: origin ?? u.origin }; };
  assert.equal(canSignIn(at('https://example.com/x.html')), true);
  assert.equal(canSignIn(at('file:///x.html', 'null')), true);
  assert.equal(canSignIn(at('https://tools.learningwaypoints.com/app-builder/play.html')), false);
  assert.equal(canSignIn(at('https://example.com/', 'null')), false);
});
test('links never carry the project, and exports of the event text say only that there is one', async () => {
  const p = app(), code = await encodeApp(p), back = await decodeApp(code);
  assert.ok(!JSON.stringify(back).includes('abcdefghijklmnopqrst') && !JSON.stringify(back).includes('sb_publishable'));
  assert.equal(p.supabase.address, ADDRESS);
  const text = eventText(p);
  assert.match(text, /own rows, from Supabase/);
  assert.ok(!text.includes('abcdefghijklmnopqrst') && !text.includes('sb_publishable'));
  for (const said of [buildAppSpec(p), buildHandoffPrompt(p), buildCreatePrompt({ mode: 'edit', currentProject: p }), JSON.stringify(withoutAddresses(p))]) assert.ok(!/abcdefghijklmnopqrst|sb_publishable/.test(typeof said === 'string' ? said : JSON.stringify(said)));
  const shared = app(); shared.variables[0].source.share = 'all';
  const heard = readEventText(eventText(shared)); assert.match(eventText(shared), /shared rows, from Supabase/);
  keepSources(heard.project, shared); assert.equal(heard.project.variables.find((v) => v.name === 'Log').source.share, 'all');
  const read = readEventText(text), project1 = read.project || read;
  assert.equal(project1.variables.find((v) => v.name === 'Log').source.kind, 'supabase');
  keepSources(project1, p);
  assert.equal(project1.supabase.address, ADDRESS); assert.equal(project1.variables.find((v) => v.name === 'Log').source.table, 'log');
});
test('its rows can be changed by events; a sheet’s can’t', () => {
  const p = app(), sheet = { ...book(), name: 'Sheet', source: { kind: 'google-sheet', id: 'x', columns: {} } };
  p.variables.push(sheet, { ...book(), name: 'Mine' });
  const scope = scopeFor(p, p.screens[0]), of = (list, type) => tablesFor(list[type], list[type].params.find((x) => x.type === 'table'), scope);
  assert.deepEqual(of(ACTIONS, 'tableAdd'), ['Log', 'Mine']);
  assert.deepEqual(of(CONDITIONS, 'onTableFailed'), ['Log']);
  assert.deepEqual(of(CONDITIONS, 'onTableLoaded'), ['Log', 'Sheet']);
  assert.deepEqual(of(ACTIONS, 'openForm'), ['Sheet']);
  p.screens[0].events = [{ id: 'e', conds: [{ type: 'onTableFailed', table: 'Log' }], actions: [{ type: 'tableClear', table: 'Log' }] }];
  p.variables = p.variables.slice(0, 1);
  const read = readEventText(eventText(p));
  assert.deepEqual((read.project || read).screens[0].events[0].conds, [{ type: 'onTableFailed', table: 'Log' }]);
});
test('the player leaves room for the line that says who is signed in', () => {
  assert.equal(footOf(app()) - footOf(app(false)), 26);
});

// ---------- rows that lock once they're sent ----------
const LOCK = { column: 'status', open: 'Draft', sent: 'Submitted', only: ['decision'], back: true, all: false, remove: false };
const claims = () => book({ value: [], table: { fields: ['title', 'status', 'decision'].map((name) => ({ name, type: 'text' })) } });
test('locking: the text is made from the settings, and only sound ones are used', () => {
  const sql = setupText(claims(), 'claims', 'organiser', LOCK);
  assert.match(sql, /create trigger waypoints_lock before insert or update or delete on public\."claims"/); assert.ok(sql.indexOf('waypoints_lock before') < sql.indexOf('commit;'));
  assert.ok(!/claims_row_lock/.test(setupText(claims(), 'claims', 'organiser')));
  assert.match(setupText(claims(), 'claims', 'organiser', { ...LOCK, open: "Isn't sent" }), /'Isn''t sent'/);
  const s = { kind: 'supabase', table: 'claims', columns: { title: 'title', status: 'status', decision: 'decision' }, share: 'organiser', lock: LOCK };
  assert.ok(soundTable(s));
  for (const bad of [{ open: 'Submitted' }, { open: '' }, { sent: 'a$lock$; drop' }, { sent: 'a\nb' }, { column: "x'; drop" }, { only: ["d'"] }, { only: ['status'] }, { only: null }]) assert.ok(!soundTable({ ...s, lock: { ...LOCK, ...bad } }), JSON.stringify(bad));
  assert.ok(!soundTable({ ...s, share: 'own' })); assert.match(lockProblem({ ...LOCK, column: '' }), /Choose the field/); assert.match(lockProblem({ ...LOCK, sent: 'Draft' }), /different/);
});
test('locking can be turned on, changed and turned off later', () => {
  const v = claims(); useSupabase(v, { name: 'claims', share: 'organiser' });
  assert.deepEqual(changeParts(v), []); assert.match(changeText(v, 'organiser', LOCK), /add column if not exists _row_version[^]*create trigger/);
  useSupabase(v, { name: 'claims', share: 'organiser', lock: LOCK }); assert.deepEqual(changeParts(v), []); assert.deepEqual(changeParts(v, 'organiser', { ...LOCK }), []);
  assert.match(changeText(v, 'organiser', { ...LOCK, remove: true }), /create or replace function public\."claims_row_lock"/);
  assert.match(changeText(v, 'organiser', null), /drop trigger if exists waypoints_lock/); assert.equal(changeParts(v, 'organiser', LOCK, true).length, 2);
  v.table.fields.push({ name: 'note', type: 'text' }); assert.ok(!/create trigger/.test(changeText(v)), 'a new field leaves the lock alone');
});
test('rows can be hidden from an organiser until they’re sent, and then drafts stay private', () => {
  const HIDE = { ...LOCK, hide: 'Sent back' }, v = claims(), policies = (s) => s.match(/create policy "(read|change|delete) own or organiser"[^\n]+/g);
  for (const sql of policies(setupText(v, 'claims', 'organiser', HIDE))) assert.match(sql, /o\.person = \(select auth\.uid\(\)\)\) and coalesce\("status", ''\) not in \('', 'Draft'\)\)/);
  for (const sql of policies(setupText(v, 'claims', 'organiser', LOCK))) assert.ok(!/coalesce/.test(sql));
  for (const hide of ['', 'Draft', 'Submitted', 'a$b']) assert.ok(lockProblem({ ...LOCK, hide }), hide);
  useSupabase(v, { name: 'claims', share: 'organiser', lock: LOCK }); assert.ok(!('hide' in v.source.lock)); assert.equal(policies(changeText(v, 'organiser', HIDE)).length, 3);
  useSupabase(v, { name: 'claims', share: 'organiser', lock: HIDE }); assert.ok(soundTable(v.source)); assert.deepEqual(changeParts(v), []); assert.equal(policies(changeText(v, 'organiser', { ...HIDE, remove: true })), null);
  for (const lock of [null, LOCK, { ...HIDE, open: 'New' }, { ...HIDE, column: 'title' }]) assert.throws(() => changeParts(v, 'organiser', lock), /stay private/);
  const p = app(); p.variables = [v]; assert.match(buildCreatePrompt({ mode: 'edit', currentProject: p }), /To send a row back they set `status` to "Sent back", never to "Draft"/);
  assert.match(lockSays('waypoints_back', HIDE), /Change it to Draft first/); assert.match(lockSays('waypoints_hidden', HIDE), /change it to Sent back/);
});
test('the AI hears what locks, and people hear why a change was refused', () => {
  const p = app(), v = claims(); p.variables = [v]; useSupabase(v, { name: 'claims', share: 'organiser', lock: LOCK });
  assert.match(buildCreatePrompt({ mode: 'edit', currentProject: p }), /Log locks rows once they’re sent[^\n]+set `status` to anything else or fill in `decision`/);
  assert.match(lockSays('waypoints_sent', LOCK), /Take it back first/); assert.ok(!/back/.test(lockSays('waypoints_sent', { ...LOCK, back: false })));
  assert.equal(lockSays('permission denied', LOCK), '');
});
test('a locked table: a stale change isn’t saved, and a refusal says why', async () => {
  const p = project([row(1, { _row_version: 1 }), row(2, { _row_version: 1 })]), real = p.fetch;
  p.fetch = async (url, o) => {
    const u = new URL(url), hit = p.rows.find((r) => u.searchParams.get('_row_id')?.includes(r._row_id)), says = (status, data) => ({ ok: status < 300, status, text: async () => JSON.stringify(data) });
    if (o.method === 'DELETE' && hit._row_id === row(1)._row_id) return says(403, { code: '42501', message: 'waypoints_sent' });
    if (o.method === 'PATCH') { if (u.searchParams.get('_row_version') !== `eq.${hit._row_version}`) return says(200, []); await real(url, o); hit._row_version++; return says(200, [{ _row_id: hit._row_id, _row_version: hit._row_version }]); }
    return real(url, o);
  };
  const t = await running(p, { share: 'organiser', lock: LOCK }), pages = (n) => t.act({ type: 'tableSet', table: 'Log', index: '0', field: 'pages', value: String(n) });
  pages(5); await t.save(); pages(6); await t.save(); assert.equal(p.rows[0].pages, 6); assert.match(t.online.view('Log').text, /^Saved/); // its own changes are never stale
  p.rows[0].pages = 50; p.rows[0]._row_version++; pages(7); await t.save();
  assert.equal(p.rows[0].pages, 50); assert.match(t.online.view('Log').text, /has changed since[^]*Refresh/); assert.equal(t.log()[0].pages, 6); assert.equal(t.log().length, 2);
  await t.online.refresh('Log'); pages(7); await t.save(); assert.equal(p.rows[0].pages, 7);
  t.act({ type: 'tableRemove', table: 'Log', index: '1' }); t.act({ type: 'tableRemove', table: 'Log', index: '0' }); await t.save();
  assert.deepEqual(p.rows.map((r) => r.book), ['B1']); assert.deepEqual(t.log().map((r) => r.book), ['B1']); assert.match(t.online.view('Log').text, /been sent, so it can’t be changed/);
});

// ---------- rows that belong to a row ----------
const FOLLOW = { table: 'orders', key: 'number', column: 'orderNo', only: ['checked'], log: false };
function ordersApp({ lock = LOCK, follow = FOLLOW } = {}) {
  const p = app(), make = (name, fields) => ({ name, value: [], table: { fields: Object.entries(fields).map(([n, type]) => ({ name: n, type })) } });
  const orders = make('Orders', { number: 'number', status: 'text', decision: 'text' }), lines = make('Lines', { orderNo: 'number', item: 'text', checked: 'number' });
  p.variables = [lines, orders]; useSupabase(orders, { name: 'orders', share: 'organiser', lock }); useSupabase(lines, { name: 'lines', share: 'linked', follow }); return p;
}
// Two tables in Supabase, for one organiser who sees it all. busy: refuse(method, table, row) -> the message it refuses with
async function orderDesk(rows = { orders: [], lines: [] }, refuse = () => '', follow = FOLLOW) {
  const p = ordersApp({ follow }), log = [], reply = (status, data) => ({ ok: status < 300, status, text: async () => (data === undefined ? '' : JSON.stringify(data)) }), net = { down: false };
  const fetch = async (url, { method, body }) => {
    const u = new URL(url), t = u.pathname.split('/').pop(), b = body && JSON.parse(body), id = u.searchParams.get('_row_id');
    if (net.down) throw new TypeError('offline');
    if (t === 'token') return reply(200, { access_token: 'x', refresh_token: 'x', expires_in: 3600, user: { id: 'ana', email: 'ana@example.com' } });
    if (!rows[t]) return reply(200, []);
    if (method === 'GET') return reply(200, [...rows[t]].reverse());
    const hit = method === 'POST' ? b : rows[t].filter((r) => id.includes(r._row_id)), no = hit.map((r) => refuse(method, t, { ...r, ...(method === 'PATCH' ? b : {}) })).find(Boolean);
    if (no) return reply(403, { code: '42501', message: no });
    log.push(`${method} ${t} ${JSON.stringify(b ? (Array.isArray(b) ? b.map(({ _row_id, ...r }) => r) : b) : '')}`);
    if (method === 'POST') { rows[t].push(...b.map((r) => ({ ...r, _row_version: 1, _row_owner: 'ana' }))); return reply(201); }
    if (method === 'PATCH') { hit.forEach((r) => Object.assign(r, b, { _row_version: r._row_version + 1 })); return reply(200, hit); }
    rows[t] = rows[t].filter((r) => !hit.includes(r)); if (t === 'orders') rows.lines = rows.lines.filter((r) => rows.orders.some((o) => o._row_id === r.orderNo)); return reply(204);
  };
  const account = new Account({ address: ADDRESS, key: KEY }, { fetch, tab: box(), kept: box() }); await account.signIn('ana@example.com', 'x');
  const online = new OnlineData({ signIn: true, account: () => account });
  const rt = new Runtime(online.prepare(p), { hooks: { canChange: (t) => online.canChange(t), tableChanged: (t) => online.changed(t), refreshTable: (t) => online.refresh(t) } });
  rt.start(); online.begin(rt, p); const wait = async () => { for (let i = 0; i < 60; i++) await flush(); }; await wait();
  const act = (type, table, more) => ACTIONS[type].run(rt, { picked: new Map(), loop: [] }, { type, table, ...more });
  return { rows, log, net, online, wait, save: async () => { online.save(); await wait(); }, get: (t) => rt.globals.get(t),
    add: (table, values) => act('tableAdd', table, { values }), set: (table, index, field, value) => act('tableSet', table, { index: String(index), field, value }), drop: (table, index) => act('tableRemove', table, { index: String(index) }), text: (t) => online.view(t).text };
}
const O = (n) => `00000000-0000-4000-8000-0000000000a${n}`, L = (n) => `00000000-0000-4000-8000-0000000000b${n}`;
const twoOrders = () => ({ orders: [1, 2].map((n) => ({ _row_id: O(n), _row_owner: 'p' + n, _row_version: 1, number: 1, status: 'Draft', decision: null })), lines: [1, 2].map((n) => ({ _row_id: L(n), _row_owner: 'p' + n, _row_version: 1, orderNo: O(n), item: 'Item ' + n, checked: 0 })) });
test('a table that goes with another: only sound settings, and only with one that has an organiser', () => {
  const p = ordersApp(), [lines, orders] = p.variables, s = lines.source;
  assert.ok(soundTable(s)); assert.equal(parentOf(p, lines), orders); assert.deepEqual(linkedTo(p, orders), [lines]);
  for (const bad of [{ table: 'x; drop' }, { key: "a'b" }, { column: 'gone' }, { only: ['orderNo'] }, { only: null }]) assert.ok(!soundTable({ ...s, follow: { ...FOLLOW, ...bad } }), JSON.stringify(bad));
  assert.ok(!soundTable({ ...s, follow: undefined })); assert.ok(!soundTable({ ...s, share: 'own' }));
  assert.match(setupText(lines, 'lines', 'linked', LOCK, FOLLOW), /"orderNo" uuid not null references public\."orders" \("_row_id"\) on delete cascade/);
  assert.match(buildCreatePrompt({ mode: 'edit', currentProject: p }), /Each row of Lines belongs to a row of Orders[^\n]+They lock when it does\. Only an organiser can fill in `checked`/);
  assert.match(changeText(orders, 'organiser', { ...LOCK, sent: 'Sent' }, false, { linked: [lines] }), /"lines_row_lock"/); assert.ok(!/lines_row_lock/.test(changeText(orders, 'organiser', { ...LOCK, sent: 'Sent' })));
  orders.source.share = 'own'; delete orders.source.lock; assert.equal(parentOf(p, lines), undefined);
});
test('an organiser sees two orders with the same number, and the lines stay with the right one', async () => {
  const d = await orderDesk(twoOrders());
  assert.deepEqual(d.get('Orders').map((r) => r.number), [1, 2]); assert.deepEqual(d.get('Lines').map((r) => [r.orderNo, r.item]), [[1, 'Item 1'], [2, 'Item 2']]);
  d.set('Lines', 1, 'checked', '5'); d.set('Orders', 1, 'decision', '"Yes"'); await d.save();
  assert.deepEqual(d.log, ['PATCH lines {"checked":5}', 'PATCH orders {"decision":"Yes"}']); assert.equal(d.rows.orders[1].number, 1); assert.equal(d.rows.lines[1].checked, 5);
  d.add('Lines', { orderNo: '2', item: '"New"' }); await d.save(); assert.equal(d.rows.lines[2].orderNo, O(2));
  await d.online.refresh('Lines'); assert.deepEqual(d.get('Lines').map((r) => r.orderNo), [1, 2, 2]); assert.match(d.text('Lines'), /^Updated/);
});
test('a new order made and sent in one go: it’s saved, then its lines, and then it’s sent', async () => {
  const d = await orderDesk();
  d.add('Lines', { orderNo: '1', item: '"Lamp"' }); d.add('Orders', { number: '1', status: '"Submitted"' }); await d.save();
  assert.deepEqual(d.log.map((x) => x.replace(/"orderNo":"[^"]+"/, '"orderNo":id')), ['POST orders [{"number":1,"status":"Draft","decision":""}]', 'POST lines [{"orderNo":id,"item":"Lamp","checked":0}]', 'PATCH orders {"status":"Submitted"}']);
  // taken back before its line changes, and sent after
  d.log.length = 0; d.set('Orders', 0, 'status', '"Draft"'); d.set('Lines', 0, 'item', '"Rug"'); await d.save(); assert.deepEqual(d.log, ['PATCH orders {"status":"Draft"}', 'PATCH lines {"item":"Rug"}']);
  // removed: its lines go with it, without asking
  d.log.length = 0; d.drop('Lines', 0); d.drop('Orders', 0); await d.save(); assert.deepEqual(d.log, ['DELETE orders ""']); assert.deepEqual(d.rows, { orders: [], lines: [] }); assert.match(d.text('Orders'), /^Saved/);
  // and when the app removes only the order
  d.add('Orders', { number: '1', status: '"Draft"' }); d.add('Lines', { orderNo: '1', item: '"Bed"' }); await d.save(); d.log.length = 0; d.drop('Orders', 0); await d.save(); await d.save(); assert.deepEqual(d.get('Lines'), []); assert.deepEqual(d.log, ['DELETE orders ""']);
});
test('a line that can’t be saved stops its order being sent', async () => {
  const d = await orderDesk(twoOrders(), (method, t, r) => (t === 'lines' && r.item === 'BAD' ? 'waypoints_decide' : ''));
  d.set('Lines', 0, 'item', '"BAD"'); d.set('Orders', 0, 'status', '"Submitted"'); d.set('Orders', 1, 'status', '"Submitted"'); await d.save();
  assert.deepEqual(d.rows.orders.map((r) => r.status), ['Draft', 'Submitted']); assert.deepEqual(d.get('Orders').map((r) => r.status), ['Draft', 'Submitted']);
  assert.match(d.text('Orders'), /Something in it couldn’t be saved/); assert.match(d.text('Lines'), /Only an organiser can do that/); assert.equal(d.get('Lines')[0].item, 'Item 1');
  d.add('Lines', { orderNo: '9', item: '"Lost"' }); await d.save(); assert.match(d.text('Lines'), /has to belong to a row/); assert.equal(d.get('Lines').length, 2);
});
test('an order that can’t be removed keeps its lines, and offline changes wait', async () => {
  const d = await orderDesk(twoOrders(), (method, t) => (method === 'DELETE' && t === 'orders' ? 'waypoints_sent' : ''));
  d.drop('Lines', 0); d.drop('Orders', 0); await d.save(); assert.equal(d.get('Orders').length, 2); assert.deepEqual(d.get('Lines').map((r) => r.item), ['Item 1', 'Item 2']); assert.match(d.text('Orders'), /been sent/);
  d.net.down = true; d.add('Orders', { number: '3', status: '"Draft"' }); d.add('Lines', { orderNo: '3', item: '"Late"' }); await d.save(); assert.match(d.text('Orders'), /Not saved yet/); assert.ok(d.online.unsaved);
  d.net.down = false; await d.online.refresh('Orders'); await d.wait(); assert.equal(d.rows.lines.length, 3); assert.ok(!d.online.unsaved); assert.deepEqual(d.get('Lines').map((r) => r.item), ['Item 1', 'Item 2', 'Late']);
});
test('a log says only what happened: nothing is added about a change that was refused', async () => {
  const d = await orderDesk(twoOrders(), (method, t, r) => (t === 'orders' && r.status === 'Approved' && r._row_id === O(1) ? 'waypoints_decide' : ''), { ...FOLLOW, only: [], log: true });
  for (const n of [1, 2]) { d.set('Orders', n - 1, 'status', '"Approved"'); d.add('Lines', { orderNo: String(n), item: '"Approved it"' }); } await d.save();
  assert.deepEqual(d.rows.orders.map((r) => r.status), ['Draft', 'Approved']); assert.deepEqual(d.rows.lines.map((r) => r.item), ['Item 1', 'Item 2', 'Approved it']); assert.equal(d.rows.lines[2].orderNo, O(2));
  assert.equal(d.get('Lines').length, 3); assert.match(d.text('Lines'), /Only an organiser can do that/); assert.ok(!d.online.unsaved);
});
