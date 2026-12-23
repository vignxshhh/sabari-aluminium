import { z } from 'zod'
import { calculateQuotation } from './calculations'
import { toDecimal } from './decimal'
import { toInches } from './measurements'
import type { QuotationContent } from './types'

const blankOr = (pattern: RegExp, message: string) =>
  z.string().refine((value) => value.trim() === '' || pattern.test(value.trim()), message)

const number = (message: string, decimals = 2) =>
  blankOr(new RegExp(`^(\\d{1,9}(\\.\\d{0,${decimals}})?|\\.\\d{1,${decimals}})$`), message)

/** Indian mobile, or landline with area code. Spaces, hyphens, +91 and a leading 0 are allowed. */
export function normalisePhone(value: string): string {
  return value.replace(/[\s()-]/g, '').replace(/^(\+91|91(?=\d{10}$)|0)/, '')
}
export const isPhone = (value: string) => /^[1-9]\d{9}$/.test(normalisePhone(value))

const phone = z
  .string()
  .refine((value) => !value.trim() || isPhone(value), 'Enter a 10-digit phone number')
const text = (max: number) => z.string().max(max, `Keep this under ${max} characters`)
const email = blankOr(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address')
const pincode = blankOr(/^[1-9]\d{5}$/, 'PIN code must be 6 digits')
export const gstinField = blankOr(
  /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i,
  'GSTIN must be 15 characters, such as 33ABCDE1234F1Z5',
)
export const contactFields = { phone, alternatePhone: phone, email, pincode, gstin: gstinField }

export const customerSchema = z.object({
  name: text(200),
  companyName: text(200),
  ...contactFields,
  billingAddress: text(1000),
  siteAddress: text(1000),
  siteSameAsBilling: z.boolean(),
  city: text(100),
  notes: text(2000),
})

const feet = blankOr(/^\d{1,4}$/, 'Whole feet only')
const inches = number('Enter inches, such as 6.5', 3)

const rowSchema = z.object({
  id: z.string(),
  location: text(200),
  widthFt: feet,
  widthIn: inches,
  heightFt: feet,
  heightIn: inches,
  lengthFt: feet,
  lengthIn: inches,
  quantity: blankOr(/^\d{1,6}$/, 'Whole number only'),
  rate: number('Enter a valid rate'),
  fixedAmount: number('Enter a valid amount'),
  remarks: text(500),
})

const specificationsSchema = z.object({
  finish: text(100),
  colour: text(100),
  track: text(100),
  sections: z.array(text(100)),
  glassType: text(100),
  glassThickness: text(100),
  accessories: z.array(text(100)),
  boxSize: text(100),
})

const draftSchema = z.object({
  schemaVersion: z.literal(1),
  customerId: z.string().nullable(),
  customer: customerSchema,
  quotationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter the quotation date'),
  validUntil: z.string(),
  projectName: text(200),
  referenceNumber: text(100),
  preparedBy: text(200),
  groups: z
    .array(
      z.object({
        id: z.string(),
        productId: z.string().nullable(),
        productName: text(200),
        description: text(5000),
        descriptionEdited: z.boolean(),
        specifications: specificationsSchema,
        pricingMethod: z.enum(['sqft', 'rft', 'piece', 'fixed']),
        rows: z.array(rowSchema).max(300, 'A product can have up to 300 rows'),
      }),
    )
    .max(100, 'A quotation can have up to 100 products'),
  charges: z
    .array(
      z.object({
        id: z.string(),
        name: text(200),
        amount: number('Enter a valid amount'),
        taxable: z.boolean(),
      }),
    )
    .max(50),
  discount: z.object({
    type: z.enum(['none', 'fixed', 'percent']),
    value: number('Enter a valid discount'),
  }),
  gst: z.object({
    mode: z.enum(['none', 'cgst_sgst', 'igst']),
    rate: number('Enter a valid GST rate'),
  }),
  roundOff: z.boolean(),
  roundingInches: number('Enter a step in inches', 3),
  terms: z.array(text(1000)).max(50),
})

type AddIssue = (path: (string | number)[], message: string) => void

/** Rules that apply to every save, including drafts. */
function checkAlways(content: QuotationContent, add: AddIssue) {
  if (content.validUntil && content.validUntil < content.quotationDate) {
    add(['validUntil'], 'Valid until cannot be before the quotation date')
  }
  const discount = toDecimal(content.discount.value)
  if (content.discount.type === 'percent' && discount.gt(100)) {
    add(['discount', 'value'], 'Discount cannot be more than 100%')
  }
  if (content.gst.mode !== 'none' && toDecimal(content.gst.rate).gt(100)) {
    add(['gst', 'rate'], 'GST rate cannot be more than 100%')
  }
}

/** Extra rules before a quotation is complete enough to give to a customer. */
function checkComplete(content: QuotationContent, add: AddIssue) {
  if (!content.customer.name.trim()) add(['customer', 'name'], 'Enter the customer name')
  if (!content.groups.length) add(['groups'], 'Add at least one product')
  if (
    content.discount.type === 'fixed' &&
    toDecimal(content.discount.value).gt(calculateQuotation(content).base)
  ) {
    add(['discount', 'value'], 'Discount cannot be more than the quotation amount')
  }

  content.groups.forEach((group, g) => {
    if (!group.productName.trim()) add(['groups', g, 'productName'], 'Enter the product name')
    if (!group.rows.length) add(['groups', g, 'rows'], 'Add at least one measurement')
    group.rows.forEach((row, r) => {
      const at = (field: string) => ['groups', g, 'rows', r, field]
      const method = group.pricingMethod
      if (method === 'sqft') {
        if (toInches(row.widthFt, row.widthIn).lte(0)) add(at('widthFt'), 'Enter the width')
        if (toInches(row.heightFt, row.heightIn).lte(0)) add(at('heightFt'), 'Enter the height')
      }
      if (method === 'rft' && toInches(row.lengthFt, row.lengthIn).lte(0)) {
        add(at('lengthFt'), 'Enter the length')
      }
      if (method === 'fixed') {
        if (!row.fixedAmount.trim()) add(at('fixedAmount'), 'Enter the amount')
      } else {
        if (toDecimal(row.quantity).lt(1)) add(at('quantity'), 'Enter a quantity of 1 or more')
        if (!row.rate.trim()) add(at('rate'), 'Enter the rate')
      }
    })
  })
  content.charges.forEach((charge, c) => {
    if (!charge.name.trim()) add(['charges', c, 'name'], 'Enter a name for this charge')
    if (!charge.amount.trim()) add(['charges', c, 'amount'], 'Enter the amount')
  })
  if (content.gst.mode !== 'none' && toDecimal(content.gst.rate).lte(0)) {
    add(['gst', 'rate'], 'Enter the GST rate')
  }
}

function schemaWith(...checks: ((content: QuotationContent, add: AddIssue) => void)[]) {
  return draftSchema.superRefine((content, context) => {
    for (const check of checks) {
      check(content, (path, message) => context.addIssue({ code: 'custom', path, message }))
    }
  })
}

export const quotationDraftSchema = schemaWith(checkAlways)
export const quotationCompleteSchema = schemaWith(checkAlways, checkComplete)
