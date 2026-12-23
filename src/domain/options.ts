import type { DiscountType, GstMode, PricingMethod, QuotationStatus } from './types'

export const PRODUCT_CATEGORIES = [
  'Aluminium Sliding Window',
  'Aluminium Sliding Door',
  'Aluminium Openable Window',
  'Aluminium Fixed Window',
  'Aluminium Door',
  'Aluminium Partition',
  'Glass Partition',
  'Office Partition',
  'Mosquito Mesh Window',
  'Ventilator',
  'Aluminium Frame',
  'Aluminium Fabrication Work',
  'Custom Product',
]

export const PRICING: Record<PricingMethod, { label: string; unit: string }> = {
  sqft: { label: 'Per square foot', unit: '/ sq.ft' },
  rft: { label: 'Per running foot', unit: '/ r.ft' },
  piece: { label: 'Per piece', unit: '/ piece' },
  fixed: { label: 'Fixed amount', unit: '' },
}

export const STATUS_LABELS: Record<QuotationStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  accepted: 'Accepted',
  rejected: 'Rejected',
  expired: 'Expired',
  cancelled: 'Cancelled',
}

export const GST_LABELS: Record<GstMode, string> = {
  none: 'No GST',
  cgst_sgst: 'CGST and SGST',
  igst: 'IGST',
}

export const DISCOUNT_LABELS: Record<DiscountType, string> = {
  none: 'No discount',
  fixed: 'Fixed amount (₹)',
  percent: 'Percentage (%)',
}

/** Inches to round sizes up to. Any other number is a custom step. */
export const ROUNDING_CHOICES = [
  { value: '0', label: 'Exact measurement' },
  { value: '1', label: 'Round up to next 1 inch' },
  { value: '3', label: 'Round up to next 3 inches' },
  { value: '6', label: 'Round up to next 6 inches' },
  { value: '12', label: 'Round up to next 1 foot' },
]

export const CHARGE_SUGGESTIONS = [
  'Labour charges',
  'Installation charges',
  'Transportation charges',
  'Delivery charges',
  'Dismantling charges',
]

export type SpecList =
  | 'finish'
  | 'colour'
  | 'track'
  | 'sections'
  | 'glassType'
  | 'glassThickness'
  | 'accessories'
  | 'boxSize'

export const SPEC_LISTS: Record<SpecList, { label: string; multiple: boolean; options: string[] }> = {
  finish: {
    label: 'Aluminium finish',
    multiple: false,
    options: ['Powder coating', 'Anodised finish', 'Mill finish', 'Wood finish'],
  },
  colour: {
    label: 'Aluminium colour',
    multiple: false,
    options: ['White', 'Black', 'Brown', 'Grey', 'Silver', 'Champagne'],
  },
  track: {
    label: 'Track type',
    multiple: false,
    options: ['Single track', 'Two track', 'Three track', 'Four track'],
  },
  sections: {
    label: 'Sections',
    multiple: true,
    options: ['Frame section', 'Shutter section', 'Plain section', 'Interlock section', 'Box section'],
  },
  glassType: {
    label: 'Glass type',
    multiple: false,
    options: [
      'Plain glass',
      'Frosted glass',
      'Tinted glass',
      'Toughened glass',
      'Laminated glass',
      'Reflective glass',
      'No glass',
    ],
  },
  glassThickness: {
    label: 'Glass thickness',
    multiple: false,
    options: ['4 mm', '5 mm', '6 mm', '8 mm', '10 mm', '12 mm'],
  },
  accessories: {
    label: 'Accessories',
    multiple: true,
    options: [
      'Wheel',
      'Guide',
      'Lock',
      'Handle',
      'Rubber',
      'Clip',
      'Roller',
      'Hinges',
      'Screws',
      'Fasteners',
      'Silicone sealant',
      'Mosquito mesh',
    ],
  },
  boxSize: { label: 'Box section size', multiple: false, options: ['1 × 1', '2 × 1', '2 × 2'] },
}
