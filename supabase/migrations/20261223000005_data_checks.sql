-- Protects saved data from anyone who calls the database directly instead of using the app,
-- and from damaged backups. The limits match src/domain/validation.ts.

-- True when the item is an object and each listed field is text no longer than its limit.
create function public.has_texts(item jsonb, limits jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(item) is not distinct from 'object' and not exists (
    select 1 from jsonb_each_text(limits) field
    where jsonb_typeof(item -> field.key) is distinct from 'string' or length(item ->> field.key) > field.value::integer)
$$;

-- True when the item is a list of texts.
create function public.is_text_list(item jsonb, most integer, longest integer) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(item) is distinct from 'array' or jsonb_array_length(item) > most then return false; end if;
  return not exists (select 1 from jsonb_array_elements(item) entry
    where jsonb_typeof(entry) <> 'string' or length(entry #>> '{}') > longest);
end $$;

create function public.is_valid_content(content jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare grp jsonb; item jsonb;
begin
  if not public.has_texts(content, '{"quotationDate":10,"validUntil":10,"projectName":200,"referenceNumber":100,"preparedBy":200,"roundingInches":20}')
    or not public.has_texts(content -> 'customer', '{"name":200,"companyName":200,"phone":30,"alternatePhone":30,"email":200,
      "billingAddress":1000,"siteAddress":1000,"city":100,"pincode":10,"gstin":20,"notes":2000}')
    or not public.has_texts(content -> 'company', '{"company_name":200,"address":5000,"phone_primary":200,"phone_secondary":200,
      "email":200,"gstin":50,"signatory_name":200}')
    or not public.has_texts(content -> 'discount', '{"type":10,"value":20}')
    or not public.has_texts(content -> 'gst', '{"mode":10,"rate":20}')
    or not public.is_text_list(content -> 'terms', 50, 1000)
    -- "false" as text would count as untaxed here but as taxed in the app.
    or jsonb_typeof(content -> 'roundOff') is distinct from 'boolean'
    or jsonb_typeof(content -> 'customer' -> 'siteSameAsBilling') is distinct from 'boolean'
    or jsonb_typeof(content -> 'groups') is distinct from 'array' or jsonb_array_length(content -> 'groups') > 100
    or jsonb_typeof(content -> 'charges') is distinct from 'array' or jsonb_array_length(content -> 'charges') > 50
  then return false; end if;

  for item in select value from jsonb_array_elements(content -> 'charges') loop
    if not public.has_texts(item, '{"id":50,"name":200,"amount":20}') or jsonb_typeof(item -> 'taxable') is distinct from 'boolean'
    then return false; end if;
  end loop;

  for grp in select value from jsonb_array_elements(content -> 'groups') loop
    if not public.has_texts(grp, '{"id":50,"productName":200,"description":5000,"pricingMethod":10}')
      or jsonb_typeof(grp -> 'descriptionEdited') is distinct from 'boolean'
      or not public.has_texts(grp -> 'specifications', '{"finish":100,"colour":100,"track":100,"glassType":100,"glassThickness":100,"boxSize":100}')
      or not public.is_text_list(grp -> 'specifications' -> 'sections', 200, 100)
      or not public.is_text_list(grp -> 'specifications' -> 'accessories', 200, 100)
      or jsonb_typeof(grp -> 'rows') is distinct from 'array' or jsonb_array_length(grp -> 'rows') > 300
    then return false; end if;
    for item in select value from jsonb_array_elements(grp -> 'rows') loop
      if not public.has_texts(item, '{"id":50,"location":200,"remarks":500,"widthFt":20,"widthIn":20,"heightFt":20,"heightIn":20,
        "lengthFt":20,"lengthIn":20,"quantity":20,"rate":20,"fixedAmount":20}')
      then return false; end if;
    end loop;
  end loop;
  return true;
end $$;

-- Runs for every way a quotation can be stored, including a restored backup.
create function public.check_stored_quotation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- A restore skips quotations that are already here, so there is nothing to check.
  if tg_op = 'INSERT' and exists (select 1 from public.quotations where id = new.id) then return new; end if;
  if not public.is_valid_content(new.content) then
    raise exception 'Quotation % has details that are missing, too long or in the wrong format', new.quotation_number using errcode = '22023';
  end if;
  if public.calculate_quotation(new.content) is distinct from new.content
    or new.subtotal <> (new.content -> 'totals' ->> 'subtotal')::numeric
    or new.grand_total <> (new.content -> 'totals' ->> 'grandTotal')::numeric then
    raise exception 'The totals of quotation % do not match its measurements', new.quotation_number using errcode = '22023';
  end if;
  if new.grand_total >= 10000000000 then
    raise exception 'The total is too large. Check the sizes, quantities and rates.' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger check_content before insert or update of content, subtotal, grand_total on public.quotations
  for each row execute function public.check_stored_quotation();

create function public.check_stored_revision() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_valid_content(new.snapshot -> 'content') then
    raise exception 'An earlier version of a quotation is not in the expected format' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger check_content before insert on public.quotation_revisions
  for each row execute function public.check_stored_revision();

create function public.check_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(new.branding_layout) <> 'object' or jsonb_typeof(new.print_preferences) <> 'object'
    or jsonb_array_length(new.terms) > 200
    or exists (select 1 from jsonb_array_elements(new.terms) term
      where not public.has_texts(term, '{"text":1000}') or jsonb_typeof(term -> 'isDefault') is distinct from 'boolean') then
    raise exception 'The company settings are not in the expected format' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger check_settings before insert or update on public.company
  for each row execute function public.check_company();

-- A damaged backup must not use up the quotation numbers.
alter table public.quotation_sequences add constraint last_number_limit check (last_number <= 10000000);
alter table public.quotations add constraint text_limits
  check (length(customer_name) <= 200 and length(project_name) <= 200 and length(reference_number) <= 100 and length(prepared_by) <= 200);
-- The earlier checks ignored spaces at the ends.
alter table public.customers add constraint customer_name_limit check (length(customer_name) <= 200);
alter table public.spec_options add constraint value_limit check (length(value) <= 100);

-- Staff can write only the fields the app shows, not IDs or dates.
revoke insert, update on public.customers from authenticated;
grant insert (customer_name, company_name, phone, alternate_phone, email, billing_address, site_address, city, pincode, gstin, notes),
  update (customer_name, company_name, phone, alternate_phone, email, billing_address, site_address, city, pincode, gstin, notes, is_archived)
  on public.customers to authenticated;
revoke insert on public.spec_options from authenticated;
grant insert (list_name, value) on public.spec_options to authenticated;

create function public.limit_spec_options() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.spec_options where list_name = new.list_name) >= 100
    and not exists (select 1 from public.spec_options where id = new.id) then
    raise exception 'This list is full. Ask an admin to remove some options in Settings.' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger limit_options before insert on public.spec_options
  for each row execute function public.limit_spec_options();

-- Keeps what a customer record said before each change, so wrong or harmful edits can be undone.
create table public.customer_history (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers (id),
  previous jsonb not null,
  changed_by uuid references public.profiles (id) on delete set null,
  changed_at timestamptz not null default now()
);
create index customer_history_customer_idx on public.customer_history (customer_id, changed_at);
alter table public.customer_history enable row level security;
revoke all on public.customer_history from anon, authenticated;
grant select on public.customer_history to authenticated;
create policy admin_read_customer_history on public.customer_history for select to authenticated using ((select public.is_admin()));

create function public.keep_customer_history() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.customer_history (customer_id, previous, changed_by) values (old.id, to_jsonb(old), auth.uid());
  return new;
end $$;
create trigger keep_history after update on public.customers
  for each row execute function public.keep_customer_history();

revoke execute on all functions in schema public from public, anon;
revoke execute on function
  public.has_texts(jsonb, jsonb), public.is_text_list(jsonb, integer, integer), public.is_valid_content(jsonb),
  public.check_stored_quotation(), public.check_stored_revision(), public.check_company(),
  public.limit_spec_options(), public.keep_customer_history()
from authenticated;
