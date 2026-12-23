-- Starting data. Safe to run more than once: existing records are left alone.

insert into public.company (id, company_name, address, phone_primary, phone_secondary)
values (1, 'Sabari Aluminium',
  'No. 9-B, Aslathamman Koil Street, VGP Nagar, Mugappair West, Chennai – 37.',
  '98402 20811', '98400 84099')
on conflict (id) do nothing;

-- One product per category. Only the sliding window has a rate; set the others in the app.
insert into public.products (id, product_name, category, pricing_method, default_rate, description, default_specifications) values
  ('00000000-0000-4000-8000-000000000001', 'Aluminium Sliding Window', 'Aluminium Sliding Window', 'sqft', 370,
    'Aluminium powder-coated white colour finish using two-track section, shutter section, plain section, interlock section, 2 × 1 box section, plain glass, wheel, guide, lock, handle, rubber and clip.',
    '{"finish":"Powder coating","colour":"White","track":"Two track","sections":["Shutter section","Plain section","Interlock section"],"glassType":"Plain glass","glassThickness":"","accessories":["Wheel","Guide","Lock","Handle","Rubber","Clip"],"boxSize":"2 × 1"}'),
  ('00000000-0000-4000-8000-000000000002', 'Aluminium Sliding Door', 'Aluminium Sliding Door', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000003', 'Aluminium Openable Window', 'Aluminium Openable Window', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000004', 'Aluminium Fixed Window', 'Aluminium Fixed Window', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000005', 'Aluminium Door', 'Aluminium Door', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000006', 'Aluminium Partition', 'Aluminium Partition', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000007', 'Glass Partition', 'Glass Partition', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000008', 'Office Partition', 'Office Partition', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000009', 'Mosquito Mesh Window', 'Mosquito Mesh Window', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000010', 'Ventilator', 'Ventilator', 'sqft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000011', 'Aluminium Frame', 'Aluminium Frame', 'rft', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000012', 'Aluminium Fabrication Work', 'Aluminium Fabrication Work', 'fixed', null, '', '{}'),
  ('00000000-0000-4000-8000-000000000013', 'Custom Product', 'Custom Product', 'sqft', null, '', '{}')
on conflict (id) do nothing;

insert into public.specification_templates (id, template_name, category, product_id, pricing_method, rate, description, specifications)
select '00000000-0000-4000-8000-000000000101', 'Standard White Aluminium Sliding Window', category, id,
  pricing_method, default_rate, description, default_specifications
from public.products where id = '00000000-0000-4000-8000-000000000001'
on conflict (id) do nothing;
