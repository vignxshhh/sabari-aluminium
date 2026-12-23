# 2. Requirements checklist

This is the "nothing gets missed" list. `§` is the section of the original brief. `P` is the build phase in the [implementation plan](10-implementation-plan.md). Items marked **changed** differ from the brief; see [Decisions](03-decisions.md).

## Login and users (§6)

- [x] AUTH-1 (P3) Email and password login, logout, session kept after closing the browser
- [x] AUTH-2 (P3) Forgot password and password reset
- [x] AUTH-3 (P3) Pages unavailable without login
- [x] AUTH-4 (P2) Admin and Employee roles enforced by the database
- [x] AUTH-5 (P7) Admin can change staff roles and deactivate staff; admins add staff and set passwords in the app (D-09)

## Layout and usability (§4, §5, §31)

- [x] UI-1 (P3) Collapsible sidebar with the seven sections, user details and logout
- [x] UI-2 (P3) Header with page title and Create Quotation button
- [x] UI-3 (P3) Specified colours, Inter font, consistent components
- [x] UI-4 (P8) Works on desktop, tablet and phone
- [x] UI-5 (P8) Loading, empty, error and success states; confirmation dialogs
- [x] UI-6 (P8) Labels, keyboard use, visible focus, readable contrast

## Quotation details (§9)

- [x] QUO-1 (P2) Unique automatic number such as SA-2026-0001, safe with simultaneous users; **changed:** issued on first save (D-01)
- [x] QUO-2 (P7) Prefix, padding, and calendar-year, financial-year or continuous numbering configurable
- [x] QUO-3 (P4) Date defaults to today in India and is editable
- [x] QUO-4 (P4) Optional valid-until, project name and reference number
- [x] QUO-5 (P4) Prepared by, and status

## Customer in quotation (§10)

- [x] CUS-1 (P4) Search and select a customer, filling in their details
- [x] CUS-2 (P4) Add a new customer inside the quotation; saved with it
- [x] CUS-3 (P4) All fields: name, company, mobile, alternate mobile, email, billing address, site address, city, PIN, GSTIN, notes
- [x] CUS-4 (P4) Only the name is required
- [x] CUS-5 (P4) "Site address same as billing" checkbox

## Products (§11)

- [x] PRD-1 (P2) Thirteen preconfigured categories
- [x] PRD-2 (P6) Add, edit, search, deactivate and reactivate products
- [x] PRD-3 (P6) Name, category, description, pricing method, rate, specifications, colour, finish, optional image, status, dates
- [x] PRD-4 (P4) Selecting a product fills in description, specifications and rate, all still editable
- [x] PRD-5 (P2) Product changes never affect saved quotations
- [x] PRD-6 (P2) Products are deactivated, never deleted

## Material specifications and templates (§12, §13)

- [x] SPC-1 (P4) Finish, colour, track, section, glass type, glass thickness, accessories and box size options
- [x] SPC-2 (P4) Every specification optional; custom values can be added and reused
- [x] SPC-3 (P4) Readable description generated from the selections
- [x] SPC-4 (P4) A manually edited description is never silently overwritten
- [x] TPL-1 (P6) Create, edit, duplicate and archive templates, linked to a category
- [x] TPL-2 (P4) Apply a template in a quotation without changing the original
- [x] TPL-4 (P6) A template can store a product, pricing method and rate
- [x] TPL-3 (P2) Preloaded "Standard White Aluminium Sliding Window" template

## Measurements and pricing (§14 to §17)

- [x] MEA-1 (P1) Feet and inches with fractional inches
- [x] MEA-2 (P1) Exact decimal arithmetic; each line rounded once
- [x] MEA-12 (P1) Optional rounding up of sizes, set in Settings and per quotation; actual and billable sizes both kept and shown
- [x] MEA-3 (P1) Per sq.ft, running foot, piece and fixed amount; **changed:** chosen per product group (D-03)
- [x] MEA-4 (P4) Only relevant fields shown; pricing unit shown beside the rate
- [x] MEA-5 (P1) Total sq.ft includes only area-priced items
- [x] MEA-6 (P4) Optional location and remarks per row
- [x] MEA-7 (P4) Row table with serial, area per unit, total area, rate, amount and actions
- [x] MEA-8 (P4) Several product groups, each with several rows and a subtotal
- [x] MEA-9 (P4) Add, duplicate, delete and reorder rows
- [x] MEA-10 (P4) Add, duplicate, delete, reorder and collapse groups
- [x] MEA-11 (P4) Instant updates; table usable on small screens

## Charges, discount, GST and summary (§18, §19)

- [x] CHG-1 (P4) Labour, installation, transportation, delivery, dismantling and custom charges
- [x] CHG-2 (P4) Each charge can be marked taxable
- [x] CHG-3 (P1) Fixed or percentage discount that cannot make the total negative
- [x] CHG-4 (P1) No GST (default), CGST + SGST, or IGST, with an editable rate
- [x] CHG-5 (P1) Optional round-off
- [x] SUM-1 (P4) Live sticky summary with every applicable line
- [x] SUM-2 (P1) Amount in words with lakh, crore and paise

## Terms (§26)

- [x] TRM-1 (P7) Reusable terms list managed in Settings
- [x] TRM-2 (P4) Select, edit, reorder and remove terms per quotation
- [x] TRM-3 (P2) No terms printed by default; no percentages or warranty periods supplied

## PDF and printing (§20, §21)

- [x] PDF-1 (P5) Real A4 PDF with selectable text, embedded fonts and a correct ₹ symbol
- [x] PDF-2 (P5) Letterhead header with logo, optional right-hand artwork, name, address, phones, GSTIN, email and separator; marked placeholder if no logo
- [x] PDF-3 (P5) Quotation, customer, address, site and project details
- [x] PDF-4 (P5) Each group: heading, description, specification bullets and price table
- [x] PDF-5 (P5) Correct columns for each pricing method
- [x] PDF-6 (P5) Totals and words; unused rows hidden
- [x] PDF-7 (P5) Terms, closing, signature, signatory and optional page numbers
- [x] PDF-8 (P5) Plain A4 mode
- [x] PDF-9 (P5) Letterhead on page 1 only or on every page, with separate saved margins for first and later pages
- [x] PDF-10 (P5) Preview shows the reserved header space
- [x] PDF-11 (P5) Calibration test page
- [x] PDF-12 (P5) Clean page breaks: rows not split, table headers repeated, total and signature kept together where possible

## Quotation actions (§22)

- [x] ACT-1 (P4) Save Draft, Save Quotation, Cancel
- [x] ACT-2 (P5) Preview, Download, Print
- [x] ACT-3 (P5) WhatsApp share with honest fallback and a copyable message
- [x] ACT-4 (P6) Duplicate, giving a new number and Draft status
- [x] ACT-5 (P4) Warning before leaving unsaved work
- [x] ACT-6 (P5) File name from number and customer name

## All Quotations (§23)

- [x] HIS-1 (P6) List with number, customer, project, date, amount, status, last updated and actions
- [x] HIS-2 (P6) Filter by customer, number, date range, status and amount; sorting; pagination
- [x] HIS-3 (P6) View, edit, duplicate, download, print, share, change status, archive, and delete where allowed
- [x] HIS-4 (P6) Coloured statuses; **changed:** Expired is worked out automatically (D-04)
- [x] HIS-5 (P2) Editing updates the same record
- [x] HIS-6 (P2) Issued versions kept as revisions, viewable from P6

## Customers (§24)

- [x] CRM-1 (P6) Table with contact details, quotation count, total value and last quotation date
- [x] CRM-2 (P6) Add, edit, search, view, archive
- [x] CRM-3 (P6) Quotation history, and create a quotation from the customer page
- [x] CRM-4 (P6) Possible-duplicate warning
- [x] CRM-5 (P2) Archiving a customer leaves quotations untouched

## Dashboard (§7)

- [x] DSH-1 (P7) Eight summary cards from live data
- [x] DSH-2 (P7) Monthly count, monthly value and status charts; never called revenue
- [x] DSH-3 (P7) Recent quotations and four quick actions

## Settings and data (§25)

- [x] SET-1 (P7) Company profile
- [x] SET-2 (P7) Upload, preview, replace and remove logo, right-hand artwork, letterhead and signature
- [x] SET-5 (P7) Resize and reposition logo, letterhead and signature
- [x] SET-3 (P7) Quotation defaults: number format, validity, status, pricing method, terms, GST, round-off
- [x] SET-4 (P7) Print defaults: mode, header height, margins, font size and show/hide options; A4 is the only paper size
- [x] DAT-1 (P7) CSV export of quotations, customers and products
- [x] DAT-2 (P7) JSON backup and validated, admin-only restore

## Data integrity, security and reliability (§27 to §30)

- [x] INT-1 (P2) Snapshots of customer, company, product, prices, tax and terms
- [x] INT-2 (P2) A quotation saves completely or not at all
- [x] INT-3 (P2) Database recalculates totals before accepting a save
- [x] INT-4 (P2) Branding files used by old quotations are retained
- [x] SEC-1 (P2) Database security policies on every table and file bucket
- [x] SEC-2 (P7) Upload type and size checks
- [x] SEC-3 (P0) No secrets in code; `.env.example` provided
- [x] VAL-1 (P4) All validation rules, with clear messages
- [x] VAL-2 (P4) Incomplete quotations can be saved as drafts
- [x] REL-1 (P4) Unsaved work recovered after a crash or network failure
- [x] REL-2 (P2) Double clicks and retries never create duplicates
- [x] REL-3 (P2) Two people editing the same quotation cannot overwrite each other silently

## Delivery (§32, §34, §36)

- [x] DEL-1 (P8) README with setup, run and deployment steps
- [x] DEL-2 (P2) Database migrations and starting data
- [x] DEL-3 (P8) All tests run, results reported honestly
- [x] DEL-4 (P8) Known limitations listed
