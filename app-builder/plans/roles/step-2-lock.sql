-- A trial for roles-plan.md, step 2. Run after step 1's setup text, for a table called requests with status and decision fields. Not approved, and never run on a real project.
create function public.requests_guard() returns trigger language plpgsql set search_path='' as $$
begin
  if exists (select 1 from public.waypoints_organisers o where o.person=(select auth.uid())) then return coalesce(new,old); end if;
  if tg_op<>'INSERT' and old.status is distinct from 'Draft' then raise exception 'locked' using errcode='42501'; end if;
  if tg_op='DELETE' then return old; end if;
  if new.status is null or new.status not in ('Draft','Submitted') then raise exception 'organiser sets this status' using errcode='42501'; end if;
  if (tg_op='INSERT' and new.decision is not null) or (tg_op='UPDATE' and new.decision is distinct from old.decision) then raise exception 'organiser field' using errcode='42501'; end if;
  return new;
end $$;
create trigger guard before insert or update or delete on public.requests for each row execute function public.requests_guard();
