-- A login token stays valid for up to an hour, even after logging out. Checking that its session
-- still exists makes logging out, changing a password and removing a login take effect at once.
create function public.has_session() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.sessions
    where id = nullif(auth.jwt() ->> 'session_id', '')::uuid and user_id = auth.uid()
      and (not_after is null or not_after > now()))
$$;
revoke execute on function public.has_session() from public, anon;
grant execute on function public.has_session() to authenticated;

create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_session() and exists (select 1 from public.profiles where id = auth.uid() and is_active)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_session() and exists (select 1 from public.profiles where id = auth.uid() and is_active and role = 'admin')
$$;

alter policy read_profiles on public.profiles
  using ((id = (select auth.uid()) and (select public.has_session())) or (select public.is_active_user()));
