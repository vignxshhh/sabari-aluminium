# 3. Decisions and open questions

All decisions below are **proposed** until the owner approves these docs.

## Changes and clarifications to the brief

**D-01 Number issued on first save.** Not when the form opens, because abandoned forms would use up numbers. Until then the form shows "Assigned on save". Deleted numbers are not reused.

**D-02 Discount and GST.** The brief did not say how a discount is shared. It is spread proportionally across taxable and non-taxable amounts. When GST is on, all products are taxable. The owner's accountant should confirm this.

**D-03 One pricing method per product group.** The brief set it on both groups and rows. One per group keeps each printed table consistent. To mix methods, add another group.

**D-04 "Expired" is calculated.** A Sent quotation past its valid-until date shows as Expired. Nobody has to update it, and extending the date restores it to Sent.

**D-05 Employees see and edit all quotations.** "Permitted quotations" was undefined, and this suits a small office.

**D-06 One PDF for preview, download and print.** The brief also asked for a print stylesheet. Two layouts would eventually disagree.

**D-07 One record per quotation.** Products, rows, charges and snapshots are stored together as structured data in the quotation record. This replaces `quotation_products`, `quotation_items` and `quotation_charges`. Saving and revisions become much simpler. Trade-off: reports such as "total sq.ft by product" need slightly more complex queries.

**D-08 Single business.** No `business_id` and no company isolation, because there is only one company. `businesses` and `business_settings` become one `company` record. Trade-off: serving several companies later would need a migration.

**D-09 Staff logins created in the Supabase dashboard.** Creating them inside the app needs an extra server function holding a powerful secret key. New logins have no access until an admin activates them in the app.

**D-10 No audit log table.** Records keep who created and last updated them, and issued quotations keep revisions.

**D-11 No demo storage mode.** Supabase only. The browser keeps a recovery copy of unsaved work.

**D-12 Database and login come early.** The brief had them in Phase 3, which would mean building the quotation form twice.

**D-13 Editing an issued quotation returns it to Draft.** The issued version is kept as a revision. The customer has not seen or accepted the new version, so its status should not say otherwise.

**D-14 Reorder with up/down buttons.** Easier than dragging for keyboard and phone users, with no extra library.

**D-15 Restore only adds missing records.** It never overwrites existing data, so a wrong backup file cannot damage current work.

## Alternatives considered for the overall design

- **React app + Supabase (chosen):** no server to maintain; login, database and files in one service.
- **Next.js:** its main benefits are public pages and search ranking, which a private tool does not need.
- **Separate Node server:** more control, but another service to host, secure and update.

## Questions for the owner

None stops the build from starting. The default is used until answered.

- **Q1 Photo of the handwritten quotation.** It has not been received. Default: follow the written sample in the brief. Needed before the PDF layout is final.
- **Q2 Logo, letterhead and signature files.** Default: marked logo placeholder and a blank signature space.
- **Q3 Page 2 onwards on letterhead paper.** Is it printed on letterhead or plain paper? Default: plain paper with a normal top margin; adjustable.
- **Q4 Rounding measurements.** Do you charge exact sizes, or round up (for example to the next 3 inches)? Default: exact.
- **Q5 Terms and conditions.** Which apply? Default: none printed.
- **Q6 Numbering year.** Restart in January or April (financial year)? Default: January, matching SA-2026-0001.
- **Q7 Product rates.** What are the usual rates? Default: ₹370 per sq.ft for sliding windows, from the sample; others blank.

## Known risks

- **Letterhead alignment** varies by printer, so it needs a real test print.
- **Free Supabase limits,** including pausing inactive projects and limited backups. See [Setup and operations](12-setup-and-operations.md).
- **Calculations exist twice,** in the browser for speed and the database for safety. Both run against the same test cases.
