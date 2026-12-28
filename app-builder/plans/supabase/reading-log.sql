-- Reading log: each signed-in person sees and changes only their own rows.
-- Paste all of this into Supabase's SQL Editor and press Run. It makes one new table and changes nothing else.
-- If a table called reading_log is already there, it stops without changing it.
begin;

create table public.reading_log (
  id       uuid primary key default gen_random_uuid(),
  owner    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  added    timestamptz not null default now(),
  book     text check (char_length(book) <= 2000),
  pages    double precision,
  finished boolean
);
create index on public.reading_log (owner);

-- Nobody can use the table, then signed-in people can.
alter table public.reading_log enable row level security;
revoke all on public.reading_log from public, anon, authenticated;
grant select, insert, update, delete on public.reading_log to authenticated;

-- The rules: only rows you own.
create policy "read own"   on public.reading_log for select to authenticated using ((select auth.uid()) = owner);
create policy "add own"    on public.reading_log for insert to authenticated with check ((select auth.uid()) = owner);
create policy "change own" on public.reading_log for update to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy "delete own" on public.reading_log for delete to authenticated using ((select auth.uid()) = owner);

-- Lets the app check that these rules are still in place. It shows the rules, never any rows.
create or replace function public.waypoints_rules(table_name text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'locked', c.relrowsecurity,
    'signed_out', has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate'),
    'rules', (select coalesce(jsonb_agg(jsonb_build_object('for', p.cmd, 'to', p.roles, 'using', p.qual, 'check', p.with_check) order by p.cmd), '[]')
              from pg_catalog.pg_policies p where p.schemaname = 'public' and p.tablename = c.relname))
  from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname = table_name
$$;
revoke all on function public.waypoints_rules(text) from public;
grant execute on function public.waypoints_rules(text) to anon, authenticated;

commit;
