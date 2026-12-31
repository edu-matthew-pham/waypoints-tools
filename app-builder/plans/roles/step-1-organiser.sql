-- A trial for roles-plan.md, step 1. Not approved, and never run on a real project. Made-up table.
-- requests: each person who signs in sees and changes only their own rows.
-- Made by App Builder. Paste all of this into Supabase's SQL Editor and press Run.
-- If a table called requests is already there, it stops without changing it.
begin;
create table if not exists public.waypoints_organisers (person uuid primary key references auth.users (id) on delete cascade);
alter table public.waypoints_organisers enable row level security;
revoke all on public.waypoints_organisers from public, anon, authenticated;
grant select on public.waypoints_organisers to authenticated;
create policy "read own" on public.waypoints_organisers for select to authenticated using ((select auth.uid()) = person);

create table public."requests" (
  "_row_id" uuid primary key default gen_random_uuid(),
  "_row_owner" uuid not null default auth.uid() references auth.users (id) on delete cascade,
  "_row_added" timestamptz not null default clock_timestamp(),
  "title" text check (char_length("title") <= 10000),
  "amount" double precision,
  "status" text check (char_length("status") <= 10000),
  "decision" text check (char_length("decision") <= 10000)
);
create index on public."requests" ("_row_owner", "_row_added");

-- Nobody can use the table, then people who sign in can.
alter table public."requests" enable row level security;
revoke all on public."requests" from public, anon, authenticated;
grant select, insert, delete on public."requests" to authenticated;
grant update (title,amount,status,decision) on public."requests" to authenticated;

-- The rules: only rows you own.
create policy "read own" on public."requests" for select to authenticated using ((select auth.uid()) = "_row_owner" or exists (select 1 from public.waypoints_organisers o where o.person = (select auth.uid())));
create policy "add own" on public."requests" for insert to authenticated with check ((select auth.uid()) = "_row_owner");
create policy "change own" on public."requests" for update to authenticated using ((select auth.uid()) = "_row_owner" or exists (select 1 from public.waypoints_organisers o where o.person = (select auth.uid()))) with check ((select auth.uid()) = "_row_owner" or exists (select 1 from public.waypoints_organisers o where o.person = (select auth.uid())));
create policy "delete own" on public."requests" for delete to authenticated using ((select auth.uid()) = "_row_owner" or exists (select 1 from public.waypoints_organisers o where o.person = (select auth.uid())));

-- Lets App Builder check that the rules are still in place. It shows the rules, never any rows.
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
notify pgrst, 'reload schema';

commit;

