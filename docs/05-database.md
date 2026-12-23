# 5. Database

PostgreSQL on Supabase. IDs are UUIDs unless stated. Money is `numeric(14,2)`. Editable tables have `created_at` and `updated_at`.

## Tables

### company (always one row)

- **Profile:** company_name, address, phone_primary, phone_secondary, email, gstin, signatory_name
- **Branding file paths:** logo_path, artwork_path, letterhead_path, signature_path
- **Branding layout** (JSONB): size and position of each image in millimetres
- **Numbering:** number_prefix, number_reset (`calendar`, `financial`, `continuous`), number_padding
- **Defaults:** default_validity_days, default_status, default_pricing_method, default_gst_mode, default_gst_rate, default_round_off, default_rounding_inches (0 means exact)
- **terms** (JSONB): list of text with an "included by default" flag
- **print_preferences** (JSONB): see [PDF and printing](08-pdf-and-printing.md)

### profiles

id (same as the login ID), full_name, role (`admin` or `employee`), is_active

Created automatically for each new login, as an **inactive employee**.

### customers

customer_name (required), company_name, phone, alternate_phone, email, billing_address, site_address, city, pincode, gstin, notes, is_archived

### products

product_name, category, description, pricing_method, default_rate (may be blank), default_specifications (JSONB, including colour and finish), image_path, is_active

### specification_templates

template_name, category, product_id (optional), specifications (JSONB), description, pricing_method and rate (optional), is_active

### spec_options

list_name, value. Holds custom values staff add to specification lists; unique ignoring case. Built-in values live in code.

### quotations

- quotation_number (unique)
- customer_id (optional link), customer_name (copied for searching)
- quotation_date, valid_until, project_name, reference_number, prepared_by
- status: `draft`, `sent`, `accepted`, `rejected`, `cancelled`
- content (JSONB): see below
- subtotal, grand_total
- revision_number, version (prevents silent overwrites)
- issued_at, archived_at, created_by, updated_by

### quotation_revisions

quotation_id, revision_number, snapshot (JSONB, the full earlier quotation), created_by, created_at. Unique per quotation and revision number. Nobody can edit revisions.

### quotation_sequences

period (key, such as `2026`, `2026-27` or `all`), last_number

## What `content` holds

```
schemaVersion
customer      name, contacts, addresses, GSTIN
company       profile and branding file paths
groups[]      productId, productName, description, descriptionEdited,
              specifications, pricingMethod, subtotal
  rows[]      location, width/height/length in feet and inches,
              billable sizes, quantity, areaPerUnit, totalArea, rate, amount, remarks
charges[]     name, amount, taxable
discount      type, value
gst           mode, rate
roundOff      on or off
roundingInches  0 for exact, otherwise the step
terms[]
totals        subtotal, charges, discount, taxable, cgst, sgst, igst,
              roundOff, grandTotal, amountInWords
```

Decimal values are stored as text (`"370.00"`) to avoid floating-point errors. `schemaVersion` lets a future release still read old quotations.

## Functions

- **save_quotation(id, content, expected_version):** the only way to create or edit a quotation. Steps are in [Architecture](04-architecture.md).
- **set_quotation_status(id, status, expected_version):** checks completeness before leaving Draft and records issued_at.
- **set_quotation_archived(id, archived)**
- **delete_quotation(id):** admin only, and only if never issued.
- **set_staff_access(id, role, active):** admin only; refuses to remove the last active admin.
- **dashboard_stats():** counts, values and monthly figures.
- **restore_backup(data):** admin only, all or nothing, adds missing records only, and moves the number sequence forward if needed.

The next number comes from one atomic insert-or-increment on `quotation_sequences`, so simultaneous saves always get different numbers. The unique constraint is the final safeguard.

## Views

- **quotation_list:** quotations with the calculated Expired status
- **customer_summary:** customers with quotation count, value and last date

Both run with the current user's permissions (`security_invoker`).

## Snapshot and revision rules

1. While a quotation is Draft, each save refreshes its company snapshot. The database takes this copy itself.
2. Marking it Sent, or any other non-Draft status, freezes the content.
3. Editing it afterwards first copies the issued version to `quotation_revisions`, increases the revision number and returns it to Draft.
4. Changing only the status or archiving does not create a revision.
5. Changes to products, customers, templates or settings never alter an issued quotation.
6. Uploading new branding creates a new file; files used by earlier quotations are kept.

## Indexes

Quotations: number, date, status, customer, updated date. Customers: name and phone. Products: category. More are added only if a real query is slow.

## Starting data

Company profile, one product per category, the sliding window template. The terms list starts empty. The sample quotation is a test case and is not added to live data.
