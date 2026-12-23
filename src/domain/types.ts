/**
 * Shapes shared by the form, database and PDF.
 * Numbers a user types are kept as text ("370.00") so no precision is lost.
 */
export type PricingMethod = 'sqft' | 'rft' | 'piece' | 'fixed'
export type StoredStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'cancelled'
export type QuotationStatus = StoredStatus | 'expired'
export type DiscountType = 'none' | 'fixed' | 'percent'
export type GstMode = 'none' | 'cgst_sgst' | 'igst'

export interface Specifications {
  finish: string
  colour: string
  track: string
  sections: string[]
  glassType: string
  glassThickness: string
  accessories: string[]
  boxSize: string
}

export interface QuotationRow {
  id: string
  location: string
  widthFt: string
  widthIn: string
  heightFt: string
  heightIn: string
  lengthFt: string
  lengthIn: string
  quantity: string
  rate: string
  /** Used only when the group is priced as a fixed amount. */
  fixedAmount: string
  remarks: string
}

export interface QuotationGroup {
  id: string
  productId: string | null
  productName: string
  description: string
  /** True once a person has typed in the description; stops automatic updates. */
  descriptionEdited: boolean
  specifications: Specifications
  pricingMethod: PricingMethod
  rows: QuotationRow[]
}

export interface QuotationCharge {
  id: string
  name: string
  amount: string
  taxable: boolean
}

export interface CustomerDetails {
  name: string
  companyName: string
  phone: string
  alternatePhone: string
  email: string
  billingAddress: string
  siteAddress: string
  siteSameAsBilling: boolean
  city: string
  pincode: string
  gstin: string
  notes: string
}

export interface QuotationContent {
  schemaVersion: 1
  customerId: string | null
  customer: CustomerDetails
  /** ISO date, YYYY-MM-DD. */
  quotationDate: string
  validUntil: string
  projectName: string
  referenceNumber: string
  preparedBy: string
  groups: QuotationGroup[]
  charges: QuotationCharge[]
  discount: { type: DiscountType; value: string }
  gst: { mode: GstMode; rate: string }
  roundOff: boolean
  /** Round sizes up to the next multiple of this many inches. "0" is exact. */
  roundingInches: string
  terms: string[]
}
