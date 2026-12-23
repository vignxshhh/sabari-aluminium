# 10. Implementation plan

Each phase covers all items tagged with its number in the [requirements checklist](02-requirements.md). A phase is done when its checks pass; then its items are ticked.

## P0 Setup

- Create the React/TypeScript project, styling, linting and test runner
- Add `.gitignore`, `.env.example` and the folder structure
- **Done when:** type check, lint, test and build all run cleanly

## P1 Calculations

- Measurements, line amounts, totals, currency format, amount in words, validation
- Shared calculation test cases
- **Done when:** all brief test cases pass, including the ₹39,960 sample

## P2 Database

- Tables, security policies, functions, views and starting data
- Save, numbering, revision and restore logic
- **Done when:** migrations run from empty, database totals match P1 for every shared case, and permission tests pass

## P3 Login and layout

- Login, logout, password reset, protected pages
- Sidebar, header, shared components and error handling
- **Done when:** each role sees the correct pages and logged-out users see none

## P4 Quotation builder

- Customer picker, product groups, specifications, rows, charges, discount, GST, terms, live summary
- Save, recovery, unsaved-changes warning and conflict handling
- **Done when:** the sample quotation can be created, saved, reopened and edited, and a failed save loses nothing

## P5 PDF, print and share

- First prove repeated table headers, embedded ₹ and page breaks
- PDF document, both print modes, preview, calibration page and sharing
- **Done when:** one-page and multi-page PDFs are checked visually in both modes

## P6 Lists and records

- All Quotations, quotation view and revisions
- Customers, products and templates
- **Done when:** search, filters, duplicate, archive and status changes work, and old quotations survive product and customer changes

## P7 Dashboard and settings

- Dashboard, all Settings tabs, uploads, staff access, CSV export, backup and restore
- **Done when:** dashboard figures match the database, and a backup restores into an empty database

## P8 Final checks and handover

- Phone and tablet layouts, keyboard use, empty and error states
- Security checklist, full test run, production build
- README, results and known limitations
- **Done when:** everything testable in the [test plan](11-test-plan.md) passes, and anything untested is listed plainly

## Needed from the owner

- **Before starting:** approval of these docs
- **For live testing (from P3):** a Supabase project; see [Setup and operations](12-setup-and-operations.md)
- **Before the PDF is final (P5):** photo of the handwritten quotation
- **Before daily use:** logo and signature, letterhead test print, approved terms and rates

Work continues without the Supabase project by testing the database locally, but real login, email and file storage stay **unverified** until it exists.

## Working rules

- Finish and check one phase before starting the next.
- No placeholder buttons, fake data or unexplained TODOs.
- Commit after each phase only if the owner agrees; push to GitHub only when asked.
- Do not add features outside the checklist without asking.
