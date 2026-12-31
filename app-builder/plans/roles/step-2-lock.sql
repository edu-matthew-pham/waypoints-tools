-- A trial for roles-plan.md, step 2. Not approved, and never run on a real project.
-- Run after step 1's setup text, for a table called requests with title, amount, status and decision fields.
-- People change their rows while status is Draft (or blank), and send one by making it Submitted.
-- They can take a sent one back, by making it Draft again, until an organiser changes its status.
-- An organiser can't remove other people's rows, sent or not: they could send one back and then remove it. A setting allows it.
-- decision is the organiser's. An organiser changes only status and decision.
create function public.requests_lock() returns trigger language plpgsql set search_path = '' as $$
declare theirs text[] := array['status', 'decision']; -- what an organiser may change in someone else's row
begin
  -- the maker, in Supabase itself: nobody is signed in. Someone who hasn't signed in never gets this far, as they have no access
  if (select auth.uid()) is null then return coalesce(new, old); end if;
  if exists (select 1 from public.waypoints_organisers o where o.person = (select auth.uid())) and (tg_op = 'INSERT' or old._row_owner <> (select auth.uid())) then
    if tg_op = 'DELETE' then raise exception 'organisers can''t remove this' using errcode = '42501'; end if; -- left out when the setting is on
    if tg_op = 'UPDATE' and (to_jsonb(new) - theirs) <> (to_jsonb(old) - theirs) then raise exception 'not the organiser''s to change' using errcode = '42501'; end if;
    return coalesce(new, old);
  end if;
  if tg_op <> 'INSERT' and coalesce(old.status, '') not in ('', 'Draft')
    and not (tg_op = 'UPDATE' and old.status = 'Submitted' and new.status = 'Draft') then raise exception 'sent' using errcode = '42501'; end if;
  if tg_op = 'DELETE' then return old; end if;
  if coalesce(new.status, '') not in ('', 'Draft', 'Submitted') then raise exception 'only an organiser can set that' using errcode = '42501'; end if;
  if new.decision is distinct from (case when tg_op = 'UPDATE' then old.decision end) then raise exception 'only an organiser can fill that in' using errcode = '42501'; end if;
  return new;
end $$;
create trigger waypoints_lock before insert or update or delete on public.requests for each row execute function public.requests_lock();
