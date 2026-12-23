-- Admins can correct or remove custom material options. Saved quotations, products and
-- templates hold their own copy of the text, so they do not change.
grant update (value), delete on public.spec_options to authenticated;
create policy admin_edit_spec_options on public.spec_options for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_delete_spec_options on public.spec_options for delete to authenticated
  using ((select public.is_admin()));

-- Keeps the staff list correct when a login's email address is changed.
create function public.handle_changed_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
revoke execute on function public.handle_changed_email() from public, anon, authenticated;
create trigger on_auth_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function public.handle_changed_email();
