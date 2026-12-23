# 1. Overview

## Purpose

Sabari Aluminium makes custom aluminium windows, doors and partitions. Quotations are currently handwritten on company letterhead. This web app replaces that process: enter sizes and rates, get correct totals, and print or share a professional quotation.

**Main goal:** an ordinary quotation, for a known product, in under two minutes.

## Company details (preloaded, editable in Settings)

- Name: Sabari Aluminium
- Address: No. 9-B, Aslathamman Koil Street, VGP Nagar, Mugappair West, Chennai – 37
- Phones: 98402 20811, 98400 84099

## Users

- **Admin** (owner): everything.
- **Employee** (office staff): quotations and customers. Exact permissions are in [Security](09-security.md).

Expected scale: up to 5 users and a few thousand quotations a year. Mostly desktop; phone and tablet must also work. Some users have limited computer experience.

## Regional settings

- Currency: Indian Rupees with Indian grouping, for example ₹1,25,000.00
- Dates: DD/MM/YYYY, using Asia/Kolkata time
- Units: feet, inches, square feet, running feet, pieces
- Interface language: English

## Priorities, in order

1. Correct calculations
2. Old quotations never change unexpectedly
3. A clean A4 PDF that also fits the preprinted letterhead
4. Speed and ease of use
5. Small, maintainable codebase

## Out of scope for version 1

Invoices, GST invoices, payment tracking, expenses, inventory, cutting calculations, material estimation, labour, profit and loss, project management, offline sync, and support for several companies.

## Version 1 is accepted when a user can

1. Log in securely
2. Create a quotation
3. Enter or select a customer
4. Select a product
5. Select or type material specifications
6. Enter measurements in feet and inches
7. Enter quantity and rate
8. See area and price calculated automatically
9. Add several products and measurements
10. Apply charges, discount and GST
11. Preview the quotation
12. Save it permanently
13. Reopen and edit it
14. Download a real A4 PDF
15. Print on plain A4
16. Print on the existing letterhead
17. Share the PDF with a customer
18. Manage customers
19. Manage product prices and templates
20. Open old quotations with their original prices and customer details

## Terms

- **Product group:** one product in a quotation, with its description and measurement rows.
- **Issued:** a quotation that has left Draft (normally by being marked Sent).
- **Revision:** a saved copy of an issued quotation, kept when someone edits it.
- **Snapshot:** customer, company and price details copied into the quotation, so later changes elsewhere do not affect it.
