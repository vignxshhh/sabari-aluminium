import type { GstMode, PricingMethod } from './types'

/** How a quotation is laid out for the paper it will be printed on. */
export type PrintMode = 'plain' | 'letterhead_first' | 'letterhead_all'

export const PRINT_MODES: Record<PrintMode, { label: string; hint: string }> = {
  plain: { label: 'Plain A4 with company header', hint: 'Prints the logo and company details' },
  letterhead_first: { label: 'Letterhead, first page only', hint: 'Page 1 on letterhead, later pages on plain paper' },
  letterhead_all: { label: 'Letterhead, every page', hint: 'Leaves space for the letterhead on every page' },
}

export interface Margins {
  top: number
  right: number
  bottom: number
  left: number
}

/** All sizes are millimetres except fontSize, which is points. */
export interface PrintPreferences {
  letterheadMode: Exclude<PrintMode, 'plain'>
  headerHeight: number
  first: Margins
  next: Margins
  fontSize: number
  showNumber: boolean
  showWords: boolean
  showSignature: boolean
  showPageNumbers: boolean
}

export const DEFAULT_PRINT: PrintPreferences = {
  letterheadMode: 'letterhead_first',
  headerHeight: 45,
  first: { top: 50, right: 15, bottom: 15, left: 15 },
  next: { top: 15, right: 15, bottom: 15, left: 15 },
  fontSize: 10,
  showNumber: true,
  showWords: true,
  showSignature: true,
  showPageNumbers: true,
}

export type BrandImage = 'logo' | 'artwork' | 'letterhead' | 'signature'

/** Width and offset from the image's normal position, in millimetres. */
export interface ImageLayout {
  width: number
  x: number
  y: number
}
export type BrandingLayout = Record<BrandImage, ImageLayout>

export const DEFAULT_BRANDING: BrandingLayout = {
  logo: { width: 28, x: 0, y: 0 },
  artwork: { width: 28, x: 0, y: 0 },
  letterhead: { width: 210, x: 0, y: 0 },
  signature: { width: 40, x: 0, y: 0 },
}

/** The company details stored inside each quotation. */
export interface CompanySnapshot {
  company_name: string
  address: string
  phone_primary: string
  phone_secondary: string
  email: string
  gstin: string
  signatory_name: string
  logo_path: string | null
  artwork_path: string | null
  letterhead_path: string | null
  signature_path: string | null
  branding_layout: Partial<BrandingLayout>
}

export interface SavedTerm {
  text: string
  /** Added to new quotations automatically when true. */
  isDefault: boolean
}

export interface Company extends CompanySnapshot {
  number_prefix: string
  number_reset: 'calendar' | 'financial' | 'continuous'
  number_padding: number
  default_validity_days: number | null
  default_status: 'draft' | 'sent'
  default_pricing_method: PricingMethod
  default_gst_mode: GstMode
  default_gst_rate: number | null
  default_round_off: boolean
  default_rounding_inches: number
  terms: SavedTerm[]
  print_preferences: Partial<PrintPreferences>
}

export const printPreferences = (saved: Partial<PrintPreferences> | null | undefined): PrintPreferences => ({
  ...DEFAULT_PRINT,
  ...saved,
  first: { ...DEFAULT_PRINT.first, ...saved?.first },
  next: { ...DEFAULT_PRINT.next, ...saved?.next },
})

export const brandingLayout = (saved: Partial<BrandingLayout> | null | undefined): BrandingLayout => ({
  ...DEFAULT_BRANDING,
  ...saved,
})
