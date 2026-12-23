# 9. Security

## What we protect

Customer contact details, business prices, quotation history and the signature image.

Main risks: a stranger reaching the data, a former employee keeping access, staff changing restricted settings, altered prices, leaked keys, and data loss.

## Principle

The database makes every access decision. Hiding a button is only for convenience; the same rule must exist in the database.

## Login

- Supabase Auth with email and password; at least 10 characters with letters and numbers. Easily guessed ones, such as the person's own email name or `sabari2026`, are refused.
- Repeated guessing is blocked per network by Supabase. `npm run go-live` sets the limit and `npm run check-live` proves it works. The local copy has no such limit.
- Logging out, changing a password or removing a login takes effect at once. The database checks that the login session still exists on every request, so a copied token stops working too.
- **Public sign-up disabled**
- New logins are inactive employees and can see nothing until an admin activates them
- Deactivating a person blocks their database and file access at once, even if still logged in
- Password reset does not reveal whether an email address is registered
- Reset links work only for the app's own addresses

## Permissions

**Any active user can:**

- View, create, edit, duplicate and archive quotations, and change status
- View, create, edit and archive customers
- View products, templates, company details and custom specification options
- Add custom specification options

**Only admins can:**

- Add or change products, prices and templates
- Change company details, branding, terms, and quotation or print defaults
- Add staff, and change their logins, roles and access
- Rename or remove custom specification options
- Delete quotations that were never issued
- Export CSV, back up and restore

**Nobody can:** edit revisions, delete an issued quotation, or remove the last active admin.

An employee can still copy data they are allowed to view; restricting export only prevents easy bulk downloads.

## Database protection

- Row Level Security on every table, with no access for visitors who are not logged in
- Quotations, revisions and number sequences cannot be written directly, only through the approved functions
- Functions with raised privileges check the user first, use a fixed search path, and cannot be run by the public
- Totals are recalculated and the company snapshot is taken by the database, so neither can be faked from the browser
- Every stored quotation is checked for shape, text length, number of rows and matching totals, including those from a restored backup
- Staff can write only the customer and option fields shown in the app, not IDs or dates
- Each change to a customer keeps the previous details in `customer_history`, which only admins can read. To undo one, copy the old values back using the SQL Editor.

## Files

- Private storage; only active users can view, only admins can upload
- PNG or JPEG only, up to 5 MB, checked in the app and by storage rules. SVG is not allowed because it can contain scripts.
- Random file names; existing files are never overwritten

## App protection

- React displays entered text safely; raw HTML is not used
- CSV cells starting with `=`, `+`, `-` or `@` are made safe so spreadsheets do not run them as formulas
- Backups are fully checked before restore
- Hosting sends security headers, including a Content Security Policy
- Recovery copies stay in that browser and are cleared after saving or logging out. Logging out with unsaved work shows a warning first.

## Keys

- The browser uses only the project URL and the public (anon/publishable) key. These are designed to be public; database policies provide the protection.
- **The service role key is used only by the staff function, which runs on Supabase and receives it automatically.** Do not put it in code, `.env`, chat or GitHub.
- `.env` files are ignored by Git; `.env.example` contains names only.

## Privacy

Only information needed for quotations is stored. No analytics or advertising trackers. Error messages do not include customer data. Backup files contain customer details and must be stored safely.

## Attack tests (23/12/2026)

Run against a local copy: script injection in text fields across every screen and the PDF, database injection, forged and reused login tokens, gaining admin rights, disguised files, damaged backups, malformed and oversized data, redirects, framing by another site, password-reset link misuse and data left after logout. A separate code review was also done.

No way was found to run a script, read data without permission or gain admin rights. Problems found and fixed: malformed quotations could break a page or make a PDF total differ from the saved one; damaged backups were accepted; customers could be overwritten with no way back; oversized entries could slow shared screens; unsaved work stayed on the computer when an inactive user logged out.

## Checks before going live

- [ ] Public sign-up is off
- [ ] Not logged in: no table, function or file is accessible
- [ ] Inactive user: same result
- [ ] Employee: every admin-only action is refused when called directly
- [ ] Direct changes to quotations and revisions are refused
- [ ] A save with altered totals is refused
- [ ] No service role key or `.env` in the repository history or built files
- [ ] Dependency audit reviewed
- [ ] Admin accounts, Supabase and GitHub use strong passwords; two-step login on Supabase and GitHub
