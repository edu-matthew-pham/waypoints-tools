// A table whose rows live in the maker's own Supabase project (plans/supabase-plan.md): people sign in, and each person
// reads and changes only their own rows, unless the maker shares the table. This file knows the address, the key, the setup text (SQL) and the rules; it never
// uses the network (../supabase-client.js does) and has no DOM in it.
//
//   project.supabase = { address, key }   one for the whole app. The key is the publishable one, never a secret one
//   variable.source = { kind: 'supabase', table: 'reading_log', columns: { book: 'book' }, share: 'own' }
//     table          its name in Supabase
//     columns        the table's field -> its column in Supabase. A field that isn't here isn't kept there yet
//     share          who can use the rows (SHARES). Left out: private
//     lock           with an organiser: rows can't be changed once they're sent (locking, below). Left out: they can
//     follow         the rows belong to another table's rows, and go by its rules (rows that belong to a row, below)
//     photos         its columns that hold pictures, which are files in Supabase (pictures, below). Left out: none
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
  linked: { label: 'Goes with another table', says: 'Each row belongs to a row in a table that has an organiser, like the lines of an order. Whoever can see and change that row can do the same here.' },
};
export const shareOf = (table) => (isOwn(table) && table.source.share) || '';
export const isShared = (table) => ['own', 'all'].includes(shareOf(table)); // does everyone who signs in see the rows?
export const hasOrganiser = (table) => shareOf(table) === 'organiser';
export const isLinked = (table) => shareOf(table) === 'linked';
// Who besides its owner sees what's saved: 'sent' when an organiser sees a row only once it's sent, in every table that has one
export const organisersSee = (tables) => { const t = tables.filter(hasOrganiser); return !!t.length && (t.every((v) => v.source.lock?.hide) ? 'sent' : true); };
// The table a linked one goes with, or undefined: it's been deleted, or isn't kept in Supabase with an organiser any more
export const parentOf = (project, table) => { const f = isLinked(table) && table.source.follow; return f ? (project?.variables || []).find((v) => hasOrganiser(v) && v.source.table === f.table && soundTable(v.source) && Object.values(v.source.columns).includes(f.key)) : undefined; };
export const linkedTo = (project, table) => (hasOrganiser(table) ? (project?.variables || []).filter((v) => isLinked(v) && soundTable(v.source) && parentOf(project, v) === table) : []);
// Which tables count each row's changes (VERSION)
export const counts = (source) => !!source.lock || source.share === 'linked';
// Can a table change from one kind to the other? Only between the two shared ones: for the rest, people saved rows
// expecting certain people to see them and nobody else
export const sameKind = (a, b) => a === b || (['own', 'all'].includes(a) && ['own', 'all'].includes(b));
// Does the app ask whether the person using it is an organiser (User.organiser)? Not if User is something of its own
export const ownsUser = (project) => [...(project?.variables || []), ...(project?.functions || []), ...(project?.codes || []), ...(project?.groups || []), ...(project?.screens || []).flatMap((s) => s.objects || [])].some((x) => x.name === 'User');
export const asksOrganiser = (project) => (project?.extensions || []).includes('supabase') && /\bUser\.organiser\b/.test(JSON.stringify([project.screens, project.allScreens, project.functions])) && !ownsUser(project);
// Who the organisers are: one list for the whole Supabase project. Only the maker changes it, in Supabase
export const ORGANISERS = 'waypoints_organisers';
// A locked table counts each row's changes, so nobody saves over, or approves, something they haven't seen
export const VERSION = '_row_version';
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
  && (s.lock === undefined || (s.share === 'organiser' && soundLock(s.lock)))
  && (s.photos === undefined || (Array.isArray(s.photos) && s.photos.length > 0 && s.photos.every((c) => typeof c === 'string' && COLUMN.test(c))))
  && !!s.columns && typeof s.columns === 'object' && Object.values(s.columns).every((c) => COLUMN.test(c))
  && (s.share === 'linked' ? soundFollow(s.follow) && Object.values(s.columns).includes(s.follow.column) : s.follow === undefined);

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
  const fields = typedFields(table.table.fields), files = fields.filter((f) => f.type === 'sound').map((f) => f.name);
  if (!fields.length) return 'This table has no fields yet. Add them first.';
  if (files.length) return `Sounds can’t be kept in Supabase yet. Delete ${files.join(' and ')} from this table first, or change ${files.length === 1 ? 'its' : 'their'} kind.`;
  const taken = fields.map((f) => f.name).filter((n) => [...Object.values(HIDDEN), VERSION].includes(n.toLowerCase()) || !COLUMN.test(n));
  return taken.length ? `Rename ${taken.join(' and ')} first. Supabase can’t use ${taken.length === 1 ? 'that name' : 'those names'}.` : '';
}

// ---------- the setup text ----------
const id = (name) => `"${String(name).replace(/"/g, '""')}"`;
const words = (text) => `'${String(text).replace(/'/g, "''")}'`;
const columnLine = (f, column = f.name, follow = null) => { if (follow?.column === column) return `${id(column)} uuid not null references public.${id(follow.table)} (${id(HIDDEN.id)}) on delete cascade`; const type = TYPES[f.type] || 'text'; return `${id(column)} ${type}${type === 'text' ? ` check (char_length(${id(column)}) <= ${MOST_TEXT})` : ''}`; };
const MINE = `(select auth.uid()) = ${id(HIDDEN.owner)}`;
const IS_ORGANISER = `exists (select 1 from public.${ORGANISERS} o where o.person = (select auth.uid()))`;
// lock.hide: an organiser's part of it leaves out the rows that haven't been sent
const SENT = (l) => `coalesce(${id(l.column)}, '') not in ('', ${words(l.open)})`;
const mineOrOrganiserSql = (l) => `${MINE} or ${l?.hide ? `(${IS_ORGANISER} and ${SENT(l)})` : IS_ORGANISER}`;
const theirRow = (f) => `exists (select 1 from public.${id(f.table)} p where p.${id(HIDDEN.id)} = ${id(f.column)})`;
const LOCK = 'waypoints_lock';
const CHECKER = `-- Lets App Builder check that the rules are still in place. It shows the rules, never any rows.
create or replace function public.waypoints_rules(table_name text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'locked', c.relrowsecurity,
    'signed_out', has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate'),
    'columns', (select coalesce(jsonb_agg(a.attname order by a.attnum), '[]') from pg_catalog.pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped),
    'can_change', (select coalesce(jsonb_agg(a.attname order by a.attnum), '[]') from pg_catalog.pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped and has_column_privilege('authenticated', c.oid, a.attnum, 'update')),
    'lock', (select jsonb_build_object('on', g.tgenabled, 'does', pg_catalog.pg_get_triggerdef(g.oid), 'says', f.prosrc)
             from pg_catalog.pg_trigger g join pg_catalog.pg_proc f on f.oid = g.tgfoid where g.tgrelid = c.oid and g.tgname = '${LOCK}'),
    'rules', (select coalesce(jsonb_agg(jsonb_build_object('for', p.cmd, 'to', p.roles, 'using', p.qual, 'check', p.with_check) order by p.cmd), '[]')
              from pg_catalog.pg_policies p where p.schemaname = 'public' and p.tablename = c.relname))
  from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname = table_name
$$;
revoke all on function public.waypoints_rules(text) from public;
grant execute on function public.waypoints_rules(text) to anon, authenticated;
notify pgrst, 'reload schema';`;

// ---------- locking ----------
// With an organiser: a person changes a row only until they send it, and only an organiser decides (plans/roles-plan.md, step 2).
//   lock = { column: 'status', open: 'Draft', sent: 'Submitted', only: ['decision'], back: true, all: false, remove: false }
//     column  its name in Supabase, for the field that says where a row is up to. A blank counts as `open`
//     only    the columns only an organiser fills in
//     back    can people take a sent row back, until an organiser changes its status?
//     all     can an organiser change everything in someone's row, or only the column and `only`?
//     remove  can an organiser remove other people's rows? Sent or not: they could send one back and then remove it
//     hide    an organiser can't see a row until it's sent. It's the word they send one back with, such as 'Sent back': changing
//             it to `open` would hide it from them halfway through. Its owner changes that to `open`, and it's private again.
//             Left out: they see every row
// Always in this order, so two can be compared
export const lockOf = (l) => (l ? { column: l.column, open: l.open, sent: l.sent, only: [...l.only], back: !!l.back, all: !!l.all, remove: !!l.remove, ...(l.hide ? { hide: l.hide } : {}) } : null);
const same = (a, b) => JSON.stringify(lockOf(a)) === JSON.stringify(lockOf(b));
// no $ or line breaks: the words go inside the setup text
const WORD = (w) => typeof w === 'string' && w === w.trim() && w.length <= 60 && /^[^$\p{Cc}]+$/u.test(w);
// What's wrong with the settings, in the maker's words, or ''
export function lockProblem(l) {
  if (!l.column) return 'Choose the field that says where a row is up to. It has to be a text field.';
  if (!WORD(l.open) || !WORD(l.sent)) return 'Type both words, such as Draft and Submitted. Each can be up to 60 letters, with no $.';
  if (l.hide !== undefined && !WORD(l.hide)) return 'Type the word an organiser sends a row back with, such as Sent back. It can be up to 60 letters, with no $.';
  return l.open === l.sent ? 'The two words need to be different.' : [l.open, l.sent].includes(l.hide) ? 'The word for sending a row back needs to be different from the other two.' : '';
}
// People wrote their drafts knowing an organiser couldn't see them. Would these settings show them after all?
export const showsDrafts = (was, lock) => !!was?.hide && (!lock?.hide || lock.column !== was.column || lock.open !== was.open);
const soundLock = (l) => !!l && typeof l === 'object' && Array.isArray(l.only) && [l.column, ...l.only].every((c) => typeof c === 'string' && COLUMN.test(c)) && !l.only.includes(l.column) && !lockProblem(l);
// Why Supabase refused a change. The trigger answers with the name, and the person reads the words
const REFUSED = {
  waypoints_moved: () => 'This belongs to another row already, so it can’t be moved.',
  waypoints_log: () => 'Rows here can’t be changed or removed once they’re added.',
  waypoints_nowhere: () => 'This has to belong to a row that’s been saved.',
  waypoints_sent: (l) => `This has been sent, so it can’t be changed.${l.back ? ' Take it back first.' : ''}`,
  waypoints_taken: () => 'An organiser has this now, so it can’t be changed.',
  waypoints_back: (l) => `This was sent back. Change it to ${l.open} first, then it can be changed.`,
  waypoints_hidden: (l) => `An organiser can’t see ${l.open} rows here. To send this back, change it to ${l.hide}.`,
  waypoints_decide: () => 'Only an organiser can do that.',
  waypoints_own: () => 'An organiser can’t do that to their own row. Another organiser has to.',
  waypoints_theirs: () => 'Only the person who sent it can change that.',
  waypoints_keep: () => 'An organiser can’t remove other people’s rows here.',
};
export const lockSays = (detail, lock) => (Object.hasOwn(REFUSED, detail) ? REFUSED[detail](lock || {}) : '');
const refuse = (why) => `raise exception '${why}' using errcode = '42501'`;
const listOf = (names) => `array[${names.map(words).join(', ')}]::text[]`;
// One question for each change. It has to be a trigger: a rule can't compare a row before and after
const lockBody = (l) => `
declare
  me uuid := (select auth.uid());
  organiser boolean := ${IS_ORGANISER};
  before_it jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) else '{}' end;
  after_it jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) else '{}' end;
  was text := coalesce(before_it ->> ${words(l.column)}, '');
  becomes text := coalesce(after_it ->> ${words(l.column)}, '');
  field text;
begin
  -- Count the changes, so nobody saves over one they haven't seen.
  if tg_op = 'INSERT' then new.${VERSION} := 1; elsif tg_op = 'UPDATE' then new.${VERSION} := old.${VERSION} + 1; end if;

  -- You, here in Supabase: nobody is signed in to the app, so nothing is refused.
  if me is null then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  -- An organiser, with someone else's row.
  if organiser and tg_op <> 'INSERT' and old.${HIDDEN.owner} <> me then
    ${l.remove ? "if tg_op = 'DELETE' then return old; end if;" : `if tg_op = 'DELETE' then ${refuse('waypoints_keep')}; end if;`}${l.all ? '' : `
    if before_it - ${listOf([l.column, ...l.only])} <> after_it - ${listOf([l.column, ...l.only])} then ${refuse('waypoints_theirs')}; end if;`}${l.hide ? `
    if becomes in ('', ${words(l.open)}) then ${refuse('waypoints_hidden')}; end if;` : ''}
    return new;
  end if;

  -- Anyone, with their own row: is it still theirs to change?
  if tg_op <> 'INSERT' and was not in ('', ${words(l.open)})${l.back ? ` and not (tg_op = 'UPDATE' and was = ${words(l.sent)} and becomes in ('', ${words(l.open)}))` : ''}${l.hide ? ` and not (tg_op = 'UPDATE' and was = ${words(l.hide)} and becomes in ('', ${words(l.open)}))` : ''} then
    if was = ${words(l.sent)} then ${refuse('waypoints_sent')}; end if;${backCheck(l, 'was')}
    ${refuse('waypoints_taken')};
  end if;
  if tg_op = 'DELETE' then return old; end if;

  -- They can send it, and nothing more. These are for an organiser.
  if becomes not in ('', ${words(l.open)}, ${words(l.sent)}) then
    if organiser then ${refuse('waypoints_own')}; end if;
    ${refuse('waypoints_decide')};
  end if;
${onlyCheck(l.only)}
  return new;
end
`;
const backCheck = (l, state) => (l.hide ? `\n    if ${state} = ${words(l.hide)} then ${refuse('waypoints_back')}; end if;` : '');
// Does a person fill in a field that's the organiser's? A new row may come with a blank, a 0 or an empty list there
const onlyCheck = (only) => `  foreach field in array ${listOf(only)} loop
    if coalesce(after_it ->> field, '') is distinct from coalesce(before_it ->> field, '') and not (tg_op = 'INSERT' and after_it ->> field in ('0', '[]')) then
      if organiser then ${refuse('waypoints_own')}; end if;
      ${refuse('waypoints_decide')};
    end if;
  end loop;`;
const locker = (name) => `public.${id(`${name}_row_lock`)}`;
const triggerSql = (name, body) => `alter table public.${id(name)} add column if not exists ${VERSION} integer not null default 1;
create or replace function ${locker(name)}() returns trigger language plpgsql set search_path = '' as $lock$${body}$lock$;
revoke all on function ${locker(name)}() from public, anon, authenticated;
drop trigger if exists ${LOCK} on public.${id(name)};
create trigger ${LOCK} before insert or update or delete on public.${id(name)} for each row execute function ${locker(name)}();
`;
const lockPart = (name, lock) => ({ title: 'Lock rows once they’re sent', says: `Before each change, Supabase looks at ${lock.column}. While it says ${lock.open}, or nothing, people can change their row. ${lock.back ? `After ${lock.sent}, they can only take it back.` : `After ${lock.sent}, they can’t.`}${lock.hide ? ` An organiser sends one back with ${lock.hide}, and its owner changes that to ${lock.open}.` : ''} Anything else is for an organiser to set${lock.only.length ? `, and so is ${list(lock.only)}` : ''}. It also counts each row’s changes, so an organiser can’t approve something that changed after they opened it.`, sql: `-- Rows can't be changed once they're sent.
${triggerSql(name, lockBody(lock))}` });
const organiserRules = (t, lock) => `create policy "change own or organiser" on ${t} for update to authenticated using (${mineOrOrganiserSql(lock)}) with check (${mineOrOrganiserSql(lock)});
create policy "delete own or organiser" on ${t} for delete to authenticated using (${mineOrOrganiserSql(lock)});`;
const readRule = (t, lock) => `create policy "read own or organiser" on ${t} for select to authenticated using (${mineOrOrganiserSql(lock)});`;
const hidePart = (name, lock) => { const t = `public.${id(name)}`; return { title: 'Hide rows until they’re sent', says: `Three rules are swapped. An organiser’s part now also asks whether ${lock.column} says something other than ${lock.open}. So they can’t see a row before it’s sent, or while its owner has taken it back.`, sql: `-- An organiser sees a row only once it's sent.
${['read', 'change', 'delete'].map((w) => `drop policy if exists "${w} own or organiser" on ${t};`).join('\n')}
${readRule(t, lock)}
${organiserRules(t, lock)}
` }; };
const unlockPart = (name) => ({ title: 'Stop locking rows', says: 'People can change their own rows at any time again, even ones they’ve sent. An organiser can change and remove any row.', sql: `-- Rows can be changed at any time again.
drop trigger if exists ${LOCK} on public.${id(name)};
drop function if exists ${locker(name)}();
` });

// ---------- pictures ----------
// A picture field holds photo:<row's id>/<file>. The file is in a private bucket of Supabase's Storage, one for each table, and its
// rules ask the table's: whoever can see the row can get its pictures (plans/photos-plan.md). The row's column is locked like
// any other, a file can't be written over, and one that a row still says can't be deleted. So a locked row's picture stays put.
export const PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
export const MOST_PHOTO = 5_000_000; // bytes in one file
export const photoBucket = (name) => `${name}_photos`;
const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}', PHOTO = new RegExp(`^photo:((${UUID})/${UUID}\\.(?:jpg|png|webp|gif))$`);
export const photoValue = (path) => 'photo:' + path;
export const photoPath = (value, row) => { const m = PHOTO.exec(value ?? ''); return m && m[2] === row ? m[1] : ''; }; // another row's file isn't this row's to show
const pictureFields = (table) => typedFields(table.table.fields).filter((f) => f.type === 'picture').map((f) => f.name);
// The columns that hold pictures, once everything here is in Supabase. A column stays one, so a check needs only these
export function photoColumns(table, columns = { ...table.source?.columns, ...newColumns(table) }, had = table.source?.photos || []) {
  return [...new Set([...had, ...pictureFields(table).map((f) => columns[f] ?? f)])];
}
// Picture fields whose rules aren't in Supabase yet: the field used to be another kind
export const unsetPhotos = (table) => pictureFields(table).filter((f) => table.source?.columns?.[f] && !table.source.photos?.includes(table.source.columns[f]));
// Everything this app has for the table that Supabase doesn't yet, by the field's name
export const missingFields = (table) => [...Object.keys(newColumns(table)), ...unsetPhotos(table)];
const photoRule = (name, what) => id(`${name} photos: ${what}`), usedName = (name) => `public.${id(`${name}_photo_used`)}`;
const FILE_MINE = '(select auth.uid())::text = owner_id';
// Besides whoever can see its row, who can get a file, and tidy it away once no row says it? The one who added it, and:
// Where rows are private until they're sent (lock.hide), an organiser gets only what they can see the row of
const fileOf = (share, lock) => (['organiser', 'linked'].includes(share) && !lock?.hide ? `(${FILE_MINE} or ${IS_ORGANISER})` : FILE_MINE);
const usedBody = (name, columns) => ` select exists (select 1 from public.${id(name)} r where r.${id(HIDDEN.id)}::text = split_part(file, '/', 1) and 'photo:' || file in (${columns.map((c) => `r.${id(c)}`).join(', ')})) `;
const PHOTO_CHECKER = `create or replace function public.waypoints_photo_rules(table_name text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'bucket', (select jsonb_build_object('open', b.public) from storage.buckets b where b.id = table_name || '_photos'),
    'locked', (select c.relrowsecurity from pg_catalog.pg_class c where c.oid = 'storage.objects'::regclass),
    'used', (select jsonb_build_object('all', f.prosecdef, 'does', f.prosrc) from pg_catalog.pg_proc f where f.pronamespace = 'public'::regnamespace and f.proname = table_name || '_photo_used'),
    'rules', (select coalesce(jsonb_agg(jsonb_build_object('name', p.policyname, 'for', p.cmd, 'to', p.roles, 'using', p.qual, 'check', p.with_check)), '[]')
              from pg_catalog.pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and starts_with(p.policyname, table_name || ' photos: ')),
    'others', (select coalesce(jsonb_agg(p.policyname), '[]') from pg_catalog.pg_policies p
               where p.schemaname = 'storage' and p.tablename = 'objects' and p.permissive = 'PERMISSIVE' and not starts_with(p.policyname, table_name || ' photos: ')
                 and exists (select 1 from unnest(array[p.qual, p.with_check]) x where x is not null
                             and (x !~ '^\\((\\(bucket_id = ''[^'']+''::text\\) AND .*|bucket_id = ''[^'']+''::text)\\)$' or x like '%(bucket_id = ''' || table_name || '_photos''::text)%'))))
$$;
revoke all on function public.waypoints_photo_rules(text) from public;
grant execute on function public.waypoints_photo_rules(text) to anon, authenticated;
`;
// lock: for a linked table, the other table's
const photoPart = (name, share, columns, lock) => {
  const bucket = words(photoBucket(name)), objects = 'storage.objects', inIt = `bucket_id = ${bucket}`, who = fileOf(share, lock);
  return { title: `Keep the pictures in ${list(columns)}`, says: `Pictures are files, so they go in Supabase’s Storage, in a private folder of their own called ${photoBucket(name)}. Whoever can see a row can see its pictures, and nobody else. A picture can’t be swapped for another behind a row’s back, and one that a row still uses can’t be deleted. If you delete a person or a table in Supabase, delete their pictures in Storage too: Supabase doesn’t do that for you.`, sql: `-- The pictures are files in Supabase's Storage. They go by the rules on ${name}.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (${bucket}, ${bucket}, false, ${MOST_PHOTO}, array[${Object.keys(PHOTO_TYPES).map(words).join(', ')}])
on conflict (id) do nothing;
-- Does a row still use this picture? It looks at every row, and answers only yes or no.
create or replace function ${usedName(name)}(file text) returns boolean language sql stable security definer set search_path = '' as $$${usedBody(name, columns)}$$;
revoke all on function ${usedName(name)}(text) from public, anon;
grant execute on function ${usedName(name)}(text) to authenticated;
${['read', 'add', 'delete'].map((w) => `drop policy if exists ${photoRule(name, w)} on ${objects};`).join('\n')}
create policy ${photoRule(name, 'read')} on ${objects} for select to authenticated using (${inIt}${share === 'all' ? '' : ` and (${who} or exists (select 1 from public.${id(name)} r where r.${id(HIDDEN.id)}::text = split_part(objects.name, '/', 1)))`});
create policy ${photoRule(name, 'add')} on ${objects} for insert to authenticated with check (${inIt} and ${FILE_MINE});
create policy ${photoRule(name, 'delete')} on ${objects} for delete to authenticated using (${inIt}${share === 'all' ? '' : ` and ${who}`} and not ${usedName(name)}(objects.name));
-- Lets App Builder check the rules on the pictures. It never shows a picture.
${PHOTO_CHECKER}` };
};
// What waypoints_photo_rules answers with -> '' when it's what photoPart wrote, or what's wrong
export function photosProblem(answer, name, share, columns, lock = null) {
  if (!answer?.rules) return `${name} isn’t set up for pictures yet. Run the setup text for it.`;
  if (!answer.bucket) return `The folder for the pictures in ${name} isn’t there. Run the setup text for it again.`;
  if (answer.bucket.open) return `Anyone on the internet can see the pictures in ${name}. In Supabase, open Storage, then ${photoBucket(name)}, and make it private.`;
  if (answer.others?.length) return `Another rule in Supabase’s Storage may let people see or change the pictures in ${name}: ${list(answer.others)}. In Supabase, open Storage, then Policies, and make it name one bucket.`;
  // the rules above, the way Postgres says them back
  const at = `(bucket_id = '${photoBucket(name)}'::text)`, me = '(SELECT auth.uid() AS uid)', own = `((${me})::text = owner_id)`, all = share === 'all';
  const boss = ['organiser', 'linked'].includes(share) && !lock?.hide ? ` OR (EXISTS (SELECT 1 FROM public.${ORGANISERS} o WHERE (o.person = ${me})))` : '', row = `(EXISTS (SELECT 1 FROM public.${name} r WHERE ((r.${HIDDEN.id})::text = split_part(objects.name, '/'::text, 1))))`;
  const want = { SELECT: all ? at : `(${at} AND (${own}${boss} OR ${row}))`, INSERT: `(${at} AND ${own})`, DELETE: `(${at} AND ${all ? '' : `${boss ? `(${own}${boss})` : own} AND `}(NOT public.${name}_photo_used(name)))` };
  const right = answer.locked && answer.used?.all && answer.used.does.trim() === usedBody(name, columns).trim() && answer.rules.length === 3 && new Set(answer.rules.map((r) => r.for)).size === 3
    && answer.rules.every((r) => String(r.to) === 'authenticated' && plain(r.for === 'INSERT' ? r.check : r.using) === want[r.for]);
  return right ? '' : `The rules on the pictures in ${name} aren’t the ones App Builder wrote for this table. Run the setup text for them again.`;
}

// ---------- rows that belong to a row ----------
// A table whose rows each belong to a row in a table with an organiser: an order's lines, or notes about it (plans/roles-plan.md, step 3).
//   follow = { table: 'orders', key: 'number', column: 'order', only: ['checked'], log: false }
//     table   the other table's name in Supabase
//     column  the column here that says which of its rows this belongs to. In Supabase that's the other row's own id
//     key     the column there that the app matches it with. Two people may both have a number 1, so Supabase never uses it
//     only    the columns here that only an organiser fills in
//     log     people and organisers add rows at any time, and nobody changes or removes one
// Reading, and who's let in at all, comes from the other table's rules. The lock is that table's too
export const followOf = (f) => (f ? { table: f.table, key: f.key, column: f.column, only: f.log ? [] : [...f.only], log: !!f.log } : null);
const soundFollow = (f) => !!f && typeof f === 'object' && !tableNameProblem(f.table) && Array.isArray(f.only) && [f.key, f.column, ...f.only].every((c) => typeof c === 'string' && COLUMN.test(c)) && !f.only.includes(f.column);
const followBody = (f, l) => `
declare
  me uuid := (select auth.uid());
  organiser boolean := ${IS_ORGANISER};
  before_it jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) else '{}' end;
  after_it jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) else '{}' end;
  whose uuid;
  status text;
  field text;
begin
  -- Count the changes, so nobody saves over one they haven't seen.
  if tg_op = 'INSERT' then new.${VERSION} := 1; elsif tg_op = 'UPDATE' then new.${VERSION} := old.${VERSION} + 1; end if;

  -- You, here in Supabase: nobody is signed in to the app, so nothing is refused.
  if me is null then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  -- The row it belongs to. It's held still until this is saved, so it can't be sent halfway through.
  if tg_op = 'UPDATE' and before_it ->> ${words(f.column)} <> after_it ->> ${words(f.column)} then ${refuse('waypoints_moved')}; end if;
  select p.${HIDDEN.owner}, ${l ? `coalesce(to_jsonb(p) ->> ${words(l.column)}, '')` : "''"} into whose, status from public.${id(f.table)} p
    where p.${HIDDEN.id} = (coalesce(after_it ->> ${words(f.column)}, before_it ->> ${words(f.column)}))::uuid for share;
  if not found then
    if tg_op = 'DELETE' then return old; end if; -- that row is being removed, and this goes with it
    ${refuse('waypoints_nowhere')};
  end if;
${f.log ? `
  -- Rows are added at any time, and then they stay as they are.
  if tg_op <> 'INSERT' then ${refuse('waypoints_log')}; end if;
  return new;
end
` : `
  -- An organiser, with what belongs to someone else.
  if organiser and whose <> me then${l && !l.all ? `
    if tg_op = 'INSERT' or (tg_op = 'UPDATE' and before_it - ${listOf([VERSION, ...f.only])} <> after_it - ${listOf([VERSION, ...f.only])}) then ${refuse('waypoints_theirs')}; end if;` : ''}${l && !l.remove ? `
    if tg_op = 'DELETE' then ${refuse('waypoints_keep')}; end if;` : ''}
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
${l ? `
  -- Anyone, with their own: has it been sent?
  if status not in ('', ${words(l.open)}) then
    if status = ${words(l.sent)} then ${refuse('waypoints_sent')}; end if;${backCheck(l, 'status')}
    ${refuse('waypoints_taken')};
  end if;` : ''}
  if tg_op = 'DELETE' then return old; end if;

  -- These are for an organiser to fill in.
${onlyCheck(f.only)}
  return new;
end
`}`;
// name, follow: the linked table. lock: the other table's, or null
const followPart = (name, follow, lock) => ({ title: `Go by the rules on ${follow.table}`, says: `Before each change, Supabase looks at the row in ${follow.table} that this one belongs to. ${follow.log ? 'Whoever can see that row can add to it at any time. Nobody can change or remove what’s been added.' : `${lock ? `While its ${lock.column} says ${lock.open}, or nothing, its owner can add, change and remove rows here. After that they can’t.` : 'Its owner can add, change and remove rows here, and so can an organiser.'}${follow.only.length ? ` Only an organiser can fill in ${list(follow.only)}.` : ''}`}`, sql: `-- Rows here go by the row they belong to in ${follow.table}.
${triggerSql(name, followBody(follow, lock))}` });
export const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '');
const sameTrigger = (there, body) => {
  const text = (s) => String(s ?? '').replace(/\r/g, '').trim();
  return !!there && ['O', 'A'].includes(there.on) && / BEFORE INSERT OR DELETE OR UPDATE ON \S+ FOR EACH ROW EXECUTE FUNCTION \S+\(\)$/.test(there.does) && text(there.says) === text(body);
};
// Is the lock in Supabase the one these settings make? answer.lock: null when there isn't one, undefined from before there could be
function lockedProblem(there, name, lock, follow = null) {
  if (follow) return sameTrigger(there, followBody(follow, lock)) ? '' : `${name} doesn’t go by the rules on ${follow.table} the way this table is set to. Run the setup text for it again.`;
  if (!lock) return there ? `${name} in Supabase locks rows once they’re sent, and this table isn’t set to. Tick “Lock rows once they’re sent”, or run the text that stops it.` : '';
  if (!there) return `${name} doesn’t lock rows yet. Run the setup text for it.`;
  return sameTrigger(there, lockBody(lock)) ? ''
    : `${name} doesn’t lock rows the way this table is set to. Run the setup text for it again.`;
}

const WHO = {
  '': 'each person who signs in sees and changes only their own rows.',
  own: 'everyone who signs in sees every row, and changes only their own.',
  all: 'everyone who signs in sees every row, and can change any of them.',
  organiser: 'each person who signs in sees and changes only their own rows. An organiser sees and changes everyone’s.',
  linked: 'each row belongs to a row in another table, and goes by its rules.',
};
const RULES_SAY = {
  '': 'Each one asks the same question: is the person signed in, auth.uid(), the owner of this row?',
  own: 'Reading says true: anyone who has signed in sees every row. The other three ask a question: is the person signed in, auth.uid(), the owner of this row?',
  all: 'Reading, changing and deleting say true: anyone who has signed in can do them to any row. Adding still asks whether the row is in your own name, auth.uid().',
  organiser: 'Reading, changing and deleting ask: is the person signed in, auth.uid(), the owner of this row, or on the list of organisers? Adding asks only whether the row is in your own name.',
  linked: 'Each one asks: can this person see the row this belongs to? The rules on that table decide. Adding also asks whether the row is in your own name.',
};
// Policies are named for who they let in: "change own", "change all"
const editRules = (t, share, follow, lock) => (share === 'linked'
  ? `create policy "change with its row" on ${t} for update to authenticated using (${theirRow(follow)}) with check (${theirRow(follow)});
create policy "delete with its row" on ${t} for delete to authenticated using (${theirRow(follow)});`
  : share === 'organiser'
  ? organiserRules(t, lock)
  : share === 'all'
  ? `create policy "change all" on ${t} for update to authenticated using (true) with check (true);
create policy "delete all" on ${t} for delete to authenticated using (true);`
  : `create policy "change own" on ${t} for update to authenticated using (${MINE}) with check (${MINE});
create policy "delete own" on ${t} for delete to authenticated using (${MINE});`);
const othersToo = (share) => share === 'all' || share === 'organiser' || share === 'linked';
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
// follow: for a linked table. lock is then the other table's
export function setupParts(table, name, share = '', lock = null, follow = null) {
  const t = `public.${id(name)}`, fields = typedFields(table.table.fields).map((f) => f.name);
  return [
    { title: 'Start', says: 'It all happens together, or not at all. If you already have a table with this name, it stops and changes nothing.', sql: `-- ${name}: ${share === 'organiser' && lock?.hide ? 'each person who signs in sees and changes only their own rows. An organiser sees everyone’s once they’re sent.' : WHO[share]}
-- Made by App Builder. Paste all of this into Supabase's SQL Editor and press Run.
-- If a table called ${name} is already there, it stops without changing it.
begin;
` },
    ...(share === 'organiser' ? [{ title: 'Make the list of organisers', says: 'It starts empty, and only you can change it, here in Supabase. People who sign in can find out whether they’re on it, but not who else is, and they can’t add themselves.', sql: LIST }] : []),
    { title: 'Make the table', says: 'Your fields, and three that App Builder hides: an id, who owns the row, and when it was added. Supabase fills in the owner from who is signed in. If you delete a person, their rows go too.' + (follow ? ` ${follow.column} keeps the id of the row in ${follow.table} it belongs to, and if that row is removed, so is this one.` : ''), sql: `create table ${t} (
  ${id(HIDDEN.id)} uuid primary key default gen_random_uuid(),
  ${id(HIDDEN.owner)} uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ${id(HIDDEN.added)} timestamptz not null default clock_timestamp(),
  ${typedFields(table.table.fields).map((f) => columnLine(f, f.name, follow)).join(',\n  ')}
);
create index on ${t} (${id(HIDDEN.owner)}, ${id(HIDDEN.added)});${follow ? `\ncreate index on ${t} (${id(follow.column)});` : ''}
` },
    { title: 'Lock it', says: `Row level security means Supabase checks every row against the rules below. The second line takes everyone’s access away. The third lets people who have signed in ask, and the rules decide what they get.${othersToo(share) ? ' The last one names only your fields, so nobody can change who a row belongs to.' : ''}`, sql: `-- Nobody can use the table, then people who sign in can.
alter table ${t} enable row level security;
revoke all on ${t} from public, anon, authenticated;
${othersToo(share) ? `grant select, insert, delete on ${t} to authenticated;
${mayChange(t, fields)}` : `grant select, insert, update, delete on ${t} to authenticated;`}
` },
    { title: 'Four rules: read, add, change, delete', says: `${RULES_SAY[share]}${share === 'organiser' && lock?.hide ? ` An organiser’s part also asks whether ${lock.column} says something other than ${lock.open}, so they can’t see a row before it’s sent.` : ''}${share === 'organiser' && !lock ? ' People can still change their own rows after an organiser has seen them.' : ''} Supabase checks this itself, so it still holds if someone skips your app and writes to your project directly.`, sql: `-- The rules: ${{ '': 'only rows you own', organiser: 'only rows you own, unless you’re an organiser', linked: 'only rows that belong to one you can see' }[share] ?? 'every row can be read by anyone who has signed in'}.
${share === 'organiser' ? readRule(t, lock) : `create policy "read ${{ '': 'own', linked: 'with its row' }[share] ?? 'all'}" on ${t} for select to authenticated using (${share === '' ? MINE : follow ? theirRow(follow) : 'true'});`}
create policy "add own" on ${t} for insert to authenticated with check (${MINE}${follow ? ` and ${theirRow(follow)}` : ''});
${editRules(t, share, follow, lock)}
` },
    ...(follow ? [followPart(name, follow, lock)] : lock ? [lockPart(name, lock)] : []),
    ...(pictureFields(table).length ? [photoPart(name, share, pictureFields(table), lock)] : []),
    { title: 'Let App Builder check the rules', says: 'This is what Check it uses. It can show the rules on a table, but never a row. Then everything above is saved.', sql: `${CHECKER}

commit;
` },
  ];
}
export const setupText = (table, name, share, lock, follow) => setupParts(table, name, share, lock, follow).map((p) => p.sql).join('\n');
// What a table that's in Supabase already still needs: new fields, or the other kind of sharing. Any other change
// (sameKind) is a new table, because people saved their rows thinking nobody else would see them
// lock: the settings it should have now, or null for none. again: what's in Supabase doesn't match them, so write that part anyway
// follow: the settings a linked table should have now (lock is then the other table's). linked: the tables that go with this one, which follow its lock
export function changeParts(table, share = shareOf(table), lock = table.source.lock ?? null, again = false, { follow = table.source.follow ?? null, linked = [], photos: rewrite = false } = {}) {
  const t = `public.${id(table.source.table)}`, columns = newColumns(table), was = shareOf(table), out = [];
  if (!sameKind(share, was)) throw new Error('Only the two shared kinds can change into each other');
  if (share === 'organiser' && showsDrafts(table.source.lock, lock)) throw new Error('Drafts that were private stay private');
  if (Object.keys(columns).length) out.push({ title: 'Add the new fields', says: 'The rows already there stay as they are, and the rules on the table cover the new fields too.', sql: `-- Adds the new fields to ${table.source.table}. The rows already there stay as they are.
${typedFields(table.table.fields).filter((f) => f.name in columns).map((f) => `alter table ${t} add column if not exists ${columnLine(f, columns[f.name])};`).join('\n')}
${othersToo(was) && share === was ? mayChange(t, Object.values(columns)) + '\n' : ''}` });
  if (share !== was) out.push({ title: 'Change who can edit', says: `${share === 'all' ? 'Two rules are swapped, so anyone who signs in can change and remove any row. The last line names only your fields, so nobody can change who a row belongs to.' : 'Two rules are swapped, so people can change and remove only the rows they added.'} The rows stay as they are.`, sql: `-- ${table.source.table}: ${WHO[share]}
${['change own', 'change all', 'delete own', 'delete all'].map((p) => `drop policy if exists "${p}" on ${t};`).join('\n')}
${editRules(t, share)}
revoke update on ${t} from authenticated;
${share === 'all' ? mayChange(t, Object.values({ ...table.source.columns, ...columns })) : `grant update on ${t} to authenticated;`}
` });
  if (follow) { if (again || JSON.stringify(followOf(follow)) !== JSON.stringify(followOf(table.source.follow))) out.push(followPart(table.source.table, follow, lock)); } else if (again || (lock ? !same(lock, table.source.lock) : table.source.lock)) {
    if (lock?.hide && (again || !table.source.lock?.hide)) out.push(hidePart(table.source.table, lock));
    out.push(lock ? lockPart(table.source.table, lock) : unlockPart(table.source.table), ...linked.map((v) => followPart(v.source.table, v.source.follow, lock)));
  }
  const pictures = photoColumns(table); // their rules name the columns, and who may see every row
  const hiding = share === 'organiser' && lock?.hide && (again || !table.source.lock?.hide); // the pictures' rules let organisers in until now
  if (pictures.length && (rewrite || hiding || share !== was || pictures.length !== (table.source.photos || []).length)) out.push(photoPart(table.source.table, share, pictures, lock));
  if (hiding) for (const v of linked) if (v.source.photos?.length) out.push(photoPart(v.source.table, 'linked', v.source.photos, lock));
  if (!out.length) return [];
  out[0].sql = 'begin;\n' + out[0].sql;
  out.push({ title: 'Let App Builder check the rules', says: 'This is what Check it uses. It can show the rules on a table, but never a row. Then everything above is saved.', sql: `${CHECKER}
commit;
` });
  return out;
}
export const changeText = (table, share, lock, again, more) => changeParts(table, share, lock, again, more).map((p) => p.sql).join('\n');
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
const OPEN = { '': [], own: ['SELECT'], all: ['SELECT', 'UPDATE', 'DELETE'], organiser: [], linked: [] };
const isMe = (column) => (x) => new RegExp(`^\\(+\\s*SELECT auth\\.uid\\(\\) AS uid\\) = ${column}\\)$`).test(x || '');
const mine = isMe(HIDDEN.owner), myself = isMe('person');
// Postgres gives a rule back in its own words: the same question, with its own brackets and line breaks
const plain = (x) => String(x || '').replace(/"/g, '').replace(/\s+/g, ' ').replace(/\( /g, '(');
const mineOrOrganiser = (x, lock) => {
  const listed = `(EXISTS (SELECT 1 FROM public.${ORGANISERS} o WHERE (o.person = (SELECT auth.uid() AS uid))))`;
  return plain(x) === plain(`(((SELECT auth.uid() AS uid) = ${HIDDEN.owner}) OR ${lock?.hide ? `(${listed} AND (COALESCE(${lock.column}, ''::text) <> ALL (ARRAY[''::text, ${words(lock.open)}::text])))` : listed})`);
};
// follow: which table and column a linked table should go by. Without it, any
const withItsRow = (x, follow, adding) => {
  const m = /^\(EXISTS \(SELECT 1 FROM public\.(\w+) p WHERE \(p\._row_id = \w+\.(\w+)\)\)\)$/.exec(adding ? plain(x).replace(/^\(\(\(SELECT auth\.uid\(\) AS uid\) = _row_owner\) AND (.*)\)$/, '$1') : plain(x));
  return !!m && (!adding || plain(x).startsWith('(((SELECT auth.uid()')) && (!follow || (m[1] === follow.table && m[2] === follow.column));
};
// photos: { columns, answer }, for a table with pictures. answer: what waypoints_photo_rules says
// organisers: what waypoints_rules says about the list of organisers, for a table that has them
export function rulesProblem(answer, name, columns = [], share = '', organisers = null, lock = null, follow = null, photos = null) {
  if (!answer) return `There’s no table called ${name} in that project yet. Run the setup text first. If you’ve just run it, wait a few seconds and check again.`;
  if (!answer.locked) return `The rules on ${name} are switched off, so everyone who signs in can see and change every row. In Supabase, turn on Row Level Security for it.`;
  if (answer.signed_out) return `People who haven’t signed in can use ${name}.`;
  const rules = Array.isArray(answer.rules) ? answer.rules : [];
  const are = (kind, l = lock) => rules.length === 4 && new Set(rules.map((r) => r.for)).size === 4
    && rules.every((r) => WANT[r.for]?.every((side) => (kind === 'linked' ? withItsRow(r[side], follow, r.for === 'INSERT') : kind === 'organiser' && r.for !== 'INSERT' ? mineOrOrganiser(r[side], l) : OPEN[kind].includes(r.for) ? r[side] === 'true' : mine(r[side]))) && String(r.to) === 'authenticated');
  if (!are(share)) {
    if (share === 'organiser' && lock?.hide && are(share, null)) return `${name} doesn’t hide rows from an organiser until they’re sent. Run the setup text for it.`;
    const other = Object.keys(SHARES).find((kind) => are(kind));
    return other !== undefined ? `The rules on ${name} are for “${SHARES[other].label}”, and this table is set to “${SHARES[share].label}”.${isOpen(other) && !isOpen(share) ? ' People can see each other’s rows.' : ''}`
      : `The rules on ${name} aren’t the ones App Builder wrote. They may let people ${isOpen(share) ? 'change rows they shouldn’t' : 'see each other’s rows'}.`;
  }
  const gone = [...Object.values(HIDDEN), ...columns].filter((c) => !(answer.columns || []).includes(c));
  return gone.length ? `${name} in Supabase doesn’t have ${gone.join(' or ')}. Run the setup text for ${gone.length === 1 ? 'it' : 'them'}.` : (othersToo(share) && grantProblem(answer, name, columns)) || (['organiser', 'linked'].includes(share) ? listProblem(organisers) || lockedProblem(answer.lock, name, lock, follow) : '')
    || (photos?.columns?.length ? photosProblem(photos.answer, name, share, photos.columns, lock) : '');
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
  if ([...Object.values(HIDDEN), VERSION].some((c) => may.includes(c))) return `People can change who a row in ${name} belongs to. Run the setup text again.`;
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
export function useSupabase(table, { name, columns = null, share = '', lock = null, follow = null }) {
  const kept = photoColumns(table, columns || Object.fromEntries(typedFields(table.table.fields).map((f) => [f.name, f.name])), table.source?.table === name ? table.source.photos : []);
  table.source = { kind: 'supabase', table: name, columns: columns || Object.fromEntries(typedFields(table.table.fields).map((f) => [f.name, f.name])) };
  if (share) table.source.share = share;
  if (lock && !follow) table.source.lock = lockOf(lock);
  if (follow) table.source.follow = followOf(follow);
  if (kept.length) table.source.photos = kept;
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
