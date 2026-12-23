# 6. Business rules

The browser and database must both follow this document exactly.

## Measurements

- Feet are whole numbers from 0. Inches may be fractional, such as 6.5.
- 12 or more inches are converted when leaving the field: 4 ft 14 in becomes 5 ft 2 in.
- Width, height and length must be more than zero when their pricing method uses them.

## Measurement rounding

- Off by default. When on, each width, height and running length is rounded **up** to the next multiple of the chosen step in inches. A size already on a multiple is unchanged.
- The new-quotation default comes from Settings and can be changed per quotation.
- Billable sizes are used for area and price. Actual sizes are kept, and both are shown when they differ.

Example: 4 ft 7 in × 5 ft 1 in with a 3-inch step is billed as 4 ft 9 in × 5 ft 3 in = 24.938 sq.ft.

## Line amounts

Sizes are converted to inches and divided only at the end, so 4 ft 7 in is not rounded along the way.

- **Per sq.ft:** width(in) × height(in) × quantity × rate ÷ 144
- **Per running foot:** length(in) × quantity × rate ÷ 12
- **Per piece:** quantity × rate
- **Fixed:** the amount entered for the line; no quantity or rate

Each line is rounded once to 2 decimals, half up. Areas display up to 3 decimals. The rounded display value is never used in calculations, so checking a printed area by calculator can differ slightly.

Total sq.ft includes only per-sq.ft groups. Total quantity excludes fixed-amount lines.

## Quotation totals

1. **Subtotal** = sum of rounded lines
2. **Charges** = sum of additional charges
3. **Base** = subtotal + charges
4. **Discount** = entered amount, or base × percentage, rounded
5. **Taxable base** = subtotal + taxable charges
6. **Taxable value** = taxable base − rounded(discount × taxable base ÷ base)
7. **GST**
   - No GST: 0
   - CGST + SGST: each is taxable value × half the rate, rounded separately
   - IGST: taxable value × the full rate, rounded
8. **Total** = base − discount + GST
9. **Round-off**, if on: adjust to the nearest rupee and show the difference
10. **Grand total**

If the base is zero, discount and tax are zero. Without GST, the taxable value is hidden.

Worked example: products ₹10,000, taxable installation ₹1,000, non-taxable transport ₹1,000, discount 10%, CGST + SGST at 18%. Base 12,000; discount 1,200; taxable base 11,000; taxable value 11,000 − 1,100 = 9,900; CGST 891 and SGST 891; grand total **₹12,582.00**.

## Amount in words

- Uses thousand, lakh and crore, with "and" before the last two digits.
- ₹39,960.00: Rupees Thirty-Nine Thousand Nine Hundred and Sixty Only
- ₹1,25,000.00: Rupees One Lakh Twenty-Five Thousand Only
- ₹100.50: Rupees One Hundred and Paise Fifty Only

## Material description

- Selecting specifications writes a readable description.
- After a manual edit, automatic updates stop. "Regenerate from specifications" asks before replacing the text.
- Changing product or template on an edited group also asks first.

## Numbering

- Calendar year (default): SA-2026-0001, restarting in January
- Financial year: SA-2026-27-0001, restarting in April
- Continuous: SA-0001, never restarting
- The period is based on the date in India at first save. Numbers longer than the padding continue normally.
- Changing the format affects new quotations only.

## Statuses

- **Draft:** being prepared; may be incomplete
- **Sent, Accepted, Rejected, Cancelled:** set by staff
- **Expired:** shown for a Sent quotation after its valid-until date

Sharing or printing never changes status automatically. After sharing, the app asks whether to mark it Sent.

**Save Draft** allows missing information. **Save Quotation** requires a complete quotation and uses the selected status.

## Validation

To issue a quotation:

- Customer name
- At least one group, each with at least one valid row
- Whole quantity of 1 or more, where used
- Rate entered and not negative, or a fixed amount not negative
- Every charge has a name and a non-negative amount
- Discount not above the base; percentage from 0 to 100
- GST rate from 0 to 100, and above 0 when GST is on
- Valid-until not before the quotation date

Whenever entered, including on drafts:

- Valid email
- Indian mobile: 10 digits starting 6 to 9, with optional +91 or 0. Landlines are also accepted with their area code.
- PIN: 6 digits
- GSTIN: 15 characters in the standard pattern
- No negative amounts or sizes

## Duplicate customers

Warn when the mobile number matches after removing spaces and country code, or when both name and address match. It is a warning; the user can continue.

## Dashboard figures

- Archived quotations are excluded throughout.
- "Total quotation value" excludes Draft and Cancelled, and the card says so.
- Expired quotations are included in value and shown separately from Sent.
- Monthly charts cover the last 12 months by quotation date.
