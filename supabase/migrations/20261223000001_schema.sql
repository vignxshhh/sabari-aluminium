-- Tables, indexes and views. See docs/05-database.md.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '' check (length(full_name) <= 200),
  role text not null default 'employee' check (role in ('admin', 'employee')),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One business, so exactly one row.
create table public.company (
  id smallint primary key default 1 check (id = 1),
  company_name text not null check (length(company_name) between 1 and 200),
  address text not null default '',
  phone_primary text not null default '',
  phone_secondary text not null default '',
  email text not null default '',
  gstin text not null default '',
  signatory_name text not null default '',
  logo_path text,
  artwork_path text,
  letterhead_path text,
  signature_path text,
  branding_layout jsonb not null default '{}',
  number_prefix text not null default 'SA' check (number_prefix ~ '^[A-Za-z0-9/-]{1,12}$'),
  number_reset text not null default 'calendar'
    check (number_reset in ('calendar', 'financial', 'continuous')),
  number_padding smallint not null default 4 check (number_padding between 1 and 8),
  default_validity_days integer check (default_validity_days between 1 and 3650),
  default_status text not null default 'draft' check (default_status in ('draft', 'sent')),
  default_pricing_method text not null default 'sqft'
    check (default_pricing_method in ('sqft', 'rft', 'piece', 'fixed')),
  default_gst_mode text not null default 'none'
    check (default_gst_mode in ('none', 'cgst_sgst', 'igst')),
  default_gst_rate numeric(5, 2) check (default_gst_rate between 0 and 100),
  default_round_off boolean not null default false,
  default_rounding_inches numeric(6, 3) not null default 0 check (default_rounding_inches >= 0),
  terms jsonb not null default '[]' check (jsonb_typeof(terms) = 'array'),
  print_preferences jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (length(btrim(customer_name)) between 1 and 200),
  company_name text not null default '' check (length(company_name) <= 200),
  phone text not null default '' check (length(phone) <= 30),
  alternate_phone text not null default '' check (length(alternate_phone) <= 30),
  email text not null default '' check (length(email) <= 200),
  billing_address text not null default '' check (length(billing_address) <= 1000),
  site_address text not null default '' check (length(site_address) <= 1000),
  city text not null default '' check (length(city) <= 100),
  pincode text not null default '' check (length(pincode) <= 10),
  gstin text not null default '' check (length(gstin) <= 20),
  notes text not null default '' check (length(notes) <= 2000),
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_name_idx on public.customers (lower(customer_name));
create index customers_phone_idx on public.customers (phone);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  product_name text not null check (length(btrim(product_name)) between 1 and 200),
  category text not null check (length(category) between 1 and 100),
  description text not null default '' check (length(description) <= 5000),
  pricing_method text not null default 'sqft'
    check (pricing_method in ('sqft', 'rft', 'piece', 'fixed')),
  default_rate numeric(14, 2) check (default_rate >= 0),
  default_specifications jsonb not null default '{}',
  image_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category);

create table public.specification_templates (
  id uuid primary key default gen_random_uuid(),
  template_name text not null check (length(btrim(template_name)) between 1 and 200),
  category text not null default '' check (length(category) <= 100),
  product_id uuid references public.products (id),
  specifications jsonb not null default '{}',
  description text not null default '' check (length(description) <= 5000),
  pricing_method text check (pricing_method in ('sqft', 'rft', 'piece', 'fixed')),
  rate numeric(14, 2) check (rate >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Custom values staff add to the specification lists. Built-in values live in the app.
create table public.spec_options (
  id uuid primary key default gen_random_uuid(),
  list_name text not null check (
    list_name in ('finish', 'colour', 'track', 'sections', 'glassType', 'glassThickness', 'accessories', 'boxSize')
  ),
  value text not null check (length(btrim(value)) between 1 and 100),
  created_at timestamptz not null default now()
);
create unique index spec_options_unique on public.spec_options (list_name, lower(btrim(value)));

create table public.quotations (
  id uuid primary key,
  quotation_number text not null unique,
  customer_id uuid references public.customers (id),
  customer_name text not null default '',
  quotation_date date not null,
  valid_until date,
  project_name text not null default '',
  reference_number text not null default '',
  prepared_by text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted', 'rejected', 'cancelled')),
  content jsonb not null,
  subtotal numeric(14, 2) not null check (subtotal >= 0),
  grand_total numeric(14, 2) not null check (grand_total >= 0),
  revision_number integer not null default 0,
  version integer not null default 1,
  -- Identifies the last save, so a retry after a lost reply is recognised.
  last_save_key uuid,
  issued_at timestamptz,
  archived_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quotations_date_idx on public.quotations (quotation_date desc);
create index quotations_status_idx on public.quotations (status);
create index quotations_customer_idx on public.quotations (customer_id);
create index quotations_updated_idx on public.quotations (updated_at desc);

create table public.quotation_revisions (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations (id) on delete restrict,
  revision_number integer not null,
  snapshot jsonb not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (quotation_id, revision_number)
);

create table public.quotation_sequences (
  period text primary key,
  last_number integer not null check (last_number > 0)
);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch before update on public.company for each row execute function public.touch_updated_at();
create trigger touch before update on public.customers for each row execute function public.touch_updated_at();
create trigger touch before update on public.products for each row execute function public.touch_updated_at();
create trigger touch before update on public.specification_templates for each row execute function public.touch_updated_at();

create function public.today_in_india() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Kolkata')::date
$$;

-- "Expired" is worked out here and never stored.
create view public.quotation_list with (security_invoker = true) as
select
  id, quotation_number, customer_id, customer_name, project_name, quotation_date, valid_until,
  grand_total, revision_number, version, issued_at, archived_at, created_at, updated_at,
  case when status = 'sent' and valid_until < public.today_in_india() then 'expired' else status end as status
from public.quotations;

create view public.customer_summary with (security_invoker = true) as
select
  c.*,
  coalesce(q.quotation_count, 0)::integer as quotation_count,
  coalesce(q.quotation_value, 0)::numeric(16, 2) as quotation_value,
  q.last_quotation_date
from public.customers c
left join (
  select
    customer_id,
    count(*) as quotation_count,
    sum(grand_total) filter (where status not in ('draft', 'cancelled')) as quotation_value,
    max(quotation_date) as last_quotation_date
  from public.quotations
  where archived_at is null
  group by customer_id
) q on q.customer_id = c.id;
