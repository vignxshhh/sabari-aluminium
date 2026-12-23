# 3. Decisions and open questions

The owner answered the open questions and asked for the build to proceed on 23/12/2026.

## Changes and clarifications to the brief

**D-01 Number issued on first save.** Not when the form opens, because abandoned forms would use up numbers. Until then the form shows "Assigned on save". Deleted numbers are not reused.

**D-02 Discount and GST.** The brief did not say how a discount is shared. It is spread proportionally across taxable and non-taxable amounts. When GST is on, all products are taxable. The owner's accountant should confirm this.

**D-03 One pricing method per product group.** The brief set it on both groups and rows. One per group keeps each printed table consistent. To mix methods, add another group.

**D-04 "Expired" is calculated.** A Sent quotation past its valid-until date shows as Expired. Nobody has to update it, and extending the date restores it to Sent.

**D-05 Employees see and edit all quotations.** "Permitted quotations" was undefined, and this suits a small office.

**D-06 One PDF for preview, download and print.** The brief also asked for a print stylesheet. Two layouts would eventually disagree.

**D-07 One record per quotation.** Products, rows, charges and snapshots are stored together as structured data in the quotation record. This replaces `quotation_products`, `quotation_items` and `quotation_charges`. Saving and revisions become much simpler. Trade-off: reports such as "total sq.ft by product" need slightly more complex queries.

**D-08 Single business.** No `business_id` and no company isolation, because there is only one company. `businesses` and `business_settings` become one `company` record. Trade-off: serving several companies later would need a migration.

**D-09 Staff logins created in the app (changed 23/12/2026).** At first they were created in the Supabase dashboard, to avoid a server function. The owner asked for it in the app, so one small function (`supabase/functions/staff`) creates logins and changes a login's email or password. It asks the database whether the caller is an active admin, and Supabase supplies its secret key, which is never in this repository or the browser.

**D-10 No audit log table.** Records keep who created and last updated them, and issued quotations keep revisions.

**D-11 No demo storage mode.** Supabase only. The browser keeps a recovery copy of unsaved work.

**D-12 Database and login come early.** The brief had them in Phase 3, which would mean building the quotation form twice.

**D-13 Editing an issued quotation returns it to Draft.** The issued version is kept as a revision. The customer has not seen or accepted the new version, so its status should not say otherwise.

**D-14 Reorder with up/down buttons.** Easier than dragging for keyboard and phone users, with no extra library.

**D-15 Restore only adds missing records.** It never overwrites existing data, so a wrong backup file cannot damage current work.

**D-16 Plain React state instead of React Hook Form.** The quotation form is one nested object with live totals, reordering and a recovery copy. Plain state with Zod handles that directly, with one library fewer.

**D-17 jsPDF instead of React PDF.** Letterhead printing needs different margins on the first and later pages, with table headings repeated. A small layout file (`src/pdf/flow.ts`) on jsPDF gives exact control. Trade-off: the font (Noto Sans) covers English, ₹ and common symbols but not Tamil. The app warns when text cannot be printed.

**D-18 No chart library.** The dashboard needs only simple bars, so they are drawn directly in about 150 lines. Recharts would have been larger than the rest of the dashboard.

**D-19 Redesign with shadcn/ui names and Archivo (23/12/2026).** The owner found the first design too basic. Colours now use shadcn/ui names, so its components can be added later without changes. The small components in `src/components/ui` stay our own because they already fit the app. Archivo replaces Inter: it suits an engineering trade and has ₹ and the feet and inch marks. The brief's teals stay; its blue-greys became aluminium greys.

## Alternatives considered for the overall design

- **React app + Supabase (chosen):** no server to maintain; login, database and files in one service.
- **Next.js:** its main benefits are public pages and search ranking, which a private tool does not need.
- **Separate Node server:** more control, but another service to host, secure and update.

## Owner's answers (23/12/2026)

- **Q1 Handwritten quotation:** received. Layout: "To" with the date on the right, centred product heading, dashed material lines, Size / Nos / Sq.ft / Rate / Amount table, closing at bottom right.
- **Q2 Branding files:** coming later. Placeholder logo and blank signature space until then. Logo, letterhead and signature can be uploaded, replaced, resized, repositioned and previewed in Settings.
- **Q3 Printing:** three modes: letterhead on page 1 only (default for letterhead printing), letterhead on every page, and plain paper with a digital header. First and later pages have separate margins.
- **Q4 Measurement rounding:** exact by default. Settings offer rounding up to the next 1, 3, 6 or 12 inches or a custom step, and each quotation can override it. Actual and billable sizes are both kept.
- **Q5 Terms:** none printed by default. Reusable terms can be managed and selected; no percentages or warranty periods are supplied.
- **Q6 Numbering:** calendar year by default (SA-2026-0001). Financial year (SA-2026-27-0001) and continuous (SA-0001) are options, with a custom prefix and padding.
- **Q7 Rates:** ₹370 per sq.ft for sliding windows only; others blank. Rates can differ by row. A template can store a product, its specifications and a rate.

## Still to confirm

- **Handwriting:** "Ebdm" beside plain glass is probably EPDM (rubber). It is left out of the starting template until confirmed.
- **Customer spelling:** the photo appears to read "Chinna Nallambur"; the brief says "Chinna Nolambur". Only the test sample is affected.
- **Signatory:** appears to read "G. V. Padamanaban". The signatory name stays blank in Settings until entered.
- **Discount and GST (D-02):** confirm with the accountant.

## Known risks

- **Letterhead alignment** varies by printer, so it needs a real test print.
- **Free Supabase limits,** including pausing inactive projects and limited backups. See [Setup and operations](12-setup-and-operations.md).
- **Calculations exist twice,** in the browser for speed and the database for safety. Both run against the same test cases.
