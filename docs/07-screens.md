# 7. Screens

## Visual design

- Colours: primary `#134E4A`, secondary `#0F766E`, background `#F8FAFC`, card `#FFFFFF`, text `#0F172A`, muted text `#64748B`, border `#E2E8F0`, success `#16A34A`, warning `#D97706`, error `#DC2626`
- Inter font, body text at least 14px, form inputs 16px on phones
- Plain rounded cards with light borders; little animation
- Statuses use a word as well as a colour
- Buttons say what they do, such as "Save quotation"

## Pages

- `/login`, `/forgot-password`, `/reset-password`
- `/` Dashboard
- `/quotations`, `/quotations/new`, `/quotations/:id`, `/quotations/:id/edit`
- `/customers`, `/customers/:id`
- `/products`
- `/templates`
- `/settings` (admin only)

Employees see products and templates as read-only, and do not see Settings.

## Create or edit quotation

Desktop: form on the left, sticky summary and actions on the right. Phone: sections stacked, with the grand total and Save fixed at the bottom.

**Designed for two minutes:** only the customer and first product are open at the start. Optional details, charges, discount, GST and terms are collapsed, with a short summary of anything entered.

1. **Customer:** search by name or phone, or type a new name. More fields expand below.
2. **Quotation details:** date is prefilled; number shows "Assigned on save".
3. **Products:** each group has product, template, specifications, description, pricing method and rows.
   - A new row copies the rate from the row above.
   - Enter in the last field of the last row adds another row.
   - Row and group menus offer duplicate, move up, move down and delete.
   - Changing the pricing method keeps the sizes but clears rates, unless the product has a rate for that method.
   - Phones show each row as a card.
4. **Charges, discount and GST**
5. **Terms**
6. **Summary:** every applicable line from [Business rules](06-business-rules.md)

Actions: Save draft, Save quotation, Preview, Download, Print, Share, Duplicate, Cancel. Download, Print and Share save first, so the document always matches a saved, numbered quotation. Drafts print with a clear "DRAFT" label.

Leaving with unsaved changes shows a warning. If a recovery copy exists on return, the app offers Restore or Discard.

## View quotation

PDF preview, status, actions and list of revisions. Any revision can be opened and downloaded. Editing an issued quotation first explains that it will become a new draft revision.

## Lists

- **Quotations:** filters above the table, sortable columns, 20 per page, actions menu on each row, archived hidden by default
- **Customers:** search, Add customer, CSV export (admin); the detail page shows quotation history and Create quotation
- **Products:** search, category and active filters; edit in a side panel
- **Templates:** edit, duplicate and archive

## Dashboard

Eight cards, three charts, recent quotations and quick actions. Employees do not see Add product. A new installation shows a helpful empty state, not zero-filled charts.

## Settings

Tabs: Company, Branding, Quotation defaults, Terms, Printing, Staff, Data. Each tab saves separately and warns about unsaved changes.

## Accessibility

Every input has a visible label. Everything works by keyboard with a visible focus outline. Dialogs keep focus inside and close with Escape. Errors are announced to screen readers. Text contrast meets WCAG AA.
