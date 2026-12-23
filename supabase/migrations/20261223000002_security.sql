-- Who can see and change what. See docs/09-security.md.

create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_active)
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_active and role = 'admin')
$$;

-- Every new login starts as an inactive employee.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 200))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.company enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.specification_templates enable row level security;
alter table public.spec_options enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_revisions enable row level security;
alter table public.quotation_sequences enable row level security;

-- Supabase grants broad access by default. Remove it, then allow only what is needed.
revoke all on all tables in schema public from anon, authenticated;
-- The same for anything added later. The last line cannot be limited to one schema.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;
grant select on
  public.profiles, public.company, public.customers, public.products,
  public.specification_templates, public.spec_options, public.quotations,
  public.quotation_revisions, public.quotation_sequences, public.quotation_list, public.customer_summary
to authenticated;
grant insert, update on public.customers, public.products, public.specification_templates to authenticated;
grant insert on public.spec_options to authenticated;
grant update on public.company to authenticated;

-- A person can always read their own profile, so the app can explain an inactive account.
create policy read_profiles on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_active_user()));

create policy read_company on public.company for select to authenticated using ((select public.is_active_user()));
create policy admin_update_company on public.company for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy read_customers on public.customers for select to authenticated using ((select public.is_active_user()));
create policy add_customers on public.customers for insert to authenticated with check ((select public.is_active_user()));
create policy edit_customers on public.customers for update to authenticated
  using ((select public.is_active_user())) with check ((select public.is_active_user()));

create policy read_products on public.products for select to authenticated using ((select public.is_active_user()));
create policy admin_add_products on public.products for insert to authenticated with check ((select public.is_admin()));
create policy admin_edit_products on public.products for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy read_templates on public.specification_templates for select to authenticated using ((select public.is_active_user()));
create policy admin_add_templates on public.specification_templates for insert to authenticated with check ((select public.is_admin()));
create policy admin_edit_templates on public.specification_templates for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy read_spec_options on public.spec_options for select to authenticated using ((select public.is_active_user()));
create policy add_spec_options on public.spec_options for insert to authenticated with check ((select public.is_active_user()));

-- Read only: changes go through the functions in the next migration.
create policy read_quotations on public.quotations for select to authenticated using ((select public.is_active_user()));
create policy read_revisions on public.quotation_revisions for select to authenticated using ((select public.is_active_user()));
create policy read_sequences on public.quotation_sequences for select to authenticated using ((select public.is_active_user()));

-- Logo, letterhead, signature and product images. Files are never changed or deleted,
-- so older quotations keep the branding they were issued with.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('assets', 'assets', false, 5242880, array['image/png', 'image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy read_assets on storage.objects for select to authenticated
  using (bucket_id = 'assets' and (select public.is_active_user()));
create policy admin_add_assets on storage.objects for insert to authenticated
  with check (bucket_id = 'assets' and (select public.is_admin()));
