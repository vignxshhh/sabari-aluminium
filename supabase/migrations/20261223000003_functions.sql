-- Business functions. calculate_quotation follows docs/06-business-rules.md and must match
-- src/domain/calculations.ts; both run against tests/fixtures/calculations.json.

create function public.quotation_number_value(value text) returns numeric
language plpgsql immutable set search_path = '' as $$
begin
  value := btrim(coalesce(value, ''));
  if value = '' then return 0; end if;
  if value !~ '^(\d{1,9}(\.\d{0,3})?|\.\d{1,3})$' then
    raise exception 'Invalid number: %', left(value, 30) using errcode = '22023';
  end if;
  return value::numeric;
end $$;

create function public.billable_inches(feet text, inches text, step numeric) returns numeric
language sql immutable set search_path = '' as $$
  select case when step > 0 then ceil(size / step) * step else size end
  from (select public.quotation_number_value(feet) * 12 + public.quotation_number_value(inches) as size) s
$$;

-- Returns the content with calculated values for every row, group and total.
create function public.calculate_quotation(content jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  -- Extra decimal places so that dividing never loses precision before rounding.
  one constant numeric := 1.00000000000000000000;
  step numeric := public.quotation_number_value(content ->> 'roundingInches');
  grp jsonb; line jsonb; charge jsonb;
  new_groups jsonb := '[]'; new_rows jsonb;
  method text;
  w numeric; h numeric; l numeric; q numeric; r numeric;
  row_amount numeric; row_area numeric; group_subtotal numeric;
  subtotal numeric := 0; total_area numeric := 0; total_quantity numeric := 0;
  charges numeric := 0; taxable_charges numeric := 0;
  base numeric; discount numeric := 0; taxable numeric := 0; taxable_base numeric;
  discount_value numeric := public.quotation_number_value(content -> 'discount' ->> 'value');
  gst_mode text := coalesce(content -> 'gst' ->> 'mode', 'none');
  gst_rate numeric := public.quotation_number_value(content -> 'gst' ->> 'rate');
  half numeric := 0; igst numeric := 0; total numeric; round_off numeric := 0;
begin
  if gst_mode not in ('none', 'cgst_sgst', 'igst') then
    raise exception 'Unknown GST type' using errcode = '22023';
  end if;
  if gst_mode <> 'none' and gst_rate > 100 then
    raise exception 'GST rate cannot be more than 100%%' using errcode = '22023';
  end if;

  for grp in select value from jsonb_array_elements(content -> 'groups') loop
    method := grp ->> 'pricingMethod';
    if jsonb_typeof(grp) <> 'object' or jsonb_typeof(grp -> 'rows') is distinct from 'array'
      or method is null or method not in ('sqft', 'rft', 'piece', 'fixed') then
      raise exception 'A product is not in the expected format' using errcode = '22023';
    end if;
    group_subtotal := 0;
    new_rows := '[]';
    for line in select value from jsonb_array_elements(grp -> 'rows') loop
      if jsonb_typeof(line) <> 'object' then
        raise exception 'A measurement is not in the expected format' using errcode = '22023';
      end if;
      w := 0; h := 0; l := 0; row_area := 0;
      q := public.quotation_number_value(line ->> 'quantity');
      r := public.quotation_number_value(line ->> 'rate');
      if q <> trunc(q) then
        raise exception 'Quantity must be a whole number' using errcode = '22023';
      end if;
      case method
        when 'sqft' then
          w := public.billable_inches(line ->> 'widthFt', line ->> 'widthIn', step);
          h := public.billable_inches(line ->> 'heightFt', line ->> 'heightIn', step);
          row_area := w * h * q * one / 144;
          row_amount := round(w * h * q * r * one / 144, 2);
        when 'rft' then
          l := public.billable_inches(line ->> 'lengthFt', line ->> 'lengthIn', step);
          row_amount := round(l * q * r * one / 12, 2);
        when 'piece' then row_amount := round(q * r, 2);
        when 'fixed' then row_amount := round(public.quotation_number_value(line ->> 'fixedAmount'), 2);
      end case;
      if method <> 'fixed' then total_quantity := total_quantity + q; end if;
      group_subtotal := group_subtotal + row_amount;
      total_area := total_area + row_area;
      new_rows := new_rows || jsonb_build_array(line || jsonb_build_object('calc', jsonb_build_object(
        'widthIn', trim_scale(w)::text,
        'heightIn', trim_scale(h)::text,
        'lengthIn', trim_scale(l)::text,
        'areaPerUnit', round(w * h * one / 144, 3)::text,
        'totalArea', round(row_area, 3)::text,
        'amount', row_amount::text
      )));
    end loop;
    subtotal := subtotal + group_subtotal;
    new_groups := new_groups || jsonb_build_array(
      grp || jsonb_build_object('rows', new_rows, 'subtotal', round(group_subtotal, 2)::text));
  end loop;

  for charge in select value from jsonb_array_elements(content -> 'charges') loop
    row_amount := round(public.quotation_number_value(charge ->> 'amount'), 2);
    charges := charges + row_amount;
    if (charge ->> 'taxable')::boolean then taxable_charges := taxable_charges + row_amount; end if;
  end loop;

  base := subtotal + charges;
  case coalesce(content -> 'discount' ->> 'type', 'none')
    when 'none' then discount := 0;
    when 'fixed' then discount := round(discount_value, 2);
    when 'percent' then
      if discount_value > 100 then
        raise exception 'Discount cannot be more than 100%%' using errcode = '22023';
      end if;
      discount := round(base * discount_value / 100, 2);
    else raise exception 'Unknown discount type' using errcode = '22023';
  end case;
  -- A draft may have its discount entered before its prices. Issuing checks this again.
  discount := least(discount, base);

  if gst_mode <> 'none' and base > 0 then
    taxable_base := subtotal + taxable_charges;
    taxable := taxable_base - round(discount * taxable_base * one / base, 2);
    if gst_mode = 'cgst_sgst' then half := round(taxable * gst_rate * one / 200, 2);
    else igst := round(taxable * gst_rate * one / 100, 2);
    end if;
  end if;

  total := base - discount + half * 2 + igst;
  if (content ->> 'roundOff')::boolean then round_off := round(total) - total; end if;

  return content || jsonb_build_object('groups', new_groups, 'totals', jsonb_build_object(
    'quantity', trim_scale(total_quantity)::text,
    'area', round(total_area, 3)::text,
    'subtotal', round(subtotal, 2)::text,
    'charges', round(charges, 2)::text,
    'discount', round(discount, 2)::text,
    'taxable', round(taxable, 2)::text,
    'cgst', round(half, 2)::text,
    'sgst', round(half, 2)::text,
    'igst', round(igst, 2)::text,
    'roundOff', round(round_off, 2)::text,
    'grandTotal', round(total + round_off, 2)::text
  ));
end $$;

-- Raises an error unless the quotation is complete enough to give to a customer.
create function public.check_quotation_complete(content jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare grp jsonb; line jsonb; charge jsonb; method text;
begin
  if coalesce(content -> 'customer' ->> 'name', '') !~ '\S' then
    raise exception 'Enter the customer name' using errcode = '22023';
  end if;
  if jsonb_array_length(content -> 'groups') = 0 then
    raise exception 'Add at least one product' using errcode = '22023';
  end if;
  for grp in select value from jsonb_array_elements(content -> 'groups') loop
    method := grp ->> 'pricingMethod';
    if btrim(coalesce(grp ->> 'productName', '')) = '' then
      raise exception 'Enter the product name' using errcode = '22023';
    end if;
    if jsonb_array_length(grp -> 'rows') = 0 then
      raise exception 'Add at least one measurement to each product' using errcode = '22023';
    end if;
    for line in select value from jsonb_array_elements(grp -> 'rows') loop
      if (method = 'sqft' and (public.billable_inches(line ->> 'widthFt', line ->> 'widthIn', 0) <= 0
            or public.billable_inches(line ->> 'heightFt', line ->> 'heightIn', 0) <= 0))
        or (method = 'rft' and public.billable_inches(line ->> 'lengthFt', line ->> 'lengthIn', 0) <= 0)
        or (method = 'fixed' and btrim(coalesce(line ->> 'fixedAmount', '')) = '')
        or (method <> 'fixed' and (public.quotation_number_value(line ->> 'quantity') < 1
            or btrim(coalesce(line ->> 'rate', '')) = ''))
      then
        raise exception 'Complete every measurement, quantity and rate' using errcode = '22023';
      end if;
    end loop;
  end loop;
  for charge in select value from jsonb_array_elements(content -> 'charges') loop
    if btrim(coalesce(charge ->> 'name', '')) = '' or btrim(coalesce(charge ->> 'amount', '')) = '' then
      raise exception 'Complete every additional charge' using errcode = '22023';
    end if;
  end loop;
  if coalesce(content -> 'gst' ->> 'mode', 'none') <> 'none'
    and public.quotation_number_value(content -> 'gst' ->> 'rate') <= 0 then
    raise exception 'Enter the GST rate' using errcode = '22023';
  end if;
  if content -> 'discount' ->> 'type' = 'fixed' and public.quotation_number_value(content -> 'discount' ->> 'value')
      > (content -> 'totals' ->> 'subtotal')::numeric + (content -> 'totals' ->> 'charges')::numeric then
    raise exception 'Discount cannot be more than the quotation amount' using errcode = '22023';
  end if;
end $$;

-- Dates and contact details, checked on every save including drafts.
create function public.check_quotation_details(content jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare
  c jsonb := content -> 'customer';
  issued text := coalesce(content ->> 'quotationDate', '');
  expires text := coalesce(content ->> 'validUntil', '');
  phone text;
begin
  if issued !~ '^\d{4}-\d{2}-\d{2}$' or (expires <> '' and expires !~ '^\d{4}-\d{2}-\d{2}$') then
    raise exception 'Enter a valid date' using errcode = '22023';
  end if;
  if expires <> '' and expires::date < issued::date then
    raise exception 'Valid until cannot be before the quotation date' using errcode = '22023';
  end if;
  foreach phone in array array[coalesce(c ->> 'phone', ''), coalesce(c ->> 'alternatePhone', '')] loop
    if btrim(phone) <> '' and regexp_replace(phone, '[\s()-]', '', 'g') !~ '^(\+91|91|0)?[1-9]\d{9}$' then
      raise exception 'Enter a 10-digit phone number' using errcode = '22023';
    end if;
  end loop;
  if btrim(coalesce(c ->> 'email', '')) !~ '^([^\s@]+@[^\s@]+\.[^\s@]+)?$' then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;
  if btrim(coalesce(c ->> 'pincode', '')) !~ '^([1-9]\d{5})?$' then
    raise exception 'PIN code must be 6 digits' using errcode = '22023';
  end if;
  if btrim(coalesce(c ->> 'gstin', '')) !~* '^(\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z])?$' then
    raise exception 'GSTIN is not valid' using errcode = '22023';
  end if;
end $$;

-- The company details and branding files printed on a quotation.
create function public.company_snapshot() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'company_name', company_name, 'address', address, 'phone_primary', phone_primary,
    'phone_secondary', phone_secondary, 'email', email, 'gstin', gstin,
    'signatory_name', signatory_name, 'logo_path', logo_path, 'artwork_path', artwork_path,
    'letterhead_path', letterhead_path, 'signature_path', signature_path,
    'branding_layout', branding_layout)
  from public.company where id = 1
$$;

create function public.next_quotation_number() returns text
language plpgsql security definer set search_path = '' as $$
declare
  settings public.company; today date := public.today_in_india();
  first_year integer; current_period text; label text; next_value integer; result text;
begin
  select * into strict settings from public.company where id = 1;
  case settings.number_reset
    when 'calendar' then current_period := to_char(today, 'YYYY'); label := current_period || '-';
    when 'financial' then
      first_year := extract(year from today)::integer - case when extract(month from today) < 4 then 1 else 0 end;
      current_period := first_year || '-' || lpad(((first_year + 1) % 100)::text, 2, '0');
      label := current_period || '-';
    else current_period := 'all'; label := '';
  end case;
  loop
    -- One atomic statement: simultaneous saves wait for each other and never share a number.
    insert into public.quotation_sequences as s (period, last_number) values (current_period, 1)
    on conflict on constraint quotation_sequences_pkey do update set last_number = s.last_number + 1
    returning last_number into next_value;
    result := settings.number_prefix || '-' || label
      || lpad(next_value::text, greatest(settings.number_padding, length(next_value::text)), '0');
    exit when not exists (select 1 from public.quotations where quotation_number = result);
  end loop;
  return result;
end $$;

create function public.require_active_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_active_user() then
    raise exception 'You do not have access' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function public.require_admin() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can do this' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

-- Creates or updates a quotation in one transaction.
--   p_expected_version: 0 for a new quotation, otherwise the version that was opened
--   p_save_key: new for each save, reused when retrying the same save
--   p_expected_total: the grand total shown to the user
create function public.save_quotation(
  p_id uuid, p_content jsonb, p_status text, p_expected_version integer,
  p_save_key uuid, p_expected_total text
) returns public.quotations
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_active_user();
  existing public.quotations; saved public.quotations;
  body jsonb; details jsonb; customer uuid; is_revision boolean := false;
begin
  if p_id is null or p_save_key is null or p_expected_version is null then
    raise exception 'The quotation could not be identified' using errcode = '22023';
  end if;
  if p_status is null or p_status not in ('draft', 'sent', 'accepted', 'rejected', 'cancelled') then
    raise exception 'Unknown status' using errcode = '22023';
  end if;
  if jsonb_typeof(p_content -> 'groups') is distinct from 'array'
    or jsonb_typeof(p_content -> 'charges') is distinct from 'array'
    or jsonb_typeof(p_content -> 'terms') is distinct from 'array'
    or jsonb_typeof(p_content -> 'customer') is distinct from 'object'
    or p_content ->> 'schemaVersion' is distinct from '1' then
    raise exception 'The quotation is not in the expected format' using errcode = '22023';
  end if;
  if length(p_content::text) > 1000000 then
    raise exception 'This quotation is too large' using errcode = '22023';
  end if;

  -- Two copies of the same save (a double click) run one after the other.
  perform pg_advisory_xact_lock(hashtextextended(p_id::text, 0));
  -- The row lock makes a save wait for a status change in progress, then see its new version.
  select * into existing from public.quotations where id = p_id for update;
  if existing.id is not null then
    if existing.last_save_key = p_save_key then return existing; end if;
    if existing.version <> p_expected_version then
      raise exception 'This quotation was changed by someone else' using errcode = 'P0409';
    end if;
    if existing.archived_at is not null then
      raise exception 'Restore this quotation from the archive before editing it' using errcode = '22023';
    end if;
  elsif p_expected_version <> 0 then
    raise exception 'This quotation no longer exists' using errcode = 'P0002';
  end if;

  perform public.check_quotation_details(p_content);
  body := public.calculate_quotation(p_content);
  if coalesce(p_expected_total, '') !~ '^\d{1,12}(\.\d{1,2})?$'
    or (body -> 'totals' ->> 'grandTotal')::numeric <> p_expected_total::numeric then
    raise exception 'The total shown (%) does not match the checked total (%). Nothing was saved.',
      p_expected_total, body -> 'totals' ->> 'grandTotal' using errcode = '22023';
  end if;
  if p_status <> 'draft' then perform public.check_quotation_complete(body); end if;

  details := body -> 'customer';
  customer := nullif(body ->> 'customerId', '')::uuid;
  if customer is not null then
    if not exists (select 1 from public.customers where id = customer) then
      raise exception 'The selected customer no longer exists' using errcode = '22023';
    end if;
  elsif coalesce(details ->> 'name', '') ~ '\S' then
    insert into public.customers (customer_name, company_name, phone, alternate_phone, email,
      billing_address, site_address, city, pincode, gstin, notes)
    values (btrim(details ->> 'name'), coalesce(details ->> 'companyName', ''), coalesce(details ->> 'phone', ''),
      coalesce(details ->> 'alternatePhone', ''), coalesce(details ->> 'email', ''),
      coalesce(details ->> 'billingAddress', ''),
      case when (details ->> 'siteSameAsBilling')::boolean then coalesce(details ->> 'billingAddress', '')
        else coalesce(details ->> 'siteAddress', '') end,
      coalesce(details ->> 'city', ''), coalesce(details ->> 'pincode', ''),
      coalesce(details ->> 'gstin', ''), coalesce(details ->> 'notes', ''))
    returning id into customer;
  end if;
  body := body || jsonb_build_object('customerId', customer, 'company', public.company_snapshot());

  if existing.id is null then
    insert into public.quotations (id, quotation_number, customer_id, customer_name, quotation_date, valid_until,
      project_name, reference_number, prepared_by, status, content, subtotal, grand_total, last_save_key,
      issued_at, created_by, updated_by)
    values (p_id, public.next_quotation_number(), customer, btrim(coalesce(details ->> 'name', '')),
      (body ->> 'quotationDate')::date, nullif(body ->> 'validUntil', '')::date,
      coalesce(body ->> 'projectName', ''), coalesce(body ->> 'referenceNumber', ''),
      coalesce(body ->> 'preparedBy', ''), p_status, body,
      (body -> 'totals' ->> 'subtotal')::numeric, (body -> 'totals' ->> 'grandTotal')::numeric,
      p_save_key, case when p_status <> 'draft' then now() end, me, me)
    returning * into saved;
    return saved;
  end if;

  if existing.status <> 'draft' then
    -- Keep the version the customer was given before changing anything.
    is_revision := true;
    insert into public.quotation_revisions (quotation_id, revision_number, snapshot, created_by)
    values (existing.id, existing.revision_number, to_jsonb(existing), me);
  end if;
  update public.quotations set
    customer_id = customer,
    customer_name = btrim(coalesce(details ->> 'name', '')),
    quotation_date = (body ->> 'quotationDate')::date,
    valid_until = nullif(body ->> 'validUntil', '')::date,
    project_name = coalesce(body ->> 'projectName', ''),
    reference_number = coalesce(body ->> 'referenceNumber', ''),
    prepared_by = coalesce(body ->> 'preparedBy', ''),
    status = p_status,
    content = body,
    subtotal = (body -> 'totals' ->> 'subtotal')::numeric,
    grand_total = (body -> 'totals' ->> 'grandTotal')::numeric,
    revision_number = revision_number + case when is_revision then 1 else 0 end,
    version = version + 1,
    last_save_key = p_save_key,
    issued_at = case when p_status <> 'draft' then now() end,
    updated_by = me,
    updated_at = now()
  where id = p_id returning * into saved;
  return saved;
end $$;

create function public.set_quotation_status(p_id uuid, p_status text, p_expected_version integer)
returns public.quotations
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.require_active_user(); q public.quotations;
begin
  if p_status is null or p_status not in ('sent', 'accepted', 'rejected', 'cancelled') then
    raise exception 'Edit the quotation to return it to Draft' using errcode = '22023';
  end if;
  select * into q from public.quotations where id = p_id for update;
  if q.id is null then raise exception 'This quotation no longer exists' using errcode = 'P0002'; end if;
  if q.version is distinct from p_expected_version then
    raise exception 'This quotation was changed by someone else' using errcode = 'P0409';
  end if;
  if q.status = 'draft' then
    perform public.check_quotation_complete(q.content);
    q.content := q.content || jsonb_build_object('company', public.company_snapshot());
  end if;
  update public.quotations set status = p_status, content = q.content, issued_at = coalesce(issued_at, now()),
    version = version + 1, updated_by = me, updated_at = now()
  where id = p_id returning * into q;
  return q;
end $$;

create function public.set_quotation_archived(p_id uuid, p_archived boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.require_active_user();
begin
  update public.quotations set archived_at = case when p_archived then coalesce(archived_at, now()) end,
    version = version + 1, updated_by = me, updated_at = now()
  where id = p_id;
  if not found then raise exception 'This quotation no longer exists' using errcode = 'P0002'; end if;
end $$;

create function public.delete_quotation(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  delete from public.quotations where id = p_id and status = 'draft' and revision_number = 0;
  if not found then
    raise exception 'Only a draft that was never issued can be deleted. Archive it instead.' using errcode = '22023';
  end if;
end $$;

create function public.set_staff_access(p_user_id uuid, p_full_name text, p_role text, p_is_active boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  -- Prevents two admins from removing each other at the same moment.
  lock table public.profiles in share row exclusive mode;
  update public.profiles set full_name = btrim(p_full_name), role = p_role, is_active = p_is_active
  where id = p_user_id;
  if not found then raise exception 'This person no longer exists' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.profiles where role = 'admin' and is_active) then
    raise exception 'There must be at least one active admin' using errcode = '22023';
  end if;
end $$;

create function public.dashboard_stats() returns jsonb
language sql stable set search_path = '' as $$
  with live as (select * from public.quotation_list where archived_at is null),
  months as (
    select generate_series(
      date_trunc('month', public.today_in_india()::timestamp) - interval '11 months',
      date_trunc('month', public.today_in_india()::timestamp), interval '1 month')::date as month
  )
  select jsonb_build_object(
    'total', (select count(*) from live),
    'byStatus', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from live group by status) s),
    'totalValue', (select coalesce(sum(grand_total), 0)::text from live where status not in ('draft', 'cancelled')),
    'acceptedValue', (select coalesce(sum(grand_total), 0)::text from live where status = 'accepted'),
    'customers', (select count(*) from public.customers where not is_archived),
    'monthly', (
      select jsonb_agg(jsonb_build_object('month', to_char(m.month, 'YYYY-MM'), 'count', c.n, 'value', c.v::text) order by m.month)
      from months m cross join lateral (
        select count(*) n, coalesce(sum(grand_total) filter (where status not in ('draft', 'cancelled')), 0) v
        from live where quotation_date >= m.month and quotation_date < m.month + interval '1 month'
      ) c)
  )
$$;

-- Adds records missing from this database. Existing records are never changed, except the
-- company settings when p_include_company is true.
create function public.restore_backup(p_backup jsonb, p_include_company boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  key text; settings public.company; result jsonb := '{}'; n integer; clash text;
begin
  perform public.require_admin();
  if p_backup ->> 'app' is distinct from 'sabari-aluminium' or p_backup ->> 'backupVersion' is distinct from '1' then
    raise exception 'This is not a Sabari Aluminium backup file' using errcode = '22023';
  end if;
  foreach key in array array['customers', 'products', 'specification_templates', 'spec_options', 'quotations', 'quotation_revisions', 'quotation_sequences'] loop
    if jsonb_typeof(p_backup -> key) is distinct from 'array' then
      raise exception 'The backup is incomplete: % is missing', key using errcode = '22023';
    end if;
  end loop;

  -- Two different quotations must never share a number, so stop instead of dropping one.
  select string_agg(q.quotation_number, ', ') into clash
  from jsonb_array_elements(p_backup -> 'quotations') item
  join public.quotations q on q.quotation_number = item ->> 'quotation_number' and q.id::text <> item ->> 'id';
  if clash is not null then
    raise exception 'Nothing was restored. These numbers already belong to different quotations: %', left(clash, 300)
      using errcode = '22023';
  end if;

  insert into public.customers select * from jsonb_populate_recordset(null::public.customers, p_backup -> 'customers') on conflict do nothing;
  get diagnostics n = row_count; result := result || jsonb_build_object('customers', n);
  insert into public.products select * from jsonb_populate_recordset(null::public.products, p_backup -> 'products') on conflict do nothing;
  get diagnostics n = row_count; result := result || jsonb_build_object('products', n);
  insert into public.specification_templates select * from jsonb_populate_recordset(null::public.specification_templates, p_backup -> 'specification_templates') on conflict do nothing;
  get diagnostics n = row_count; result := result || jsonb_build_object('templates', n);
  insert into public.spec_options select * from jsonb_populate_recordset(null::public.spec_options, p_backup -> 'spec_options') on conflict do nothing;

  -- Staff logins are not in the backup, so links to unknown people are cleared.
  insert into public.quotations
  select (jsonb_populate_record(null::public.quotations, item || jsonb_build_object(
    'created_by', (select id from public.profiles where id::text = item ->> 'created_by'),
    'updated_by', (select id from public.profiles where id::text = item ->> 'updated_by')))).*
  from jsonb_array_elements(p_backup -> 'quotations') item on conflict (id) do nothing;
  get diagnostics n = row_count; result := result || jsonb_build_object('quotations', n);
  insert into public.quotation_revisions
  select (jsonb_populate_record(null::public.quotation_revisions, item || jsonb_build_object(
    'created_by', (select id from public.profiles where id::text = item ->> 'created_by')))).*
  from jsonb_array_elements(p_backup -> 'quotation_revisions') item
  -- Only history older than the quotation as it now stands in this database.
  where exists (select 1 from public.quotations q
    where q.id::text = item ->> 'quotation_id' and q.revision_number > (item ->> 'revision_number')::integer)
  on conflict do nothing;
  get diagnostics n = row_count; result := result || jsonb_build_object('revisions', n);

  insert into public.quotation_sequences as s
  select * from jsonb_populate_recordset(null::public.quotation_sequences, p_backup -> 'quotation_sequences')
  on conflict (period) do update set last_number = greatest(s.last_number, excluded.last_number);

  if p_include_company and jsonb_typeof(p_backup -> 'company') = 'object' then
    settings := jsonb_populate_record(null::public.company, p_backup -> 'company');
    settings.id := 1;
    delete from public.company where id = 1;
    insert into public.company select settings.*;
  end if;
  return result;
end $$;

-- Functions are callable by everyone unless this is removed.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.is_active_user(), public.is_admin(), public.today_in_india(), public.dashboard_stats(),
  public.save_quotation(uuid, jsonb, text, integer, uuid, text),
  public.set_quotation_status(uuid, text, integer),
  public.set_quotation_archived(uuid, boolean),
  public.delete_quotation(uuid),
  public.set_staff_access(uuid, text, text, boolean),
  public.restore_backup(jsonb, boolean)
to authenticated;
