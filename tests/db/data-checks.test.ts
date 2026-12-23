import { beforeAll, describe, expect, it } from 'vitest'
import type { QuotationContent } from '@/domain/types'
import { sampleQuotation } from '../fixtures/quotation'
import { createDatabase } from './setup'

let database: Awaited<ReturnType<typeof createDatabase>>
beforeAll(async () => {
  database = await createDatabase()
})

/** The sample quotation with one value replaced, given as "groups.0.rows.0.location". */
function broken(path: string, value: unknown) {
  const content = structuredClone(sampleQuotation())
  const keys = path.split('.')
  const last = keys.pop()!
  let target = content as unknown as Record<string, unknown>
  for (const key of keys) target = target[key] as Record<string, unknown>
  target[last] = value
  return content as QuotationContent
}
const charge = { id: 'a', name: 'Labour', amount: '10', taxable: true }

describe('records sent straight to the database', () => {
  it.each<[string, unknown]>([
    ['projectName', { a: 1 }],
    ['projectName', 'x'.repeat(201)],
    ['roundOff', 'false'],
    ['terms', [{ a: 1 }]],
    ['discount', null],
    ['gst', null],
    ['charges', [null]],
    ['charges', ['x']],
    ['charges', [{ ...charge, taxable: 'false' }]],
    ['customer.name', ['x']],
    ['customer.siteSameAsBilling', 'true'],
    ['groups.0.id', null],
    ['groups.0.productName', { a: 1 }],
    ['groups.0.description', { a: 1 }],
    ['groups.0.specifications', null],
    ['groups.0.specifications.sections', 'x'],
    ['groups.0.rows.0.location', ['x']],
    ['groups.0.rows', Array.from({ length: 301 }, () => sampleQuotation().groups[0]!.rows[0])],
  ])('refuses a quotation with a wrong %s', async (path, value) => {
    await expect(database.save(broken(path, value), { total: path.endsWith('rows') ? '12027960.00' : undefined })).rejects.toThrow()
  })

  it('refuses unrealistic totals', async () => {
    const content = broken('groups.0.rows.0.rate', '99999999')
    await expect(database.save(content)).rejects.toThrow('too large')
  })

  it('refuses hidden fields, oversized text and too many options', async () => {
    const refused = (sql: string) => expect(database.as('employee', sql)).rejects.toThrow()
    await refused(`insert into customers (id, customer_name) values (gen_random_uuid(), 'x')`)
    await refused(`insert into customers (customer_name) values ('x' || repeat(' ', 5000))`)
    await refused(`insert into spec_options (list_name, value, created_at) values ('colour', 'x', '1900-01-01')`)
    await refused(`insert into spec_options (list_name, value) values ('colour', 'x' || repeat(' ', 5000))`)
    await refused(`insert into spec_options (list_name, value) select 'track', 'x' || n from generate_series(1, 101) n`)
  })

  it('keeps the previous details when customers are overwritten', async () => {
    await database.as('employee', `insert into customers (customer_name, phone) values ('Original', '9840012345')`)
    await database.as('employee', `update customers set customer_name = 'x', phone = ''`)
    const history = `select previous ->> 'customer_name' as name from customer_history where previous ->> 'phone' = '9840012345'`
    expect(await database.as('admin', history)).toEqual([{ name: 'Original' }])
    expect(await database.as('employee', history)).toEqual([])
    await expect(database.as('admin', 'delete from customer_history')).rejects.toThrow('permission denied')
  })
})

describe('damaged backups', () => {
  it('are refused completely', async () => {
    const saved = await database.save(sampleQuotation())
    const [row] = await database.as('admin', 'select * from quotations where id = $1', [saved.id])
    const [company] = await database.as('admin', 'select * from company')
    const copy = { ...row, id: crypto.randomUUID(), quotation_number: 'COPY-1' }
    const restore = (changes: object, includeCompany = false) =>
      database.as('admin', 'select restore_backup($1, $2)', [
        JSON.stringify({
          app: 'sabari-aluminium', backupVersion: 1, customers: [], products: [], specification_templates: [], spec_options: [],
          quotations: [], quotation_revisions: [], quotation_sequences: [], ...changes,
        }),
        includeCompany,
      ])
    await expect(restore({ quotations: [{ ...copy, grand_total: 1 }] })).rejects.toThrow('do not match')
    await expect(restore({ quotations: [{ ...copy, content: { a: 1 } }] })).rejects.toThrow('wrong format')
    await expect(restore({ quotation_sequences: [{ period: '2026', last_number: 2147483647 }] })).rejects.toThrow()
    await expect(restore({ company: { ...company, terms: [null] } }, true)).rejects.toThrow('not in the expected format')
    // Records already here are skipped, even if the list they belong to is full.
    await database.as('admin', `insert into spec_options (list_name, value) select 'track', 'x' || n from generate_series(1, 100) n`)
    await restore({ spec_options: await database.as('admin', 'select * from spec_options'), quotations: [{ ...row, content: { a: 1 } }] })
    await restore({ quotations: [copy] })
    expect(await database.as('admin', `select 1 from quotations where quotation_number = 'COPY-1'`)).toHaveLength(1)
  })
})
