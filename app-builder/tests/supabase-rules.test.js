// The setup text for each kind of table, run in a real Postgres, as each person. Skipped unless it's given an EMPTY database
// on this computer, never a real project:  RULES_PSQL='psql -h /tmp/pg -p 5499 -U postgres' node --test tests/supabase-rules.test.js
// Supabase's sign-in is a small stand-in here: auth.uid() is whoever the test says is asking.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { setupText, changeText, changeParts, rulesProblem, makeOrganiserText, stopOrganiserText, useSupabase, photosProblem, ORGANISERS, SHARES } from '../src/core/supabase.js';

const PSQL = process.env.RULES_PSQL, IDS = { ana: 1, ben: 2, olive: 3 }, uuid = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const run = (sql) => execSync(`${PSQL} -v ON_ERROR_STOP=1 -qAt`, { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const as = (who, sql) => { try { return run(`set role ${who ? 'authenticated' : 'anon'}; set request.jwt.claim.sub = '${who ? uuid(IDS[who]) : ''}'; ${sql}`); } catch (e) { return 'refused: ' + String(e.stderr).split('\n')[0]; } };
const rules = (name) => JSON.parse(as(null, `select public.waypoints_rules('${name}')`) || 'null');
const table = () => ({ name: 'Requests', table: { fields: [{ name: 'title', type: 'text' }, { name: 'amount', type: 'number' }] }, value: [] });

test('the rules hold in a real database', { skip: !PSQL }, () => {
  run(`create role anon; create role authenticated; create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    insert into auth.users values ${Object.entries(IDS).map(([n, i]) => `('${uuid(i)}', '${n}@example.com')`).join(', ')};`);
  const check = (name, share, columns = ['title', 'amount']) => rulesProblem(rules(name), name, columns, share, rules(ORGANISERS));
  for (const share of Object.keys(SHARES).filter((s) => s !== 'linked')) { // linked has a test of its own, below
    run(setupText(table(), 't_' + (share || 'private'), share));
    for (const other of Object.keys(SHARES)) assert.equal(check('t_' + (share || 'private'), other) === '', share === other, `${share} looked at as ${other}`);
  }

  const T = 't_organiser', titles = `select string_agg(title, ',' order by title) from ${T}`;
  as('ana', `insert into ${T} (title) values ('A')`); as('ben', `insert into ${T} (title) values ('B')`);
  const seen = () => ['ana', 'ben', 'olive', null].map((w) => as(w, titles).slice(0, 7));
  assert.deepEqual(seen(), ['A', 'B', '', 'refused']); // nobody is an organiser yet
  assert.equal(run(makeOrganiserText(' Olive@example.com ')), 'olive@example.com'); assert.equal(run(makeOrganiserText('olive@example.com')), 'olive@example.com');
  assert.equal(run(makeOrganiserText('nobody@example.com')), '');
  assert.deepEqual(seen(), ['A', 'B', 'A,B', 'refused']);
  // Ben, at Ana's row and at the list
  assert.equal(as('ben', `update ${T} set title = 'x' where title = 'A' returning 1`), ''); assert.equal(as('ben', `delete from ${T} where title = 'A' returning 1`), '');
  assert.match(as('ben', `insert into ${T} (_row_owner) values ('${uuid(1)}')`), /^refused/); assert.match(as('ben', `update ${T} set _row_owner = '${uuid(1)}'`), /^refused/);
  for (const sql of [`insert into ${ORGANISERS} values ('${uuid(2)}')`, `update ${ORGANISERS} set person = '${uuid(2)}'`, `delete from ${ORGANISERS}`]) assert.match(as('ben', sql), /^refused/);
  assert.equal(as('ben', `select count(*) from ${ORGANISERS}`), '0'); assert.equal(as('olive', `select count(*) from ${ORGANISERS}`), '1');
  // the organiser changes what's in a row, and never whose it is
  assert.equal(as('olive', `update ${T} set amount = 5 where title = 'A' returning 1`), '1'); assert.match(as('olive', `update ${T} set _row_owner = auth.uid()`), /^refused/);
  assert.match(as('olive', `insert into ${T} (_row_owner) values ('${uuid(1)}')`), /^refused/);
  // an organiser means nothing to the other kinds of table
  as('ana', `insert into t_private (title) values ('secret')`); assert.equal(as('olive', 'select count(*) from t_private'), '0');

  // a new field, and a second table: the list stays as it was
  const v = table(); useSupabase(v, { name: T, share: 'organiser' }); v.table.fields.push({ name: 'note', type: 'text' });
  run(changeText(v)); assert.equal(check(T, 'organiser', ['title', 'amount', 'note']), ''); assert.equal(as('olive', `update ${T} set note = 'ok' where title = 'A' returning 1`), '1');
  run(setupText(table(), 't_second', 'organiser')); assert.equal(as('olive', `select count(*) from ${ORGANISERS}`), '1');

  // loosened behind the maker's back
  const loose = (doIt, undo, re) => { run(doIt); assert.match(check(T, 'organiser'), re, doIt); run(undo); assert.equal(check(T, 'organiser'), '', undo); };
  loose(`create policy "x" on ${ORGANISERS} for insert to authenticated with check (true)`, `drop policy "x" on ${ORGANISERS}`, /make themselves an organiser/);
  loose(`alter table ${ORGANISERS} disable row level security`, `alter table ${ORGANISERS} enable row level security`, /make themselves an organiser/);
  loose(`grant update on ${T} to authenticated`, `revoke update on ${T} from authenticated; grant update (title, amount, note) on ${T} to authenticated`, /who a row in t_organiser belongs to/);
  loose(`create policy "y" on ${T} for select to authenticated using (true)`, `drop policy "y" on ${T}`, /aren’t the ones/);

  assert.equal(run(stopOrganiserText('olive@example.com')), 'olive@example.com'); assert.deepEqual(seen(), ['A', 'B', '', 'refused']);
  run(`delete from auth.users where email = 'ana@example.com'`); assert.equal(run(titles), 'B');
});

test('rows lock once they’re sent, in a real database', { skip: !PSQL }, () => {
  const LOCK = { column: 'Status', open: 'Draft', sent: "It's sent", only: ['decision', 'mark'], back: true, all: false, remove: false }, T = 't_lock', LIST = () => rules(ORGANISERS);
  run(`insert into auth.users values ${Object.entries(IDS).map(([n, i]) => `('${uuid(i)}', '${n}@example.com')`).join(', ')} on conflict do nothing;`);
  const v = { name: 'Claims', table: { fields: [['title', 'text'], ['amount', 'number'], ['Status', 'text'], ['decision', 'text'], ['mark', 'number']].map(([name, type]) => ({ name, type })) }, value: [] };
  const check = (lock) => rulesProblem(rules(T), T, ['title', 'amount', 'Status', 'decision', 'mark'], 'organiser', LIST(), lock);
  run(setupText(v, T, 'organiser')); useSupabase(v, { name: T, share: 'organiser' }); assert.equal(check(null), ''); assert.match(check(LOCK), /doesn’t lock rows yet/);
  const use = (lock) => { run(changeText(v, 'organiser', lock)); useSupabase(v, { name: T, share: 'organiser', lock }); assert.equal(check(lock), ''); };
  use(LOCK); run(makeOrganiserText('olive@example.com')); assert.match(check(null), /locks rows once/); assert.match(check({ ...LOCK, remove: true }), /the way this table is set/);

  const set = (who, what, t = 'A') => { const r = as(who, `update ${T} set ${what} where title = '${t}' returning 1`); return /waypoints_\w+/.exec(r)?.[0].slice(10) ?? r; };
  const del = (who, t = 'A') => { const r = as(who, `delete from ${T} where title = '${t}' returning 1`); return /waypoints_\w+/.exec(r)?.[0].slice(10) ?? r; };
  const add = (who, cols, vals) => /waypoints_\w+/.exec(as(who, `insert into ${T} (${cols}) values (${vals})`))?.[0].slice(10) ?? '';
  const SEND = `"Status" = 'It''s sent'`, OPEN = `"Status" = 'Draft'`;
  // a blank counts as Draft, and so does what an app fills in for a new row
  assert.equal(add('ana', 'title, decision, mark', `'A', '', 0`), ''); assert.equal(add('ana', 'title, decision', `'X', 'Yes'`), 'decide'); assert.equal(add('ana', 'title, "Status"', `'X', 'Approved'`), 'decide');
  for (const [who, what, want] of [
    ['ana', 'amount = 5', '1'], ['ana', `decision = 'Yes'`, 'decide'], ['ana', 'mark = 9', 'decide'], ['ana', `"Status" = 'Approved'`, 'decide'], ['ana', `"Status" = 'draft'`, 'decide'], ['ben', 'amount = 1', ''],
    ['ana', SEND, '1'], ['ana', 'amount = 6', 'sent'], ['ana', `"Status" = 'Approved'`, 'sent'], ['ana', `${OPEN}, amount = 7`, '1'], ['ana', SEND, '1'],
    ['olive', 'amount = 1', 'theirs'], ['olive', `"Status" = 'Assessing'`, '1'], ['ana', OPEN, 'taken'], ['ana', 'amount = 1', 'taken'],
    ['olive', `decision = 'Fix the amount', ${OPEN}`, '1'], ['ana', 'amount = 8', '1'], ['ana', SEND, '1'], ['olive', `"Status" = 'Approved', mark = 7`, '1'], ['ana', OPEN, 'taken'],
  ]) assert.equal(set(who, what), want, `${who}: ${what}`);
  assert.equal(del('ana'), 'taken'); assert.equal(del('olive'), 'keep'); set('olive', OPEN); assert.equal(del('olive'), 'keep', 'sent back, then removed'); assert.equal(del('ben'), '');
  // an organiser's own row, added or changed
  assert.equal(add('olive', 'title, "Status"', `'O', 'Approved'`), 'own'); assert.equal(add('olive', 'title', `'O'`), ''); assert.equal(set('olive', `"Status" = 'Approved'`, 'O'), 'own'); assert.equal(set('olive', 'mark = 1', 'O'), 'own'); assert.equal(set('olive', SEND, 'O'), '1'); assert.equal(set('olive', 'amount = 1', 'O'), 'sent');
  // each change is counted, and nobody can set the count
  const count = () => Number(run(`select _row_version from ${T} where title = 'A'`)), n = count(); set('ana', 'amount = 9'); assert.equal(count(), n + 1); assert.match(set('ana', '_row_version = 1'), /^refused/);
  // a sent row can still be removed by the maker, or with its owner
  set('ana', SEND); assert.equal(run(`delete from ${T} where title = 'A' returning 1`), '1'); add('ana', 'title, "Status"', `'B', 'It''s sent'`);
  // turned off behind the maker's back
  for (const doIt of [`alter table ${T} disable trigger waypoints_lock`, `create or replace function public.${T}_row_lock() returns trigger language plpgsql as 'begin return new; end'`, `drop trigger waypoints_lock on ${T}`]) { run(doIt); assert.match(check(LOCK), /lock rows/, doIt); run(changeParts(v, 'organiser', LOCK, true).map((p) => p.sql).join('\n')); assert.equal(check(LOCK), ''); }
  // the other settings
  use({ ...LOCK, back: false, all: true, remove: true, only: [] }); assert.equal(set('ana', OPEN, 'B'), 'sent'); assert.equal(set('olive', 'amount = 3', 'B'), '1'); assert.equal(del('olive', 'B'), '1');
  use(null); assert.equal(set('olive', 'amount = 1', 'O'), '1'); assert.equal(set('olive', `"Status" = 'Approved'`, 'O'), '1');
  use(LOCK); add('ana', 'title, "Status"', `'C', 'It''s sent'`); run(`delete from auth.users where email = 'ana@example.com'`); assert.equal(run(`select count(*) from ${T} where title = 'C'`), '0');
});

test('an organiser can’t see a row until it’s sent, in a real database', { skip: !PSQL }, () => {
  const LOCK = { column: 'Status', open: "Isn't \\ sent", sent: 'Sent', only: ['decision'], back: true, all: false, remove: false }, HIDE = { ...LOCK, hide: 'Sent back' }, T = 't_hide', OPEN = `"Status" = 'Isn''t \\ sent'`;
  const LINE = { table: T, key: 'number', column: 'of', only: [], log: false }, LOG = { ...LINE, log: true };
  run(`insert into auth.users values ${Object.entries(IDS).map(([n, i]) => `('${uuid(i)}', '${n}@example.com')`).join(', ')} on conflict do nothing;`);
  const make = (name, ...fields) => ({ name, table: { fields: fields.map(([n, type = 'text']) => ({ name: n, type })) }, value: [] }), v = make('Claims', ['number', 'number'], ['title'], ['Status'], ['decision']);
  const check = (lock, name = T) => rulesProblem(rules(name), name, ['title'], 'organiser', rules(ORGANISERS), lock), why = (r) => /waypoints_\w+/.exec(r)?.[0].slice(10) ?? (r.startsWith('refused') ? 'refused' : r);
  // from the start, or turned on later
  run(setupText(v, 't_hide_now', 'organiser', HIDE)); assert.equal(check(HIDE, 't_hide_now'), ''); assert.notEqual(check(LOCK, 't_hide_now'), ''); assert.notEqual(check({ ...HIDE, open: 'Draft' }, 't_hide_now'), '');
  run(setupText(v, T, 'organiser', LOCK)); useSupabase(v, { name: T, share: 'organiser', lock: LOCK }); assert.match(check(HIDE), /doesn’t hide rows/);
  const kids = [['t_hide_lines', LINE], ['t_hide_log', LOG]].map(([name, follow]) => { const k = make(name, ['of', 'number'], ['item']); run(setupText(k, name, 'linked', LOCK, follow)); useSupabase(k, { name, share: 'linked', follow }); return k; });
  run(changeText(v, 'organiser', HIDE, false, { linked: kids })); useSupabase(v, { name: T, share: 'organiser', lock: HIDE }); assert.equal(check(HIDE), '');
  for (const k of kids) assert.equal(rulesProblem(rules(k.name), k.name, ['of', 'item'], 'linked', rules(ORGANISERS), HIDE, k.source.follow), '');
  run(makeOrganiserText('olive@example.com'));
  const A = uuid(5), sees = (who) => [T, 't_hide_lines', 't_hide_log'].map((t) => as(who, `select count(*) from ${t}`)).join(), set = (who, what) => why(as(who, `update ${T} set ${what} where title = 'A' returning 1`)), to = (who, word) => set(who, `"Status" = '${word}'`);
  const log = (who) => why(as(who, `insert into t_hide_log (of, item) values ('${A}', 'note')`));
  as('ana', `insert into ${T} (_row_id, title) values ('${A}', 'A')`); as('ana', `insert into t_hide_lines (of, item) values ('${A}', 'Lamp')`); assert.equal(log('ana'), '');
  assert.equal(sees('ana'), '1,1,1'); assert.equal(sees('olive'), '0,0,0'); assert.equal(to('olive', 'Approved'), ''); assert.ok(['refused', 'nowhere'].includes(log('olive'))); assert.equal(as('olive', `delete from ${T} where title = 'A' returning 1`), '');
  assert.equal(set('ana', OPEN), '1'); assert.equal(sees('olive'), '0,0,0'); // the word itself, as well as a blank
  assert.equal(to('ana', 'Sent'), '1'); assert.equal(sees('olive'), '1,1,1'); assert.equal(sees('ben'), '0,0,0'); assert.equal(log('olive'), '');
  // taken back: private again
  assert.equal(set('ana', OPEN), '1'); assert.equal(sees('olive'), '0,0,0'); assert.equal(to('ana', 'Sent back'), 'decide'); assert.equal(to('ana', 'Sent'), '1');
  // sent back: both still see it, and its owner opens it again
  assert.equal(set('olive', OPEN), 'hidden'); assert.equal(to('olive', ''), 'hidden'); assert.equal(set('olive', `"Status" = 'Sent back', decision = 'Fix it'`), '1'); assert.equal(sees('olive'), '1,1,2'); assert.equal(log('olive'), '');
  assert.equal(set('ana', "title = 'A'"), 'back'); assert.equal(to('ana', 'Sent'), 'back'); assert.equal(why(as('ana', `update t_hide_lines set item = 'x'`)), 'back'); assert.equal(why(as('ana', `delete from ${T}`)), 'back');
  assert.equal(set('ana', OPEN), '1'); assert.equal(sees('olive'), '0,0,0'); assert.equal(as('ana', `update t_hide_lines set item = 'Desk' returning 1`), '1'); assert.equal(to('ana', 'Sent'), '1'); assert.equal(to('olive', 'Approved'), '1'); assert.equal(set('ana', OPEN), 'taken');
  // an organiser's own row is theirs to see
  as('olive', `insert into ${T} (title) values ('O')`); assert.equal(as('olive', `select count(*) from ${T} where title = 'O'`), '1'); assert.equal(as('ana', `select count(*) from ${T} where title = 'O'`), '0');
  run(`drop policy "read own or organiser" on ${T}; create policy "read own or organiser" on ${T} for select to authenticated using (true)`); assert.match(check(HIDE), /aren’t the ones/);
  run(changeText(v, 'organiser', HIDE, true)); assert.equal(check(HIDE), '');
});

test('rows that belong to a row go by its rules, in a real database', { skip: !PSQL }, () => {
  const LOCK = { column: 'status', open: 'Draft', sent: 'Submitted', only: ['decision'], back: true, all: false, remove: false }, F = { table: 't_orders', key: 'number', column: 'order', only: ['checked'], log: false }, LOG = { ...F, only: [], log: true };
  run(`insert into auth.users values ${Object.entries(IDS).map(([n, i]) => `('${uuid(i)}', '${n}@example.com')`).join(', ')} on conflict do nothing;`);
  const make = (name, ...fields) => ({ name, table: { fields: fields.map(([n, type = 'text']) => ({ name: n, type })) }, value: [] });
  const orders = make('orders', ['number', 'number'], ['status'], ['decision']), lines = make('lines', ['order', 'number'], ['item'], ['checked', 'number']), notes = make('notes', ['order', 'number'], ['text']);
  run(setupText(orders, 't_orders', 'organiser', LOCK)); useSupabase(orders, { name: 't_orders', share: 'organiser', lock: LOCK });
  for (const [v, name, follow] of [[lines, 't_lines', F], [notes, 't_notes', LOG]]) { run(setupText(v, name, 'linked', LOCK, follow)); useSupabase(v, { name, share: 'linked', follow }); }
  run(makeOrganiserText('olive@example.com'));
  const check = (v, lock = LOCK, follow = v.source.follow) => rulesProblem(rules(v.source.table), v.source.table, Object.values(v.source.columns), 'linked', rules(ORGANISERS), lock, follow);
  assert.equal(check(lines), ''); assert.equal(check(notes), ''); assert.match(check(lines, LOCK, LOG), /doesn’t go by the rules on t_orders/); assert.match(check(lines, null), /doesn’t go by/); assert.match(check(lines, LOCK, { ...F, table: 't_other' }), /aren’t the ones/);

  const A = uuid(8), B = uuid(9), why = (r) => /waypoints_\w+/.exec(r)?.[0].slice(10) ?? (r.startsWith('refused') ? 'refused' : r);
  // both people have an order number 1, and Supabase keeps them apart
  as('ana', `insert into t_orders (_row_id, number) values ('${A}', 1)`); as('ben', `insert into t_orders (_row_id, number) values ('${B}', 1)`);
  const col = (t) => (t === 't_lines' ? 'item' : 'text'), add = (who, to, item, t = 't_lines', more = ['', '']) => why(as(who, `insert into ${t} ("order", ${col(t)}${more[0]}) values ('${to}', '${item}'${more[1]})`));
  const line = (who, what, item = 'Lamp') => why(as(who, `update t_lines set ${what} where item = '${item}' returning 1`)), del = (who, item = 'Lamp') => why(as(who, `delete from t_lines where item = '${item}' returning 1`));
  const send = (who, status) => why(as(who, `update t_orders set status = '${status}' where _row_id = '${A}' returning 1`)), sees = (who, t = 't_lines') => as(who, `select string_agg(${col(t)}, ',' order by ${col(t)}) from ${t}`);
  assert.equal(add('ana', A, 'Lamp', 't_lines', [', checked', ', 0']), ''); assert.equal(add('ben', B, 'Desk'), '');
  assert.deepEqual([sees('ana'), sees('ben'), sees('olive')], ['Lamp', 'Desk', 'Desk,Lamp']); assert.match(sees(null), /^refused/);
  // someone else's order: nothing to see, change or add to
  assert.ok(['refused', 'nowhere'].includes(add('ben', A, 'Mine'))); assert.equal(line('ben', `item = 'x'`), ''); assert.equal(del('ben'), ''); assert.equal(line('ben', `"order" = '${A}'`, 'Desk'), 'moved'); assert.equal(add('ben', uuid(7), 'Nowhere') === '', false);
  assert.equal(add('ana', A, 'Rug', 't_lines', [', checked', ', 5']), 'decide'); assert.equal(line('ana', 'checked = 5'), 'decide'); assert.equal(line('ana', `item = 'Lamp'`), '1');
  // sent: the lines are locked with it, and notes can still be added
  assert.equal(send('ana', 'Submitted'), '1'); assert.equal(line('ana', `item = 'x'`), 'sent'); assert.equal(add('ana', A, 'Late'), 'sent'); assert.equal(del('ana'), 'sent');
  assert.equal(add('ana', A, 'Please hurry', 't_notes'), ''); assert.equal(add('olive', A, 'On it', 't_notes'), ''); assert.ok(['refused', 'nowhere'].includes(add('ben', A, 'Me too', 't_notes'))); assert.equal(sees('ana', 't_notes'), 'On it,Please hurry'); assert.equal(sees('ben', 't_notes'), '');
  for (const who of ['ana', 'olive']) { assert.equal(why(as(who, `update t_notes set text = 'x'`)), 'log'); assert.equal(why(as(who, 'delete from t_notes')), 'log'); }
  assert.equal(line('olive', 'checked = 5'), '1'); assert.equal(line('olive', `item = 'x'`), 'theirs'); assert.equal(add('olive', A, 'Extra'), 'theirs'); assert.equal(del('olive'), 'keep');
  assert.equal(send('olive', 'Assessing'), '1'); assert.equal(line('ana', `item = 'x'`), 'taken'); assert.equal(send('olive', 'Draft'), '1'); assert.equal(line('ana', `item = 'Lamp'`), '1');
  // an order that's removed takes its lines and notes, even a log's
  assert.equal(why(as('ana', `delete from t_orders where _row_id = '${A}' returning 1`)), '1'); assert.equal(run('select count(*) from t_notes'), '0'); assert.equal(sees('olive'), 'Desk');
  // the other table's lock changes, and the lines go by the new one
  const NEW = { ...LOCK, sent: 'Sent', all: true, remove: true }; run(changeText(orders, 'organiser', NEW, false, { linked: [lines, notes] })); assert.equal(check(lines), 't_lines doesn’t go by the rules on t_orders the way this table is set to. Run the setup text for it again.'); assert.equal(check(lines, NEW), '');
  as('ben', `update t_orders set status = 'Sent'`); assert.equal(line('ben', `item = 'x'`, 'Desk'), 'sent'); assert.equal(line('olive', `item = 'Chair'`, 'Desk'), '1'); assert.equal(add('olive', B, 'Extra'), ''); assert.equal(del('olive', 'Extra'), '1');
  run(changeText(orders, 'organiser', null, false, { linked: [lines, notes] })); assert.equal(check(lines, null), ''); assert.equal(line('ben', `item = 'Desk'`, 'Chair'), '1');
  run(changeText(lines, 'linked', null, false, { follow: { ...F, only: [] } })); assert.equal(line('ben', 'checked = 3', 'Desk'), '1');
  run(`create policy "z" on t_lines for select to authenticated using (true)`); assert.match(check(lines, null, { ...F, only: [] }), /aren’t the ones/); run('drop policy "z" on t_lines');
  run(`delete from auth.users where email = 'ben@example.com'`); assert.equal(run('select count(*) from t_lines'), '0');
});

test('a picture goes by its row, in a real database', { skip: !PSQL }, () => {
  // a small stand-in for Supabase's Storage: its two tables, and nobody gets in without a rule
  run(`create schema storage; grant usage on schema storage to anon, authenticated;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]); alter table storage.buckets enable row level security;
    create table storage.objects (bucket_id text, name text, owner_id text); alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;
    insert into auth.users values ${Object.entries(IDS).map(([n, i]) => `('${uuid(i)}', '${n}@example.com')`).join(', ')} on conflict do nothing;`);
  const LOCK = { column: 'status', open: 'Draft', sent: 'Submitted', only: [], back: true, all: false, remove: true }, answer = (n) => JSON.parse(as(null, `select public.waypoints_photo_rules('${n}')`));
  // fields called name and owner_id: the rules on the files mustn't take those for the file's own
  const make = (...more) => ({ name: 'x', table: { fields: [['name', 'text'], ['owner_id', 'text'], ['photo', 'picture'], ...more].map(([name, type]) => ({ name, type })) }, value: [] });
  const jobs = make(['status', 'text']), items = make(['job', 'text']), F = { table: 'p_organiser', key: 'name', column: 'job', only: [], log: false };
  for (const share of Object.keys(SHARES)) {
    const linked = share === 'linked', v = linked ? items : make(['status', 'text']), n = 'p_' + (share || 'private'), lock = linked || share === 'organiser' ? LOCK : null; run(setupText(linked ? items : share === 'organiser' ? jobs : v, n, share, lock, linked ? F : null));
    for (const other of Object.keys(SHARES)) assert.equal(photosProblem(answer(n), n, other, ['photo']) === '', share === other || (['organiser', 'linked'].includes(share) && ['organiser', 'linked'].includes(other)) || (['', 'own'].includes(share) && ['', 'own'].includes(other)), `${share} looked at as ${other}`);
  }
  run(makeOrganiserText('olive@example.com'));
  const J = uuid(4), I = uuid(5), put = (who, t, row, f, owner = IDS[who]) => as(who, `insert into storage.objects values ('${t}_photos', '${row}/${f}', '${uuid(owner)}')`), sees = (who, t) => as(who, `select count(*) from storage.objects where bucket_id = '${t}_photos'`), del = (who, t, f) => as(who, `delete from storage.objects where bucket_id = '${t}_photos' and name like '%/${f}' returning 1`), both = (t) => ['ana', 'ben', 'olive', null].map((w) => sees(w, t));
  // sent before the row is there: only the one who sent it, and an organiser
  assert.equal(put('ana', 'p_organiser', J, 'a.jpg'), ''); assert.deepEqual(both('p_organiser'), ['1', '0', '1', '0']); assert.match(put('ben', 'p_organiser', J, 'b.jpg', 1), /^refused/); assert.match(as(null, `insert into storage.objects values ('p_organiser_photos', 'x', null)`), /^refused/);
  as('ana', `insert into p_organiser (_row_id, name, photo) values ('${J}', 'J', 'photo:${J}/a.jpg')`); assert.equal(del('ben', 'p_organiser', 'a.jpg'), '');
  // the row says it, so nobody can delete it, before it's sent or after. Nobody can write over one or move it
  for (const status of ['Draft', 'Submitted']) { as('ana', `update p_organiser set status = '${status}'`); for (const who of ['ana', 'olive']) assert.equal(del(who, 'p_organiser', 'a.jpg'), '', who + status); }
  for (const who of ['ana', 'ben', 'olive']) assert.equal(as(who, `update storage.objects set name = 'x' returning 1`), ''); assert.match(as('ana', `update p_organiser set photo = 'photo:other'`), /waypoints_sent/); assert.match(as('olive', `update p_organiser set photo = null`), /waypoints_theirs/);
  // one that goes with a row in the other table is seen by whoever sees that, whoever added it
  as('ana', `update p_organiser set status = 'Draft'`); put('ana', 'p_linked', I, 'i.jpg'); assert.equal(as('ana', `insert into p_linked (_row_id, job, photo) values ('${I}', '${J}', 'photo:${I}/i.jpg')`), ''); put('olive', 'p_linked', I, 'o.jpg'); assert.deepEqual(both('p_linked'), ['2', '0', '2', '0']);
  assert.equal(del('olive', 'p_linked', 'i.jpg'), ''); assert.equal(del('ana', 'p_linked', 'o.jpg'), '');
  // removed with its row: then the files can go
  assert.equal(as('ana', `delete from p_organiser returning 1`), '1'); assert.equal(del('ben', 'p_linked', 'i.jpg'), ''); assert.equal(del('ana', 'p_linked', 'i.jpg'), '1'); assert.equal(del('olive', 'p_linked', 'o.jpg'), '1'); assert.equal(del('ana', 'p_organiser', 'a.jpg'), '1');
  // private: an organiser means nothing. Shared: everyone signed in sees it
  for (const [t, want] of [['p_private', ['1', '0', '0', '0']], ['p_own', ['1', '1', '1', '0']], ['p_all', ['1', '1', '1', '0']]]) { put('ana', t, J, 'a.jpg'); as('ana', `insert into ${t} (_row_id, photo) values ('${J}', 'photo:${J}/a.jpg')`); assert.deepEqual(both(t), want, t); assert.equal(del('ben', t, 'a.jpg'), '', t); }
  assert.equal(as('ben', 'delete from p_all returning 1'), '1'); assert.equal(del('ben', 'p_all', 'a.jpg'), '1');
  // a row of Ben's that names Ana's file doesn't get him it, or stop her tidying it
  as('ben', `insert into p_private (_row_id, photo) values ('${uuid(6)}', 'photo:${J}/a.jpg')`); assert.equal(sees('ben', 'p_private'), '0'); as('ana', 'update p_private set photo = null'); assert.equal(del('ana', 'p_private', 'a.jpg'), '1');

  // who can edit changes, a second picture field, and rules changed behind the maker's back
  const v = make(['status', 'text']); useSupabase(v, { name: 'p_own', share: 'own' }); v.table.fields.push({ name: 'after', type: 'picture' }); run(changeText(v, 'all')); useSupabase(v, { name: 'p_own', columns: { ...v.source.columns, after: 'after' }, share: 'all' });
  const check = () => photosProblem(answer('p_own'), 'p_own', 'all', v.source.photos); assert.deepEqual(v.source.photos, ['photo', 'after']); assert.equal(check(), '');
  const on = 'storage.objects', loose = (doIt, undo, re) => { run(doIt); assert.match(check(), re, doIt); run(undo); assert.equal(check(), '', undo); };
  loose(`update storage.buckets set public = true where id = 'p_own_photos'`, `update storage.buckets set public = false`, /Anyone on the internet/);
  loose(`create policy "all in" on ${on} for select to anon using (true)`, `drop policy "all in" on ${on}`, /all in/);
  loose(`create policy "sly" on ${on} for select to anon using ((bucket_id = 'x' and owner_id = 'y') or true)`, `drop policy "sly" on ${on}`, /sly/);
  loose(`create policy "ours" on ${on} for select to anon using (bucket_id = 'p_own_photos')`, `drop policy "ours" on ${on}`, /ours/);
  loose(`create policy "p_own photos: more" on ${on} for update to authenticated using (true)`, `drop policy "p_own photos: more" on ${on}`, /aren’t the ones/);
  loose(`alter policy "p_own photos: delete" on ${on} using (bucket_id = 'p_own_photos')`, changeText(v, 'all', null, false, { photos: true }), /aren’t the ones/);
  loose(`create or replace function public.p_own_photo_used(file text) returns boolean language sql as 'select false'`, changeText(v, 'all', null, false, { photos: true }), /aren’t the ones/);
  run(`create policy "someone else's app" on ${on} for select to anon using (bucket_id = 'avatars')`); run(`create policy "and theirs" on ${on} for all to authenticated using (bucket_id = 'avatars' and (owner_id = 'x' or name = 'y'))`); assert.equal(check(), '');
});

test('an organiser gets a picture only once its row is sent, in a real database', { skip: !PSQL }, () => {
  const LOCK = { column: 'status', open: 'Draft', sent: 'Submitted', only: [], back: true, all: false, remove: false }, HIDE = { ...LOCK, hide: 'Sent back' }, F = { table: 'h_jobs', key: 'name', column: 'job', only: [], log: true };
  run(`insert into auth.users values ${Object.entries(IDS).map(([n, i]) => `('${uuid(i)}', '${n}@example.com')`).join(', ')} on conflict do nothing;`);
  const make = (name, ...fields) => ({ name, table: { fields: fields.map(([n, type = 'text']) => ({ name: n, type })) }, value: [] }), jobs = make('jobs', ['name'], ['status'], ['photo', 'picture']), items = make('items', ['job'], ['photo', 'picture']);
  run(setupText(jobs, 'h_jobs', 'organiser', LOCK)); useSupabase(jobs, { name: 'h_jobs', share: 'organiser', lock: LOCK }); run(setupText(items, 'h_items', 'linked', LOCK, F)); useSupabase(items, { name: 'h_items', share: 'linked', follow: F }); run(makeOrganiserText('olive@example.com'));
  const J = uuid(4), I = uuid(5), check = (n, share, lock) => photosProblem(JSON.parse(as(null, `select public.waypoints_photo_rules('${n}')`)), n, share, ['photo'], lock), sees = (who) => ['h_jobs', 'h_items'].map((t) => as(who, `select count(*) from storage.objects where bucket_id = '${t}_photos'`)).join();
  for (const [t, row] of [['h_jobs', J], ['h_items', I]]) as('ana', `insert into storage.objects values ('${t}_photos', '${row}/a.jpg', '${uuid(1)}')`);
  as('ana', `insert into h_jobs (_row_id, name, photo) values ('${J}', 'J', 'photo:${J}/a.jpg')`); as('ana', `insert into h_items (_row_id, job, photo) values ('${I}', '${J}', 'photo:${I}/a.jpg')`); assert.equal(sees('olive'), '1,1');
  // turned on later: the pictures' rules change with it, in both tables
  assert.notEqual(check('h_jobs', 'organiser', HIDE), ''); run(changeText(jobs, 'organiser', HIDE, false, { linked: [items] })); assert.equal(check('h_jobs', 'organiser', HIDE), ''); assert.equal(check('h_items', 'linked', HIDE), '');
  assert.deepEqual(['ana', 'ben', 'olive'].map(sees), ['1,1', '0,0', '0,0']); as('ana', `update h_jobs set status = 'Submitted'`); assert.equal(sees('olive'), '1,1'); as('ana', `update h_jobs set status = 'Draft'`); assert.equal(sees('olive'), '0,0');
  run(setupText(jobs, 'h_new', 'organiser', HIDE)); assert.equal(check('h_new', 'organiser', HIDE), '');
});
