import type {
  CustomerDetails,
  QuotationCharge,
  QuotationContent,
  QuotationGroup,
  QuotationRow,
  Specifications,
} from './types'

export const newId = () => crypto.randomUUID()

export const emptySpecifications = (): Specifications => ({
  finish: '',
  colour: '',
  track: '',
  sections: [],
  glassType: '',
  glassThickness: '',
  accessories: [],
  boxSize: '',
})

export const emptyCustomer = (): CustomerDetails => ({
  name: '',
  companyName: '',
  phone: '',
  alternatePhone: '',
  email: '',
  billingAddress: '',
  siteAddress: '',
  siteSameAsBilling: true,
  city: '',
  pincode: '',
  gstin: '',
  notes: '',
})

export const newRow = (values: Partial<QuotationRow> = {}): QuotationRow => ({
  location: '',
  widthFt: '',
  widthIn: '',
  heightFt: '',
  heightIn: '',
  lengthFt: '',
  lengthIn: '',
  quantity: '1',
  rate: '',
  fixedAmount: '',
  remarks: '',
  ...values,
  id: newId(),
})

export const newGroup = (values: Partial<QuotationGroup> = {}): QuotationGroup => ({
  productId: null,
  productName: '',
  description: '',
  descriptionEdited: false,
  specifications: emptySpecifications(),
  pricingMethod: 'sqft',
  rows: [newRow()],
  ...values,
  id: newId(),
})

export const newCharge = (values: Partial<QuotationCharge> = {}): QuotationCharge => ({
  name: '',
  amount: '',
  taxable: true,
  ...values,
  id: newId(),
})

/** Copies a group and gives it and its rows fresh IDs. */
export const copyGroup = (group: QuotationGroup): QuotationGroup =>
  newGroup({ ...structuredClone(group), rows: group.rows.map((row) => newRow(row)) })

export const newQuotation = (values: Partial<QuotationContent> = {}): QuotationContent => ({
  schemaVersion: 1,
  customerId: null,
  customer: emptyCustomer(),
  quotationDate: '',
  validUntil: '',
  projectName: '',
  referenceNumber: '',
  preparedBy: '',
  groups: [newGroup()],
  charges: [],
  discount: { type: 'none', value: '' },
  gst: { mode: 'none', rate: '' },
  roundOff: false,
  roundingInches: '0',
  terms: [],
  ...values,
})

/** Removes the values the database adds, leaving only what the form edits. */
export function toEditable(saved: QuotationContent): QuotationContent {
  const pick = <T extends object>(shape: T, source: object): T =>
    Object.fromEntries(
      Object.entries(shape).map(([key, value]) => [key, (source as Record<string, unknown>)[key] ?? value]),
    ) as T
  const content = pick(newQuotation(), saved)
  return {
    ...content,
    customer: pick(emptyCustomer(), saved.customer),
    groups: saved.groups.map((group) => ({
      ...pick(newGroup(), group),
      specifications: pick(emptySpecifications(), group.specifications ?? {}),
      rows: group.rows.map((row) => pick(newRow(), row)),
    })),
    charges: saved.charges.map((charge) => pick(newCharge(), charge)),
  }
}
