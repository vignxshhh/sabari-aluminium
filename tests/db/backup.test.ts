import { describe, expect, it } from 'vitest'
import { sampleQuotation } from '../fixtures/quotation'
import { createDatabase } from './setup'

const TABLES = ['customers', 'products', 'specification_templates', 'spec_options', 'quotations', 'quotation_revisions', 'quotation_sequences']

describe('backup and restore', () => {
  it('restores into an empty database, never overwrites, and keeps numbers unique', async () => {
    const [source, target] = await Promise.all([createDatabase(), createDatabase()])
    const sent = await source.save(sampleQuotation(), { status: 'sent' })
    await source.save(sent.content, { id: sent.id, version: 1 })
    await source.as('admin', `update company set address = 'Moved'`)

    const backup: Record<string, unknown> = { app: 'sabari-aluminium', backupVersion: 1 }
    for (const table of TABLES) backup[table] = await source.as('admin', `select * from ${table}`)
    backup.company = (await source.as('admin', 'select * from company'))[0]
    const restore = (data: unknown, company = false) =>
      target.as<{ result: Record<string, number> }>('admin', 'select restore_backup($1, $2) as result', [JSON.stringify(data), company])

    // Something already in the target must survive.
    await target.as('admin', `update products set default_rate = 555 where default_rate = 370`)
    const [first] = await restore(backup)
    expect(first!.result).toMatchObject({ quotations: 1, revisions: 1, customers: 1, products: 0 })
    const [second] = await restore(backup)
    expect(second!.result).toMatchObject({ quotations: 0, revisions: 0, customers: 0 })

    const read = `select id, quotation_number, content, grand_total, version from quotations`
    expect(await target.as('admin', read)).toEqual(await source.as('admin', read))
    expect(await target.as('admin', 'select 1 from products where default_rate = 555')).toHaveLength(1)
    expect((await target.save(sampleQuotation())).quotation_number).not.toBe(sent.quotation_number)

    expect(await target.as('admin', `select 1 from company where address = 'Moved'`)).toHaveLength(0)
    await restore(backup, true)
    expect(await target.as('admin', `select 1 from company where address = 'Moved'`)).toHaveLength(1)

    // A quotation that is still at its first version must stay editable after a later backup.
    const [early, late] = await Promise.all([createDatabase(), createDatabase()])
    const dump = async (from: typeof early) => {
      const data: Record<string, unknown> = { app: 'sabari-aluminium', backupVersion: 1 }
      for (const table of TABLES) data[table] = await from.as('admin', `select * from ${table}`)
      return JSON.stringify(data)
    }
    const issued = await early.save(sampleQuotation(), { status: 'sent' })
    const january = await dump(early)
    await early.save(issued.content, { id: issued.id, version: 1 })
    const deleted = await early.save(sampleQuotation())
    await early.as('admin', 'select delete_quotation($1)', [deleted.id])
    const february = await dump(early)
    for (const data of [january, february]) await late.as('admin', 'select restore_backup($1)', [data])
    const edited = await late.save(issued.content, { id: issued.id, version: 1 })
    expect(edited.revision_number).toBe(1)
    // The deleted draft's number is not used again.
    const next = await late.save(sampleQuotation())
    expect(Number(next.quotation_number.slice(-4))).toBe(Number(deleted.quotation_number.slice(-4)) + 1)

    // A different quotation with the same number stops the restore instead of being dropped.
    const clash = await createDatabase()
    await clash.save(sampleQuotation())
    await expect(clash.as('admin', 'select restore_backup($1)', [january])).rejects.toThrow('already belong to different')

    await expect(restore({ hello: 1 })).rejects.toThrow('not a Sabari Aluminium backup')
    await expect(restore({ ...backup, quotations: undefined })).rejects.toThrow('incomplete')
  })
})
