# 8. PDF and printing

One PDF is used for preview, download, print and sharing. It is a typed version of the current handwritten quotation.

## Page

A4 portrait, white, black or dark navy text. The bundled fonts must include ₹, ′, ″ and ×. Text is selectable. Common symbols the font lacks are swapped (≤ prints as <=). Anything else it lacks, such as Tamil or emoji, prints as ? and the app warns the user.

## Contents, top to bottom

1. **Header (plain A4 mode only):** if a full letterhead image is uploaded, it is used on its own. Otherwise: logo left, company name centre, optional artwork right, then address, phones, optional GSTIN and email, and a line. Images shrink to fit their space and never cover text. A missing logo shows a box marked "Logo placeholder".
2. **QUOTATION** heading, number with revision if any, date and optional valid-until
3. **To:** customer name and address, then site address, project and reference if entered
4. **Each product group:** heading, description, specification bullets, price table, and subtotal when there is more than one group
5. **Totals:** only lines that apply, then grand total and amount in words
6. **Terms,** if any
7. **Closing:** Yours faithfully, / For Sabari Aluminium / signature / signatory name

The description and bullets must not repeat each other. If the final description already lists the specifications, bullets are omitted.

## Table columns

- **Per sq.ft:** Size | Nos. | Sq.ft | Rate | Amount
- **Running foot:** Length | Nos. | R.ft | Rate | Amount
- **Per piece:** Description | Nos. | Rate | Amount
- **Fixed:** Description | Amount

Example: `9′-0″ × 6′-0″ | 2 | 108 | ₹370 | ₹39,960`

Location and remarks appear in small text under the size. Table amounts omit `.00` for whole rupees; totals always show two decimals.

## Page breaks

- A row never splits, and table headers repeat on each page.
- A group heading stays with the start of its content.
- Grand total, words and signature stay together where they fit.
- Long descriptions and terms continue on the next page and are never cut off.

If the terms are too long to share a page with the total, the total stays whole and the signature stays with the last term.

## Plain A4 mode

Prints everything, including the digital header. The header appears on page 1; later pages show the quotation number.

## Preprinted letterhead modes

- **First page only (default):** page 1 is letterhead, later pages are plain paper.
- **Every page:** the header space is reserved on every page.

In both:

- No digital header or logo.
- Separate top, bottom, left and right margins in millimetres for the first page and later pages.
- Page numbers and the repeated quotation number stay inside the margins, clear of the letterhead.
- Preview shades the reserved header area; the shading is never printed.

## Print preferences

Default mode, header height, four margins each for first and later pages, font size, and show/hide for number, words, signature and page numbers.

Admins save the shared defaults. Any user can save alignment for their own computer, because printers differ. Those values stay in that browser.

## Calibration

"Print test page" produces a millimetre ruler, corner marks and the outline of the printable area. The user prints it on letterhead at **100% / Actual size**, measures any difference and adjusts the margins. "Fit to page" must be off; the app reminds the user.

## Printing

The app opens the browser's print window with the PDF. If the browser blocks this, common on phones, the PDF opens for printing from there. On phones that cannot show PDFs inside a page, Preview offers "Open PDF".

## Sharing on WhatsApp

1. The PDF is prepared before Share is pressed, because browsers require an immediate response to the tap.
2. If the device supports file sharing, its share window opens with the PDF.
3. Otherwise the PDF downloads, WhatsApp opens with the message, and the app says: "Please attach the downloaded PDF."
4. The message can also be copied.

The app never says the PDF was sent, because it cannot know.

Default message:

> Dear Customer,
>
> Please find attached the quotation for your aluminium fabrication requirements.
>
> Thank you for choosing Sabari Aluminium.

## File name

`SA-2026-0001_Brigade-Xanadu-Bonito.pdf`: number plus customer name, with unsafe characters removed and long names shortened.
