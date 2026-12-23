# 11. Test plan

## Calculation cases (run in both the app and the database)

- C1: 9′0″ × 6′0″, qty 2, ₹370 → 108 sq.ft, ₹39,960.00
- C2: 4′6″ × 5′3″, qty 2, ₹400 → 47.25 sq.ft, ₹18,900.00
- C3: products ₹39,960 + ₹22,200 + ₹9,450 → ₹71,610.00
- C4: ₹39,960 less 10% → discount ₹3,996.00, total ₹35,964.00
- C5: ₹39,960 with IGST 18% → GST ₹7,192.80, total ₹47,152.80
- C6: per piece, 5 × ₹500 → ₹2,500.00
- C7: running foot, 10 ft × 2 × ₹150 → ₹3,000.00
- C8: fixed ₹5,000 → ₹5,000.00
- C9: C5 as CGST + SGST → ₹3,596.40 each
- C10: mixed taxable charges with discount → ₹12,582.00 (worked example in [Business rules](06-business-rules.md))
- C11: 4′7″ × 5′1″, qty 1, ₹370 → area shown as 23.299, amount ₹8,620.49
- C12: fractional inches, such as 6.25″ and 6.5″
- C13: round-off up, down and exactly 50 paise
- C14: 100% discount and an empty quotation → no negative or invalid totals

## Other automated tests

- **Rejected input:** negative sizes, zero or fractional quantity, excessive discount, invalid phone, email, PIN and GSTIN
- **Inches:** 4′14″ becomes 5′2″
- **Words:** 0, 5, 1,005, 39,960, 1,25,000, 1 crore, and paise
- **Currency and dates:** Indian grouping; India's date near midnight
- **Description:** a manual edit is not overwritten
- **Files:** safe PDF names and CSV cells
- **PDF:** generates in both modes, contains the expected text, and long quotations run to several pages

## Database tests (local PostgreSQL)

- Save and reload; edit updates the same record
- The same save sent twice creates one quotation
- A failed save changes nothing
- An outdated version is refused
- Altered totals are refused
- Numbers are sequential and restart each year
- Editing an issued quotation keeps the original as a revision and returns it to Draft
- Duplicate gets a new number and Draft status
- Changing a product, customer or company does not alter issued quotations
- Every permission in [Security](09-security.md), for visitor, inactive user, employee and admin
- Restore rejects invalid files, adds missing records and never overwrites

## Checks on the live Supabase project

- [ ] Login, logout, session after restart, password reset email
- [ ] 20 simultaneous saves receive 20 different numbers (use a test project or remove the drafts afterwards)
- [ ] Upload and display logo, letterhead and signature
- [ ] Deactivated user loses access
- [ ] [Security checklist](09-security.md)

## Manual checks

- [ ] Sample quotation created from start to finish, timed at under two minutes
- [ ] Preview, download and print in Chrome and Edge
- [ ] Phone (360px), tablet (768px) and desktop (1366px) layouts
- [ ] Main form completed using only the keyboard
- [ ] Connection lost during save, then retried
- [ ] Browser closed during editing, then recovered
- [ ] PDFs with 1, 25 and 60 rows, and a very long description
- [ ] WhatsApp sharing on an Android phone and on desktop

## Owner checks

- [ ] Calibration page and a real quotation printed on the letterhead
- [ ] PDF compared with the handwritten quotation
- [ ] GST and discount treatment confirmed with the accountant
- [ ] Terms, rates and company details approved

Results are reported as passed, failed or not tested. "Not tested" is never reported as passed.

## Results before first release (23/12/2026)

Browser checks ran in Chrome on the production build, with the hosting security headers, against a local copy of Supabase.

**Passed**

- 198 automated tests: calculations, validation, database, permissions, PDF, CSV and backup
- Creating, editing, revising, duplicating, archiving and deleting quotations; filters, sorting and paging
- Customers, products, templates, dashboard, every Settings section, CSV export
- A backup of 157 quotations, downloaded from the app and restored into an empty database with every number and total matching
- PDF download, preview, page breaks, both letterhead modes and the test page
- 20 simultaneous saves received 20 different numbers
- Connection lost during a save, then retried; unsaved work recovered after closing
- Whole form completed using only the keyboard
- All pages at 360, 768 and 1366 px without sideways scrolling; no accessibility problems found by axe (WCAG A and AA) at 360 and 1366 px
- Security rules as visitor, inactive user, employee and admin; file type and size limits; no secrets in Git history or built files; no known vulnerabilities in dependencies

**Not tested**

- A hosted Supabase project, live hosting, and a real email service
- A real printer and the business's letterhead (the print window was simulated)
- Edge, Safari, and WhatsApp on a real phone (sharing was simulated)
- A person timing a quotation against the two-minute goal
