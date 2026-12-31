// A table whose rows live in the maker's own Supabase project (plans/supabase-plan.md): people sign in, and each person
// reads and changes only their own rows, unless the maker shares the table. This file knows the address, the key, the setup text (SQL) and the rules; it never
// uses the network (../supabase-client.js does) and has no DOM in it.
//
//   project.supabase = { address, key }   one for the whole app. The key is the publishable one, never a secret one
//   variable.source = { kind: 'supabase', table: 'reading_log', columns: { book: 'book' }, share: 'own' }
//     table          its name in Supabase
//     columns        the table's field -> its column in Supabase. A field that isn't here isn't kept there yet
//     share          who can use the rows (SHARES). Left out: private
//   Without a table it isn't set up yet: the app shows its example rows.
import { typedFields } from '../../../event-core/computed.js';
export const isOwn = (v) => !!v?.table && v.source?.kind === 'supabase';

// Every table in Supabase also has these. App Builder doesn't show them
export const HIDDEN = { id: '_row_id', owner: '_row_owner', added: '_row_added' };
// Who can use a table's rows. '' is private. The rules in Supabase do the work: this only says which ones they should be
export const SHARES = {
  '': { label: 'Private', says: 'Each person sees and changes only their own rows.' },
  own: { label: 'Shared, edit your own', says: 'Everyone who signs in sees every row. They can change or remove only the ones they added.' },
  all: { label: 'Shared, edit each other’s', says: 'Everyone who signs in sees every row, and can change or remove any of them.' },
  organiser: { label: 'Private, with an organiser', says: 'Each person sees and changes only their own rows. An organiser sees and changes everyone’s. You choose who is one.' },
};
export const shareOf = (table) => (isOwn(table) && table.source.share) || '';
export const isShared = (table) => ['own', 'all'].includes(shareOf(table)); // does everyone who signs in see the rows?
export const hasOrganiser = (table) => shareOf(table) === 'organiser';
// Can a table change from one kind to the other? Only between the two shared ones: for the rest, people saved rows
// expecting certain people to see them and nobody else
export const sameKind = (a, b) => a === b || (['own', 'all'].includes(a) && ['own', 'all'].includes(b));
// Does the app ask whether the person using it is an organiser (Person.organiser)? Not if Person is something of its own
export const ownsPerson = (project) => [...(project?.variables || []), ...(project?.functions || []), ...(project?.codes || []), ...(project?.groups || []), ...(project?.screens || []).flatMap((s) => s.objects || [])].some((x) => x.name === 'Person');
export const asksOrganiser = (project) => (project?.extensions || []).includes('supabase') && /\bPerson\.organiser\b/.test(JSON.stringify([project.screens, project.allScreens, project.functions])) && !ownsPerson(project);
// Who the organisers are: one list for the whole Supabase project. Only the maker changes it, in Supabase
export const ORGANISERS = 'waypoints_organisers';
export const MOST_TEXT = 10000; // letters in one text field
const TYPES = { number: 'double precision', list: 'jsonb' }; // any other kind is text

// ---------- what the maker pastes ----------
const REF = /^[a-z0-9]{20}$/;
// The project's address, or the address bar of its page in Supabase -> 'https://<project>.supabase.co', or null
export function readProjectAddress(text) {
  let url;
  try { url = new URL(String(text ?? '').trim()); } catch { return null; }
  if (url.protocol !== 'https:' || url.port || url.username) return null;
  const ref = url.hostname.endsWith('.supabase.co') ? url.hostname.slice(0, -'.supabase.co'.length)
    : url.hostname === 'supabase.com' ? /^\/dashboard\/project\/([^/]+)/.exec(url.pathname)?.[1] : '';
  return REF.test(ref || '') ? `https://${ref}.supabase.co` : null;
}
export const ADDRESS_HELP = 'That isn’t a Supabase project’s address. Open your project in Supabase, then copy the address from the top of the browser.';
const PUBLISHABLE = /^sb_publishable_[\w-]+$/;
// '' when the key is safe to put in an app. secret: what was pasted could be a secret, so clear the box
export function keyProblem(text) {
  const key = String(text ?? '').trim();
  if (PUBLISHABLE.test(key)) return null;
  if (/sb_secret_/.test(key)) return { secret: true, message: 'That’s a secret key. It gets past every rule, so it must never go in an app. It hasn’t been saved. Copy the publishable key instead.' };
  if (/^eyJ/.test(key)) return { secret: true, message: 'That’s one of Supabase’s older keys, and some of those are secret. It hasn’t been saved. Copy the publishable key instead, which starts with sb_publishable_.' };
  return { secret: false, message: 'That isn’t a publishable key. It starts with sb_publishable_.' };
}
// Is what's saved what App Builder would have made? A file can say anything, so it's looked at again before it's used
export const soundProject = (p) => !!p?.address && readProjectAddress(p.address) === p.address && !keyProblem(p.key);
export const soundTable = (s) => !tableNameProblem(s?.table) && (s.share === undefined || (s.share !== '' && Object.hasOwn(SHARES, s.share)))
  && !!s.columns && typeof s.columns === 'object' && Object.values(s.columns).every((c) => COLUMN.test(c));

// ---------- names ----------
const COLUMN = /^[A-Za-z_]\w{0,62}$/;
// readingLog -> reading_log
export const tableNameFor = (name) => (String(name).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^[^a-z]+/, '') || 'rows').slice(0, 50);
export function tableNameProblem(name) {
  if (name === ORGANISERS) return 'App Builder keeps the list of organisers under that name. Choose another.';
  return /^[a-z][a-z0-9_]{0,49}$/.test(name ?? '') ? '' : 'Use small letters, numbers and _ only, starting with a letter.';
}
// What stops a table being kept in Supabase at all, in the maker's words, or ''
export function fieldsProblem(table) {
  const fields = typedFields(table.table.fields), files = fields.filter((f) => f.type === 'picture' || f.type === 'sound').map((f) => f.name);
  if (!fields.length) return 'This table has no fields yet. Add them first.';
  if (files.length) return `Pictures and sounds can’t be kept in Supabase yet. Delete ${files.join(' and ')} from this table first, or change ${files.length === 1 ? 'its' : 'their'} kind.`;
  const taken = fields.map((f) => f.name).filter((n) => Object.values(HIDDEN).includes(n.toLowerCase()) || !COLUMN.test(n));
  return taken.length ? `Rename ${taken.join(' and ')} first. Supabase can’t use ${taken.length === 1 ? 'that name' : 'those names'}.` : '';
}

// ---------- the setup text ----------
const id = (name) => `"${String(name).replace(/"/g, '""')}"`;
const words = (text) => `'${String(text).replace(/'/g, "''")}'`;
const columnLine = (f, column = f.name) => { const type = TYPES[f.type] || 'text'; return `${id(column)} ${type}${type === 'text' ? ` check (char_length(${id(column)}) <= ${MOST_TEXT})` : ''}`; };
const MINE = `(select auth.uid()) = ${id(HIDDEN.owner)}`;
const IS_ORGANISER = `exists (select 1 from public.${ORGANISERS} o where o.person = (select auth.uid()))`;
const MINE_OR_ORGANISER = `${MINE} or ${IS_ORGANISER}`;
const CHECKER = `-- Lets App Builder check that the rules are still in place. It shows the rules, never any rows.
create or replace function public.waypoints_rules(table_name text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'locked', c.relrowsecurity,
    'signed_out', has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate'),
    'columns', (select coalesce(jsonb_agg(a.attname order by a.attnum), '[]') from pg_catalog.pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped),
    'can_change', (select coalesce(jsonb_agg(a.attname order by a.attnum), '[]') from pg_catalog.pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped and has_column_privilege('authenticated', c.oid, a.attnum, 'update')),
    'rules', (select coalesce(jsonb_agg(jsonb_build_object('for', p.cmd, 'to', p.roles, 'using', p.qual, 'check', p.with_check) order by p.cmd), '[]')
              from pg_catalog.pg_policies p where p.schemaname = 'public' and p.tablename = c.relname))
  from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname = table_name
$$;
revoke all on function public.waypoints_rules(text) from public;
grant execute on function public.waypoints_rules(text) to anon, authenticated;
notify pgrst, 'reload schema';`;

const WHO = {
  '': 'each person who signs in sees and changes only their own rows.',
  own: 'everyone who signs in sees every row, and changes only their own.',
  all: 'everyone who signs in sees every row, and can change any of them.',
  organiser: 'each person who signs in sees and changes only their own rows. An organiser sees and changes everyone’s.',
};
const RULES_SAY = {
  '': 'Each one asks the same question: is the person signed in, auth.uid(), the owner of this row?',
  own: 'Reading says true: anyone who has signed in sees every row. The other three ask a question: is the person signed in, auth.uid(), the owner of this row?',
  all: 'Reading, changing and deleting say true: anyone who has signed in can do them to any row. Adding still asks whether the row is in your own name, auth.uid().',
  organiser: 'Reading, changing and deleting ask: is the person signed in, auth.uid(), the owner of this row, or on the list of organisers? Adding asks only whether the row is in your own name. People can still change their own rows after an organiser has seen them.',
};
// Policies are named for who they let in: "change own", "change all"
const editRules = (t, share) => (share === 'organiser'
  ? `create policy "change own or organiser" on ${t} for update to authenticated using (${MINE_OR_ORGANISER}) with check (${MINE_OR_ORGANISER});
create policy "delete own or organiser" on ${t} for delete to authenticated using (${MINE_OR_ORGANISER});`
  : share === 'all'
  ? `create policy "change all" on ${t} for update to authenticated using (true) with check (true);
create policy "delete all" on ${t} for delete to authenticated using (true);`
  : `create policy "change own" on ${t} for update to authenticated using (${MINE}) with check (${MINE});
create policy "delete own" on ${t} for delete to authenticated using (${MINE});`);
const othersToo = (share) => share === 'all' || share === 'organiser';
// When people may change each other's rows, they may change the app's fields and nothing else: not whose the row is
const mayChange = (t, columns) => `grant update (${columns.map(id).join(', ')}) on ${t} to authenticated;`;

// The list of organisers. A second table with an organiser uses the same list, and whoever is on it stays
const LIST = `-- One list of who the organisers are, for every table that has them. If it's there already, whoever is on it stays.
create table if not exists public.${ORGANISERS} (
  person uuid primary key references auth.users (id) on delete cascade
);
alter table public.${ORGANISERS} enable row level security;
revoke all on public.${ORGANISERS} from public, anon, authenticated;
grant select on public.${ORGANISERS} to authenticated;
drop policy if exists "read own" on public.${ORGANISERS};
create policy "read own" on public.${ORGANISERS} for select to authenticated using ((select auth.uid()) = person);
`;
// A new table with its rules. It never replaces or deletes anything: if the table is there already, it stops.
// In parts, each with what it does in plain words: a maker shouldn't have to run something they can't follow. The parts
// joined up are the whole text -> [{ title, says, sql }]
export function setupParts(table, name, share = '') {
  const t = `public.${id(name)}`, fields = typedFields(table.table.fields).map((f) => f.name);
  return [
    { title: 'Start', says: 'It all happens together, or not at all. If you already have a table with this name, it stops and changes nothing.', sql: `-- ${name}: ${WHO[share]}
-- Made by App Builder. Paste all of this into Supabase's SQL Editor and press Run.
-- If a table called ${name} is already there, it stops without changing it.
begin;
` },
    ...(share === 'organiser' ? [{ title: 'Make the list of organisers', says: 'It starts empty, and only you can change it, here in Supabase. People who sign in can find out whether they’re on it, but not who else is, and they can’t add themselves.', sql: LIST }] : []),
    { title: 'Make the table', says: 'Your fields, and three that App Builder hides: an id, who owns the row, and when it was added. Supabase fills in the owner from who is signed in. If you delete a person, their rows go too.', sql: `create table ${t} (
  ${id(HIDDEN.id)} uuid primary key default gen_random_uuid(),
  ${id(HIDDEN.owner)} uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ${id(HIDDEN.added)} timestamptz not null default clock_timestamp(),
  ${typedFields(table.table.fields).map((f) => columnLine(f)).join(',\n  ')}
);
create index on ${t} (${id(HIDDEN.owner)}, ${id(HIDDEN.added)});
` },
    { title: 'Lock it', says: `Row level security means Supabase checks every row against the rules below. The second line takes everyone’s access away. The third lets people who have signed in ask, and the rules decide what they get.${othersToo(share) ? ' The last one names only your fields, so nobody can change who a row belongs to.' : ''}`, sql: `-- Nobody can use the table, then people who sign in can.
alter table ${t} enable row level security;
revoke all on ${t} from public, anon, authenticated;
${othersToo(share) ? `grant select, insert, delete on ${t} to authenticated;
${mayChange(t, fields)}` : `grant select, insert, update, delete on ${t} to authenticated;`}
` },
    { title: 'Four rules: read, add, change, delete', says: `${RULES_SAY[share]} Supabase checks this itself, so it still holds if someone skips your app and writes to your project directly.`, sql: `-- The rules: ${{ '': 'only rows you own', organiser: 'only rows you own, unless you’re an organiser' }[share] ?? 'every row can be read by anyone who has signed in'}.
create policy "read ${{ '': 'own', organiser: 'own or organiser' }[share] ?? 'all'}" on ${t} for select to authenticated using (${{ '': MINE, organiser: MINE_OR_ORGANISER }[share] ?? 'true'});
create policy "add own" on ${t} for insert to authenticated with check (${MINE});
${editRules(t, share)}
` },
    { title: 'Let App Builder check the rules', says: 'This is what Check it uses. It can show the rules on a table, but never a row. Then everything above is saved.', sql: `${CHECKER}

commit;
` },
  ];
}
export const setupText = (table, name, share) => setupParts(table, name, share).map((p) => p.sql).join('\n');
// What a table that's in Supabase already still needs: new fields, or the other kind of sharing. Any other change
// (sameKind) is a new table, because people saved their rows thinking nobody else would see them
export function changeParts(table, share = shareOf(table)) {
  const t = `public.${id(table.source.table)}`, columns = newColumns(table), was = shareOf(table), out = [];
  if (!sameKind(share, was)) throw new Error('Only the two shared kinds can change into each other');
  if (Object.keys(columns).length) out.push({ title: 'Add the new fields', says: 'The rows already there stay as they are, and the rules on the table cover the new fields too.', sql: `-- Adds the new fields to ${table.source.table}. The rows already there stay as they are.
${typedFields(table.table.fields).filter((f) => f.name in columns).map((f) => `alter table ${t} add column if not exists ${columnLine(f, columns[f.name])};`).join('\n')}
${othersToo(was) && share === was ? mayChange(t, Object.values(columns)) + '\n' : ''}` });
  if (share !== was) out.push({ title: 'Change who can edit', says: `${share === 'all' ? 'Two rules are swapped, so anyone who signs in can change and remove any row. The last line names only your fields, so nobody can change who a row belongs to.' : 'Two rules are swapped, so people can change and remove only the rows they added.'} The rows stay as they are.`, sql: `-- ${table.source.table}: ${WHO[share]}
${['change own', 'change all', 'delete own', 'delete all'].map((p) => `drop policy if exists "${p}" on ${t};`).join('\n')}
${editRules(t, share)}
revoke update on ${t} from authenticated;
${share === 'all' ? mayChange(t, Object.values({ ...table.source.columns, ...columns })) : `grant update on ${t} to authenticated;`}
` });
  if (!out.length) return [];
  out[0].sql = 'begin;\n' + out[0].sql;
  out.push({ title: 'Let App Builder check the rules', says: 'This is what Check it uses. It can show the rules on a table, but never a row. Then everything above is saved.', sql: `${CHECKER}
commit;
` });
  return out;
}
export const changeText = (table, share) => changeParts(table, share).map((p) => p.sql).join('\n');
// The fields App Builder has that Supabase doesn't yet -> { field: column }. A renamed field keeps its old column, so a new
// field with that name needs another
export function newColumns(table) {
  const have = table.source?.columns || {}, taken = new Set(Object.values(have)), out = {};
  for (const f of typedFields(table.table.fields)) {
    if (Object.hasOwn(have, f.name)) continue;
    let column = f.name, n = 2;
    while (taken.has(column)) column = `${f.name.slice(0, 55)}_${n++}`;
    taken.add(column); out[f.name] = column;
  }
  return out;
}
// For someone who has forgotten theirs. Supabase's own email only reaches the project's team
export const newPasswordText = (email, password) => `-- Gives ${String(email).trim().replace(/\s+/g, ' ')} a new password. If it says 0 rows, check the email.
update auth.users
set encrypted_password = extensions.crypt(${words(password)}, extensions.gen_salt('bf')), updated_at = now()
where email = ${words(String(email).trim().toLowerCase())}
returning email;
`;
// Who the organisers are. Only the maker runs these, in Supabase
const byEmail = (email) => `email = ${words(String(email).trim().toLowerCase())}`, oneLine = (email) => String(email).trim().replace(/\s+/g, ' ');
export const makeOrganiserText = (email) => `-- Makes ${oneLine(email)} an organiser. If it says 0 rows, check the email.
insert into public.${ORGANISERS} (person)
select id from auth.users where ${byEmail(email)}
on conflict (person) do update set person = excluded.person
returning (select email from auth.users where id = person);
`;
export const stopOrganiserText = (email) => `-- Stops ${oneLine(email)} being an organiser. If it says 0 rows, they weren't one, or check the email.
delete from public.${ORGANISERS}
where person in (select id from auth.users where ${byEmail(email)})
returning (select email from auth.users where id = person);
`;
// Letters and numbers that can't be mistaken for each other
export function madePassword(random = (n) => crypto.getRandomValues(new Uint32Array(n))) {
  const from = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  return [...random(14)].map((n) => from[n % from.length]).join('');
}

// ---------- are the rules the ones above? ----------
// What waypoints_rules answers with (null: no such table) -> '' when they're the ones App Builder wrote, or what's wrong
const WANT = { SELECT: ['using'], INSERT: ['check'], UPDATE: ['using', 'check'], DELETE: ['using'] };
// share -> the rules that aren't "is it your row?" but "yes, if you've signed in"
const OPEN = { '': [], own: ['SELECT'], all: ['SELECT', 'UPDATE', 'DELETE'], organiser: [] };
const isMe = (column) => (x) => new RegExp(`^\\(+\\s*SELECT auth\\.uid\\(\\) AS uid\\) = ${column}\\)$`).test(x || '');
const mine = isMe(HIDDEN.owner), myself = isMe('person');
// Postgres gives a rule back in its own words: the same question, with its own brackets and line breaks
const mineOrOrganiser = (x) => String(x || '').replace(/\s+/g, ' ').replace(/\( /g, '(')
  === `(((SELECT auth.uid() AS uid) = ${HIDDEN.owner}) OR (EXISTS (SELECT 1 FROM public.${ORGANISERS} o WHERE (o.person = (SELECT auth.uid() AS uid)))))`;
// organisers: what waypoints_rules says about the list of organisers, for a table that has them
export function rulesProblem(answer, name, columns = [], share = '', organisers = null) {
  if (!answer) return `There’s no table called ${name} in that project yet. Run the setup text first. If you’ve just run it, wait a few seconds and check again.`;
  if (!answer.locked) return `The rules on ${name} are switched off, so everyone who signs in can see and change every row. In Supabase, turn on Row Level Security for it.`;
  if (answer.signed_out) return `People who haven’t signed in can use ${name}.`;
  const rules = Array.isArray(answer.rules) ? answer.rules : [];
  const are = (kind) => rules.length === 4 && new Set(rules.map((r) => r.for)).size === 4
    && rules.every((r) => WANT[r.for]?.every((side) => (kind === 'organiser' && r.for !== 'INSERT' ? mineOrOrganiser(r[side]) : OPEN[kind].includes(r.for) ? r[side] === 'true' : mine(r[side]))) && String(r.to) === 'authenticated');
  if (!are(share)) {
    const other = Object.keys(SHARES).find(are);
    return other !== undefined ? `The rules on ${name} are for “${SHARES[other].label}”, and this table is set to “${SHARES[share].label}”.${isOpen(other) && !isOpen(share) ? ' People can see each other’s rows.' : ''}`
      : `The rules on ${name} aren’t the ones App Builder wrote. They may let people ${isOpen(share) ? 'change rows they shouldn’t' : 'see each other’s rows'}.`;
  }
  const gone = [...Object.values(HIDDEN), ...columns].filter((c) => !(answer.columns || []).includes(c));
  return gone.length ? `${name} in Supabase doesn’t have ${gone.join(' or ')}. Run the setup text for ${gone.length === 1 ? 'it' : 'them'}.` : (othersToo(share) && grantProblem(answer, name, columns)) || (share === 'organiser' ? listProblem(organisers) : '');
}
const isOpen = (share) => share === 'own' || share === 'all';
// Anyone who can add themselves to the list can see every row, so it has one rule, for reading, and none for adding
function listProblem(answer) {
  const [rule, ...more] = answer?.rules || [];
  if (!answer) return 'The list of organisers isn’t in that project. Run the setup text first.';
  return answer.locked && !answer.signed_out && !more.length && rule?.for === 'SELECT' && String(rule.to) === 'authenticated' && myself(rule.using) ? ''
    : `The rules on ${ORGANISERS} aren’t the ones App Builder wrote. People may be able to make themselves an organiser.`;
}
// When people may change others' rows, it also depends on which fields people may change
function grantProblem(answer, name, columns) {
  const may = answer.can_change || [];
  if (Object.values(HIDDEN).some((c) => may.includes(c))) return `People can change who a row in ${name} belongs to. Run the setup text again.`;
  const stuck = columns.filter((c) => !may.includes(c));
  return stuck.length ? `People can’t change ${stuck.join(' or ')} in ${name} yet. Run the setup text for ${stuck.length === 1 ? 'it' : 'them'}.` : '';
}

// ---------- rows ----------
// Which row in Supabase a row in the app is. A symbol: copied when an event changes the row, and never shown, saved or counted as a field
export const ROW = Symbol('row in Supabase');
export function newRowId(bytes = crypto.getRandomValues(new Uint8Array(16))) {
  bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
  return [...bytes].map((b, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + b.toString(16).padStart(2, '0')).join('');
}
// a row as Supabase keeps it
export const toColumns = (row, source) => Object.fromEntries(Object.entries(source.columns).map(([field, column]) => [column, row[field] ?? null]));
// The app's rows beside the ones Supabase is known to have (id -> what toColumns gave) -> what to send
export function changesBetween(rows, known, source) {
  const add = [], change = [], seen = new Set();
  for (const row of rows) {
    if (!row[ROW] || seen.has(row[ROW])) row[ROW] = newRowId();
    const key = row[ROW], now = toColumns(row, source), was = known.get(key);
    seen.add(key);
    if (!was) { add.push({ key, now }); continue; }
    const diff = Object.entries(now).filter(([c, v]) => JSON.stringify(v) !== JSON.stringify(was[c] ?? null));
    if (diff.length) change.push({ key, now, diff: Object.fromEntries(diff) });
  }
  return { add, change, remove: [...known.keys()].filter((k) => !seen.has(k)) };
}

// ---------- in a project ----------
export const projectOf = (project) => (soundProject(project?.supabase) ? project.supabase : null); // the connected one, or null
export const ownTables = (project) => (project?.variables || []).filter((v) => isOwn(v) && soundTable(v.source));
export const signsIn = (project) => (ownTables(project).length ? projectOf(project) : null); // does the app ask people to sign in, and to what?
export function useSupabase(table, { name, columns = null, share = '' }) {
  table.source = { kind: 'supabase', table: name, columns: columns || Object.fromEntries(typedFields(table.table.fields).map((f) => [f.name, f.name])) };
  if (share) table.source.share = share;
  delete table.remember;
}
// The tables keep their fields and example rows, and go back to being the app's own. Nothing in Supabase changes
export function disconnect(project) {
  delete project.supabase;
  for (const v of project.variables) if (isOwn(v)) delete v.source;
}
// A project from a file: 2.30.0's first trial kept the address with each table. A key that could be a secret isn't kept
export function cleanSupabase(project) {
  for (const v of project.variables) if (isOwn(v) && v.source.address) {
    project.supabase ||= { address: v.source.address, key: v.source.key };
    delete v.source.address; delete v.source.key;
    project.extensions = [...new Set([...(project.extensions || []), 'supabase'])];
  }
  if (project.supabase && !soundProject(project.supabase)) delete project.supabase;
}
