import { PRICING, STATUS_LABELS } from '@/domain/options'
import type { QuotationListItem } from '@/features/quotations/api'
import type { CustomerSummary } from '@/features/customers/api'
import type { Product } from '@/features/products/api'
import { csvBlob } from '@/lib/csv'
import { formatDate, todayInIndia } from '@/lib/dates'
import { AppError, supabase, unwrap } from '@/lib/supabase'
import { downloadBlob } from '@/pdf/render'

/** Supabase returns at most 1,000 records at a time. */
const BATCH = 1000

/** Reads a whole table in batches. Going by ID means nothing is missed if records are added meanwhile. */
async function fetchAll<T extends { id: string }>(table: string): Promise<T[]> {
  const all: T[] = []
  for (;;) {
    let query = supabase.from(table).select('*').order('id').limit(BATCH)
    if (all.length) query = query.gt('id', all.at(-1)!.id)
    const rows = await unwrap<T[]>(query)
    all.push(...rows)
    if (rows.length < BATCH) return all
  }
}

const byText = <T>(pick: (row: T) => string) => (a: T, b: T) => pick(a).localeCompare(pick(b), 'en', { numeric: true })

export const EXPORTS = {
  quotations: async () => {
    const rows = await fetchAll<QuotationListItem & { valid_until: string | null }>('quotation_list')
    return [
      ['Number', 'Revision', 'Date', 'Valid until', 'Customer', 'Project', 'Status', 'Amount', 'Archived'],
      ...rows
        .sort(byText((row) => row.quotation_number))
        .map((row) => [
          row.quotation_number, row.revision_number, formatDate(row.quotation_date), formatDate(row.valid_until), row.customer_name,
          row.project_name, STATUS_LABELS[row.status], row.grand_total, row.archived_at ? 'Yes' : 'No',
        ]),
    ]
  },
  customers: async () => {
    const rows = await fetchAll<CustomerSummary>('customer_summary')
    return [
      ['Name', 'Company', 'Mobile', 'Alternate mobile', 'Email', 'Billing address', 'Site address', 'City', 'PIN code', 'GSTIN', 'Notes', 'Quotations', 'Total value', 'Last quotation', 'Archived'],
      ...rows
        .sort(byText((row) => row.customer_name))
        .map((row) => [
          row.customer_name, row.company_name, row.phone, row.alternate_phone, row.email, row.billing_address, row.site_address, row.city,
          row.pincode, row.gstin, row.notes, row.quotation_count, row.quotation_value, formatDate(row.last_quotation_date), row.is_archived ? 'Yes' : 'No',
        ]),
    ]
  },
  products: async () => {
    const rows = await fetchAll<Product>('products')
    return [
      ['Product', 'Category', 'Pricing', 'Default rate', 'Description', 'Active'],
      ...rows
        .sort(byText((row) => row.product_name))
        .map((row) => [row.product_name, row.category, PRICING[row.pricing_method].label, row.default_rate, row.description, row.is_active ? 'Yes' : 'No']),
    ]
  },
}

export async function downloadCsv(name: keyof typeof EXPORTS) {
  downloadBlob(csvBlob(await EXPORTS[name]()), `sabari-${name}-${todayInIndia()}.csv`)
}

const TABLES = ['customers', 'products', 'specification_templates', 'spec_options', 'quotations', 'quotation_revisions'] as const

export type Backup = Record<(typeof TABLES)[number] | 'quotation_sequences', unknown[]> & {
  app: string
  backupVersion: number
  createdAt: string
  company?: object
}

export async function createBackup(): Promise<Backup> {
  const tables = await Promise.all(TABLES.map(async (table) => [table, await fetchAll(table)] as const))
  // Read last, so the counters are never behind the quotations above.
  const sequences = await unwrap<unknown[]>(supabase.from('quotation_sequences').select('*'))
  const company = await unwrap<object>(supabase.from('company').select('*').single())
  return {
    app: 'sabari-aluminium',
    backupVersion: 1,
    createdAt: new Date().toISOString(),
    company,
    ...Object.fromEntries(tables),
    quotation_sequences: sequences,
  } as Backup
}

export async function downloadBackup() {
  const backup = await createBackup()
  downloadBlob(new Blob([JSON.stringify(backup)], { type: 'application/json' }), `sabari-backup-${todayInIndia()}.json`)
}

/** Checks that a chosen file is one of our backups. The database checks it again when restoring. */
export async function readBackup(file: File): Promise<Backup> {
  let data: Backup
  try {
    data = JSON.parse(await file.text()) as Backup
  } catch {
    throw new AppError('This file is not a backup, or it is damaged.')
  }
  if (data?.app !== 'sabari-aluminium') throw new AppError('This is not a Sabari Aluminium backup file.')
  if (data.backupVersion !== 1) throw new AppError('This backup was made by a different version of the app.')
  const missing = [...TABLES, 'quotation_sequences' as const].find((table) => !Array.isArray(data[table]))
  if (missing) throw new AppError(`The backup is incomplete: ${missing} is missing.`)
  return data
}

export interface RestoreResult {
  customers: number
  products: number
  templates: number
  quotations: number
  revisions: number
}

export const restoreBackup = (backup: Backup, includeCompany: boolean) =>
  unwrap<RestoreResult>(supabase.rpc('restore_backup', { p_backup: backup, p_include_company: includeCompany }))
