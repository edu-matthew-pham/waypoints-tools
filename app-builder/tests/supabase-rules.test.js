// The setup text for each kind of table, run in a real Postgres, as each person. Skipped unless it's given an EMPTY database
// on this computer, never a real project:  RULES_PSQL='psql -h /tmp/pg -p 5499 -U postgres' node --test tests/supabase-rules.test.js
// Supabase's sign-in is a small stand-in here: auth.uid() is whoever the test says is asking.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { setupText, changeText, rulesProblem, makeOrganiserText, stopOrganiserText, useSupabase, ORGANISERS, SHARES } from '../src/core/supabase.js';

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
  for (const share of Object.keys(SHARES)) {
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
